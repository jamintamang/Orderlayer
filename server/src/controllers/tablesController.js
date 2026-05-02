const db = require('../config/db');

const getTables = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM tables WHERE tenant_id = $1 ORDER BY table_number ASC',
      [req.tenant_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching tables:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createTable = async (req, res) => {
  const { table_number, capacity } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO tables (tenant_id, table_number, capacity) VALUES ($1, $2, $3) RETURNING *',
      [req.tenant_id, table_number, capacity || 4]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating table:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateTableStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    const result = await db.query(
      'UPDATE tables SET status = $1 WHERE id = $2 AND tenant_id = $3 RETURNING *',
      [status, id, req.tenant_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Table not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error updating table status:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getTables, createTable, updateTableStatus };
