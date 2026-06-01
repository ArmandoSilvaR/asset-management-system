import * as reportService from '../services/report.service.js';
import { createLog } from '../services/log.service.js';

export async function getAssetsReportController(req, res) {
  const data = await reportService.getAssetsReport();
  
  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'report.generated',
    metadata: { type: 'assets', count: data.length },
  });

  res.json({ data });
}

export async function getMaintenancesReportController(req, res) {
  const data = await reportService.getMaintenancesReport();

  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'report.generated',
    metadata: { type: 'maintenances', count: data.length },
  });

  res.json({ data });
}

export async function getDepreciationReportController(req, res) {
  const data = await reportService.getDepreciationReport();

  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'report.generated',
    metadata: { type: 'depreciation', count: data.length },
  });

  res.json({ data });
}
