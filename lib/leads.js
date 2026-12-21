import { pool, tx, MONTH } from './db.js';

export async function allocate(c, id) {
  const lead = (await c.query('select * from leads where id=$1', [id])).rows[0];
  if (lead.status === 'assigned') return lead;
  const rule = (await c.query('select * from rules where service_id=$1', [lead.service_id])).rows[0];
  const { rows } = await c.query(`select id from providers where active and (case when period=${MONTH} then used else 0 end) < quota`);
  const ok = new Set(rows.map(r => r.id));
  const blocked = rule.mandatory.filter(p => !ok.has(p));
  // rotation: start after the last provider picked, skip unavailable ones
  const order = [...rule.pool.filter(p => p > rule.last_pick), ...rule.pool.filter(p => p <= rule.last_pick)];
  const need = 3 - rule.mandatory.length;
  const picks = order.filter(p => ok.has(p)).slice(0, need);
  if (blocked.length || picks.length < need) {
    const reason = blocked.length ? `Mandatory provider ${blocked.join(', ')} inactive or out of quota` : 'Not enough eligible providers';
    return (await c.query('update leads set reason=$2 where id=$1 returning *', [id, reason])).rows[0];
  }
  for (const p of [...rule.mandatory, ...picks]) {
    await c.query('insert into assignments(lead_id,provider_id) values($1,$2)', [id, p]);
    await c.query(`update providers set used=(case when period=${MONTH} then used else 0 end)+1, period=${MONTH} where id=$1`, [p]);
  }
  await c.query('update rules set last_pick=$2 where service_id=$1', [lead.service_id, picks.at(-1)]);
  return (await c.query("update leads set status='assigned', reason=null where id=$1 returning *", [id])).rows[0];
}

// Email is simulated. Replace the body of the try block with a real provider.
export async function notify({ leadId = null, fail = false } = {}) {
  const status = fail ? 'failed' : 'sent';
  const r = await pool.query(`update assignments set notify_status=$1, notify_error=$2
    where notify_status<>'sent' and ($3::int is null or lead_id=$3)`, [status, fail ? 'Simulated email failure' : null, leadId]);
  return r.rowCount;
}

export async function createLead(body, fail = false) {
  const [name, mobile, city, description] = ['name','mobile','city','description'].map(k => String(body[k] ?? '').trim());
  const service = Number(body.service);
  if (!name || !city || !description || !/^[6-9]\d{9}$/.test(mobile) || ![1,2,3].includes(service))
    return { status: 400, error: 'Fill every field with a valid 10-digit mobile number' };
  try {
    const lead = await tx(async c => {
      const { rows } = await c.query('insert into leads(name,mobile,city,service_id,description) values($1,$2,$3,$4,$5) returning id',
        [name, mobile, city, service, description]);
      return allocate(c, rows[0].id);
    });
    await notify({ leadId: lead.id, fail }).catch(console.error); // lead is already saved
    return { status: 201, lead };
  } catch (e) {
    if (e.code === '23505') return { status: 409, error: 'This number already has an enquiry for this service' };
    console.error(e); return { status: 500, error: 'Could not save the enquiry. Try again.' };
  }
}
