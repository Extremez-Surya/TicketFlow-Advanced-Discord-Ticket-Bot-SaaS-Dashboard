import { io } from 'socket.io-client';

let socket = null;

export function getSocket(guildId) {
  if (typeof window === 'undefined') return null;

  if (!socket) {
    socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000', {
      query: guildId ? { guildId } : {},
      transports: ['websocket', 'polling'],
    });
  } else if (guildId) {
    socket.emit('join_guild', guildId);
  }

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
