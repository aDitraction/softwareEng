/**
 * Database Connection Pool
 *
 * Creates a connection pool using the `pg` library. A pool keeps multiple
 * database connections open and reuses them, which is much faster than
 * opening a new connection for every query.
 *
 * Usage:
 *   import pool from './pool';
 *   const result = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
 */

import { Pool } from 'pg';
import config from '../config';

const pool = new Pool({
  connectionString: config.databaseUrl,
});

// Log when the pool connects (helpful for debugging)
pool.on('connect', () => {
  console.log('📦 Connected to PostgreSQL database');
});

// Log pool errors (e.g., connection lost)
pool.on('error', (err) => {
  console.error('❌ Unexpected database pool error:', err);
});

export default pool;
