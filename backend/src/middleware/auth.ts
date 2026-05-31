/**
 * Authentication Middleware
 *
 * This middleware runs before protected route handlers. It checks for a
 * valid JWT token in the Authorization header and attaches the user's
 * information to the request object.
 *
 * How it works:
 * 1. Client sends: Authorization: Bearer <token>
 * 2. Middleware extracts the token
 * 3. Verifies the token signature and expiry
 * 4. Attaches { userId, email } to req.user
 * 5. Calls next() to continue to the route handler
 */

import { Request, Response, NextFunction } from 'express';
import { verifyToken, JwtPayload } from '../utils/jwt';

/**
 * Extend Express Request type to include our user property.
 * This lets TypeScript know that req.user exists on authenticated routes.
 */
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    // 1. Get the Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Access denied. No token provided.' });
      return;
    }

    // 2. Extract the token (remove "Bearer " prefix)
    const token = authHeader.split(' ')[1];

    // 3. Verify the token and get the payload
    const payload = verifyToken(token);

    // 4. Attach user info to the request
    req.user = payload;

    // 5. Continue to the next middleware/route handler
    next();
  } catch (error: any) {
    // Handle specific JWT errors with user-friendly messages
    if (error.name === 'TokenExpiredError') {
      res.status(401).json({ error: 'Token has expired. Please log in again.' });
      return;
    }
    if (error.name === 'JsonWebTokenError') {
      res.status(401).json({ error: 'Invalid token. Please log in again.' });
      return;
    }
    res.status(500).json({ error: 'Authentication failed.' });
  }
}
