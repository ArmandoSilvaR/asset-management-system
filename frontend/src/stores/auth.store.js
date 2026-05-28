import { defineStore } from 'pinia';
import * as authApi from '../api/auth.api.js';

const STORAGE_KEY = 'ams.auth.token';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem(STORAGE_KEY) ?? '',
    user: null,
    loading: false,
    error: '',
  }),
  getters: {
    isAuthenticated: (s) => Boolean(s.token),
  },
  actions: {
    async login(email, password) {
      this.loading = true;
      this.error = '';
      try {
        const { token, user } = await authApi.login(email, password);
        this.token = token;
        this.user = user;
        localStorage.setItem(STORAGE_KEY, token);
        return user;
      } catch (err) {
        this.error = err?.response?.data?.message ?? 'Login failed';
        this.token = '';
        this.user = null;
        localStorage.removeItem(STORAGE_KEY);
        throw err;
      } finally {
        this.loading = false;
      }
    },
    async hydrateUser() {
      if (!this.token) return null;
      try {
        this.user = await authApi.me();
        return this.user;
      } catch {
        this.token = '';
        this.user = null;
        localStorage.removeItem(STORAGE_KEY);
        return null;
      }
    },
    logout() {
      this.token = '';
      this.user = null;
      this.error = '';
      localStorage.removeItem(STORAGE_KEY);
    },
  },
});

