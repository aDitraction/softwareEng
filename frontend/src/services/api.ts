/**
 * API Service
 *
 * Centralized HTTP client for communicating with the backend REST API.
 * All API calls go through the `apiFetch` helper which:
 *   1. Adds the JWT token to the Authorization header
 *   2. Sets Content-Type to JSON
 *   3. Handles error responses consistently
 */

import type {
  User,
  LoginCredentials,
  RegisterCredentials,
  Board,
  BoardElement,
} from '../types';

// ── Base URL ──
// In development, Vite proxies /api to the backend (configured in vite.config.ts)
// In production (Docker), nginx handles the proxying
const API_BASE = '/api';

/**
 * Get the stored JWT token from localStorage.
 */
function getToken(): string | null {
  return localStorage.getItem('token');
}

/**
 * Generic fetch wrapper that adds auth headers and handles errors.
 *
 * @param endpoint - API endpoint (e.g., '/auth/login')
 * @param options  - Fetch options (method, body, etc.)
 * @returns The parsed JSON response
 * @throws Error with the error message from the API
 */
async function apiFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  // Add Authorization header if we have a token
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  // Parse the response body
  const data = await response.json();

  // If the response is not OK, throw an error with the server's message
  if (!response.ok) {
    const errorMessage =
      data.error ||
      data.errors?.map((e: any) => e.msg).join(', ') ||
      'An unexpected error occurred.';
    throw new Error(errorMessage);
  }

  return data as T;
}

// ══════════════════════════════════════════════════════════════
// AUTH API
// ══════════════════════════════════════════════════════════════

interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

/**
 * Register a new user account.
 */
export async function registerUser(
  credentials: RegisterCredentials
): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

/**
 * Log in with existing credentials.
 */
export async function loginUser(
  credentials: LoginCredentials
): Promise<AuthResponse> {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

// ══════════════════════════════════════════════════════════════
// BOARDS API
// ══════════════════════════════════════════════════════════════

/**
 * Fetch all boards for the authenticated user.
 */
export async function fetchBoards(): Promise<Board[]> {
  const data = await apiFetch<{ boards: Board[] }>('/boards');
  return data.boards;
}

/**
 * Create a new board.
 */
export async function createBoard(name: string): Promise<Board> {
  const data = await apiFetch<{ board: Board }>('/boards', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
  return data.board;
}

/**
 * Get a single board by ID.
 */
export async function fetchBoard(id: string): Promise<Board> {
  const data = await apiFetch<{ board: Board }>(`/boards/${id}`);
  return data.board;
}

/**
 * Update a board's name.
 */
export async function updateBoard(
  id: string,
  name: string
): Promise<Board> {
  const data = await apiFetch<{ board: Board }>(`/boards/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name }),
  });
  return data.board;
}

/**
 * Delete a board.
 */
export async function deleteBoard(id: string): Promise<void> {
  await apiFetch(`/boards/${id}`, { method: 'DELETE' });
}

/**
 * Fetch all drawing elements for a board.
 */
export async function fetchElements(boardId: string): Promise<BoardElement[]> {
  const data = await apiFetch<{ elements: BoardElement[] }>(
    `/boards/${boardId}/elements`
  );
  return data.elements;
}
