const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const setupDatabase = async () => {
  const dbName = process.env.DB_NAME;
  
  // Connection config for default postgres DB
  const defaultDbConfig = {
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: 'postgres',
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
  };

  console.log(`Connecting to default DB to check for ${dbName}...`);
  const clientDefault = new Client(defaultDbConfig);

  try {
    await clientDefault.connect();
    console.log(`Checking if database "${dbName}" exists...`);
    const res = await clientDefault.query(`SELECT datname FROM pg_catalog.pg_database WHERE datname = '${dbName}'`);
    
    if (res.rowCount === 0) {
      console.log(`Database "${dbName}" does not exist. Creating...`);
      await clientDefault.query(`CREATE DATABASE "${dbName}"`);
      console.log(`Database "${dbName}" created successfully.`);
    } else {
      console.log(`Database "${dbName}" already exists.`);
    }
  } catch (err) {
    console.error('Error connecting or creating database:', err);
    process.exit(1);
  } finally {
    await clientDefault.end();
  }

  // Connection config for target DB
  const targetDbConfig = {
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: dbName,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
  };

  console.log(`Connecting to target DB: ${dbName}`);
  const clientTarget = new Client(targetDbConfig);

  try {
    await clientTarget.connect();
    console.log('Running migrations...');
    const schemaPath = path.join(__dirname, '..', 'migrations', '01_initial_schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    await clientTarget.query(schemaSql);
    console.log('Migrations applied successfully!');
  } catch (err) {
    console.error('Error applying migrations:', err);
    process.exit(1);
  } finally {
    await clientTarget.end();
  }
};

setupDatabase();
