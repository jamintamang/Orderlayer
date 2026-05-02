const db = require('../config/db');

const processPayment = async (req, res) => {
  const { order_id, payment_method, amount_paid, discount = 0, tax = 0 } = req.body;
  const tenant_id = req.tenant_id;

  if (!order_id || !payment_method || !amount_paid) {
    return res.status(400).json({ error: 'order_id, payment_method, and amount_paid are required' });
  }

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // 1. Get order details to verify
    const orderResult = await client.query(
      'SELECT * FROM orders WHERE id = $1 AND tenant_id = $2',
      [order_id, tenant_id]
    );

    if (orderResult.rows.length === 0) {
      throw new Error('Order not found');
    }

    const order = orderResult.rows[0];
    if (order.status === 'paid') {
      throw new Error('Order is already paid');
    }

    // 2. Create Transaction
    await client.query(
      `INSERT INTO transactions (tenant_id, order_id, amount, payment_method, status)
       VALUES ($1, $2, $3, $4, 'completed')`,
      [tenant_id, order_id, amount_paid, payment_method]
    );

    // 3. Update Order Status
    await client.query(
      `UPDATE orders 
       SET status = 'paid', total_amount = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`,
      [amount_paid, order_id]
    );

    // 4. Free up the table if it's dine-in
    if (order.table_id) {
      await client.query(
        'UPDATE tables SET status = $1 WHERE id = $2',
        ['available', order.table_id]
      );
    }

    await client.query('COMMIT');

    // Emit socket event
    req.io.to(`tenant_${tenant_id}`).emit('payment_processed', { order_id, payment_method });

    res.json({ message: 'Payment processed successfully', order_id });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Payment Error:', err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  } finally {
    client.release();
  }
};

const getTransactions = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT t.*, o.order_type, o.table_id, tables.table_number
       FROM transactions t
       LEFT JOIN orders o ON t.order_id = o.id
       LEFT JOIN tables ON o.table_id = tables.id
       WHERE t.tenant_id = $1
       ORDER BY t.created_at DESC`,
      [req.tenant_id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching transactions:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { processPayment, getTransactions };
