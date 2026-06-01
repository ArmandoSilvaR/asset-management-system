import { api } from './client.js';

export async function getAssetsReport() {
  const res = await api.get('/reports/assets');
  return res.data.data;
}

export async function getMaintenancesReport() {
  const res = await api.get('/reports/maintenances');
  return res.data.data;
}

export async function getDepreciationReport() {
  const res = await api.get('/reports/depreciation');
  return res.data.data;
}
