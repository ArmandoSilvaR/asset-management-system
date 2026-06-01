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

export async function listLogs({ action, actorEmail, startDate, endDate, page = 1, limit = 20 } = {}) {
  const logs = db.data.logs ?? [];
  const users = db.data.users ?? [];

  // Map to resolve actor emails
  let resolvedLogs = logs.map((log) => {
    const user = users.find((u) => u.id === log.actorUserId);
    let actorEmailResolved = user ? user.email : 'Sistema';
    if (!user && log.metadata?.email) {
      actorEmailResolved = `${log.metadata.email} (Intento)`;
    }
    return {
      ...log,
      actorEmail: actorEmailResolved,
    };
  });

  // Filters
  if (action) {
    const actionLower = action.toLowerCase();
    resolvedLogs = resolvedLogs.filter((l) => l.action.toLowerCase().includes(actionLower));
  }

  if (actorEmail) {
    const emailLower = actorEmail.toLowerCase();
    resolvedLogs = resolvedLogs.filter((l) => l.actorEmail.toLowerCase().includes(emailLower));
  }

  if (startDate) {
    const start = new Date(startDate);
    resolvedLogs = resolvedLogs.filter((l) => new Date(l.createdAt) >= start);
  }

  if (endDate) {
    const end = new Date(endDate);
    // If it's just a YYYY-MM-DD date, make it include the whole day
    if (endDate.length <= 10) {
      end.setHours(23, 59, 59, 999);
    }
    resolvedLogs = resolvedLogs.filter((l) => new Date(l.createdAt) <= end);
  }

  // Sort by createdAt descending
  resolvedLogs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const total = resolvedLogs.length;
  const pageNum = Number(page) || 1;
  const limitNum = Number(limit) || 20;
  const startIndex = (pageNum - 1) * limitNum;
  const paginatedLogs = resolvedLogs.slice(startIndex, startIndex + limitNum);

  return {
    logs: paginatedLogs,
    total,
    page: pageNum,
    limit: limitNum,
  };
}

