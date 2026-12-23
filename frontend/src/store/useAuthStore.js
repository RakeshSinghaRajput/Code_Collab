import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi } from '../lib/api';

function extractErrorMessage(err, fallback) {
  if (!err?.response) {
    return 'Cannot connect to the server. Make sure the backend is running on port 5000.';
  }
  const data = err.response.data;
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    return data.errors.map((e) => e.message).join(' ');
  }
  return data?.message || fallback;
}

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: false,

      setAccessToken: (accessToken) => set({ accessToken }),
      setUser: (user) => set({ user }),

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const data = await authApi.login({ email: email.trim(), password });
          set({ user: data.user, accessToken: data.accessToken, isAuthenticated: true, isLoading: false });
          return { success: true };
        } catch (err) {
          set({ isLoading: false });
          return { success: false, error: extractErrorMessage(err, 'Login failed') };
        }
      },

      register: async (payload) => {
        set({ isLoading: true });
        try {
          const cleaned = {
            ...payload,
            name: payload.name?.trim(),
            username: payload.username?.trim(),
            email: payload.email?.trim(),
          };
          const data = await authApi.register(cleaned);
          set({ user: data.user, accessToken: data.accessToken, isAuthenticated: true, isLoading: false });
          return { success: true };
        } catch (err) {
          set({ isLoading: false });
          return { success: false, error: extractErrorMessage(err, 'Registration failed') };
        }
      },

      logout: async () => {
        try { await authApi.logout(); } catch {}
        set({ user: null, accessToken: null, isAuthenticated: false, isLoading: false });
      },

      fetchMe: async () => {
        if (!get().accessToken) return;
        try {
          const user = await authApi.getMe();
          set({ user, isAuthenticated: true });
        } catch {
          set({ user: null, accessToken: null, isAuthenticated: false });
        }
      },
    }),
    {
      name: 'codecollab-auth',
      // Never persist transient isLoading state so buttons cannot get stuck disabled
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        isAuthenticated: state.isAuthenticated,
      }),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...(persistedState || {}),
        isLoading: false,
      }),
    }
  )
);
