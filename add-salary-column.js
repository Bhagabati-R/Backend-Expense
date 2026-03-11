const { Client } = require('pg');
require('dotenv').config();

const migrate = async () => {
  const client = new Client({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: 'expense_tracker',
    password: process.env.DB_PASSWORD || 'postgres',
    port: process.env.DB_PORT || 5432,
  });

  try {
    await client.connect();
    console.log('Connected to expense_tracker database.');

    console.log('Adding monthly_salary column to users table...');
    await client.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS monthly_salary DECIMAL(12, 2) DEFAULT 0.00');
    
    console.log('Migration completed successfully.');
  } catch (error) {
    console.error('Error during migration:', error);
  } finally {
    await client.end();
  }
};

migrate();
