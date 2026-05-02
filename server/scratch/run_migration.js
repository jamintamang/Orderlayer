const db = require('../src/config/db');
const fs = require('fs');
const path = require('path');

async function migrate() {
  const migrationFile = process.argv[2] || 'migrations/01_initial_schema.sql';
  try {
    const sql = fs.readFileSync(path.join(__dirname, '..', migrationFile), 'utf8');
    await db.query(sql);
    console.log(`Migration ${migrationFile} applied successfully!`);
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    process.exit();
  }
}

migrate();
