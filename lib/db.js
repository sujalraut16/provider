import pg from 'pg';
export const pool = globalThis.pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
export const MONTH = "to_char(now() at time zone 'Asia/Kolkata','YYYY-MM')";
export async function tx(fn) {
  const c = await pool.connect();
  try { await c.query('begin');
    await c.query('select pg_advisory_xact_lock(1)'); // one writer at a time
    const r = await fn(c); await c.query('commit'); return r;
  } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
}
