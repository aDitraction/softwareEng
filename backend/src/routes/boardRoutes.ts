/**
 * Board Routes
 *
 * Defines HTTP endpoints for board CRUD and element retrieval.
 * All routes are protected by JWT authentication middleware.
 *
 * Routes:
 *   GET    /api/boards            - List all boards for the user
 *   POST   /api/boards            - Create a new board
 *   GET    /api/boards/:id        - Get a specific board
 *   PUT    /api/boards/:id        - Update a board's name
 *   DELETE /api/boards/:id        - Delete a board
 *   GET    /api/boards/:id/elements - Get all drawing elements for a board
 */

import { Router } from 'express';
import { body } from 'express-validator';
import { authMiddleware } from '../middleware/auth';
import {
  listBoards,
  createBoard,
  getBoard,
  updateBoard,
  deleteBoard,
} from '../controllers/boardController';
import { getElements } from '../controllers/elementController';

const router = Router();

// All board routes require authentication
router.use(authMiddleware);

// List all boards
router.get('/', listBoards);

// Create a new board
router.post(
  '/',
  [
    body('name')
      .trim()
      .isLength({ min: 1, max: 255 })
      .withMessage('Board name must be between 1 and 255 characters.'),
  ],
  createBoard
);

// Get a specific board
router.get('/:id', getBoard);

// Update a board's name
router.put(
  '/:id',
  [
    body('name')
      .trim()
      .isLength({ min: 1, max: 255 })
      .withMessage('Board name must be between 1 and 255 characters.'),
  ],
  updateBoard
);

// Delete a board
router.delete('/:id', deleteBoard);

// Get all elements for a board
router.get('/:id/elements', getElements);

export default router;
