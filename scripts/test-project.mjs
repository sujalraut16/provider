import crypto from 'node:crypto';
import pg from 'pg';

const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is missing');

const parsedDatabaseUrl = new URL(databaseUrl);
if (!['localhost', '127.0.0.1'].includes(parsedDatabaseUrl.hostname) || parsedDatabaseUrl.pathname !== '/provider')
  throw new Error('Refusing to test a non-development database');

const pool = new pg.Pool({ connectionString: databaseUrl });
const results = [];

function mobile() {
  return '9' + crypto.randomInt(1e8, 1e9).toString().padStart(9, '0');
}

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  let body;
  try { body = await response.json(); } catch { body = null; }
  return { status: response.status, body };
}

async function postLead({ name = 'Test User', mobileNumber = mobile(), city = 'Mumbai', service = 1, description = 'Test enquiry' } = {}) {
  return request('/api/leads', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name, mobile: mobileNumber, city, service, description }),
  });
}

async function subscribe(providerId = 1) {
  return request('/api/subscribe', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ providerId }),
  });
}

async function webhook(raw, secret = process.env.WEBHOOK_SECRET) {
  const signature = crypto.createHmac('sha256', secret).update(raw).digest('hex');
  return request('/api/webhook/payment-success', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-signature': signature },
    body: raw,
  });
}

async function admin(action, count = 1, providerId = 1, service) {
  return request('/api/admin', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-admin-key': process.env.ADMIN_KEY },
    body: JSON.stringify({ action, count, providerId, service }),
  });
}

async function currentMonth() {
  return (await pool.query("select to_char(now() at time zone 'Asia/Kolkata','YYYY-MM') as m")).rows[0].m;
}

async function setProvider(id, { used = 0, active = true, subscribed = false } = {}) {
  await pool.query('update providers set used=$1, period=$2, active=$3, subscribed=$4 where id=$5',
    [used, await currentMonth(), active, subscribed, id]);
}

async function providerState(id) {
  return (await pool.query('select id,used,quota,period,active,subscribed from providers where id=$1', [id])).rows[0];
}

async function restoreProvider(state) {
  await pool.query('update providers set used=$1,quota=$2,period=$3,active=$4,subscribed=$5 where id=$6',
    [state.used, state.quota, state.period, state.active, state.subscribed, state.id]);
}

async function test(name, fn) {
  try {
    const evidence = await fn();
    results.push({ name, pass: true, evidence });
  } catch (error) {
    results.push({ name, pass: false, evidence: error.message });
  }
}

async function dashboardMarker() {
  const marker = `Dashboard marker ${Date.now()}`;
  const result = await postLead({ name: marker, description: 'Dashboard polling test' });
  if (result.status !== 201) throw new Error(`Marker lead failed with HTTP ${result.status}`);
  console.log(`MARKER=${marker}`);
}

await test('1. Valid enquiry saved; invalid input rejected', async () => {
  const valid = await postLead();
  if (valid.status !== 201) throw new Error(`Valid request returned HTTP ${valid.status}`);
  const invalid = await postLead({ mobileNumber: '123', service: 1 });
  if (invalid.status !== 400) throw new Error(`Invalid request returned HTTP ${invalid.status}`);
  const { rows } = await pool.query('select id,status from leads where id=$1', [valid.body.id]);
  if (rows.length !== 1) throw new Error('Valid lead was not saved');
  return `valid HTTP ${valid.status}, lead ${rows[0].id} status ${rows[0].status}; invalid HTTP ${invalid.status}`;
});

await test('2. Duplicate concurrency and different-service allowance', async () => {
  const number = mobile();
  const responses = await Promise.all([
    postLead({ mobileNumber: number, service: 1 }),
    postLead({ mobileNumber: number, service: 1 }),
  ]);
  const statuses = responses.map(r => r.status).sort();
  if (statuses.join(',') !== '201,409') throw new Error(`Concurrent statuses were ${statuses.join(',')}`);
  const different = await postLead({ mobileNumber: number, service: 2 });
  if (different.status !== 201) throw new Error(`Different-service request returned HTTP ${different.status}`);
  const { rows } = await pool.query('select count(*)::int count from leads where mobile=$1', [number]);
  if (rows[0].count !== 2) throw new Error(`Expected 2 rows, found ${rows[0].count}`);
  return `concurrent HTTP ${statuses.join(',')}; different service HTTP ${different.status}; rows ${rows[0].count}`;
});

