import crypto from 'node:crypto';
import { db } from '../database/db.js';

function nowIso() {
  return new Date().toISOString();
}

function normalizeSerial(sn) {
  return String(sn ?? '').trim().toUpperCase();
}

export async function listAssets() {
  return db.data.assets ?? [];
}

export async function getAssetById(id) {
  const assets = db.data.assets ?? [];
  return assets.find((a) => a.id === id) ?? null;
}

export async function createAsset(input) {
  const assets = db.data.assets ?? [];
  const serialNumber = normalizeSerial(input.serialNumber);

  const exists = assets.some((a) => normalizeSerial(a.serialNumber) === serialNumber);
  if (exists) {
    const err = new Error('Serial number already in use');
    err.statusCode = 409;
    throw err;
  }

  const ts = nowIso();

  const asset = {
    id: crypto.randomUUID(),
    name: input.name,
    category: input.category,
    serialNumber,
    status: input.status,
    assignedTo: input.assignedTo ?? null,
    assignedToEmployeeId: input.assignedToEmployeeId ?? null,
    assignedToDeptId: input.assignedToDeptId ?? null,
    purchaseDate: input.purchaseDate,
    cost: input.cost,
    warranty: input.warranty ?? null,
    depreciation: input.depreciation ?? null,
    location: input.location,
    createdAt: ts,
    updatedAt: ts,
  };

  db.data.assets = [asset, ...assets];
  await db.write();
  return asset;
}

export async function updateAsset(id, patch) {
  const assets = db.data.assets ?? [];

  const idx = assets.findIndex((a) => a.id === id);
  if (idx === -1) return null;

  const nextPatch = { ...patch };

  if (Object.prototype.hasOwnProperty.call(nextPatch, 'serialNumber')) {
    const serialNumber = normalizeSerial(nextPatch.serialNumber);
    const exists = assets.some((a) => a.id !== id && normalizeSerial(a.serialNumber) === serialNumber);
    if (exists) {
      const err = new Error('Serial number already in use');
      err.statusCode = 409;
      throw err;
    }
    nextPatch.serialNumber = serialNumber;
  }

  // Backward compatibility: if older clients send "value", map to cost.
  if (Object.prototype.hasOwnProperty.call(nextPatch, 'value') && !Object.prototype.hasOwnProperty.call(nextPatch, 'cost')) {
    nextPatch.cost = nextPatch.value;
    delete nextPatch.value;
  }

  const nextAsset = { ...assets[idx], ...nextPatch, id, updatedAt: nowIso() };
  const nextAssets = assets.slice();
  nextAssets[idx] = nextAsset;

  db.data.assets = nextAssets;
  await db.write();
  return nextAsset;
}

export async function deleteAsset(id) {
  const assets = db.data.assets ?? [];

  const nextAssets = assets.filter((a) => a.id !== id);
  if (nextAssets.length === assets.length) return false;

  db.data.assets = nextAssets;
  await db.write();
  return true;
}

export async function assignAsset(id, { employeeId, deptId, notes }) {
  const assets = db.data.assets ?? [];
  const idx = assets.findIndex((a) => a.id === id);
  if (idx === -1) return null;

  const asset = { ...assets[idx] };
  asset.assignedToEmployeeId = employeeId ?? null;
  asset.assignedToDeptId = deptId ?? null;
  asset.assignmentNotes = notes ?? null;
  asset.assignedAt = (employeeId || deptId) ? nowIso() : null;
  
  if (employeeId || deptId) {
    asset.status = 'assigned';
  } else {
    asset.status = 'available';
  }
  
  asset.updatedAt = nowIso();

  const nextAssets = assets.slice();
  nextAssets[idx] = asset;
  db.data.assets = nextAssets;
  await db.write();

  return asset;
}

export async function getAssetHistory(id) {
  const logs = db.data.logs ?? [];
  const users = db.data.users ?? [];
  
  const assetLogs = logs.filter(log => log.metadata?.assetId === id);
  
  return assetLogs.map(log => {
    const user = users.find(u => u.id === log.actorUserId);
    return {
      id: log.id,
      action: log.action,
      actorEmail: user ? user.email : 'System',
      metadata: log.metadata,
      createdAt: log.createdAt
    };
  }).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

