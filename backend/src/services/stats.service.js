import { db } from '../database/db.js';

export function getDashboardStats() {
  const assets = db.data.assets ?? [];
  const employees = db.data.employees ?? [];
  const departments = db.data.departments ?? [];
  const logs = db.data.logs ?? [];

  const totalAssets = assets.length;
  const totalEmployees = employees.length;
  const totalDepartments = departments.length;
  
  const totalValue = assets.reduce((sum, asset) => sum + (Number(asset.cost) || 0), 0);

  const assetsByStatus = {
    available: 0,
    assigned: 0,
    maintenance: 0,
    retired: 0
  };

  for (const asset of assets) {
    if (assetsByStatus[asset.status] !== undefined) {
      assetsByStatus[asset.status]++;
    } else {
      assetsByStatus[asset.status] = 1;
    }
  }

  const recentActivity = logs.slice(0, 10).map(log => {
    // try to resolve user email if possible, else just return the log
    const user = (db.data.users ?? []).find(u => u.id === log.actorUserId);
    return {
      id: log.id,
      action: log.action,
      actorEmail: user ? user.email : 'System',
      metadata: log.metadata,
      createdAt: log.createdAt
    };
  });

  const maintenances = db.data.maintenances ?? [];
  const maintenanceCost = maintenances
    .filter(m => m.status === 'completed')
    .reduce((sum, m) => sum + (Number(m.cost) || 0), 0);

  const maintenanceStats = {
    total: maintenances.length,
    scheduled: maintenances.filter(m => m.status === 'scheduled').length,
    inProgress: maintenances.filter(m => m.status === 'in_progress').length,
    completed: maintenances.filter(m => m.status === 'completed').length,
    cancelled: maintenances.filter(m => m.status === 'cancelled').length,
    totalCost: maintenanceCost
  };

  return {
    totalAssets,
    totalEmployees,
    totalDepartments,
    totalValue,
    assetsByStatus,
    recentActivity,
    maintenanceStats
  };
}

