/**
 * Remote Cursors Component
 *
 * Renders colored cursor indicators for other users on the canvas.
 * Each cursor shows the user's name and a small arrow icon.
 * Positioned absolutely over the canvas.
 */

import type { RemoteCursor } from '../types';

interface RemoteCursorsProps {
  cursors: Map<string, RemoteCursor>;
}

export default function RemoteCursors({ cursors }: RemoteCursorsProps) {
  return (
    <div className="remote-cursors" id="remote-cursors">
      {Array.from(cursors.values()).map((cursor) => (
        <div
          key={cursor.userId}
          className="remote-cursor"
          style={{
            left: cursor.x,
            top: cursor.y,
            color: cursor.color,
          }}
        >
          {/* Cursor arrow SVG */}
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill={cursor.color}
            className="cursor-arrow"
          >
            <path d="M0 0 L16 6 L6 8 L4 16 Z" />
          </svg>
          {/* Username label */}
          <span
            className="cursor-label"
            style={{ backgroundColor: cursor.color }}
          >
            {cursor.username}
          </span>
        </div>
      ))}
    </div>
  );
}
