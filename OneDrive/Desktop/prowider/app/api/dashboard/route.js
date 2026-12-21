import { pool, MONTH } from '../../../lib/db.js';
export const dynamic = 'force-dynamic';
export async function GET(req) {
  const u = new URL(req.url).searchParams;
  const q = `%${u.get('q') || ''}%`, service = Number(u.get('service')) || null, page = Math.max(1, Number(u.get('page')) || 1);
  const { rows } = await pool.query(`select p.id, p.name, p.quota, p.active, p.subscribed,
    p.quota - case when p.period=${MONTH} then p.used else 0 end as remaining,
    (select string_agg(s.name, ', ' order by ps.service_id)
      from provider_services ps join services s on s.id=ps.service_id where ps.provider_id=p.id) as services,
    (select count(*)::int from assignments where provider_id=p.id) as total,
    coalesce((select json_agg(x) from (select l.* from assignments a join leads l on l.id=a.lead_id
      where a.provider_id=p.id and (l.name ilike $1 or l.mobile like $1 or l.city ilike $1) and ($2::int is null or l.service_id=$2)
      order by l.id desc limit 5 offset $3) x), '[]') as leads
    from providers p order by p.id`, [q, service, (page - 1) * 5]);
  return Response.json(rows);
}
