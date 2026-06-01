<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import {
  getAssetsReport,
  getMaintenancesReport,
  getDepreciationReport,
} from '../api/reports.api.js';

const loading = ref(false);
const error = ref('');
const reportType = ref('assets'); // 'assets' | 'maintenances' | 'depreciation'
const rawData = ref([]);

// Filters
const filterCategory = ref('');
const filterStatus = ref('');
const filterDateFrom = ref('');
const filterDateTo = ref('');

// Load report data
async function loadReport() {
  loading.value = true;
  error.value = '';
  rawData.value = [];
  try {
    if (reportType.value === 'assets') {
      rawData.value = await getAssetsReport();
    } else if (reportType.value === 'maintenances') {
      rawData.value = await getMaintenancesReport();
    } else if (reportType.value === 'depreciation') {
      rawData.value = await getDepreciationReport();
    }
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al cargar los datos del reporte';
  } finally {
    loading.value = false;
  }
}

// Reset filters on report type change
watch(reportType, () => {
  filterCategory.value = '';
  filterStatus.value = '';
  filterDateFrom.value = '';
  filterDateTo.value = '';
  loadReport();
});

// Dynamic filter options based on raw data
const categories = computed(() => {
  const cats = rawData.value.map((item) => item.category || item.assetCategory).filter(Boolean);
  return [...new Set(cats)].sort();
});

const statuses = computed(() => {
  const stats = rawData.value.map((item) => item.status).filter(Boolean);
  return [...new Set(stats)].sort();
});

const typeLabels = {
  preventive: 'Preventivo',
  corrective: 'Correctivo',
  predictive: 'Predictivo',
  upgrade: 'Actualización',
  other: 'Otro',
};

const statusLabels = {
  available: 'Disponible',
  assigned: 'Asignado',
  maintenance: 'Mantenimiento',
  retired: 'Retirado',
  scheduled: 'Programado',
  in_progress: 'En curso',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

function formatStatus(status) {
  return statusLabels[status] ?? status;
}

function formatType(type) {
  return typeLabels[type] ?? type;
}

// Filtered data
const filteredData = computed(() => {
  return rawData.value.filter((item) => {
    // 1. Category Filter
    const cat = item.category || item.assetCategory || '';
    if (filterCategory.value && cat !== filterCategory.value) {
      return false;
    }

    // 2. Status Filter
    if (filterStatus.value && item.status !== filterStatus.value) {
      return false;
    }

    // 3. Date Range Filter
    const dateStr = item.purchaseDate || item.scheduledDate;
    if (dateStr) {
      const itemDate = new Date(dateStr);
      if (filterDateFrom.value) {
        const fromDate = new Date(filterDateFrom.value);
        if (itemDate < fromDate) return false;
      }
      if (filterDateTo.value) {
        const toDate = new Date(filterDateTo.value);
        // Set end day boundary to end of day
        toDate.setHours(23, 59, 59, 999);
        if (itemDate > toDate) return false;
      }
    }

    return true;
  });
});

// Metrics Summaries
const summaryMetrics = computed(() => {
  const list = filteredData.value;
  const count = list.length;

  if (reportType.value === 'assets') {
    const totalCost = list.reduce((sum, item) => sum + (item.cost || 0), 0);
    const avgCost = count > 0 ? totalCost / count : 0;
    return [
      { label: 'Total Activos', value: count },
      { label: 'Costo Total Inventariado', value: formatCurrency(totalCost) },
      { label: 'Costo Promedio', value: formatCurrency(avgCost) },
    ];
  } else if (reportType.value === 'maintenances') {
    const totalMaintCost = list.reduce((sum, item) => sum + (item.cost || 0), 0);
    const avgMaintCost = count > 0 ? totalMaintCost / count : 0;
    return [
      { label: 'Total Mantenimientos', value: count },
      { label: 'Inversión Total', value: formatCurrency(totalMaintCost) },
      { label: 'Costo Promedio de Servicio', value: formatCurrency(avgMaintCost) },
    ];
  } else {
    // Depreciation
    const totalInitial = list.reduce((sum, item) => sum + (item.cost || 0), 0);
    const totalDepreciation = list.reduce((sum, item) => sum + (item.accumulatedDepreciation || 0), 0);
    const totalBookValue = list.reduce((sum, item) => sum + (item.bookValue || 0), 0);
    return [
      { label: 'Total Activos', value: count },
      { label: 'Valor Inicial de Adquisición', value: formatCurrency(totalInitial) },
      { label: 'Depreciación Acumulada', value: formatCurrency(totalDepreciation) },
      { label: 'Valor Neto Actual', value: formatCurrency(totalBookValue) },
    ];
  }
});

const formatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
});

