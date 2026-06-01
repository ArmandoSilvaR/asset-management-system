import { api } from './client.js';

export async function listNotifications() {
  const res = await api.get('/notifications');
  return res.data.data;
}

export async function markAsRead(id) {
  const res = await api.put(`/notifications/${id}/read`);
  return res.data.data;
}

export async function markAllAsRead() {
  const res = await api.put('/notifications/read-all');
  return res.data.data;
}

export async function deleteNotification(id) {
  await api.delete(`/notifications/${id}`);
}
