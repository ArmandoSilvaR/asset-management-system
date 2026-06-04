const CATEGORY_USEFUL_LIFE_MONTHS = [
  { keywords: ['comput', 'tecnol', 'hardware', 'software', 'laptop', 'pc'], months: 36 },
  { keywords: ['vehic', 'transp', 'auto', 'camion'], months: 60 },
  { keywords: ['mueb', 'ofic', 'mobil'], months: 120 },
  { keywords: ['maquin', 'equip', 'herram'], months: 120 },
  { keywords: ['edific', 'inmueb', 'const'], months: 240 },
];

function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

function getElapsedMonths(purchaseDate, asOfDate) {
  const purchase = new Date(purchaseDate);
  const asOf = new Date(asOfDate);
  if (Number.isNaN(purchase.getTime()) || Number.isNaN(asOf.getTime()) || purchase > asOf) {
    return 0;
  }

  let months = (asOf.getFullYear() - purchase.getFullYear()) * 12 + (asOf.getMonth() - purchase.getMonth());
  if (asOf.getDate() < purchase.getDate()) months -= 1;
  return Math.max(0, months);
}

export function inferUsefulLifeMonths(category) {
  const normalized = String(category ?? '').toLowerCase();
  const match = CATEGORY_USEFUL_LIFE_MONTHS.find((entry) =>
    entry.keywords.some((keyword) => normalized.includes(keyword)),
  );
  return match?.months ?? 60;
}

export function calculateAssetDepreciation(asset, asOfDate = new Date()) {
  const cost = Number(asset.cost) || 0;
  const settings = asset.depreciation ?? {};
  const usefulLifeMonths = Number(settings.usefulLifeMonths) || inferUsefulLifeMonths(asset.category);
  const salvageValue = Math.min(cost, Math.max(0, Number(settings.salvageValue) || 0));
  const method = settings.method ?? 'straight_line';
  const elapsedMonths = getElapsedMonths(asset.purchaseDate, asOfDate);
  const depreciableAmount = Math.max(0, cost - salvageValue);

  const monthlyDepreciation = usefulLifeMonths > 0 ? depreciableAmount / usefulLifeMonths : 0;
  const accumulatedDepreciation = Math.min(depreciableAmount, monthlyDepreciation * elapsedMonths);
  const bookValue = Math.max(salvageValue, cost - accumulatedDepreciation);
  const depreciationPercent = depreciableAmount > 0
    ? (accumulatedDepreciation / depreciableAmount) * 100
    : 0;

  const depreciationEndDate = asset.purchaseDate ? new Date(asset.purchaseDate) : null;
  if (depreciationEndDate && !Number.isNaN(depreciationEndDate.getTime())) {
    depreciationEndDate.setMonth(depreciationEndDate.getMonth() + usefulLifeMonths);
  }

  return {
    method,
    usefulLifeMonths,
    elapsedMonths,
    salvageValue: roundMoney(salvageValue),
    depreciableAmount: roundMoney(depreciableAmount),
    monthlyDepreciation: roundMoney(monthlyDepreciation),
    annualDepreciationRate: usefulLifeMonths > 0 ? roundMoney((12 / usefulLifeMonths) * 100) : 0,
    accumulatedDepreciation: roundMoney(accumulatedDepreciation),
    bookValue: roundMoney(bookValue),
    depreciationPercent: roundMoney(depreciationPercent),
    depreciationEndDate:
      depreciationEndDate && !Number.isNaN(depreciationEndDate.getTime())
        ? depreciationEndDate.toISOString().substring(0, 10)
        : null,
    isFullyDepreciated: accumulatedDepreciation >= depreciableAmount && depreciableAmount > 0,
  };
}
