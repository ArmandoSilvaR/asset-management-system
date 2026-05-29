import { api } from './client.js';

export async function listAssets() {
  const res = await api.get('/assets');
  return res.data.data;
}

export async function getAsset(id) {
  const res = await api.get(`/assets/${id}`);
  return res.data.data;
}

export async function createAsset(payload) {
  const res = await api.post('/assets', payload);
  return res.data.data;
}

export async function updateAsset(id, payload) {
  const res = await api.put(`/assets/${id}`, payload);
  return res.data.data;
}

export async function deleteAsset(id) {
  await api.delete(`/assets/${id}`);
}

export async function assignAsset(id, payload) {
  const res = await api.post(`/assets/${id}/assign`, payload);
  return res.data.data;
}

export async function getAssetHistory(id) {
  const res = await api.get(`/assets/${id}/history`);
  return res.data.data;
}

