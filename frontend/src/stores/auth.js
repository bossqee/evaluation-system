import { defineStore } from 'pinia';
import api from '../services/api';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem('pes_token') || null,
    user: (() => {
      try {
        const raw = localStorage.getItem('pes_user');
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    })(),
    loading: false,
  }),
  getters: {
    isAuthenticated: (state) => Boolean(state.token && state.user),
    role: (state) => state.user?.role || null,
    mustChangePassword: (state) => Boolean(state.user?.must_change_password),
  },
  actions: {
    setSession(token, user) {
      this.token = token;
      this.user = user;
      localStorage.setItem('pes_token', token);
      localStorage.setItem('pes_user', JSON.stringify(user));
    },
    updateUserLocal(user) {
      this.user = user;
      localStorage.setItem('pes_user', JSON.stringify(user));
    },
    async login(email, password) {
      this.loading = true;
      try {
        const { data } = await api.post('/api/auth/login', { email, password });
        this.setSession(data.accessToken, data.user);
        return data.user;
      } finally {
        this.loading = false;
      }
    },
    async register(payload) {
      this.loading = true;
      try {
        const { data } = await api.post('/api/auth/register', payload);
        this.setSession(data.accessToken, data.user);
        return data.user;
      } finally {
        this.loading = false;
      }
    },
    async fetchMe() {
      if (!this.token) return null;
      const { data } = await api.get('/api/auth/me');
      this.updateUserLocal(data.data);
      return data.data;
    },
    async updateProfile(payload) {
      const { data } = await api.put('/api/auth/profile', payload);
      this.updateUserLocal(data.data);
      return data.data;
    },
    async changePassword(current_password, new_password) {
      const { data } = await api.post('/api/auth/change-password', {
        current_password,
        new_password,
      });
      this.updateUserLocal(data.data);
      return data.data;
    },
    logout() {
      this.token = null;
      this.user = null;
      localStorage.removeItem('pes_token');
      localStorage.removeItem('pes_user');
    },
  },
});
