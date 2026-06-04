import { api } from './client.js';

export async function listTickets() {
  const res = await api.get('/tickets');
  return res.data.data;
}

export async function getTicket(id) {
  const res = await api.get(`/tickets/${id}`);
  return res.data.data;
}

export async function createTicket(payload) {
  const res = await api.post('/tickets', payload);
  return res.data.data;
}

export async function updateTicket(id, payload) {
  const res = await api.put(`/tickets/${id}`, payload);
  return res.data.data;
}
