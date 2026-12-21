import crypto from 'node:crypto';
import { pool, tx } from '../../../lib/db.js';
import { createLead, allocate, notify } from '../../../lib/leads.js';
import { POST as subscribe } from '../subscribe/route.js';
import { POST as webhook } from '../webhook/payment-success/route.js';

async function send(body, valid = true) {
  const raw = JSON.stringify(body);
  const sig = crypto.createHmac('sha256', valid ? process.env.WEBHOOK_SECRET : 'wrong').update(raw).digest('hex');
  return (await webhook(new Request('http://internal', { method: 'POST', body: raw, headers: { 'x-signature': sig } }))).json();
}

export async function POST(req) {
  if (!process.env.ADMIN_KEY || req.headers.get('x-admin-key') !== process.env.ADMIN_KEY)
    return Response.json({ error: 'Wrong admin key' }, { status: 401 });
  const { action, count = 1, providerId = 1, service } = await req.json();
  if (action === 'leads' || action === 'failEmail') {
    const jobs = Array.from({ length: Math.min(count, 20) }, () => createLead({
      name: 'Test User', city: 'Mumbai', description: 'Test enquiry', mobile: '9' + crypto.randomInt(1e8, 1e9),
      service: service || crypto.randomInt(1, 4) }, action === 'failEmail'));
    return Response.json((await Promise.all(jobs)).map(r => r.error || `Lead ${r.lead.id}: ${r.lead.status} ${r.lead.reason || ''}`));
  }
  if (['success','failed','duplicate','invalid'].includes(action)) {
    const subscription = await subscribe(new Request('http://internal', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ providerId }),
    }));
    const payment = await subscription.json();
    if (!subscription.ok) return Response.json(payment, { status: subscription.status });
    const event = { eventId: crypto.randomUUID(), paymentId: payment.paymentId, status: action === 'failed' ? 'failed' : 'success' };
    const out = [await send(event, action !== 'invalid')];
    if (action === 'duplicate') out.push(await send(event), await send(event));
    return Response.json(out);
  }
  if (action === 'quotas') return Response.json((await pool.query('select id, used, quota, period, active from providers order by id')).rows);
  if (action === 'pending') return Response.json((await pool.query("select id, service_id, reason from leads where status='pending' order by id")).rows);
  if (action === 'paymentHistory') {
    const [payments, events] = await Promise.all([
      pool.query('select id, provider_id, status, created_at from payments order by created_at desc'),
      pool.query('select event_id, payment_id, status, created_at from payment_events order by created_at desc'),
    ]);
    return Response.json({ payments: payments.rows, paymentEvents: events.rows });
  }
  if (action === 'failedNotifications') {
    const { rows } = await pool.query(`select a.lead_id,a.provider_id,a.notify_status,a.notify_error,a.created_at,
      l.name,l.mobile,l.service_id from assignments a join leads l on l.id=a.lead_id
      where a.notify_status='failed' order by a.created_at desc`);
    return Response.json(rows);
  }
  if (action === 'toggle') return Response.json((await pool.query('update providers set active=not active where id=$1 returning id, active', [providerId])).rows);
  if (action === 'retry') {
    const { rows } = await pool.query("select id from leads where status='pending' order by id");
    let allocated = 0;
    for (const l of rows) if ((await tx(c => allocate(c, l.id))).status === 'assigned') allocated++;
    return Response.json({ allocated, stillPending: rows.length - allocated, notificationsSent: await notify() });
  }
  return Response.json({ error: 'Unknown action' }, { status: 400 });
}
