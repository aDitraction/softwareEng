/**
 * Application Configuration
 *
 * Loads environment variables from .env file and exports them as typed constants.
 * All configuration is centralized here so the rest of the app never reads
 * process.env directly — this makes it easy to change or mock values.
 */

import dotenv from 'dotenv';

// Load .env file into process.env (no-op if .env doesn't exist)
dotenv.config();

const config = {
  /** Server port — defaults to 3001 */
  port: parseInt(process.env.PORT || '3001', 10),

  /** PostgreSQL connection string */
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/whiteboard',

  /** Secret key used to sign JWT tokens */
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',

  /** How long JWT tokens remain valid */
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',

  /** Allowed CORS origins (comma-separated for multiple) */
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',

  /** Node environment */
  nodeEnv: process.env.NODE_ENV || 'development',
};

export default config;
