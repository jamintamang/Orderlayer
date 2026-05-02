const { Pool } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

const seedDatabase = async () => {
  try {
    console.log('Starting seed process...');
    
    // Create Tenant
    const tenantRes = await pool.query(
      `INSERT INTO tenants (name, slug) VALUES ($1, $2) RETURNING id`,
      ['Demo Restaurant', 'demo-restaurant']
    );
    const tenantId = tenantRes.rows[0].id;
    console.log(`Created Tenant ID: ${tenantId}`);

    // Create Owner
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);
    
    const userRes = await pool.query(
      `INSERT INTO users (tenant_id, first_name, last_name, email, password_hash, role) 
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [tenantId, 'John', 'Doe', 'john@demo.com', hashedPassword, 'owner']
    );
    console.log(`Created Owner User ID: ${userRes.rows[0].id}`);

    // Create Waiter
    await pool.query(
      `INSERT INTO users (tenant_id, first_name, last_name, email, password_hash, role) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [tenantId, 'Jane', 'Smith', 'waiter@demo.com', hashedPassword, 'waiter']
    );
    
    // Create Kitchen
    await pool.query(
      `INSERT INTO users (tenant_id, first_name, last_name, email, password_hash, role) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [tenantId, 'Chef', 'Gordon', 'kitchen@demo.com', hashedPassword, 'kitchen']
    );

    // Create Categories
    const catRes = await pool.query(
      `INSERT INTO menu_categories (tenant_id, name, description) VALUES 
       ($1, 'Mains', 'Main courses'),
       ($1, 'Drinks', 'Beverages')
       RETURNING id, name`,
      [tenantId]
    );
    
    const mainsId = catRes.rows.find(c => c.name === 'Mains').id;
    const drinksId = catRes.rows.find(c => c.name === 'Drinks').id;

    // Create Menu Items
    await pool.query(
      `INSERT INTO menu_items (tenant_id, category_id, name, description, price, is_available) VALUES 
       ($1, $2, 'Classic Burger', 'Beef patty with cheese', 12.99, true),
       ($1, $2, 'Margherita Pizza', 'Tomato and mozzarella', 14.50, true),
       ($1, $3, 'Cola', 'Cold soda', 2.99, true),
       ($1, $3, 'Craft Beer', 'Local IPA', 6.50, true)`,
      [tenantId, mainsId, drinksId] // Actually we need to do this carefully
    ); // Oh wait, I can't pass array of mixed params like this easily in pg. I'll do it one by one.

    console.log('Seed process completed successfully!');
  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await pool.end();
  }
};

// Quick fix for the menu items query
const seedDatabaseFixed = async () => {
    try {
      // Clear tables
      await pool.query('TRUNCATE users, tenants, categories, menu_items, orders, order_items CASCADE');
  
      const tenantRes = await pool.query(
        `INSERT INTO tenants (name, slug) VALUES ($1, $2) RETURNING id`,
        ['Demo Restaurant', 'demo-restaurant']
      );
      const tenantId = tenantRes.rows[0].id;
  
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('password123', salt);
      
      await pool.query(
        `INSERT INTO users (tenant_id, first_name, last_name, email, password_hash, role) VALUES ($1, $2, $3, $4, $5, $6)`,
        [tenantId, 'John', 'Doe', 'john@demo.com', hashedPassword, 'owner']
      );
      
      const catMainsRes = await pool.query(
        `INSERT INTO categories (tenant_id, name, description) VALUES ($1, 'Mains', 'Main courses') RETURNING id`,
        [tenantId]
      );
      const mainsId = catMainsRes.rows[0].id;
      
      const catDrinksRes = await pool.query(
        `INSERT INTO categories (tenant_id, name, description) VALUES ($1, 'Drinks', 'Beverages') RETURNING id`,
        [tenantId]
      );
      const drinksId = catDrinksRes.rows[0].id;
  
      await pool.query(
        `INSERT INTO menu_items (tenant_id, category_id, name, description, price, is_available) VALUES ($1, $2, 'Classic Burger', 'Beef patty with cheese', 12.99, true)`,
        [tenantId, mainsId]
      );
      await pool.query(
        `INSERT INTO menu_items (tenant_id, category_id, name, description, price, is_available) VALUES ($1, $2, 'Margherita Pizza', 'Tomato and mozzarella', 14.50, true)`,
        [tenantId, mainsId]
      );
      await pool.query(
        `INSERT INTO menu_items (tenant_id, category_id, name, description, price, is_available) VALUES ($1, $2, 'Cola', 'Cold soda', 2.99, true)`,
        [tenantId, drinksId]
      );
      
      console.log('Database seeded with John Doe (john@demo.com) and test menu items!');
    } catch (err) {
      console.error(err);
    } finally {
      await pool.end();
    }
  };
  
seedDatabaseFixed();
