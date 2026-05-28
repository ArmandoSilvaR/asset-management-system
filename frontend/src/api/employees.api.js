import { api } from './client.js';

export async function listEmployees() {
  const res = await api.get('/employees');
  return res.data.data;
}

export async function getEmployee(id) {
  const res = await api.get(`/employees/${id}`);
  return res.data.data;
}

export async function createEmployee(payload) {
  const res = await api.post('/employees', payload);
  return res.data.data;
}

export async function updateEmployee(id, payload) {
  const res = await api.put(`/employees/${id}`, payload);
  return res.data.data;
}
