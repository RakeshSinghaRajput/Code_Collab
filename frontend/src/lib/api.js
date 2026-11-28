import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry && !original.url?.includes('/auth/')) {
      original._retry = true;
      try {
        const { data } = await axios.post(`${API_URL}/auth/refresh`, {}, { withCredentials: true });
        useAuthStore.getState().setAccessToken(data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        useAuthStore.getState().logout();
      }
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  register: (d) => api.post('/auth/register', d).then((r) => r.data),
  login: (d) => api.post('/auth/login', d).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  updateMe: (d) => api.patch('/auth/me', d).then((r) => r.data),
  listUsers: () => api.get('/auth/users').then((r) => r.data),
  updateUserRole: (id, role) => api.patch(`/auth/users/${id}/role`, { role }).then((r) => r.data),
};

export const snippetsApi = {
  list: (p) => api.get('/snippets', { params: p }).then((r) => r.data),
  get: (id) => api.get(`/snippets/${id}`).then((r) => r.data),
  create: (d) => api.post('/snippets', d).then((r) => r.data),
  update: (id, d) => api.patch(`/snippets/${id}`, d).then((r) => r.data),
  delete: (id) => api.delete(`/snippets/${id}`).then((r) => r.data),
  share: (id, d) => api.post(`/snippets/${id}/share`, d).then((r) => r.data),
  unshare: (id, uid) => api.delete(`/snippets/${id}/share/${uid}`).then((r) => r.data),
  getVersions: (id) => api.get(`/snippets/${id}/versions`).then((r) => r.data),
  compareVersions: (id, v1, v2) => api.get(`/snippets/${id}/versions/compare`, { params: { v1, v2 } }).then((r) => r.data),
  restoreVersion: (id, vid) => api.post(`/snippets/${id}/versions/${vid}/restore`).then((r) => r.data),
};

export const commentsApi = {
  list: (snippetId) => api.get(`/snippets/${snippetId}/comments`).then((r) => r.data),
  create: (snippetId, d) => api.post(`/snippets/${snippetId}/comments`, d).then((r) => r.data),
  edit: (commentId, content) => api.patch(`/snippets/comments/${commentId}`, { content }).then((r) => r.data),
  resolve: (commentId, isResolved) => api.patch(`/snippets/comments/${commentId}/resolve`, { isResolved }).then((r) => r.data),
  delete: (commentId) => api.delete(`/snippets/comments/${commentId}`).then((r) => r.data),
};

export const activitiesApi = {
  list: (p) => api.get('/activities', { params: p }).then((r) => r.data),
};

export const notificationsApi = {
  list: () => api.get('/notifications').then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
};
