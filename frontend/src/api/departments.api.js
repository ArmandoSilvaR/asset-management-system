import { api } from './client.js';

export async function listDepartments() {
  const res = await api.get('/departments');
  return res.data.data;
}

export async function createDepartment(payload) {
  const res = await api.post('/departments', payload);
  return res.data.data;
}

export async function updateDepartment(id, payload) {
  const res = await api.put(`/departments/${id}`, payload);
  return res.data.data;
}