await test('3. Every assigned lead has exactly 3 different providers', async () => {
  const { rows } = await pool.query(`select l.id, count(a.provider_id)::int total, count(distinct a.provider_id)::int distinct_count
    from leads l left join assignments a on a.lead_id=l.id where l.status='assigned' group by l.id`);
  if (!rows.length) throw new Error('No assigned leads found');
  const bad = rows.filter(r => r.total !== 3 || r.distinct_count !== 3);
  if (bad.length) throw new Error(`Invalid assignment counts for lead IDs ${bad.map(r => r.id).join(',')}`);
  return `${rows.length} assigned leads; each has 3 distinct providers`;
});

await test('4. Office Shifting lead includes Provider 5', async () => {
  const office = await postLead({ service: 2 });
  if (office.status !== 201) throw new Error(`Office request returned HTTP ${office.status}`);
  const { rows } = await pool.query('select provider_id from assignments where lead_id=$1 order by provider_id', [office.body.id]);
  if (!rows.some(r => r.provider_id === 5)) throw new Error('Office lead did not include Provider 5');
  return `lead ${office.body.id} assigned providers ${rows.map(r => r.provider_id).join(',')}`;
});

await test('6. Twenty simultaneous leads have no quota overflow or partial assignments', async () => {
  const responses = await Promise.all(Array.from({ length: 20 }, () => postLead({ service: 1 })));
  if (responses.some(r => r.status !== 201)) throw new Error('One or more requests did not return HTTP 201');
  const assigned = responses.filter(r => r.body.status === 'assigned').length;
  const pending = responses.filter(r => r.body.status === 'pending').length;
  const providerRows = (await pool.query('select id,used from providers order by id')).rows;
  if (providerRows.some(r => r.used > 10)) throw new Error('A provider exceeded quota');
  const leadRows = (await pool.query(`select l.status,l.reason,count(a.provider_id)::int assignments
    from leads l left join assignments a on a.lead_id=l.id group by l.id,l.status,l.reason`)).rows;
  const partial = leadRows.filter(r => (r.status === 'assigned' && r.assignments !== 3) ||
    (r.status === 'pending' && r.assignments !== 0));
  if (partial.length) throw new Error(`Found ${partial.length} partial leads`);
  const reasonlessPending = leadRows.filter(r => r.status === 'pending' && !r.reason);
  if (reasonlessPending.length) throw new Error(`Found ${reasonlessPending.length} pending leads without a reason`);
  return `${assigned} assigned, ${pending} pending with reasons; provider usage ${providerRows.map(r => r.used).join(',')}; no partial assignments`;
});

await test('7. Full or inactive mandatory provider leaves lead pending with reason', async () => {
  const original = await providerState(1);
  try {
    await setProvider(1, { used: 10, active: true });
    const full = await postLead({ service: 1 });
    const fullRow = (await pool.query('select status,reason from leads where id=$1', [full.body.id])).rows[0];
    if (fullRow.status !== 'pending' || !fullRow.reason) throw new Error('Full mandatory provider did not leave a reasoned pending lead');
    await setProvider(1, { used: 0, active: false });
    const inactive = await postLead({ service: 1 });
    const inactiveRow = (await pool.query('select status,reason from leads where id=$1', [inactive.body.id])).rows[0];
    if (inactiveRow.status !== 'pending' || !inactiveRow.reason) throw new Error('Inactive mandatory provider did not leave a reasoned pending lead');
    return `full reason: ${fullRow.reason}; inactive reason: ${inactiveRow.reason}`;
  } finally {
    await restoreProvider(original);
  }
});

