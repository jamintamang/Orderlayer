const db = require('../config/db');

const getOrders = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT o.*, t.table_number, u.first_name as waiter_name
       FROM orders o
       LEFT JOIN tables t ON o.table_id = t.id
       LEFT JOIN users u ON o.user_id = u.id
       WHERE o.tenant_id = $1
       ORDER BY o.created_at DESC`,
      [req.tenant_id]
    );

    // Fetch items for each order
    const orderIds = result.rows.map(o => o.id);
    let items = [];
    if (orderIds.length > 0) {
      const itemsResult = await db.query(
        `SELECT oi.*, m.name as item_name 
         FROM order_items oi
         JOIN menu_items m ON oi.menu_item_id = m.id
         WHERE oi.order_id = ANY($1::int[])`,
        [orderIds]
      );
      items = itemsResult.rows;
    }

    const orders = result.rows.map(order => ({
      ...order,
      items: items.filter(item => item.order_id === order.id)
    }));

    res.json(orders);
  } catch (err) {
    console.error('Error fetching orders:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createOrder = async (req, res) => {
  const { table_id, order_type, items } = req.body;
  const user_id = req.user.id;

  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain items' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // Calculate total and prepare items
    let total_amount = 0;
    const orderItemsValues = [];

    for (const item of items) {
      const menuItemResult = await client.query('SELECT price FROM menu_items WHERE id = $1 AND tenant_id = $2', [item.menu_item_id, req.tenant_id]);
      if (menuItemResult.rows.length === 0) {
        throw new Error(`Menu item ${item.menu_item_id} not found`);
      }
      const price = menuItemResult.rows[0].price;
      const itemTotal = price * item.quantity;
      total_amount += itemTotal;
      
      orderItemsValues.push({
        menu_item_id: item.menu_item_id,
        quantity: item.quantity,
        price_at_time: price,
        notes: item.notes || ''
      });
    }

    // Create Order
    const orderResult = await client.query(
      'INSERT INTO orders (tenant_id, table_id, user_id, total_amount, order_type) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.tenant_id, table_id || null, user_id, total_amount, order_type || 'dine-in']
    );
    const newOrder = orderResult.rows[0];

    // Insert Order Items
    for (const item of orderItemsValues) {
      await client.query(
        'INSERT INTO order_items (order_id, menu_item_id, quantity, price_at_time, notes) VALUES ($1, $2, $3, $4, $5)',
        [newOrder.id, item.menu_item_id, item.quantity, item.price_at_time, item.notes]
      );
    }

    // Update Table status if it's a dine-in
    if (table_id) {
       await client.query('UPDATE tables SET status = $1 WHERE id = $2', ['occupied', table_id]);
    }

    await client.query('COMMIT');

    // Socket.io Real-time event to KDS and Managers
    req.io.to(`tenant_${req.tenant_id}`).emit('new_order', { order_id: newOrder.id, message: 'New order received' });

    res.status(201).json(newOrder);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Error creating order:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  } finally {
    client.release();
  }
};

const updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  try {
    const result = await db.query(
      'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND tenant_id = $3 RETURNING *',
      [status, id, req.tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Emit event for real-time updates
    req.io.to(`tenant_${req.tenant_id}`).emit('order_status_updated', { order_id: id, status });

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Error updating order status:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getOrders,
  createOrder,
  updateOrderStatus
};
