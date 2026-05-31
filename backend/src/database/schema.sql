-- ============================================================================
-- Collaborative Whiteboard Database Schema
-- ============================================================================
-- This file creates all the tables needed for the whiteboard application.
-- It is safe to run multiple times (uses IF NOT EXISTS).
-- ============================================================================

-- Enable the uuid-ossp extension for generating UUIDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------------------------
-- Users Table
-- Stores registered user accounts with hashed passwords.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  username      VARCHAR(100)  NOT NULL,
  email         VARCHAR(255)  UNIQUE NOT NULL,
  password_hash TEXT          NOT NULL,
  created_at    TIMESTAMP     DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Boards Table
-- Each board is a whiteboard canvas owned by a user.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS boards (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name          VARCHAR(255)  NOT NULL,
  owner_id      UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at    TIMESTAMP     DEFAULT NOW(),
  updated_at    TIMESTAMP     DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Board Elements Table
-- Stores individual drawing strokes as JSONB data.
-- Each element belongs to a board and contains the full stroke object.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS board_elements (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  board_id      UUID          NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
  element_data  JSONB         NOT NULL,
  created_at    TIMESTAMP     DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_boards_owner    ON boards(owner_id);
CREATE INDEX IF NOT EXISTS idx_elements_board  ON board_elements(board_id);