await test('8. Webhook signature, duplicate event, and failed payment behavior', async () => {
  const original = await providerState(1);
  try {
    const invalidEvent = crypto.randomUUID();
    const invalidPayment = (await subscribe(1)).body.paymentId;
    const invalidRaw = JSON.stringify({ eventId: invalidEvent, paymentId: invalidPayment, status: 'success' });
    const invalid = await webhook(invalidRaw, 'wrong-secret');
    if (invalid.status !== 401) throw new Error(`Invalid signature returned HTTP ${invalid.status}`);
    const eventExists = (await pool.query('select count(*)::int count from payment_events where event_id=$1', [invalidEvent])).rows[0].count;
    if (eventExists !== 0) throw new Error('Invalid signature event was saved');

    const successPayment = (await subscribe(1)).body.paymentId;
    await setProvider(1, { used: 7, subscribed: false });
    const eventId = crypto.randomUUID();
    const successRaw = JSON.stringify({ eventId, paymentId: successPayment, status: 'success' });
    const success = await webhook(successRaw);
    if (success.status !== 200 || success.body.result !== 'payment success') throw new Error('Success webhook failed');
    let provider = (await pool.query('select used,subscribed from providers where id=1')).rows[0];
    if (provider.used !== 0 || !provider.subscribed) throw new Error('Success webhook did not reset provider');
    await pool.query('update providers set used=5 where id=1');
    const duplicate = await webhook(successRaw);
    provider = (await pool.query('select used,subscribed from providers where id=1')).rows[0];
    if (duplicate.body.result !== 'duplicate ignored' || provider.used !== 5)
      throw new Error('Duplicate event reset quota or was not ignored');

    const failedPayment = (await subscribe(1)).body.paymentId;
    await pool.query('update providers set used=7,subscribed=false where id=1');
    const failedRaw = JSON.stringify({ eventId: crypto.randomUUID(), paymentId: failedPayment, status: 'failed' });
    const failed = await webhook(failedRaw);
    provider = (await pool.query('select used,subscribed from providers where id=1')).rows[0];
    if (failed.body.result !== 'payment failed' || provider.used !== 7 || provider.subscribed)
      throw new Error('Failed payment activated provider or changed quota');
    return `invalid signature HTTP ${invalid.status}; duplicate ignored; failed payment did not activate`;
  } finally {
    await restoreProvider(original);
  }
});

await test('9. Failed notification retry does not duplicate assignments', async () => {
  const original = await providerState(5);
  try {
    await setProvider(5, { used: 0, active: true });
    const fail = await admin('failEmail', 1, 5, 2);
    if (fail.status !== 200) throw new Error(`failEmail returned HTTP ${fail.status}`);
    const leadMatch = String(fail.body[0]).match(/Lead (\d+)/);
    if (!leadMatch) throw new Error('Could not identify failed-email lead');
    const leadId = Number(leadMatch[1]);
    const before = (await pool.query('select count(*)::int count from assignments where lead_id=$1', [leadId])).rows[0].count;
    const failedStatus = (await pool.query("select notify_status from assignments where lead_id=$1 limit 1", [leadId])).rows[0].notify_status;
    if (failedStatus !== 'failed') throw new Error(`Notification status was ${failedStatus}`);
    const retry = await admin('retry');
    if (retry.status !== 200) throw new Error(`retry returned HTTP ${retry.status}`);
    const after = (await pool.query('select count(*)::int count from assignments where lead_id=$1', [leadId])).rows[0].count;
    const sentStatus = (await pool.query("select notify_status from assignments where lead_id=$1 limit 1", [leadId])).rows[0].notify_status;
    if (before !== after || before !== 3 || sentStatus !== 'sent')
      throw new Error(`Retry changed assignments or status: ${before}->${after}, ${sentStatus}`);
    return `assignments stayed ${before}; notification changed failed -> ${sentStatus}`;
  } finally {
    await restoreProvider(original);
  }
});

if (process.argv.includes('--dashboard-marker')) {
  await dashboardMarker();
  await pool.end();
} else {
  for (const result of results) console.log(`${result.pass ? 'PASS' : 'FAIL'} ${result.name}: ${result.evidence}`);
  const failed = results.filter(r => !r.pass);
  await pool.end();
  if (failed.length) process.exitCode = 1;
}
