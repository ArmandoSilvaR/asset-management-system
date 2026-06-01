import * as maintenanceService from '../services/maintenance.service.js';
import { createLog } from '../services/log.service.js';

export async function listMaintenancesController(_req, res) {
  const data = await maintenanceService.listMaintenances();
  res.json({ data });
}

export async function getMaintenanceController(req, res) {
  const item = await maintenanceService.getMaintenanceById(req.params.id);
  if (!item) {
    const err = new Error('Maintenance record not found');
    err.statusCode = 404;
    throw err;
  }
  res.json({ data: item });
}

export async function createMaintenanceController(req, res) {
  const { maintenance, asset } = await maintenanceService.createMaintenance(req.body);
  
  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'maintenance.created',
    metadata: {
      maintenanceId: maintenance.id,
      assetId: maintenance.assetId,
      assetName: asset.name,
      scheduledDate: maintenance.scheduledDate,
      type: maintenance.type,
    },
  });

  res.status(201).json({ data: maintenance });
}

export async function updateMaintenanceController(req, res) {
  const result = await maintenanceService.updateMaintenance(req.params.id, req.body);
  if (!result) {
    const err = new Error('Maintenance record not found');
    err.statusCode = 404;
    throw err;
  }

  const { maintenance, assetUpdated, assetBeforeStatus, assetAfterStatus } = result;

  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'maintenance.updated',
    metadata: {
      maintenanceId: maintenance.id,
      assetId: maintenance.assetId,
      status: maintenance.status,
      cost: maintenance.cost,
    },
  });

  if (assetUpdated) {
    await createLog({
      actorUserId: req.user?.id ?? null,
      action: 'asset.updated',
      metadata: {
        assetId: assetUpdated.id,
        serialNumber: assetUpdated.serialNumber,
        changed: {
          status: { from: assetBeforeStatus, to: assetAfterStatus },
        },
      },
    });
  }

  res.json({ data: maintenance });
}

export async function deleteMaintenanceController(req, res) {
  const item = await maintenanceService.getMaintenanceById(req.params.id);
  if (!item) {
    const err = new Error('Maintenance record not found');
    err.statusCode = 404;
    throw err;
  }

  await maintenanceService.deleteMaintenance(req.params.id);

  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'maintenance.deleted',
    metadata: {
      maintenanceId: req.params.id,
      assetId: item.assetId,
    },
  });

  res.status(204).send();
}
