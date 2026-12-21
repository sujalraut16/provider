import { pool } from '../../../lib/db.js';
export async function POST(req) {
  const { providerId } = await req.json().catch(() => ({}));
  if (![1,2,3,4,5,6,7,8].includes(providerId)) return Response.json({ error: 'providerId must be 1 to 8' }, { status: 400 });
  const { rows } = await pool.query('insert into payments(provider_id) values($1) returning id, status', [providerId]);
  return Response.json({ paymentId: rows[0].id, status: rows[0].status }, { status: 201 });
}
