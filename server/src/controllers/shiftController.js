const db = require('../config/db');

const getShifts = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT s.*, u.first_name, u.last_name, u.role
       FROM shifts s
       JOIN users u ON s.user_id = u.id
       WHERE s.tenant_id = $1
       ORDER BY s.start_time DESC`,
      [req.tenant_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching shifts:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createShift = async (req, res) => {
  const { user_id, start_time, end_time, notes } = req.body;
  if (!user_id || !start_time || !end_time) {
    return res.status(400).json({ error: 'user_id, start_time, and end_time are required' });
  }
  try {
    const result = await db.query(
      `INSERT INTO shifts (tenant_id, user_id, start_time, end_time, notes)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.tenant_id, user_id, start_time, end_time, notes]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating shift:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteShift = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      'DELETE FROM shifts WHERE id = $1 AND tenant_id = $2 RETURNING id',
      [id, req.tenant_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Shift not found' });
    res.json({ message: 'Shift deleted' });
  } catch (err) {
    console.error('Error deleting shift:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getShifts, createShift, deleteShift };
