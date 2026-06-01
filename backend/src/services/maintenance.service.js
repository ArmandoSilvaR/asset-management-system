import crypto from 'node:crypto';
import { db } from '../database/db.js';

function nowIso() {
  return new Date().toISOString();
}

export async function listMaintenances() {
  return db.data.maintenances ?? [];
}

export async function getMaintenanceById(id) {
  const list = db.data.maintenances ?? [];
  return list.find((m) => m.id === id) ?? null;
}

export async function createMaintenance(input) {
  const assets = db.data.assets ?? [];
  const asset = assets.find((a) => a.id === input.assetId);
  if (!asset) {
    const err = new Error('Asset not found');
    err.statusCode = 404;
    throw err;
  }

  const ts = nowIso();
  const maintenance = {
    id: crypto.randomUUID(),
    assetId: input.assetId,
    title: input.title,
    type: input.type,
    scheduledDate: input.scheduledDate,
    completedDate: null,
    status: 'scheduled',
    description: input.description ?? null,
    cost: Number(input.cost) || 0,
    technician: input.technician ?? null,
    createdAt: ts,
    updatedAt: ts,
  };

  db.data.maintenances = [maintenance, ...(db.data.maintenances ?? [])];
  await db.write();

  return { maintenance, asset };
}

export async function updateMaintenance(id, patch) {
  const list = db.data.maintenances ?? [];
  const idx = list.findIndex((m) => m.id === id);
  if (idx === -1) return null;

  const originalMaint = list[idx];
  const nextMaint = {
    ...originalMaint,
    ...patch,
    id,
    updatedAt: nowIso()
  };

  // If status changes to completed, check completedDate. If not provided in patch, set it to now.
  if (patch.status === 'completed' && !nextMaint.completedDate) {
    nextMaint.completedDate = nowIso();
  }

  // Handle asset status updates
  let assetUpdated = null;
  let assetBeforeStatus = null;
  let assetAfterStatus = null;

  if (patch.status && patch.status !== originalMaint.status) {
    const assets = db.data.assets ?? [];
    const assetIdx = assets.findIndex((a) => a.id === nextMaint.assetId);

    if (assetIdx !== -1) {
      const asset = assets[assetIdx];
      assetBeforeStatus = asset.status;
      
      let nextAssetStatus = asset.status;

      if (patch.status === 'in_progress') {
        nextAssetStatus = 'maintenance';
      } else if (patch.status === 'completed') {
        nextAssetStatus = patch.postMaintenanceStatus ?? 'available';
      } else if (patch.status === 'cancelled') {
        // If it was in maintenance, return to available
        if (asset.status === 'maintenance') {
          nextAssetStatus = 'available';
        }
      }

      if (nextAssetStatus !== asset.status) {
        assetAfterStatus = nextAssetStatus;
        const updatedAsset = {
          ...asset,
          status: nextAssetStatus,
          updatedAt: nowIso()
        };
        db.data.assets = db.data.assets.map(a => a.id === updatedAsset.id ? updatedAsset : a);
        assetUpdated = updatedAsset;
      }
    }
  }

  db.data.maintenances = list.map((m, i) => i === idx ? nextMaint : m);
  await db.write();

  return {
    maintenance: nextMaint,
    assetUpdated,
    assetBeforeStatus,
    assetAfterStatus
  };
}

export async function deleteMaintenance(id) {
  const list = db.data.maintenances ?? [];
  const filtered = list.filter((m) => m.id !== id);
  if (filtered.length === list.length) return false;

  db.data.maintenances = filtered;
  await db.write();
  return true;
}
