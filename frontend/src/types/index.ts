/**
 * Shared TypeScript Types
 *
 * All the interfaces and types used across the frontend application.
 * Keeping them in one file makes it easy to import and ensures consistency.
 */

// ── Geometry ──

/** A single point on the canvas */
export interface Point {
  x: number;
  y: number;
}

// ── Drawing ──

/** The types of tools available for drawing */
export type ToolType = 'pencil' | 'eraser';

/**
 * A complete drawing stroke.
 * Each stroke is a series of points with styling information.
 */
export interface Stroke {
  id: string;
  type: ToolType;
  color: string;
  width: number;
  points: Point[];
  userId: string;
}

// ── User ──

/** User data returned from the API after login/register */
export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}

/** Auth state stored in context */
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
}

// ── Board ──

/** A whiteboard that users can draw on */
export interface Board {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
  updated_at: string;
}

/** A stored drawing element from the database */
export interface BoardElement {
  id: string;
  board_id: string;
  element_data: Stroke;
  created_at: string;
}

// ── Collaboration ──

/** A user currently connected to a board room */
export interface RoomUser {
  socketId: string;
  userId: string;
  username: string;
}

/** Remote cursor position for a connected user */
export interface RemoteCursor {
  userId: string;
  username: string;
  x: number;
  y: number;
  color: string;
}

// ── API ──

/** Standard error response from the API */
export interface ApiError {
  error?: string;
  errors?: Array<{ msg: string; path: string }>;
}

/** Login/Register request body */
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
}
