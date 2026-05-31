/**
 * Socket.IO Event Handler
 *
 * Manages real-time communication for the whiteboard. Each board acts as a
 * "room" in Socket.IO — users who join the same board receive each other's
 * drawing updates, cursor movements, and presence notifications.
 *
 * Architecture:
 *   Client connects → authenticates via JWT → joins a board room →
 *   sends/receives events in that room
 *
 * Events:
 *   join-board   — Join a board room and receive existing user list
 *   leave-board  — Leave a board room
 *   draw-start   — Start a new stroke (broadcast to room)
 *   draw-update  — Add points to current stroke (broadcast to room)
 *   draw-end     — Finish stroke (broadcast + persist to database)
 *   cursor-move  — Share cursor position (broadcast to room)
 *   clear-board  — Clear all strokes (broadcast + delete from database)
 *   disconnect   — Clean up when user disconnects
 */

import { Server, Socket } from 'socket.io';
import { verifyToken } from '../utils/jwt';
import pool from '../database/pool';

/**
 * Track which users are in which rooms.
 * Maps room name → Set of { socketId, userId, username }
 */
interface RoomUser {
  socketId: string;
  userId: string;
  username: string;
}

const roomUsers = new Map<string, Set<RoomUser>>();

/**
 * Helper: Get the room name for a board
 */
function getBoardRoom(boardId: string): string {
  return `board-${boardId}`;
}

/**
 * Helper: Get all users in a room as an array
 */
function getRoomUserList(room: string): RoomUser[] {
  const users = roomUsers.get(room);
  return users ? Array.from(users) : [];
}

/**
 * Helper: Add a user to a room
 */
function addUserToRoom(room: string, user: RoomUser): void {
  if (!roomUsers.has(room)) {
    roomUsers.set(room, new Set());
  }
  roomUsers.get(room)!.add(user);
}

/**
 * Helper: Remove a user from a room by socket ID
 */
function removeUserFromRoom(room: string, socketId: string): RoomUser | undefined {
  const users = roomUsers.get(room);
  if (!users) return undefined;

  let removedUser: RoomUser | undefined;
  for (const user of users) {
    if (user.socketId === socketId) {
      removedUser = user;
      users.delete(user);
      break;
    }
  }

  // Clean up empty rooms
  if (users.size === 0) {
    roomUsers.delete(room);
  }

  return removedUser;
}

/**
 * Helper: Remove a user from ALL rooms (used on disconnect)
 */
function removeUserFromAllRooms(socketId: string): Array<{ room: string; user: RoomUser }> {
  const removals: Array<{ room: string; user: RoomUser }> = [];

  for (const [room] of roomUsers) {
    const user = removeUserFromRoom(room, socketId);
    if (user) {
      removals.push({ room, user });
    }
  }

  return removals;
}

/**
 * Initialize Socket.IO event handling.
 * Call this once when the server starts.
 */
export function initializeSocketHandler(io: Server): void {
  // ── Authentication middleware ──
  // Runs before the "connection" event. Verifies the JWT token.
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth.token as string;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const payload = verifyToken(token);

      // Attach user data to the socket for later use
      (socket as any).user = payload;
      (socket as any).username = socket.handshake.auth.username || 'Anonymous';

      next();
    } catch (error) {
      next(new Error('Invalid or expired token'));
    }
  });

  // ── Connection handler ──
  io.on('connection', (socket: Socket) => {
    const user = (socket as any).user;
    const username = (socket as any).username;

    console.log(`🔌 User connected: ${username} (${user.userId})`);

    // ── JOIN BOARD ──
    socket.on('join-board', (boardId: string) => {
      const room = getBoardRoom(boardId);

      // Join the Socket.IO room
      socket.join(room);

      // Track the user in our room map
      const roomUser: RoomUser = {
        socketId: socket.id,
        userId: user.userId,
        username,
      };
      addUserToRoom(room, roomUser);

      // Notify others in the room that a new user joined
      socket.to(room).emit('user-joined', {
        userId: user.userId,
        username,
      });

      // Send the current user list to the joining user
      socket.emit('room-users', getRoomUserList(room));

      console.log(`📋 ${username} joined board ${boardId}`);
    });

    // ── LEAVE BOARD ──
    socket.on('leave-board', (boardId: string) => {
      const room = getBoardRoom(boardId);

      socket.leave(room);
      const removedUser = removeUserFromRoom(room, socket.id);

      if (removedUser) {
        // Notify others that the user left
        socket.to(room).emit('user-left', {
          userId: removedUser.userId,
          username: removedUser.username,
        });

        // Send updated user list
        socket.to(room).emit('room-users', getRoomUserList(room));
      }

      console.log(`👋 ${username} left board ${boardId}`);
    });

    // ── DRAW START ──
    // When a user begins a new stroke
    socket.on('draw-start', (data: { boardId: string; stroke: any }) => {
      const room = getBoardRoom(data.boardId);
      socket.to(room).emit('draw-start', {
        stroke: data.stroke,
        userId: user.userId,
      });
    });

    // ── DRAW UPDATE ──
    // When a user adds points to their current stroke
    socket.on('draw-update', (data: { boardId: string; stroke: any }) => {
      const room = getBoardRoom(data.boardId);
      socket.to(room).emit('draw-update', {
        stroke: data.stroke,
        userId: user.userId,
      });
    });

    // ── DRAW END ──
    // When a user finishes a stroke — broadcast AND persist to database
    socket.on('draw-end', async (data: { boardId: string; stroke: any }) => {
      const room = getBoardRoom(data.boardId);

      // Broadcast the completed stroke to other users
      socket.to(room).emit('draw-end', {
        stroke: data.stroke,
        userId: user.userId,
      });

      // Persist the stroke to the database
      try {
        await pool.query(
          `INSERT INTO board_elements (board_id, element_data)
           VALUES ($1, $2)`,
          [data.boardId, JSON.stringify(data.stroke)]
        );
      } catch (error) {
        console.error('Failed to save stroke:', error);
      }
    });

    // ── CURSOR MOVE ──
    // Share cursor position with other users in the room
    socket.on('cursor-move', (data: { boardId: string; x: number; y: number }) => {
      const room = getBoardRoom(data.boardId);
      socket.to(room).emit('cursor-move', {
        userId: user.userId,
        username,
        x: data.x,
        y: data.y,
      });
    });

    // ── CLEAR BOARD ──
    // Remove all strokes from the board
    socket.on('clear-board', async (boardId: string) => {
      const room = getBoardRoom(boardId);

      // Broadcast clear event to all other users
      socket.to(room).emit('clear-board');

      // Delete all elements from the database
      try {
        await pool.query(
          'DELETE FROM board_elements WHERE board_id = $1',
          [boardId]
        );
        console.log(`🗑️ Cleared all elements for board ${boardId}`);
      } catch (error) {
        console.error('Failed to clear board elements:', error);
      }
    });

    // ── DISCONNECT ──
    // Clean up when a user disconnects (closes tab, loses connection, etc.)
    socket.on('disconnect', () => {
      const removals = removeUserFromAllRooms(socket.id);

      // Notify each room the user was in
      for (const { room, user: removedUser } of removals) {
        io.to(room).emit('user-left', {
          userId: removedUser.userId,
          username: removedUser.username,
        });
        io.to(room).emit('room-users', getRoomUserList(room));
      }

      console.log(`🔌 User disconnected: ${username}`);
    });
  });
}
