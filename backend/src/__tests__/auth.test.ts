/**
 * Authentication Tests
 *
 * Tests for the JWT utility functions and auth controller logic.
 * These are unit tests that don't require a running database.
 */

import { generateToken, verifyToken } from '../utils/jwt';

describe('JWT Utilities', () => {
  const testUserId = '123e4567-e89b-12d3-a456-426614174000';
  const testEmail = 'test@example.com';

  test('should generate a valid JWT token', () => {
    const token = generateToken(testUserId, testEmail);

    // Token should be a non-empty string with 3 parts (header.payload.signature)
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);
  });

  test('should verify a valid token and return the payload', () => {
    const token = generateToken(testUserId, testEmail);
    const payload = verifyToken(token);

    expect(payload.userId).toBe(testUserId);
    expect(payload.email).toBe(testEmail);
  });

  test('should throw an error for an invalid token', () => {
    expect(() => {
      verifyToken('invalid.token.string');
    }).toThrow();
  });

  test('should throw an error for a tampered token', () => {
    const token = generateToken(testUserId, testEmail);
    // Tamper with the token by changing a character
    const tamperedToken = token.slice(0, -1) + (token.slice(-1) === 'a' ? 'b' : 'a');

    expect(() => {
      verifyToken(tamperedToken);
    }).toThrow();
  });
});

describe('Auth Controller', () => {
  // Note: Full integration tests would require a test database.
  // These tests verify the controller module can be imported.

  test('should export register and login functions', () => {
    const authController = require('../controllers/authController');
    expect(typeof authController.register).toBe('function');
    expect(typeof authController.login).toBe('function');
  });
});
