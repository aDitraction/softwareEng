/**
 * Authentication Routes
 *
 * Defines the HTTP endpoints for user registration and login.
 * Each route includes input validation rules using express-validator.
 *
 * Routes:
 *   POST /api/auth/register - Create a new user account
 *   POST /api/auth/login    - Log in and receive a JWT token
 */

import { Router } from 'express';
import { body } from 'express-validator';
import { register, login } from '../controllers/authController';

const router = Router();

/**
 * POST /api/auth/register
 *
 * Required body fields:
 *   - username: 3-100 characters
 *   - email: valid email format
 *   - password: minimum 6 characters
 */
router.post(
  '/register',
  [
    body('username')
      .trim()
      .isLength({ min: 3, max: 100 })
      .withMessage('Username must be between 3 and 100 characters.'),
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long.'),
  ],
  register
);

/**
 * POST /api/auth/login
 *
 * Required body fields:
 *   - email: valid email format
 *   - password: non-empty
 */
router.post(
  '/login',
  [
    body('email')
      .isEmail()
      .normalizeEmail()
      .withMessage('Please provide a valid email address.'),
    body('password')
      .notEmpty()
      .withMessage('Password is required.'),
  ],
  login
);

export default router;
