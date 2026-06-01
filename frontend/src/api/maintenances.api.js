import { api } from './client.js';

export async function listMaintenances() {
  const res = await api.get('/maintenances');
  return res.data.data;
}

export async function getMaintenance(id) {
  const res = await api.get(`/maintenances/${id}`);
  return res.data.data;
}

export async function createMaintenance(payload) {
  const res = await api.post('/maintenances', payload);
  return res.data.data;
}

export async function updateMaintenance(id, payload) {
  const res = await api.put(`/maintenances/${id}`, payload);
  return res.data.data;
}

export async function deleteMaintenance(id) {
  await api.delete(`/maintenances/${id}`);
}
