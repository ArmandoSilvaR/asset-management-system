import * as statsService from '../services/stats.service.js';

export function getStatsController(_req, res) {
  const stats = statsService.getDashboardStats();
  res.json({ data: stats });
}
