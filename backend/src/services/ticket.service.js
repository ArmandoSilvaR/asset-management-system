import crypto from 'node:crypto';
import { db } from '../database/db.js';
import { createLog } from './log.service.js';
import { createNotification } from './notification.service.js';

function nowIso() {
  return new Date().toISOString();
}

function canManageTickets(role) {
  return ['admin', 'manager', 'tech'].includes(role);
}

function enrichTicket(ticket) {
  const assets = db.data.assets ?? [];
  const users = db.data.users ?? [];
  const asset = assets.find((item) => item.id === ticket.assetId) ?? null;
  const reporter = users.find((user) => user.id === ticket.reportedByUserId) ?? null;
  const assignee = users.find((user) => user.id === ticket.assignedToUserId) ?? null;

  return {
    ...ticket,
    assetName: asset?.name ?? null,
    assetSerialNumber: asset?.serialNumber ?? null,
    reportedByEmail: reporter?.email ?? null,
    assignedToEmail: assignee?.email ?? null,
  };
}

export function listTickets(user) {
  const tickets = db.data.tickets ?? [];
  const visible = canManageTickets(user.role)
    ? tickets
    : tickets.filter((ticket) => ticket.reportedByUserId === user.id);

  return visible
    .map(enrichTicket)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function getTicketById(id, user) {
  const ticket = (db.data.tickets ?? []).find((item) => item.id === id) ?? null;
  if (!ticket) return null;
  if (!canManageTickets(user.role) && ticket.reportedByUserId !== user.id) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }
  return enrichTicket(ticket);
}

export async function createTicket(input, user) {
  const assets = db.data.assets ?? [];
  const asset = assets.find((item) => item.id === input.assetId);
  if (!asset) {
    const err = new Error('Asset not found');
    err.statusCode = 404;
    throw err;
  }

  const ts = nowIso();
  const ticket = {
    id: crypto.randomUUID(),
    assetId: input.assetId,
    title: input.title,
    description: input.description,
    priority: input.priority ?? 'medium',
    status: 'open',
    reportedByUserId: user.id,
    assignedToUserId: null,
    resolutionNotes: null,
    createdAt: ts,
    updatedAt: ts,
    resolvedAt: null,
    closedAt: null,
  };

  db.data.tickets = [ticket, ...(db.data.tickets ?? [])];
  await db.write();

  await createLog({
    actorUserId: user.id,
    action: 'ticket.created',
    metadata: {
      ticketId: ticket.id,
      assetId: ticket.assetId,
      priority: ticket.priority,
    },
  });

  await createNotification({
    title: 'Nuevo ticket de soporte',
    message: `Se reporto un problema en el activo "${asset.name}" (${asset.serialNumber}).`,
    type: 'critical',
    targetRole: 'tech',
    metadata: {
      ticketId: ticket.id,
      assetId: ticket.assetId,
      status: ticket.status,
    },
  });

  return enrichTicket(ticket);
}

export async function updateTicket(id, patch, user) {
  if (!canManageTickets(user.role)) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }

  const tickets = db.data.tickets ?? [];
  const idx = tickets.findIndex((item) => item.id === id);
  if (idx === -1) return null;

  const before = tickets[idx];
  const ts = nowIso();
  const next = {
    ...before,
    updatedAt: ts,
  };

  if (patch.status) {
    next.status = patch.status;
    if (patch.status === 'resolved' && !next.resolvedAt) next.resolvedAt = ts;
    if (patch.status === 'closed' && !next.closedAt) next.closedAt = ts;
  }
  if (patch.priority) next.priority = patch.priority;
  if (Object.prototype.hasOwnProperty.call(patch, 'assignedToUserId')) {
    next.assignedToUserId = patch.assignedToUserId || null;
  }
  if (Object.prototype.hasOwnProperty.call(patch, 'resolutionNotes')) {
    next.resolutionNotes = patch.resolutionNotes || null;
  }

  const updatedTickets = tickets.slice();
  updatedTickets[idx] = next;
  db.data.tickets = updatedTickets;
  await db.write();

  await createLog({
    actorUserId: user.id,
    action: 'ticket.updated',
    metadata: {
      ticketId: next.id,
      status: before.status !== next.status ? { from: before.status, to: next.status } : undefined,
      priority: before.priority !== next.priority ? { from: before.priority, to: next.priority } : undefined,
      assignedToUserId:
        before.assignedToUserId !== next.assignedToUserId
          ? { from: before.assignedToUserId, to: next.assignedToUserId }
          : undefined,
    },
  });

  if (before.status !== next.status) {
    await createNotification({
      title: 'Ticket actualizado',
      message: `Tu ticket "${next.title}" cambio a estado ${next.status}.`,
      type: 'maintenance',
      targetUserId: next.reportedByUserId,
      metadata: {
        ticketId: next.id,
        assetId: next.assetId,
        status: next.status,
      },
    });
  }

  return enrichTicket(next);
}
