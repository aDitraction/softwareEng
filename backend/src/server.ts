/**
 * Server Entry Point
 *
 * This is the main file that starts the entire backend application.
 * It wires together:
 *   - Express (HTTP API server)
 *   - Socket.IO (WebSocket real-time server)
 *   - PostgreSQL (database)
 *   - Security middleware (helmet, cors, rate limiting)
 *
 * To start: npm run dev (development) or npm start (production)
 */

import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import config from './config';
import { initializeDatabase } from './database/init';
import { initializeSocketHandler } from './sockets/socketHandler';
import authRoutes from './routes/authRoutes';
import boardRoutes from './routes/boardRoutes';

// ── Create Express App ──
const app = express();

// ── Create HTTP Server ──
// Socket.IO needs a raw HTTP server (not just Express)
const httpServer = createServer(app);

// ── Create Socket.IO Server ──
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: config.corsOrigin,
    methods: ['GET', 'POST'],
  },
});

// ══════════════════════════════════════════════════════════════
// SECURITY MIDDLEWARE
// ══════════════════════════════════════════════════════════════

// Helmet: Sets various HTTP security headers
app.use(helmet());

// CORS: Allow requests from the frontend origin
app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  })
);

// Body parser: Parse JSON request bodies (limit size to prevent abuse)
app.use(express.json({ limit: '10mb' }));

// Rate limiting: Prevent brute-force attacks on auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // max 100 requests per window per IP
  message: { error: 'Too many requests. Please try again later.' },
});

// ══════════════════════════════════════════════════════════════
// API ROUTES
// ══════════════════════════════════════════════════════════════

// Health check endpoint (useful for Docker health checks)
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Authentication routes (with rate limiting)
app.use('/api/auth', authLimiter, authRoutes);

// Board routes (authentication is handled inside boardRoutes)
app.use('/api/boards', boardRoutes);

// ══════════════════════════════════════════════════════════════
// SOCKET.IO
// ══════════════════════════════════════════════════════════════

initializeSocketHandler(io);

// ══════════════════════════════════════════════════════════════
// START SERVER
// ══════════════════════════════════════════════════════════════

async function startServer(): Promise<void> {
  try {
    // Initialize the database (create tables if they don't exist)
    await initializeDatabase();

    // Start listening for connections
    httpServer.listen(config.port, () => {
      console.log(`
╔══════════════════════════════════════════════════╗
║   🎨 Collaborative Whiteboard Server             ║
║──────────────────────────────────────────────────║
║   🌐 HTTP:   http://localhost:${config.port}             ║
║   🔌 Socket: ws://localhost:${config.port}               ║
║   📊 Mode:   ${config.nodeEnv.padEnd(33)}║
╚══════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

// Export for testing
export { app, httpServer, io };
