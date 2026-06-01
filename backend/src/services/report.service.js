import { db } from '../database/db.js';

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
  const now = new Date();

  return assets.map((asset) => {
    const cost = Number(asset.cost) || 0;
    const cat = String(asset.category ?? '').toLowerCase();
    
    // Determine useful life based on standard categories (in months)
    let usefulLife = 60; // Default: 5 years
    if (cat.includes('comput') || cat.includes('tecnol') || cat.includes('hardware') || cat.includes('sof')) {
      usefulLife = 36; // 3 years
    } else if (cat.includes('mueb') || cat.includes('ofic') || cat.includes('mobil')) {
      usefulLife = 120; // 10 years
    } else if (cat.includes('vehic') || cat.includes('transp') || cat.includes('auto')) {
      usefulLife = 60; // 5 years
    } else if (cat.includes('maquin') || cat.includes('equip') || cat.includes('herram')) {
      usefulLife = 120; // 10 years
    } else if (cat.includes('edific') || cat.includes('inmueb') || cat.includes('const')) {
      usefulLife = 240; // 20 years
    }

    // Calculate months elapsed since purchaseDate to now
    let elapsedMonths = 0;
    if (asset.purchaseDate) {
      const pDate = new Date(asset.purchaseDate);
      if (!isNaN(pDate.getTime())) {
        elapsedMonths = (now.getFullYear() - pDate.getFullYear()) * 12 + (now.getMonth() - pDate.getMonth());
        if (elapsedMonths < 0) elapsedMonths = 0;
      }
    }

    // Monthly depreciation rate
    const monthlyRate = cost / usefulLife;
    
    // Accumulated depreciation (cannot exceed cost)
    const accumulatedDepreciation = Math.min(cost, monthlyRate * elapsedMonths);
    
    // Net book value (residual value of 0)
    const bookValue = Math.max(0, cost - accumulatedDepreciation);

    return {
      id: asset.id,
      name: asset.name,
      category: asset.category,
      serialNumber: asset.serialNumber,
      purchaseDate: asset.purchaseDate,
      cost,
      usefulLifeMonths: usefulLife,
      elapsedMonths,
      accumulatedDepreciation: Math.round(accumulatedDepreciation * 100) / 100,
      bookValue: Math.round(bookValue * 100) / 100,
      status: asset.status,
    };
  });
}
