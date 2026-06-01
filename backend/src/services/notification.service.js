import crypto from 'node:crypto';
import { db } from '../database/db.js';

function nowIso() {
  return new Date().toISOString();
}

export async function listNotifications(userRole, userId) {
  const list = db.data.notifications ?? [];
  
  // Admins and managers can see all notifications
  if (userRole === 'admin' || userRole === 'manager') {
    return list;
  }
  
  // Other roles can see notifications targeted to them specifically
  return list.filter((n) => n.targetUserId === userId || n.targetRole === userRole);
}

export async function createNotification(input) {
  const list = db.data.notifications ?? [];

  // Prevent duplicates (especially for automatic alerts)
  if (input.type === 'warranty' && input.metadata?.assetId) {
    const duplicate = list.some(
      (n) =>
        n.type === 'warranty' &&
        n.read === false &&
        n.metadata?.assetId === input.metadata.assetId &&
        n.metadata?.status === input.metadata.status &&
        n.metadata?.expiresAt === input.metadata.expiresAt
    );
    if (duplicate) return null; // Skip creation
  }

  if (input.type === 'maintenance' && input.metadata?.maintenanceId) {
    const duplicate = list.some(
      (n) =>
        n.type === 'maintenance' &&
        n.read === false &&
        n.metadata?.maintenanceId === input.metadata.maintenanceId &&
        n.metadata?.status === input.metadata.status
    );
    if (duplicate) return null; // Skip creation
  }

  const notification = {
    id: crypto.randomUUID(),
    title: input.title,
    message: input.message,
    type: input.type, // 'warranty', 'maintenance', 'critical'
    read: false,
    targetUserId: input.targetUserId ?? null,
    targetRole: input.targetRole ?? null,
    metadata: input.metadata ?? {},
    createdAt: nowIso(),
  };

  db.data.notifications = [notification, ...list];
  await db.write();

  return notification;
}

export async function markAsRead(id, userId, userRole) {
  const list = db.data.notifications ?? [];
  const idx = list.findIndex((n) => n.id === id);
  if (idx === -1) return null;

  const item = list[idx];
  
  // Security check: make sure user is allowed to read this notification
  if (userRole !== 'admin' && userRole !== 'manager') {
    if (item.targetUserId !== userId && item.targetRole !== userRole) {
      const err = new Error('Forbidden');
      err.statusCode = 403;
      throw err;
    }
  }

  const updated = { ...item, read: true };
  db.data.notifications = list.map((n, i) => i === idx ? updated : n);
  await db.write();

  return updated;
}

export async function markAllAsRead(userId, userRole) {
  const list = db.data.notifications ?? [];
  
  db.data.notifications = list.map((n) => {
    // Check if user is allowed to modify this notification
    const canModify =
      userRole === 'admin' ||
      userRole === 'manager' ||
      n.targetUserId === userId ||
      n.targetRole === userRole;

    if (canModify && n.read === false) {
      return { ...n, read: true };
    }
    return n;
  });
  
  await db.write();
  return true;
}

export async function deleteNotification(id, userId, userRole) {
  const list = db.data.notifications ?? [];
  const idx = list.findIndex((n) => n.id === id);
  if (idx === -1) return false;

  const item = list[idx];
  
  // Security check: make sure user is allowed to delete this notification
  if (userRole !== 'admin' && userRole !== 'manager') {
    if (item.targetUserId !== userId && item.targetRole !== userRole) {
      const err = new Error('Forbidden');
      err.statusCode = 403;
      throw err;
    }
  }

  db.data.notifications = list.filter((n) => n.id !== id);
  await db.write();
  return true;
}

// ─── Automatic checks ───
export async function runAutomaticChecks() {
  const assets = db.data.assets ?? [];
  const maintenances = db.data.maintenances ?? [];
  
  const now = new Date();
  
  // 1. Check warranties
  for (const asset of assets) {
    if (asset.warranty && asset.warranty.expiresAt && asset.status !== 'retired') {
      const expDate = new Date(asset.warranty.expiresAt);
      const diffMs = expDate - now;
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      
      if (diffDays <= 0) {
        // Warranty expired
        await createNotification({
          title: 'Garantía Vencida 📅',
          message: `La garantía del activo "${asset.name}" (Serie: ${asset.serialNumber}) venció el ${expDate.toLocaleDateString('es-MX')}.`,
          type: 'warranty',
          targetRole: 'admin',
          metadata: {
            assetId: asset.id,
            expiresAt: asset.warranty.expiresAt,
            status: 'expired'
          }
        });
      } else if (diffDays <= 30) {
        // Warranty expiring soon
        await createNotification({
          title: 'Garantía por Vencer 📅',
          message: `La garantía del activo "${asset.name}" (Serie: ${asset.serialNumber}) expira pronto (en ${diffDays} días, el ${expDate.toLocaleDateString('es-MX')}).`,
          type: 'warranty',
          targetRole: 'admin',
          metadata: {
            assetId: asset.id,
            expiresAt: asset.warranty.expiresAt,
            status: 'expiring_soon'
          }
        });
      }
    }
  }
  
  // 2. Check scheduled maintenances
  for (const m of maintenances) {
    if (m.status === 'scheduled') {
      const schedDate = new Date(m.scheduledDate);
      const diffMs = schedDate - now;
      const diffHrs = diffMs / (1000 * 60 * 60);
      
      const asset = assets.find((a) => a.id === m.assetId);
      const assetName = asset ? asset.name : 'Activo desconocido';
      const serial = asset ? ` - Serie: ${asset.serialNumber}` : '';
      
      if (diffHrs < 0) {
        // Maintenance overdue
        await createNotification({
          title: 'Mantenimiento Atrasado ⚠️',
          message: `El servicio "${m.title}" para el activo "${assetName}"${serial} está retrasado. Estaba programado para el ${schedDate.toLocaleString('es-MX')}.`,
          type: 'maintenance',
          targetRole: 'admin',
          metadata: {
            maintenanceId: m.id,
            status: 'overdue',
            scheduledDate: m.scheduledDate
          }
        });
      } else if (diffHrs <= 48) {
        // Upcoming maintenance
        await createNotification({
          title: 'Mantenimiento Próximo 🔧',
          message: `El servicio "${m.title}" para el activo "${assetName}"${serial} está próximo a iniciar (programado para el ${schedDate.toLocaleString('es-MX')}).`,
          type: 'maintenance',
          targetRole: 'admin',
          metadata: {
            maintenanceId: m.id,
            status: 'upcoming',
            scheduledDate: m.scheduledDate
          }
        });
      }
    }
  }
}
