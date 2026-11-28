import jwt from 'jsonwebtoken';
import { Snippet } from '../models/Snippet.js';
import { User } from '../models/User.js';
import { canViewSnippet, canEditSnippet } from '../utils/snippetAccess.js';

const COLORS = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#60a5fa', '#c084fc', '#f472b6'];

export function setupCollabSocket(io) {
  const rooms = new Map(); // snippetId -> Map<socketId, userInfo>

  io.use(async (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      socket.user = null;
      return next();
    }
    try {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      const user = await User.findById(decoded.sub).select('name username role avatarUrl');
      socket.user = user || null;
    } catch {
      socket.user = null;
    }
    next();
  });

  io.on('connection', (socket) => {
    let currentRoom = null;

    socket.on('join-snippet', async ({ snippetId }) => {
      try {
        const snippet = await Snippet.findById(snippetId);
        if (!snippet || !canViewSnippet(snippet, socket.user)) {
          return socket.emit('error-event', { message: 'Unauthorized to join this snippet session' });
        }

        currentRoom = `snippet:${snippetId}`;
        socket.join(currentRoom);

        if (!rooms.has(snippetId)) rooms.set(snippetId, new Map());
        const room = rooms.get(snippetId);

        const presence = {
          socketId: socket.id,
          userId: socket.user?._id?.toString() || `guest_${socket.id}`,
          name: socket.user?.name || 'Guest Viewer',
          color: COLORS[room.size % COLORS.length],
          canEdit: canEditSnippet(snippet, socket.user),
        };
        room.set(socket.id, presence);

        io.to(currentRoom).emit('presence-update', Array.from(room.values()));
      } catch (err) {
        socket.emit('error-event', { message: err.message });
      }
    });

    socket.on('leave-snippet', ({ snippetId }) => {
      const roomName = `snippet:${snippetId}`;
      socket.leave(roomName);
      const room = rooms.get(snippetId);
      if (room) {
        room.delete(socket.id);
        io.to(roomName).emit('presence-update', Array.from(room.values()));
      }
    });

    socket.on('code-change', async ({ snippetId, code }) => {
      const snippet = await Snippet.findById(snippetId);
      if (!snippet || !canEditSnippet(snippet, socket.user)) return;

      // Broadcast real-time update to peers
      socket.to(`snippet:${snippetId}`).emit('code-update', {
        code,
        fromUserId: socket.user?._id?.toString(),
      });

      // Persist latest buffer to MongoDB
      await Snippet.findByIdAndUpdate(snippetId, { code });
    });

    socket.on('cursor-move', ({ snippetId, position }) => {
      const room = rooms.get(snippetId);
      const user = room?.get(socket.id);
      if (!user) return;
      socket.to(`snippet:${snippetId}`).emit('cursor-update', {
        userId: user.userId,
        name: user.name,
        color: user.color,
        position,
      });
    });

    socket.on('new-comment', ({ snippetId, comment }) => {
      io.to(`snippet:${snippetId}`).emit('comment-added', comment);
    });

    socket.on('resolve-comment', ({ snippetId, commentId, isResolved }) => {
      io.to(`snippet:${snippetId}`).emit('comment-resolved', { commentId, isResolved });
    });

    socket.on('disconnect', () => {
      if (currentRoom) {
        const snippetId = currentRoom.replace('snippet:', '');
        const room = rooms.get(snippetId);
        if (room) {
          room.delete(socket.id);
          io.to(currentRoom).emit('presence-update', Array.from(room.values()));
        }
      }
    });
  });
}
