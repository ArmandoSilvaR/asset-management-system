import { api } from './client.js';

export async function listLogs({ action, actorEmail, startDate, endDate, page, limit } = {}) {
  const res = await api.get('/logs', {
    params: {
      action,
      actorEmail,
      startDate,
      endDate,
      page,
      limit,
    },
  });
  return res.data;
}
