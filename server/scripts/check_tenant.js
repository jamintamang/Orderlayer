const { Pool } = require('pg');
require('dotenv').config();
const pool = new Pool({ user: process.env.DB_USER, host: process.env.DB_HOST, database: process.env.DB_NAME, password: process.env.DB_PASSWORD, port: process.env.DB_PORT });

(async () => {
  const u = await pool.query('SELECT id, tenant_id FROM users WHERE email = $1', ['john@demo.com']);
  console.log('john user:', JSON.stringify(u.rows));
  const t = await pool.query('SELECT id, name FROM tenants ORDER BY id');
  console.log('tenants:', JSON.stringify(t.rows));
  const i = await pool.query('SELECT tenant_id, count(*) as c FROM inventory_items GROUP BY tenant_id');
  console.log('inventory by tenant:', JSON.stringify(i.rows));
  await pool.end();
})();
