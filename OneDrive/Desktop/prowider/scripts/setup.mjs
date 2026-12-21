import fs from 'node:fs'; import pg from 'pg';
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect(); await c.query(fs.readFileSync('schema.sql','utf8')); await c.end();
console.log('Database ready');