function formatCurrency(val) {
  return formatter.format(val);
}

function formatDate(isoStr) {
  if (!isoStr) return '—';
  return new Date(isoStr).toLocaleDateString('es-MX');
}

// Export to Excel (CSV)
function exportExcel() {
  const data = filteredData.value;
  if (data.length === 0) {
    alert('No hay datos en el reporte para exportar');
    return;
  }

  let headers = [];
  let rows = [];

  if (reportType.value === 'assets') {
    headers = [
      'Nombre',
      'Categoría',
      'Serie',
      'Estado',
      'Costo (MXN)',
      'Fecha Adquisición',
      'Empleado Custodio',
      'Departamento Custodio',
      'Ubicación (Sitio)',
      'Área',
    ];
    rows = data.map((item) => [
      item.name,
      item.category,
      item.serialNumber,
      formatStatus(item.status),
      item.cost,
      formatDate(item.purchaseDate),
      item.assignedEmployee ?? 'Sin asignar',
      item.assignedDepartment ?? 'Sin asignar',
      item.site,
      item.area,
    ]);
  } else if (reportType.value === 'maintenances') {
    headers = [
      'Activo',
      'Serie de Activo',
      'Categoría de Activo',
      'Título / Razón',
      'Tipo de Servicio',
      'Estado Mantenimiento',
      'Costo (MXN)',
      'Fecha Programada',
      'Fecha Finalización',
      'Técnico / Proveedor',
    ];
    rows = data.map((item) => [
      item.assetName,
      item.assetSerial,
      item.assetCategory,
      item.title,
      formatType(item.type),
      formatStatus(item.status),
      item.cost,
      formatDate(item.scheduledDate),
      formatDate(item.completedDate),
      item.technician ?? '—',
    ]);
  } else {
    // Depreciation
    headers = [
      'Activo',
      'Categoría',
      'Serie',
      'Fecha Adquisición',
      'Costo Inicial (MXN)',
      'Vida Útil (Meses)',
      'Meses Transcurridos',
      'Depreciación Acumulada (MXN)',
      'Valor Neto Actual (MXN)',
      'Estado del Activo',
    ];
    rows = data.map((item) => [
      item.name,
      item.category,
      item.serialNumber,
      formatDate(item.purchaseDate),
      item.cost,
      item.usefulLifeMonths,
      item.elapsedMonths,
      item.accumulatedDepreciation,
      item.bookValue,
      formatStatus(item.status),
    ]);
  }

  // Convert array to CSV string
  const csvContent =
    [
      headers.join(','),
      ...rows.map((row) =>
        row
          .map((field) => {
            const str = String(field ?? '').replace(/"/g, '""');
            return str.includes(',') || str.includes('\n') ? `"${str}"` : str;
          })
          .join(',')
      ),
    ].join('\r\n');

  // Excel BOM UTF-8 prefix
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  
  const timestamp = new Date().toISOString().substring(0, 10);
  link.setAttribute('download', `reporte_${reportType.value}_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Print Report (Triggers native print options with optimized styles)
function printReport() {
  window.print();
}

onMounted(() => {
  loadReport();
});
</script>

<template>
  <div class="reports-page">
    <div class="no-print">
      <!-- Header -->
      <div class="reports-header">
        <div class="reports-header-text">
          <h1 class="reports-title">
            <span class="reports-title-icon">📊</span> Reportes
          </h1>
          <p class="reports-subtitle">Generación, análisis y exportación de información empresarial</p>
        </div>
        <div class="reports-header-actions">
          <button class="btn btn-ghost" :disabled="loading" @click="loadReport">
            Refrescar
          </button>
        </div>
      </div>

      <!-- Error banner -->
      <div v-if="error" class="alert-error" style="margin-bottom: 20px;">
        <span>⚠</span> {{ error }}
      </div>

      <!-- Report Types selector -->
      <div class="report-selector">
        <button
          class="selector-btn"
          :class="{ 'selector-btn--active': reportType === 'assets' }"
          @click="reportType = 'assets'"
        >
          📦 Inventario de Activos
        </button>
        <button
          class="selector-btn"
          :class="{ 'selector-btn--active': reportType === 'maintenances' }"
          @click="reportType = 'maintenances'"
        >
          🛠️ Historial de Mantenimientos
        </button>
        <button
          class="selector-btn"
          :class="{ 'selector-btn--active': reportType === 'depreciation' }"
          @click="reportType = 'depreciation'"
        >
          📈 Cálculo de Depreciación
        </button>
      </div>

      <!-- Filters -->
      <div class="filter-panel">
        <div class="filter-panel-title">Filtros de Reporte</div>
        <div class="filter-grid">
          <div class="filter-field">
            <label class="filter-label">Categoría</label>
            <select v-model="filterCategory" class="filter-input">
              <option value="">Todas las categorías</option>
              <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
            </select>
          </div>

          <div class="filter-field">
            <label class="filter-label">Estado</label>
            <select v-model="filterStatus" class="filter-input">
              <option value="">Todos los estados</option>
              <option v-for="stat in statuses" :key="stat" :value="stat">
                {{ formatStatus(stat) }}
              </option>
            </select>
          </div>

          <div class="filter-field">
            <label class="filter-label">Desde (Adquisición/Programado)</label>
            <input v-model="filterDateFrom" type="date" class="filter-input" />
          </div>

          <div class="filter-field">
            <label class="filter-label">Hasta (Adquisición/Programado)</label>
            <input v-model="filterDateTo" type="date" class="filter-input" />
          </div>
        </div>
      </div>
    </div>

    <!-- Print Only Header -->
    <div class="print-header">
      <div style="display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid var(--text-h); padding-bottom: 12px; margin-bottom: 24px;">
        <div>
          <h2 style="margin: 0; font-size: 24px; color: var(--text-h);">Asset Management System (AMS)</h2>
          <p style="margin: 4px 0 0; font-size: 14px; color: var(--text);">Reporte Corporativo Oficial</p>
        </div>
        <div style="text-align: right; font-size: 13px; color: var(--text);">
          <div>Reporte: <strong>{{ reportType === 'assets' ? 'Inventario de Activos' : reportType === 'maintenances' ? 'Servicios de Mantenimiento' : 'Cálculo de Depreciación' }}</strong></div>
          <div>Fecha generación: {{ new Date().toLocaleString('es-MX') }}</div>
        </div>
      </div>
    </div>

    <!-- Metrics Cards Grid -->
    <div class="metrics-grid">
      <div v-for="metric in summaryMetrics" :key="metric.label" class="metric-card">
        <span class="metric-val">{{ metric.value }}</span>
        <span class="metric-lbl">{{ metric.label }}</span>
      </div>
    </div>

    <!-- Export Panel -->
    <div class="no-print export-actions-row">
      <span class="export-label">Exportar reporte:</span>
      <button class="btn btn-outline" @click="exportExcel" :disabled="filteredData.length === 0">
        📥 Exportar Excel (CSV)
      </button>
      <button class="btn btn-primary" @click="printReport" :disabled="filteredData.length === 0">
        🖨️ Imprimir / Guardar PDF
      </button>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading" class="skeleton-table">
      <div v-for="n in 6" :key="n" class="skeleton-row"></div>
    </div>

    <!-- Table Preview -->
    <div v-else class="table-wrapper">
      <table class="report-table">
        <thead>
          <!-- Assets Headers -->
          <tr v-if="reportType === 'assets'">
            <th>Activo</th>
            <th>Categoría</th>
            <th>Número Serie</th>
            <th>Estado</th>
            <th>Fecha Adquisición</th>
            <th>Costo</th>
            <th>Custodio</th>
            <th>Departamento</th>
          </tr>
          <!-- Maintenances Headers -->
          <tr v-else-if="reportType === 'maintenances'">
            <th>Activo</th>
            <th>Serie</th>
            <th>Categoría Activo</th>
            <th>Título / Servicio</th>
            <th>Tipo</th>
            <th>Fecha Prog.</th>
            <th>Costo</th>
            <th>Técnico</th>
            <th>Estado</th>
          </tr>
          <!-- Depreciation Headers -->
          <tr v-else-if="reportType === 'depreciation'">
            <th>Activo</th>
            <th>Categoría</th>
            <th>N. Serie</th>
            <th>Fecha Adq.</th>
            <th>Costo Inicial</th>
            <th>Vida Útil</th>
            <th>Meses Transc.</th>
            <th>Depreciación Acum.</th>
            <th>Valor Libro Actual</th>
          </tr>
        </thead>
        <tbody>
          <!-- Assets Data -->
          <template v-if="reportType === 'assets'">
            <tr v-for="a in filteredData" :key="a.id" class="report-row">
              <td><strong>{{ a.name }}</strong></td>
              <td>{{ a.category }}</td>
              <td><code>{{ a.serialNumber }}</code></td>
              <td>{{ formatStatus(a.status) }}</td>
              <td>{{ formatDate(a.purchaseDate) }}</td>
              <td class="num-cell">{{ formatCurrency(a.cost) }}</td>
              <td>{{ a.assignedEmployee ?? '—' }}</td>
              <td>{{ a.assignedDepartment ?? '—' }}</td>
            </tr>
          </template>

          <!-- Maintenances Data -->
          <template v-else-if="reportType === 'maintenances'">
            <tr v-for="m in filteredData" :key="m.id" class="report-row">
              <td><strong>{{ m.assetName }}</strong></td>
              <td><code>{{ m.assetSerial }}</code></td>
              <td>{{ m.assetCategory }}</td>
              <td>{{ m.title }}</td>
              <td>{{ formatType(m.type) }}</td>
              <td>{{ formatDate(m.scheduledDate) }}</td>
              <td class="num-cell">{{ formatCurrency(m.cost) }}</td>
              <td>{{ m.technician ?? '—' }}</td>
              <td>{{ formatStatus(m.status) }}</td>
            </tr>
          </template>

          <!-- Depreciation Data -->
          <template v-else-if="reportType === 'depreciation'">
            <tr v-for="d in filteredData" :key="d.id" class="report-row">
              <td><strong>{{ d.name }}</strong></td>
              <td>{{ d.category }}</td>
              <td><code>{{ d.serialNumber }}</code></td>
              <td>{{ formatDate(d.purchaseDate) }}</td>
              <td class="num-cell">{{ formatCurrency(d.cost) }}</td>
              <td>{{ d.usefulLifeMonths }} meses</td>
              <td>{{ d.elapsedMonths }} meses</td>
              <td class="num-cell" style="color: #dc2626;">{{ formatCurrency(d.accumulatedDepreciation) }}</td>
              <td class="num-cell" style="font-weight: 600; color: #16a34a;">{{ formatCurrency(d.bookValue) }}</td>
            </tr>
          </template>

          <tr v-if="filteredData.length === 0">
            <td :colspan="reportType === 'assets' || reportType === 'depreciation' ? 9 : 9" class="empty-state">
              No hay datos para mostrar con los filtros aplicados.
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Print Footer -->
    <div class="print-footer" style="margin-top: 40px; border-top: 1px solid var(--border); padding-top: 12px; font-size: 11px; text-align: center; color: var(--text);">
      Este documento es un reporte generado de forma digital y oficial para uso interno y de auditoría empresarial.
    </div>
  </div>
</template>

<style scoped>
/* ─── Layout ─── */
.reports-page {
  padding: 28px 32px;
  max-width: 1200px;
  margin: 0 auto;
  text-align: left;
}

/* ─── Header ─── */
.reports-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}
.reports-header-text { flex: 1; }
.reports-title {
  margin: 0 0 4px;
  font-size: 28px;
  font-weight: 700;
  color: var(--text-h);
  display: flex;
  align-items: center;
  gap: 10px;
}
.reports-title-icon { font-size: 26px; }
.reports-subtitle { margin: 0; font-size: 14px; color: var(--text); }
.reports-header-actions { display: flex; gap: 10px; flex-wrap: wrap; }

/* ─── Buttons ─── */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 16px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: all 0.18s ease;
  white-space: nowrap;
}
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-primary { background: var(--accent); color: #fff; }
.btn-primary:hover:not(:disabled) {
  filter: brightness(1.12);
  box-shadow: 0 4px 14px rgba(170, 59, 255, 0.35);
  transform: translateY(-1px);
}
.btn-ghost {
  background: transparent;
  color: var(--text);
  border: 1px solid var(--border);
}
.btn-ghost:hover:not(:disabled) {
  background: var(--accent-bg);
  color: var(--accent);
  border-color: var(--accent-border);
}
.btn-outline {
  background: transparent;
  color: var(--accent);
  border: 1px solid var(--accent-border);
}
.btn-outline:hover:not(:disabled) {
  background: var(--accent-bg);
  transform: translateY(-1px);
}

/* ─── Report Selector ─── */
.report-selector {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}
.selector-btn {
  padding: 12px 18px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}
.selector-btn:hover {
  background: var(--code-bg);
  color: var(--text-h);
}
.selector-btn--active {
  background: var(--accent-bg);
  color: var(--accent);
  border-color: var(--accent-border);
}

/* ─── Filter Panel ─── */
.filter-panel {
  background: var(--code-bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 24px;
}
.filter-panel-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-h);
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.filter-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}
.filter-field { display: flex; flex-direction: column; }
.filter-label { font-size: 12px; font-weight: 500; color: var(--text); margin-bottom: 6px; }
.filter-input {
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
  color: var(--text-h);
  font-size: 14px;
  box-sizing: border-box;
}
.filter-input:focus { outline: none; border-color: var(--accent); }

/* ─── Metrics Grid ─── */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}
.metric-card {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
}
.metric-val { font-size: 22px; font-weight: 700; color: var(--text-h); margin-bottom: 2px; }
.metric-lbl { font-size: 13px; color: var(--text); }

/* ─── Export Action Bar ─── */
.export-actions-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}
.export-label { font-size: 14px; font-weight: 600; color: var(--text-h); }

/* ─── Table ─── */
.table-wrapper {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
  background: var(--bg);
}
.report-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 1000px;
  font-size: 13.5px;
}
.report-table thead tr {
  background: var(--code-bg);
  border-bottom: 1px solid var(--border);
}
.report-table th {
  padding: 12px 14px;
  text-align: left;
  font-weight: 600;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text);
  white-space: nowrap;
}
.report-row {
  border-bottom: 1px solid var(--border);
}
.report-row:last-child { border-bottom: none; }
.report-table td {
  padding: 12px 14px;
  vertical-align: middle;
  color: var(--text-h);
}
.num-cell { font-family: var(--mono); font-weight: 500; text-align: right; }

/* ─── Skeleton Loader ─── */
.skeleton-table { display: flex; flex-direction: column; gap: 8px; }
.skeleton-row {
  height: 48px;
  border-radius: 8px;
  background: linear-gradient(90deg, var(--border) 25%, var(--code-bg) 50%, var(--border) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

/* ─── Empty state ─── */
.empty-state { text-align: center; padding: 36px 12px !important; color: var(--text); }
.alert-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 8px;
  background: rgba(220, 38, 38, 0.08);
  border: 1px solid rgba(220, 38, 38, 0.25);
  color: #dc2626;
  font-size: 14px;
}

/* ─── Print styling ─── */
.print-header,
.print-footer {
  display: none;
}

@media print {
  body {
    background: #fff !important;
    color: #000 !important;
    font-size: 12pt !important;
  }
  
  .no-print {
    display: none !important;
  }
  
  .export-actions-row {
    display: none !important;
  }
  
  .reports-page {
    padding: 0 !important;
    margin: 0 !important;
    max-width: 100% !important;
    width: 100% !important;
  }

  .print-header,
  .print-footer {
    display: block !important;
  }

  .metrics-grid {
    grid-template-columns: repeat(4, 1fr) !important;
    gap: 12px !important;
    margin-bottom: 24px !important;
  }
  
  .metric-card {
    border: 1px solid #000 !important;
    box-shadow: none !important;
    background: transparent !important;
    padding: 10px !important;
  }
  
  .metric-val {
    font-size: 16pt !important;
    color: #000 !important;
  }
  
  .metric-lbl {
    font-size: 9pt !important;
    color: #333 !important;
  }

  .table-wrapper {
    border: none !important;
    border-radius: 0 !important;
    overflow-x: visible !important;
  }

  .report-table {
    min-width: 100% !important;
    font-size: 10pt !important;
    border: 1px solid #000 !important;
  }

  .report-table th {
    border-bottom: 2px solid #000 !important;
    background: #f0f0f0 !important;
    color: #000 !important;
  }

  .report-row {
    border-bottom: 1px solid #ddd !important;
    page-break-inside: avoid !important;
  }

  .report-table td {
    padding: 8px 10px !important;
  }
}
</style>
