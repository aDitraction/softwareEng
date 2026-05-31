/**
 * Element Controller
 *
 * Handles fetching board elements (drawing strokes).
 * Elements are stored as JSONB in the database and returned as-is.
 */

import { Request, Response } from 'express';
import pool from '../database/pool';

/**
 * GET /api/boards/:id/elements
 * Get all drawing elements for a specific board.
 * Any authenticated user can access it.
 * Returns elements in chronological order so they can be redrawn correctly.
 */
export async function getElements(req: Request, res: Response): Promise<void> {
  try {
    const boardId = req.params.id;

    // First verify the board exists
    const boardCheck = await pool.query(
      'SELECT id FROM boards WHERE id = $1',
      [boardId]
    );

    if (boardCheck.rows.length === 0) {
      res.status(404).json({ error: 'Board not found.' });
      return;
    }

    // Fetch all elements for this board, ordered by creation time
    const result = await pool.query(
      `SELECT id, board_id, element_data, created_at
       FROM board_elements
       WHERE board_id = $1
       ORDER BY created_at ASC`,
      [boardId]
    );

    res.status(200).json({ elements: result.rows });
  } catch (error) {
    console.error('Get elements error:', error);
    res.status(500).json({ error: 'Failed to fetch board elements.' });
  }
}
