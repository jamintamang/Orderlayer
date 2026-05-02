const db = require('../config/db');
const bcrypt = require('bcrypt');

const getStaff = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, first_name, last_name, email, role, created_at 
       FROM users WHERE tenant_id = $1 ORDER BY created_at DESC`,
      [req.tenant_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching staff:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createStaff = async (req, res) => {
  const { first_name, last_name, email, password, role } = req.body;
  if (!first_name || !email || !password || !role) {
    return res.status(400).json({ error: 'first_name, email, password, and role are required' });
  }
  const allowedRoles = ['owner', 'admin', 'manager', 'waiter', 'chef', 'kitchen', 'cashier'];
  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ error: `Role must be one of: ${allowedRoles.join(', ')}` });
  }
  try {
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);
    const result = await db.query(
      `INSERT INTO users (tenant_id, first_name, last_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, first_name, last_name, email, role, created_at`,
      [req.tenant_id, first_name, last_name || '', email, password_hash, role]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email already in use' });
    }
    console.error('Error creating staff:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateStaff = async (req, res) => {
  const { id } = req.params;
  const { first_name, last_name, role } = req.body;
  try {
    const result = await db.query(
      `UPDATE users SET first_name = COALESCE($1, first_name), last_name = COALESCE($2, last_name),
       role = COALESCE($3, role), updated_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND tenant_id = $5
       RETURNING id, first_name, last_name, email, role`,
      [first_name, last_name, role, id, req.tenant_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Staff not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error updating staff:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteStaff = async (req, res) => {
  const { id } = req.params;
  try {
    // Prevent deleting yourself
    if (parseInt(id) === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }
    const result = await db.query(
      'DELETE FROM users WHERE id = $1 AND tenant_id = $2 RETURNING id',
      [id, req.tenant_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Staff not found' });
    res.json({ message: 'Staff member removed' });
  } catch (err) {
    console.error('Error deleting staff:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getStaff, createStaff, updateStaff, deleteStaff };
