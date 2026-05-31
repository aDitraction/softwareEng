/**
 * Authentication Controller
 *
 * Handles user registration and login. These are the "action" functions
 * that process incoming requests, interact with the database, and send
 * back responses.
 *
 * Flow:
 *   Request → Validation (in routes) → Controller → Database → Response
 */

import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import pool from '../database/pool';
import { generateToken } from '../utils/jwt';
import { validationResult } from 'express-validator';

/** Number of salt rounds for bcrypt hashing (higher = more secure but slower) */
const SALT_ROUNDS = 12;

/**
 * Register a new user account.
 *
 * Steps:
 * 1. Validate input (done by express-validator in the route)
 * 2. Check if email already exists
 * 3. Hash the password
 * 4. Insert the user into the database
 * 5. Generate a JWT token
 * 6. Return the token and user info
 */
export async function register(req: Request, res: Response): Promise<void> {
  try {
    // Check for validation errors from express-validator
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { username, email, password } = req.body;

    // Check if a user with this email already exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    // Hash the password using bcrypt
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    // Insert the new user into the database
    const result = await pool.query(
      `INSERT INTO users (username, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, username, email, created_at`,
      [username, email, passwordHash]
    );

    const user = result.rows[0];

    // Generate a JWT token for the new user
    const token = generateToken(user.id, user.email);

    // Send back the token and user info (never send the password hash!)
    res.status(201).json({
      message: 'Registration successful.',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed. Please try again.' });
  }
}

/**
 * Log in an existing user.
 *
 * Steps:
 * 1. Validate input
 * 2. Find the user by email
 * 3. Compare the provided password with the stored hash
 * 4. Generate a JWT token
 * 5. Return the token and user info
 */
export async function login(req: Request, res: Response): Promise<void> {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const { email, password } = req.body;

    // Look up the user by email
    const result = await pool.query(
      'SELECT id, username, email, password_hash, created_at FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = result.rows[0];

    // Compare the provided password with the stored hash
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    // Generate a JWT token
    const token = generateToken(user.id, user.email);

    res.status(200).json({
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        createdAt: user.created_at,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
}
