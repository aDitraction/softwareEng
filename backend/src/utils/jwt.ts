/**
 * JWT Utility Functions
 *
 * Provides functions to create and verify JSON Web Tokens.
 * JWTs are used to authenticate users — after logging in, the server sends
 * a token that the client includes with every request to prove identity.
 */

import jwt from 'jsonwebtoken';
import config from '../config';

/**
 * Payload stored inside the JWT token.
 * This data is readable by anyone with the token, so never put secrets here.
 */
export interface JwtPayload {
  userId: string;
  email: string;
}

/**
 * Generate a signed JWT token for a user.
 *
 * @param userId - The user's UUID from the database
 * @param email  - The user's email address
 * @returns A signed JWT string
 */
export function generateToken(userId: string, email: string): string {
  const payload: JwtPayload = { userId, email };

  return jwt.sign(payload, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn as any,
  });
}

/**
 * Verify and decode a JWT token.
 *
 * @param token - The JWT string to verify
 * @returns The decoded payload if the token is valid
 * @throws Error if the token is invalid or expired
 */
export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwtSecret) as JwtPayload;
}
