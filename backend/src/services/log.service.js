import crypto from 'node:crypto';
import { db } from '../database/db.js';

export async function createLog({ actorUserId = null, action, metadata = {} }) {
  const now = new Date().toISOString();
  const entry = {
    id: crypto.randomUUID(),
    actorUserId,
    action,
    metadata,
    createdAt: now,
  };

  db.data.logs = [entry, ...(db.data.logs ?? [])];
  await db.write();
  return entry;
}

