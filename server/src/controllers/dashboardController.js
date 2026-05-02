const db = require('../config/db');

const getStats = async (req, res) => {
  try {
    const tenantId = req.tenant_id;

    // 1. Today's Revenue & Total Orders
    const todayResult = await db.query(
      `SELECT 
        COALESCE(SUM(total_amount), 0) as revenue,
        COUNT(*) as total_orders
       FROM orders 
       WHERE tenant_id = $1 AND created_at >= CURRENT_DATE`,
      [tenantId]
    );

    // 2. Active Tables (occupied)
    const tablesResult = await db.query(
      `SELECT COUNT(*) as active_tables FROM tables WHERE tenant_id = $1 AND status = 'occupied'`,
      [tenantId]
    );

    // 3. Low Stock Items
    const inventoryResult = await db.query(
      `SELECT COUNT(*) as low_stock_count FROM inventory_items 
       WHERE tenant_id = $1 AND current_stock <= low_stock_threshold`,
      [tenantId]
    );

    // 4. Recent Orders (last 5)
    const recentOrders = await db.query(
      `SELECT id, order_type, status, total_amount, created_at
       FROM orders 
       WHERE tenant_id = $1 
       ORDER BY created_at DESC 
       LIMIT 5`,
      [tenantId]
    );

    // 5. Popular Items (All time)
    const popularItems = await db.query(
      `SELECT m.name, SUM(oi.quantity) as total_sold
       FROM order_items oi
       JOIN menu_items m ON oi.menu_item_id = m.id
       JOIN orders o ON oi.order_id = o.id
       WHERE o.tenant_id = $1
       GROUP BY m.name
       ORDER BY total_sold DESC
       LIMIT 5`,
      [tenantId]
    );

    res.json({
      revenue: parseFloat(todayResult.rows[0].revenue),
      totalOrders: parseInt(todayResult.rows[0].total_orders),
      activeTables: parseInt(tablesResult.rows[0].active_tables),
      lowStockCount: parseInt(inventoryResult.rows[0].low_stock_count),
      recentOrders: recentOrders.rows,
      popularItems: popularItems.rows
    });

  } catch (err) {
    console.error('Dashboard Stats Error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getStats };
