import type { Config } from 'jest';

/**
 * Jest configuration for backend tests.
 * Uses ts-jest to run TypeScript tests directly without pre-compilation.
 */
const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  clearMocks: true,
};

export default config;
