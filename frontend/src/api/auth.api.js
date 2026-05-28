import { api } from './client.js';

export async function login(email, password) {
  const res = await api.post('/auth/login', { email, password });
  return res.data.data;
}

export async function me() {
  const res = await api.get('/auth/me');
  return res.data.data;
}

