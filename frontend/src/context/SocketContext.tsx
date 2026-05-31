/**
 * Socket Context
 *
 * Manages the Socket.IO connection for real-time collaboration.
 * Automatically connects when the user is authenticated and disconnects on logout.
 *
 * Usage:
 *   const { socket, isConnected } = useSocket();
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

// ── Context Type ──
interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

// ── Create Context ──
const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

// ── Provider Component ──
export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { token, user, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Only connect if we have a valid token
    if (!isAuthenticated || !token || !user) {
      return;
    }

    // Create the Socket.IO connection
    // In development, Vite's proxy handles routing to the backend
    const newSocket = io({
      auth: {
        token,
        username: user.username,
      },
      // Reconnection settings
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    // Track connection state
    newSocket.on('connect', () => {
      console.log('🔌 Socket connected');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('🔌 Socket disconnected');
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      console.error('🔌 Socket connection error:', error.message);
      setIsConnected(false);
    });

    setSocket(newSocket);

    // Cleanup: disconnect when the component unmounts or auth changes
    return () => {
      newSocket.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [isAuthenticated, token, user]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}

/**
 * Hook to access the Socket.IO connection.
 * Returns { socket, isConnected }.
 */
export function useSocketContext(): SocketContextType {
  return useContext(SocketContext);
}
