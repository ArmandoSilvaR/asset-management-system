import { api } from './client.js';

export async function listUsers() {
  const res = await api.get('/users');
  return res.data.data;
}

export async function createUser(payload) {
  const res = await api.post('/users', payload);
  return res.data.data;
}

export async function updateUser(id, payload) {
  const res = await api.put(`/users/${id}`, payload);
  return res.data.data;
}

