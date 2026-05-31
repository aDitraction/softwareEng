/**
 * Dashboard Page
 *
 * The main hub after logging in. Shows:
 *   - User greeting and logout button
 *   - "Create Board" button
 *   - Grid of existing boards with open/rename/delete actions
 *
 * This serves as both the Dashboard and Board List page.
 */

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { fetchBoards, createBoard, updateBoard, deleteBoard } from '../services/api';
import type { Board } from '../types';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [boards, setBoards] = useState<Board[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal state for creating/renaming boards
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'rename'>('create');
  const [modalBoardId, setModalBoardId] = useState('');
  const [boardName, setBoardName] = useState('');

  /**
   * Load all boards from the API.
   */
  const loadBoards = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await fetchBoards();
      setBoards(data);
      setError('');
    } catch (err: any) {
      setError(err.message || 'Failed to load boards.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBoards();
  }, [loadBoards]);

  /**
   * Handle creating or renaming a board.
   */
  const handleSubmitModal = async () => {
    if (!boardName.trim()) return;

    try {
      if (modalMode === 'create') {
        await createBoard(boardName.trim());
      } else {
        await updateBoard(modalBoardId, boardName.trim());
      }

      setShowModal(false);
      setBoardName('');
      loadBoards();
    } catch (err: any) {
      setError(err.message || 'Operation failed.');
    }
  };

  /**
   * Handle deleting a board with confirmation.
   */
  const handleDelete = async (boardId: string, boardNameStr: string) => {
    if (!window.confirm(`Delete "${boardNameStr}"? This cannot be undone.`)) return;

    try {
      await deleteBoard(boardId);
      loadBoards();
    } catch (err: any) {
      setError(err.message || 'Failed to delete board.');
    }
  };

  /**
   * Open the rename modal for a specific board.
   */
  const openRenameModal = (board: Board) => {
    setModalMode('rename');
    setModalBoardId(board.id);
    setBoardName(board.name);
    setShowModal(true);
  };

  /**
   * Open the create modal.
   */
  const openCreateModal = () => {
    setModalMode('create');
    setBoardName('');
    setShowModal(true);
  };

  /**
   * Format a date string for display.
   */
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="dashboard-page">
      {/* ── Header ── */}
      <header className="dashboard-header" id="dashboard-header">
        <div className="header-left">
          <div className="header-logo">
            <svg width="32" height="32" viewBox="0 0 40 40" fill="none">
              <rect width="40" height="40" rx="10" fill="url(#logo-g-d)" />
              <path d="M12 20L18 14L24 20L30 14" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M12 26L18 20L24 26L30 20" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
              <defs>
                <linearGradient id="logo-g-d" x1="0" y1="0" x2="40" y2="40">
                  <stop stopColor="#7C3AED" />
                  <stop offset="1" stopColor="#2563EB" />
                </linearGradient>
              </defs>
            </svg>
            <span className="header-title">CoBoard</span>
          </div>
        </div>
        <div className="header-right">
          <span className="header-user">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            {user?.username}
          </span>
          <button onClick={logout} className="header-logout" id="logout-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            Logout
          </button>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="dashboard-main">
        <div className="dashboard-title-row">
          <h2>Your Whiteboards</h2>
          <button
            onClick={openCreateModal}
            className="create-board-btn"
            id="create-board-btn"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            New Board
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="dashboard-error">{error}</div>
        )}

        {/* Loading */}
        {isLoading && (
          <div className="dashboard-loading">
            <div className="loading-spinner" />
            <p>Loading your boards...</p>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && boards.length === 0 && (
          <div className="dashboard-empty">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.3">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M3 9h18" />
              <path d="M9 21V9" />
            </svg>
            <h3>No boards yet</h3>
            <p>Create your first whiteboard to start collaborating!</p>
            <button onClick={openCreateModal} className="create-board-btn">
              Create your first board
            </button>
          </div>
        )}

        {/* Board Grid */}
        {!isLoading && boards.length > 0 && (
          <div className="board-grid" id="board-grid">
            {boards.map((board) => (
              <div key={board.id} className="board-card" id={`board-${board.id}`}>
                <div
                  className="board-card-preview"
                  onClick={() => navigate(`/board/${board.id}`)}
                >
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity="0.3">
                    <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                  </svg>
                </div>
                <div className="board-card-info">
                  <h3 className="board-card-name">{board.name}</h3>
                  <p className="board-card-date">
                    Updated {formatDate(board.updated_at)}
                  </p>
                </div>
                <div className="board-card-actions">
                  <button
                    onClick={() => navigate(`/board/${board.id}`)}
                    className="card-action-btn open"
                    title="Open board"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                      <polyline points="15 3 21 3 21 9" />
                      <line x1="10" y1="14" x2="21" y2="3" />
                    </svg>
                  </button>
                  <button
                    onClick={() => openRenameModal(board)}
                    className="card-action-btn rename"
                    title="Rename board"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDelete(board.id, board.name)}
                    className="card-action-btn delete"
                    title="Delete board"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18" />
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ── Create/Rename Modal ── */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()} id="board-modal">
            <h3>{modalMode === 'create' ? 'Create New Board' : 'Rename Board'}</h3>
            <input
              type="text"
              value={boardName}
              onChange={(e) => setBoardName(e.target.value)}
              placeholder="Enter board name..."
              className="modal-input"
              id="board-name-input"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleSubmitModal()}
            />
            <div className="modal-actions">
              <button
                onClick={() => setShowModal(false)}
                className="modal-btn cancel"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmitModal}
                className="modal-btn confirm"
                id="board-submit-btn"
              >
                {modalMode === 'create' ? 'Create' : 'Rename'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
