import { create } from 'zustand';
import { io } from 'socket.io-client';
import { useAuthStore } from './useAuthStore';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:5000';

export const useSocketStore = create((set, get) => ({
  socket: null,
  isConnected: false,
  presence: [],
  cursors: {},

  connect: () => {
    if (get().socket?.connected) return;
    const token = useAuthStore.getState().accessToken;
    const socket = io(WS_URL, { auth: { token }, transports: ['websocket'] });

    socket.on('connect', () => set({ isConnected: true }));
    socket.on('disconnect', () => set({ isConnected: false, presence: [] }));
    socket.on('presence-update', (presence) => set({ presence }));
    socket.on('cursor-update', (data) =>
      set((s) => ({ cursors: { ...s.cursors, [data.userId]: data } }))
    );

    set({ socket });
  },

  disconnect: () => {
    get().socket?.disconnect();
    set({ socket: null, isConnected: false, presence: [] });
  },

  joinSnippet: (snippetId) => get().socket?.emit('join-snippet', { snippetId }),
  leaveSnippet: (snippetId) => get().socket?.emit('leave-snippet', { snippetId }),
  emitCodeChange: (snippetId, code) => get().socket?.emit('code-change', { snippetId, code }),
  emitCursorMove: (snippetId, position) => get().socket?.emit('cursor-move', { snippetId, position }),
  emitNewComment: (snippetId, comment) => get().socket?.emit('new-comment', { snippetId, comment }),
  emitResolveComment: (snippetId, commentId, isResolved) =>
    get().socket?.emit('resolve-comment', { snippetId, commentId, isResolved }),

  on: (event, cb) => {
    const s = get().socket;
    s?.on(event, cb);
    return () => s?.off(event, cb);
  },
}));
