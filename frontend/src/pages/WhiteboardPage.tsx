/**
 * Whiteboard Page
 *
 * The core collaborative environment. Orchestrates:
 *   - Board data loading (fetch details + existing strokes)
 *   - Socket.IO connection and event emission/handling
 *   - The Canvas drawing engine
 *   - The Toolbar
 *   - Remote cursors and User presence panels
 */

import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocketContext } from '../context/SocketContext';
import { useCanvas } from '../hooks/useCanvas';
import { useCursors } from '../hooks/useCursors';
import { fetchBoard, fetchElements } from '../services/api';
import type { Board, Stroke, RoomUser } from '../types';

import Canvas from '../components/Canvas';
import Toolbar from '../components/Toolbar';
import RemoteCursors from '../components/RemoteCursors';
import UserPresence from '../components/UserPresence';

export default function WhiteboardPage() {
  const { id: boardId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, isConnected } = useSocketContext();

  const [board, setBoard] = useState<Board | null>(null);
  const [roomUsers, setRoomUsers] = useState<RoomUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // ── 1. Setup Canvas Engine ──
  const {
    canvasRef,
    tool,
    color,
    brushSize,
    canUndo,
    canRedo,
    setTool,
    setColor,
    setBrushSize,
    startStroke,
    updateStroke,
    endStroke,
    addRemoteStroke,
    drawRemoteStrokeUpdate,
    undo,
    redo,
    clearCanvas,
    loadStrokes,
    redrawCanvas,
  } = useCanvas({
    // When local user draws, broadcast via socket
    onStrokeStart: (stroke) => {
      if (socket && boardId) socket.emit('draw-start', { boardId, stroke });
    },
    onStrokeUpdate: (stroke) => {
      if (socket && boardId) socket.emit('draw-update', { boardId, stroke });
    },
    onStrokeEnd: (stroke) => {
      if (socket && boardId) socket.emit('draw-end', { boardId, stroke });
    },
  });

  // ── 2. Setup Remote Cursors ──
  const { cursors, emitCursorMove } = useCursors(socket, boardId || null);

  // ── 3. Load Board Data ──
  useEffect(() => {
    async function loadData() {
      if (!boardId) return;
      try {
        setIsLoading(true);
        // Load board metadata
        const boardData = await fetchBoard(boardId);
        setBoard(boardData);

        // Load existing strokes
        const elementsData = await fetchElements(boardId);
        // Elements are stored wrapped in a database object
        const strokes = elementsData.map(e => e.element_data);
        loadStrokes(strokes);
      } catch (err: any) {
        setError(err.message || 'Failed to load whiteboard.');
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [boardId, loadStrokes]);

  // ── 4. Setup Socket Listeners ──
  useEffect(() => {
    if (!socket || !boardId || !isConnected) return;

    // Join the room
    socket.emit('join-board', boardId);

    // Socket Event Handlers
    const handleRoomUsers = (users: RoomUser[]) => setRoomUsers(users);
    const handleDrawStart = (_data: { stroke: Stroke; userId: string }) => {
      // Could visually indicate user started drawing
    };
    const handleDrawUpdate = (data: { stroke: Stroke; userId: string }) => {
      drawRemoteStrokeUpdate(data.stroke);
    };
    const handleDrawEnd = (data: { stroke: Stroke; userId: string }) => {
      addRemoteStroke(data.stroke);
    };
    const handleClearBoard = () => {
      clearCanvas();
    };

    socket.on('room-users', handleRoomUsers);
    socket.on('draw-start', handleDrawStart);
    socket.on('draw-update', handleDrawUpdate);
    socket.on('draw-end', handleDrawEnd);
    socket.on('clear-board', handleClearBoard);

    // Cleanup when leaving page
    return () => {
      socket.emit('leave-board', boardId);
      socket.off('room-users', handleRoomUsers);
      socket.off('draw-start', handleDrawStart);
      socket.off('draw-update', handleDrawUpdate);
      socket.off('draw-end', handleDrawEnd);
      socket.off('clear-board', handleClearBoard);
    };
  }, [socket, boardId, isConnected, addRemoteStroke, drawRemoteStrokeUpdate, clearCanvas]);

  // ── 5. Canvas Event Handlers ──
  const handlePointerDown = useCallback((x: number, y: number) => {
    if (user) startStroke(x, y, user.id);
  }, [user, startStroke]);

  const handlePointerMove = useCallback((x: number, y: number) => {
    updateStroke(x, y);
  }, [updateStroke]);

  const handlePointerUp = useCallback(() => {
    endStroke();
  }, [endStroke]);

  const handleCursorMove = useCallback((x: number, y: number) => {
    emitCursorMove(x, y);
  }, [emitCursorMove]);

  const handleClearClick = useCallback(() => {
    if (window.confirm('Are you sure you want to clear the entire canvas for everyone?')) {
      clearCanvas();
      if (socket && boardId) {
        socket.emit('clear-board', boardId);
      }
    }
  }, [clearCanvas, socket, boardId]);

  // ── Render ──
  if (isLoading) {
    return (
      <div className="whiteboard-loading">
        <div className="loading-spinner" />
        <p>Loading canvas...</p>
      </div>
    );
  }

  if (error || !board) {
    return (
      <div className="whiteboard-error">
        <h2>Oops!</h2>
        <p>{error || 'Board not found'}</p>
        <button onClick={() => navigate('/dashboard')} className="btn-primary">
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="whiteboard-page">
      {/* ── Top Navigation Bar ── */}
      <header className="whiteboard-header" id="whiteboard-header">
        <div className="header-left">
          <button
            onClick={() => navigate('/dashboard')}
            className="back-btn"
            title="Back to Dashboard"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
          </button>
          <h1 className="board-title">{board.name}</h1>
        </div>
        
        <div className="header-right">
          <div className="connection-status">
            <span className={`status-indicator ${isConnected ? 'online' : 'offline'}`} />
            {isConnected ? 'Connected' : 'Connecting...'}
          </div>
        </div>
      </header>

      {/* ── Main Workspace ── */}
      <main className="whiteboard-workspace">
        <Toolbar
          tool={tool}
          color={color}
          brushSize={brushSize}
          canUndo={canUndo}
          canRedo={canRedo}
          onToolChange={setTool}
          onColorChange={setColor}
          onBrushSizeChange={setBrushSize}
          onUndo={undo}
          onRedo={redo}
          onClear={handleClearClick}
        />

        <div className="canvas-wrapper">
          <Canvas
            canvasRef={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onCursorMove={handleCursorMove}
            redrawCanvas={redrawCanvas}
          />
          <RemoteCursors cursors={cursors} />
        </div>

        {user && <UserPresence users={roomUsers} currentUserId={user.id} />}
      </main>
    </div>
  );
}
