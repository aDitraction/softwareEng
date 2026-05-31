/**
 * Database Initialization
 *
 * Reads the schema.sql file and executes it against the database.
 * This creates all the required tables if they don't already exist.
 * Called once when the server starts up.
 */

import fs from 'fs';
import path from 'path';
import pool from './pool';

export async function initializeDatabase(): Promise<void> {
  try {
    // Read the SQL schema file
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');

    // Execute the schema against the database
    await pool.query(schema);

    console.log('✅ Database schema initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize database:', error);
    throw error;
  }
}
