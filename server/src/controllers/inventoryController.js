const db = require('../config/db');

const getInventory = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT *, 
        CASE WHEN current_stock <= low_stock_threshold THEN true ELSE false END as is_low_stock
       FROM inventory_items 
       WHERE tenant_id = $1 
       ORDER BY name ASC`,
      [req.tenant_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching inventory:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createInventoryItem = async (req, res) => {
  const { name, unit, current_stock, low_stock_threshold } = req.body;
  if (!name || !unit) {
    return res.status(400).json({ error: 'name and unit are required' });
  }
  try {
    const result = await db.query(
      `INSERT INTO inventory_items (tenant_id, name, unit, current_stock, low_stock_threshold)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.tenant_id, name, unit, current_stock ?? 0, low_stock_threshold ?? 10]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Error creating inventory item:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateInventoryItem = async (req, res) => {
  const { id } = req.params;
  const { name, unit, current_stock, low_stock_threshold } = req.body;
  try {
    const result = await db.query(
      `UPDATE inventory_items 
       SET name = COALESCE($1, name),
           unit = COALESCE($2, unit),
           current_stock = COALESCE($3, current_stock),
           low_stock_threshold = COALESCE($4, low_stock_threshold),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5 AND tenant_id = $6 RETURNING *`,
      [name, unit, current_stock, low_stock_threshold, id, req.tenant_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Item not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error updating inventory item:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const adjustStock = async (req, res) => {
  const { id } = req.params;
  const { adjustment } = req.body; // positive = add, negative = remove
  if (adjustment === undefined) return res.status(400).json({ error: 'adjustment value is required' });
  try {
    const result = await db.query(
      `UPDATE inventory_items 
       SET current_stock = GREATEST(0, current_stock + $1),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND tenant_id = $3 RETURNING *`,
      [adjustment, id, req.tenant_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Item not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error adjusting stock:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteInventoryItem = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      'DELETE FROM inventory_items WHERE id = $1 AND tenant_id = $2 RETURNING id',
      [id, req.tenant_id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Item not found' });
    res.json({ message: 'Inventory item deleted' });
  } catch (err) {
    console.error('Error deleting inventory item:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getInventory, createInventoryItem, updateInventoryItem, adjustStock, deleteInventoryItem };
