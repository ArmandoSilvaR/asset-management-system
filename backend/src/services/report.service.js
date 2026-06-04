import { db } from '../database/db.js';
import { calculateAssetDepreciation } from './depreciation.service.js';

export async function getAssetsReport() {
  const assets = db.data.assets ?? [];
  const employees = db.data.employees ?? [];
  const departments = db.data.departments ?? [];

  return assets.map((a) => {
    const employee = employees.find((e) => e.id === a.assignedToEmployeeId);
    const dept = departments.find((d) => d.id === a.assignedToDeptId);
    return {
      id: a.id,
      name: a.name,
      category: a.category,
      serialNumber: a.serialNumber,
      status: a.status,
      cost: Number(a.cost) || 0,
      purchaseDate: a.purchaseDate,
      assignedEmployee: employee ? `${employee.firstName} ${employee.lastName}` : null,
      assignedDepartment: dept ? dept.name : null,
      site: a.location?.site ?? '—',
      area: a.location?.area ?? '—',
    };
  });
}

export async function getMaintenancesReport() {
  const list = db.data.maintenances ?? [];
  const assets = db.data.assets ?? [];

  return list.map((m) => {
    const asset = assets.find((a) => a.id === m.assetId);
    return {
      id: m.id,
      assetName: asset ? asset.name : 'Activo desconocido',
      assetSerial: asset ? asset.serialNumber : '—',
      assetCategory: asset ? asset.category : '—',
      title: m.title,
      type: m.type,
      status: m.status,
      cost: Number(m.cost) || 0,
      scheduledDate: m.scheduledDate,
      completedDate: m.completedDate,
      technician: m.technician,
    };
  });
}

export async function getDepreciationReport() {
  const assets = db.data.assets ?? [];

  return assets.map((asset) => {
    const cost = Number(asset.cost) || 0;
    const depreciation = calculateAssetDepreciation(asset);

    return {
      id: asset.id,
      name: asset.name,
      category: asset.category,
      serialNumber: asset.serialNumber,
      purchaseDate: asset.purchaseDate,
      cost,
      status: asset.status,
      ...depreciation,
    };
  });
}
