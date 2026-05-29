import { api } from './client.js';

export async function getDashboardStats() {
  const res = await api.get('/stats');
  return res.data.data;
}
