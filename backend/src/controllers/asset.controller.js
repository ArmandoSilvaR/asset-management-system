import * as assetService from '../services/asset.service.js';
import { createLog } from '../services/log.service.js';
import { createNotification } from '../services/notification.service.js';

export async function listAssetsController(_req, res) {
  const assets = await assetService.listAssets();
  res.json({ data: assets });
}

export async function getAssetController(req, res) {
  const asset = await assetService.getAssetById(req.params.id);
  if (!asset) {
    const err = new Error('Asset not found');
    err.statusCode = 404;
    throw err;
  }
  res.json({ data: asset });
}

export async function createAssetController(req, res) {
  const asset = await assetService.createAsset(req.body);
  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'asset.created',
    metadata: { assetId: asset.id, serialNumber: asset.serialNumber },
  });
  res.status(201).json({ data: asset });
}

export async function updateAssetController(req, res) {
  const before = await assetService.getAssetById(req.params.id);
  const asset = await assetService.updateAsset(req.params.id, req.body);
  if (!asset) {
    const err = new Error('Asset not found');
    err.statusCode = 404;
    throw err;
  }
  
  // Real-time critical notification if retired
  if (before?.status !== 'retired' && asset.status === 'retired') {
    await createNotification({
      title: 'Activo Retirado ⚠️',
      message: `El activo "${asset.name}" (Serie: ${asset.serialNumber}) ha sido RETIRADO del inventario.`,
      type: 'critical',
      targetRole: 'admin',
      metadata: { assetId: asset.id }
    }).catch(err => console.error('Failed to create retired notification:', err));
  }

  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'asset.updated',
    metadata: {
      assetId: asset.id,
      serialNumber: asset.serialNumber,
      changed: {
        serialNumber: before?.serialNumber !== asset.serialNumber ? { from: before?.serialNumber ?? null, to: asset.serialNumber } : undefined,
        location: JSON.stringify(before?.location ?? null) !== JSON.stringify(asset.location ?? null) ? { from: before?.location ?? null, to: asset.location ?? null } : undefined,
        cost: before?.cost !== asset.cost ? { from: before?.cost ?? null, to: asset.cost } : undefined,
        warranty: JSON.stringify(before?.warranty ?? null) !== JSON.stringify(asset.warranty ?? null) ? { from: before?.warranty ?? null, to: asset.warranty ?? null } : undefined,
      },
    },
  });
  res.json({ data: asset });
}

export async function deleteAssetController(req, res) {
  const ok = await assetService.deleteAsset(req.params.id);
  if (!ok) {
    const err = new Error('Asset not found');
    err.statusCode = 404;
    throw err;
  }
  res.status(204).send();
}

export async function assignAssetController(req, res) {
  const asset = await assetService.assignAsset(req.params.id, req.body);
  if (!asset) {
    const err = new Error('Asset not found');
    err.statusCode = 404;
    throw err;
  }
  
  // Real-time critical notification if high-value asset assigned
  if (asset.cost >= 20000 && asset.status === 'assigned') {
    await createNotification({
      title: 'Asignación de Alto Valor 💎',
      message: `El activo de alto valor "${asset.name}" (Serie: ${asset.serialNumber}, Costo: $${asset.cost}) fue asignado.`,
      type: 'critical',
      targetRole: 'admin',
      metadata: { assetId: asset.id }
    }).catch(err => console.error('Failed to create assignment notification:', err));
  }

  await createLog({
    actorUserId: req.user?.id ?? null,
    action: 'asset.assigned',
    metadata: {
      assetId: asset.id,
      serialNumber: asset.serialNumber,
      employeeId: req.body.employeeId ?? null,
      deptId: req.body.deptId ?? null,
      notes: req.body.notes ?? null,
      status: asset.status
    },
  });
  res.json({ data: asset });
}

export async function getAssetHistoryController(req, res) {
  const history = await assetService.getAssetHistory(req.params.id);
  res.json({ data: history });
}


