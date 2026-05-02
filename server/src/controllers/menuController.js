const db = require('../config/db');

// --- Categories ---

const getCategories = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM categories WHERE tenant_id = $1 ORDER BY created_at ASC', [req.tenant_id]);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createCategory = async (req, res) => {
  const { name, description } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO categories (tenant_id, name, description) VALUES ($1, $2, $3) RETURNING *',
      [req.tenant_id, name, description]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating category:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// --- Menu Items ---

const getMenuItems = async (req, res) => {
  try {
    // Optionally filter by category_id
    let query = 'SELECT m.*, c.name as category_name FROM menu_items m LEFT JOIN categories c ON m.category_id = c.id WHERE m.tenant_id = $1';
    const params = [req.tenant_id];

    if (req.query.category_id) {
      query += ' AND m.category_id = $2';
      params.push(req.query.category_id);
    }
    
    query += ' ORDER BY m.name ASC';

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching menu items:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createMenuItem = async (req, res) => {
  const { category_id, name, description, price, image_url, is_available } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO menu_items (tenant_id, category_id, name, description, price, image_url, is_available) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [req.tenant_id, category_id, name, description, price, image_url, is_available !== undefined ? is_available : true]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating menu item:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateMenuItem = async (req, res) => {
  const { id } = req.params;
  const { category_id, name, description, price, image_url, is_available } = req.body;
  
  try {
    const result = await db.query(
      `UPDATE menu_items 
       SET category_id = COALESCE($1, category_id), 
           name = COALESCE($2, name), 
           description = COALESCE($3, description), 
           price = COALESCE($4, price), 
           image_url = COALESCE($5, image_url), 
           is_available = COALESCE($6, is_available),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND tenant_id = $8 RETURNING *`,
      [category_id, name, description, price, image_url, is_available, id, req.tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error updating menu item:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteMenuItem = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('DELETE FROM menu_items WHERE id = $1 AND tenant_id = $2 RETURNING id', [id, req.tenant_id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Menu item not found' });
    }
    
    res.json({ message: 'Menu item deleted successfully' });
  } catch (err) {
    console.error('Error deleting menu item:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getCategories,
  createCategory,
  getMenuItems,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem
};
