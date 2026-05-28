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
    purchaseDate: input.purchaseDate,
    cost: input.cost,
    warranty: input.warranty ?? null,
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

