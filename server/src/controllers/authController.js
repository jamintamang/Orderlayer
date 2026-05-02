const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const register = async (req, res) => {
  const { restaurantName, restaurantSlug, email, password, firstName, lastName } = req.body;

  try {
    // 1. Check if slug exists
    const tenantCheck = await db.query('SELECT * FROM tenants WHERE slug = $1', [restaurantSlug]);
    if (tenantCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Restaurant slug already exists' });
    }

    // 2. Check if user email exists
    const userCheck = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // 3. Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // 4. Transaction to create tenant and owner user
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      const tenantResult = await client.query(
        'INSERT INTO tenants (name, slug, plan) VALUES ($1, $2, $3) RETURNING id',
        [restaurantName, restaurantSlug, 'free']
      );
      const tenantId = tenantResult.rows[0].id;

      const userResult = await client.query(
        'INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email, first_name, last_name, role',
        [tenantId, email, passwordHash, firstName, lastName, 'owner']
      );

      await client.query('COMMIT');

      // Generate token
      const user = userResult.rows[0];
      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role, tenant_id: tenantId },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
      );

      res.status(201).json({ token, user, tenant_id: tenantId });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const userResult = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = userResult.rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role, tenant_id: user.tenant_id },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        tenant_id: user.tenant_id
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getMe = async (req, res) => {
  try {
    const userResult = await db.query(
      'SELECT id, email, first_name, last_name, role, tenant_id FROM users WHERE id = $1',
      [req.user.id]
    );
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    let responseData = { user: userResult.rows[0] };
    
    if (req.user.tenant_id) {
       const tenantResult = await db.query('SELECT id, name, slug, plan FROM tenants WHERE id = $1', [req.user.tenant_id]);
       responseData.tenant = tenantResult.rows[0];
    }
    
    res.json(responseData);
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  register,
  login,
  getMe
};
