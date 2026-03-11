const { Client } = require('pg');
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const setupDatabase = async () => {
  // First, connect to the default 'postgres' database to create our new db
  const client = new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
  });

  try {
    await client.connect();
    console.log('Connected to default postgres database.');
    
    // Check if expense_tracker exists
    const dbCheck = await client.query("SELECT datname FROM pg_catalog.pg_database WHERE datname = 'expense_tracker'");
    if (dbCheck.rows.length === 0) {
      console.log('Creating expense_tracker database...');
      await client.query('CREATE DATABASE expense_tracker');
      console.log('Database created successfully.');
    } else {
      console.log('Database expense_tracker already exists.');
    }
  } catch (error) {
    console.error('Error connecting to postgres or creating DB. Ensure your PostgreSQL server is running and the password in .env is correct.', error);
    process.exit(1);
  } finally {
    await client.end();
  }

  // Now, connect to the actual expense_tracker database and run the schema
  const appClient = new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'expense_tracker',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
  });

  try {
    await appClient.connect();
    console.log('Connected to expense_tracker database.');

    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');

    console.log('Applying schema...');
    await appClient.query(schemaSql);
    console.log('Schema applied successfully! Your database is fully set up.');
  } catch (error) {
    console.error('Error applying schema:', error);
  } finally {
    await appClient.end();
  }
};

setupDatabase();
