import crypto from 'node:crypto';
import { tx, MONTH } from '../../../../lib/db.js';
export async function POST(req) {
  const raw = await req.text();
  const expected = crypto.createHmac('sha256', process.env.WEBHOOK_SECRET).update(raw).digest('hex');
  const given = Buffer.from(req.headers.get('x-signature') || '');
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, Buffer.from(expected)))
    return Response.json({ error: 'Invalid signature' }, { status: 401 });
  try {
    const { eventId, paymentId, status } = JSON.parse(raw);
    if (!eventId || !['success','failed'].includes(status)) throw new Error('bad payload');
    const result = await tx(async c => {
      const e = await c.query('insert into payment_events(event_id,payment_id,status) values($1,$2,$3) on conflict do nothing', [eventId, paymentId, status]);
      if (!e.rowCount) return 'duplicate ignored';
      const p = await c.query("update payments set status=$2 where id=$1 and status<>'success' returning provider_id", [paymentId, status]);
      if (!p.rowCount) return 'payment already completed';
      if (status === 'success')
        await c.query(`update providers set used=0, quota=10, subscribed=true, period=${MONTH} where id=$1`, [p.rows[0].provider_id]);
      return `payment ${status}`;
    });
    return Response.json({ result });
  } catch (e) { console.error(e); return Response.json({ error: 'Could not process event' }, { status: 400 }); }
}
