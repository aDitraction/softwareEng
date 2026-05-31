/**
 * User Presence Component
 *
 * Shows a panel of currently online users in the board room.
 * Each user is displayed with a colored dot and their username.
 */

import type { RoomUser } from '../types';

interface UserPresenceProps {
  users: RoomUser[];
  currentUserId: string;
}

/** Cursor colors matching useCursors.ts palette */
const COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
  '#BB8FCE', '#85C1E9', '#F0B27A', '#82E0AA',
];

function getUserColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = ((hash << 5) - hash) + userId.charCodeAt(i);
    hash = hash & hash;
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

export default function UserPresence({ users, currentUserId }: UserPresenceProps) {
  return (
    <div className="user-presence" id="user-presence">
      <div className="presence-header">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
        <span>{users.length} online</span>
      </div>
      <div className="presence-list">
        {users.map((user) => (
          <div key={user.socketId} className="presence-user">
            <span
              className="presence-dot"
              style={{ backgroundColor: getUserColor(user.userId) }}
            />
            <span className="presence-name">
              {user.username}
              {user.userId === currentUserId && ' (you)'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
