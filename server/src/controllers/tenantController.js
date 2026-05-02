const db = require('../config/db');

const getTenantSettings = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT name, phone, address, currency, timezone, settings FROM tenants WHERE id = $1',
      [req.tenant_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Tenant not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateTenantSettings = async (req, res) => {
  const { name, phone, address, currency, timezone, settings } = req.body;
  try {
    const result = await db.query(
      `UPDATE tenants 
       SET name = COALESCE($1, name),
           phone = COALESCE($2, phone),
           address = COALESCE($3, address),
           currency = COALESCE($4, currency),
           timezone = COALESCE($5, timezone),
           settings = COALESCE($6, settings),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 RETURNING name, phone, address, currency, timezone, settings`,
      [name, phone, address, currency, timezone, settings, req.tenant_id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getTenantSettings, updateTenantSettings };
