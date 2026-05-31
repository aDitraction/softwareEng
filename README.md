# Real-Time Collaborative Whiteboard

A production-ready Minimum Viable Product (MVP) of a real-time collaborative whiteboard similar to Excalidraw, FigJam, or Miro.

## Features

- **User Authentication**: Secure JWT-based registration and login
- **Board Management**: Create, rename, delete, and view a list of whiteboards
- **Real-Time Collaboration**: Multiple users can draw on the same board instantly using Socket.IO
- **Canvas Tools**: Pencil, Eraser, color picker, and dynamic brush size
- **History**: Local undo and redo functionality
- **Persistence**: Auto-saving of strokes to a PostgreSQL database, restored upon reconnection
- **User Presence**: Live tracking of remote users' cursors and a list of active participants
- **Modern UI**: Polished, responsive design powered by Tailwind CSS

## Architecture

- **Frontend**: React.js, TypeScript, Vite, Tailwind CSS v4, Socket.IO Client
- **Backend**: Node.js, Express.js, TypeScript, Socket.IO
- **Database**: PostgreSQL
- **Deployment**: Docker, Docker Compose

## Quick Start (Docker)

The easiest way to run the entire application stack is via Docker Compose.

1. Ensure you have Docker and Docker Compose installed.
2. Run the following command from the project root:

```bash
docker-compose up --build
```

3. Open your browser and navigate to `http://localhost`.

## Development Setup

If you prefer to run the application locally without Docker for development:

### 1. Database
Ensure you have a local PostgreSQL instance running and create a database named `whiteboard`.

### 2. Backend
```bash
cd backend
npm install
# Create a .env file based on .env.example
cp ../.env.example .env
npm run dev
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

Navigate to `http://localhost:5173` to access the application.

## API Documentation

### Authentication
- `POST /api/auth/register` - Create a new account
- `POST /api/auth/login` - Authenticate and receive a JWT

### Boards
- `GET /api/boards` - List all boards for the authenticated user
- `POST /api/boards` - Create a new board
- `GET /api/boards/:id` - Get metadata for a specific board
- `PUT /api/boards/:id` - Rename a board
- `DELETE /api/boards/:id` - Delete a board
- `GET /api/boards/:id/elements` - Retrieve all drawing strokes for a board
