/**
 * useCursors Hook
 *
 * Manages remote cursor tracking for collaborative editing.
 * Tracks other users' cursor positions and throttles outgoing cursor updates
 * to prevent flooding the network.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import type { Socket } from 'socket.io-client';
import type { RemoteCursor } from '../types';

/** Pre-defined colors for remote cursors (assigned round-robin by user ID) */
const CURSOR_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  '#BB8FCE', '#85C1E9', '#F0B27A', '#82E0AA',
];

/**
 * Get a consistent color for a user ID.
 * Uses a simple hash to always assign the same color to the same user.
 */
function getUserColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) - hash) + userId.charCodeAt(i);
    hash = hash & hash; // Convert to 32-bit integer
  }
  return CURSOR_COLORS[Math.abs(hash) % CURSOR_COLORS.length];
}

/** Throttle interval for outgoing cursor updates (in milliseconds) */
const THROTTLE_MS = 50;

export function useCursors(socket: Socket | null, boardId: string | null) {
  const [cursors, setCursors] = useState<Map<string, RemoteCursor>>(new Map());
  const lastEmitRef = useRef<number>(0);

  // Listen for incoming cursor-move events
  useEffect(() => {
    if (!socket) return;

    const handleCursorMove = (data: {
      userId: string;
      username: string;
      x: number;
      y: number;
    }) => {
      setCursors((prev) => {
        const next = new Map(prev);
        next.set(data.userId, {
          userId: data.userId,
          username: data.username,
          x: data.x,
          y: data.y,
          color: getUserColor(data.userId),
        });
        return next;
      });
    };

    // Remove cursors when users leave
    const handleUserLeft = (data: { userId: string }) => {
      setCursors((prev) => {
        const next = new Map(prev);
        next.delete(data.userId);
        return next;
      });
    };

    socket.on('cursor-move', handleCursorMove);
    socket.on('user-left', handleUserLeft);

    return () => {
      socket.off('cursor-move', handleCursorMove);
      socket.off('user-left', handleUserLeft);
    };
  }, [socket]);

  /**
   * Emit the local user's cursor position (throttled).
   * Call this on every mouse move over the canvas.
   */
  const emitCursorMove = useCallback(
    (x: number, y: number) => {
      if (!socket || !boardId) return;

      const now = Date.now();
      if (now - lastEmitRef.current < THROTTLE_MS) return;

      lastEmitRef.current = now;
      socket.emit('cursor-move', { boardId, x, y });
    },
    [socket, boardId]
  );

  return {
    cursors,
    emitCursorMove,
  };
}
