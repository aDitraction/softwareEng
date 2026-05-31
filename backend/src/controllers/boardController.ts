/**
 * Board Controller
 *
 * Handles CRUD operations for whiteboards. Each board belongs to a user
 * (the owner). Only the owner can update or delete their boards.
 */

import { Request, Response } from 'express';
import { validationResult } from 'express-validator';
import pool from '../database/pool';

/**
 * GET /api/boards
 * List all boards owned by the authenticated user.
 */
export async function listBoards(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;

    const result = await pool.query(
      `SELECT id, name, owner_id, created_at, updated_at
       FROM boards
       WHERE owner_id = $1
       ORDER BY updated_at DESC`,
      [userId]
    );

    res.status(200).json({ boards: result.rows });
  } catch (error) {
    console.error('List boards error:', error);
    res.status(500).json({ error: 'Failed to fetch boards.' });
  }
}

/**
 * POST /api/boards
 * Create a new board for the authenticated user.
 */
export async function createBoard(req: Request, res: Response): Promise<void> {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const userId = req.user!.userId;
    const { name } = req.body;

    const result = await pool.query(
      `INSERT INTO boards (name, owner_id)
       VALUES ($1, $2)
       RETURNING id, name, owner_id, created_at, updated_at`,
      [name, userId]
    );

    res.status(201).json({ board: result.rows[0] });
  } catch (error) {
    console.error('Create board error:', error);
    res.status(500).json({ error: 'Failed to create board.' });
  }
}

/**
 * GET /api/boards/:id
 * Get a single board by ID. Any authenticated user can access it.
 */
export async function getBoard(req: Request, res: Response): Promise<void> {
  try {
    const boardId = req.params.id;

    const result = await pool.query(
      `SELECT id, name, owner_id, created_at, updated_at
       FROM boards
       WHERE id = $1`,
      [boardId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Board not found.' });
      return;
    }

    res.status(200).json({ board: result.rows[0] });
  } catch (error) {
    console.error('Get board error:', error);
    res.status(500).json({ error: 'Failed to fetch board.' });
  }
}

/**
 * PUT /api/boards/:id
 * Update a board's name. Only the owner can update.
 */
export async function updateBoard(req: Request, res: Response): Promise<void> {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const userId = req.user!.userId;
    const boardId = req.params.id;
    const { name } = req.body;

    const result = await pool.query(
      `UPDATE boards
       SET name = $1, updated_at = NOW()
       WHERE id = $2 AND owner_id = $3
       RETURNING id, name, owner_id, created_at, updated_at`,
      [name, boardId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Board not found.' });
      return;
    }

    res.status(200).json({ board: result.rows[0] });
  } catch (error) {
    console.error('Update board error:', error);
    res.status(500).json({ error: 'Failed to update board.' });
  }
}

/**
 * DELETE /api/boards/:id
 * Delete a board and all its elements. Only the owner can delete.
 */
export async function deleteBoard(req: Request, res: Response): Promise<void> {
  try {
    const userId = req.user!.userId;
    const boardId = req.params.id;

    const result = await pool.query(
      'DELETE FROM boards WHERE id = $1 AND owner_id = $2 RETURNING id',
      [boardId, userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'Board not found.' });
      return;
    }

    res.status(200).json({ message: 'Board deleted successfully.' });
  } catch (error) {
    console.error('Delete board error:', error);
    res.status(500).json({ error: 'Failed to delete board.' });
  }
}
