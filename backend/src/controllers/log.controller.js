import * as logService from '../services/log.service.js';

export async function listLogsController(req, res) {
  const { action, actorEmail, startDate, endDate, page, limit } = req.query;
  
  const result = await logService.listLogs({
    action,
    actorEmail,
    startDate,
    endDate,
    page: page ? Number(page) : 1,
    limit: limit ? Number(limit) : 20,
  });

  res.json({
    data: result.logs,
    total: result.total,
    page: result.page,
    limit: result.limit,
  });
}
