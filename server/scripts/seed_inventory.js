const { Pool } = require('pg');
require('dotenv').config();
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT
});

const TENANT_ID = 3; // John Doe's tenant

const items = [
  ['Ground Beef',       'kg',     15.5,  5],
  ['Burger Buns',       'pcs',    80,    20],
  ['Mozzarella Cheese', 'kg',     3.2,   4],   // LOW
  ['Pizza Dough',       'kg',     8,     5],
  ['Tomato Sauce',      'liters', 2.5,   3],   // LOW
  ['Cola Syrup',        'liters', 25,    5],
  ['Cooking Oil',       'liters', 6,     2],
  ['Salt',              'kg',     4,     1],
  ['Lettuce',           'kg',     1.5,   2],   // LOW
  ['Paper Napkins',     'boxes',  12,    3],
];

(async () => {
  try {
    await pool.query('DELETE FROM inventory_items WHERE tenant_id = $1', [TENANT_ID]);
    for (const [name, unit, stock, thresh] of items) {
      await pool.query(
        'INSERT INTO inventory_items (tenant_id, name, unit, current_stock, low_stock_threshold) VALUES ($1, $2, $3, $4, $5)',
        [TENANT_ID, name, unit, stock, thresh]
      );
    }
    console.log(`Seeded ${items.length} inventory items for tenant ${TENANT_ID}`);
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
})();
