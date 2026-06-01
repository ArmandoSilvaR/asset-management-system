<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { listLogs } from '../api/logs.api.js';

/* ─── State ─── */
const loading = ref(false);
const error = ref('');
const logs = ref([]);
const total = ref(0);
const page = ref(1);
const limit = ref(20);

/* ─── Filter States ─── */
const searchActor = ref('');
const searchAction = ref('');
const filterCategory = ref('');
const startDate = ref('');
const endDate = ref('');

/* ─── Expand Row State ─── */
const expandedLogId = ref(null);

/* ─── Metrics ─── */
const lastLogTime = computed(() => {
  if (logs.value.length === 0) return '—';
  const firstLog = logs.value[0];
  return new Date(firstLog.createdAt).toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
});

const criticalCount = computed(() => {
  // Count deletions, failed logins or updates of assets in the current page
  return logs.value.filter(log => 
    log.action.includes('failed') || 
    log.action.includes('delete') || 
    log.action.includes('retired')
  ).length;
});

const loginCount = computed(() => {
  return logs.value.filter(log => log.action === 'auth.login.success').length;
});

/* ─── API Retrieval ─── */
async function fetchLogs() {
  loading.value = true;
  error.value = '';
  try {
    // Build the action filter query parameter
    let actionQuery = searchAction.value.trim();
    if (filterCategory.value) {
      if (actionQuery) {
        // If there's already a search action, let it stand, or combine if it doesn't match the category.
        // For simplicity, we search for the specific action, but if not matching category we can fallback.
      } else {
        actionQuery = filterCategory.value; // e.g. 'auth' or 'asset'
      }
    }

    const result = await listLogs({
      action: actionQuery || undefined,
      actorEmail: searchActor.value.trim() || undefined,
      startDate: startDate.value || undefined,
      endDate: endDate.value || undefined,
      page: page.value,
      limit: limit.value
    });

    logs.value = result.data;
    total.value = result.total;
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al obtener la bitácora de auditoría';
  } finally {
    loading.value = false;
  }
}

/* ─── Debounced Search Handler ─── */
let debounceTimeout = null;
function handleSearchInput() {
  clearTimeout(debounceTimeout);
  debounceTimeout = setTimeout(() => {
    page.value = 1;
    fetchLogs();
  }, 400);
}

function handleCategoryChange() {
  // Clear the subaction search if it is not matching the category, or just reset page and fetch
  page.value = 1;
  fetchLogs();
}

function clearFilters() {
  searchActor.value = '';
  searchAction.value = '';
  filterCategory.value = '';
  startDate.value = '';
  endDate.value = '';
  page.value = 1;
  fetchLogs();
}

/* ─── Pagination Handlers ─── */
const totalPages = computed(() => Math.ceil(total.value / limit.value) || 1);

function prevPage() {
  if (page.value > 1) {
    page.value--;
    expandedLogId.value = null;
  }
}

function nextPage() {
  if (page.value < totalPages.value) {
    page.value++;
    expandedLogId.value = null;
  }
}

function toggleExpand(id) {
  expandedLogId.value = expandedLogId.value === id ? null : id;
}

/* ─── Formatters ─── */
function formatDate(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

function formatAction(action) {
  const mapping = {
    'auth.login.success': 'Sesión iniciada',
    'auth.login.failed': 'Intento de sesión fallido',
    'asset.created': 'Activo registrado',
    'asset.updated': 'Activo modificado',
    'asset.assigned': 'Activo asignado',
    'maintenance.created': 'Mantenimiento programado',
    'maintenance.updated': 'Mantenimiento actualizado',
    'maintenance.deleted': 'Mantenimiento eliminado',
    'report.generated': 'Reporte exportado',
    'user.created': 'Usuario creado',
    'user.updated': 'Usuario modificado',
    'employee.created': 'Empleado registrado',
    'employee.updated': 'Empleado modificado',
    'department.created': 'Departamento creado',
    'department.updated': 'Departamento modificado',
  };
  return mapping[action] ?? action;
}

function getActionClass(action) {
  if (action.includes('failed') || action.includes('delete') || action.includes('retired')) {
    return 'badge-danger';
  }
  if (action.includes('success') || action.includes('created') || action.includes('success')) {
    return 'badge-success';
  }
  if (action.startsWith('auth.')) return 'badge-auth';
  if (action.startsWith('asset.')) return 'badge-asset';
  if (action.startsWith('maintenance.')) return 'badge-maintenance';
  if (action.startsWith('report.')) return 'badge-report';
  return 'badge-secondary';
}

function getFriendlyMetadataSummary(log) {
  const meta = log.metadata ?? {};
  if (log.action === 'auth.login.failed') {
    return `Intento fallido desde IP ${meta.ip ?? 'Desconocida'}`;
  }
  if (log.action === 'auth.login.success') {
    return `Sesión iniciada desde IP ${meta.ip ?? 'Desconocida'}`;
  }
  if (log.action === 'asset.created') {
    return `Nuevo activo ID: ${meta.assetId?.substring(0, 8)}... Serie: ${meta.serialNumber ?? '—'}`;
  }
  if (log.action === 'asset.assigned') {
    return `Asignado a: ${meta.employeeId ? 'Empleado' : meta.deptId ? 'Departamento' : 'Ninguno'}`;
  }
  if (log.action === 'report.generated') {
    return `Reporte tipo: ${meta.type ?? 'general'}`;
  }
  if (meta.changed) {
    const keys = Object.keys(meta.changed).filter(k => meta.changed[k] !== undefined);
    if (keys.length > 0) {
      return `Modificó: ${keys.join(', ')}`;
    }
  }
  if (meta.title) {
    return `Título: "${meta.title}"`;
  }
  if (meta.name) {
    return `Nombre: "${meta.name}"`;
  }
  return 'Ver detalles en JSON';
}

onMounted(fetchLogs);

/* ─── Watchers ─── */
watch(page, fetchLogs);
watch(limit, () => {
  page.value = 1;
  fetchLogs();
});
watch([startDate, endDate], () => {
  page.value = 1;
  fetchLogs();
});
</script>

<template>
  <div class="logs-page">
    <!-- Header -->
    <div class="logs-header">
      <div class="logs-header-text">
        <h1 class="logs-title">
          <span class="logs-title-icon">🛡️</span> Bitácora de Auditoría
        </h1>
        <p class="logs-subtitle">Registro de operaciones críticas y actividades realizadas por los usuarios.</p>
      </div>
      <div class="logs-header-actions">
        <button class="btn btn-ghost" :disabled="loading" @click="fetchLogs" id="btn-refresh-logs">
          <span class="btn-icon">↺</span> Sincronizar
        </button>
        <button class="btn btn-outline" @click="clearFilters" id="btn-clear-logs">
          Limpiar filtros
        </button>
      </div>
    </div>

    <!-- Quick Stats -->
    <div class="logs-stats-grid">
      <div class="stat-card">
        <div class="stat-icon" style="color: var(--accent); background: var(--accent-bg)">📝</div>
        <div class="stat-info">
          <div class="stat-label">Eventos Filtrados</div>
          <div v-if="loading" class="skeleton skeleton-text"></div>
          <div v-else class="stat-value">{{ total }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="color: #10b981; background: rgba(16,185,129,0.12)">🔑</div>
        <div class="stat-info">
          <div class="stat-label">Inicios de Sesión (Pág.)</div>
          <div v-if="loading" class="skeleton skeleton-text"></div>
          <div v-else class="stat-value">{{ loginCount }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="color: #dc2626; background: rgba(220,38,38,0.12)">⚠</div>
        <div class="stat-info">
          <div class="stat-label">Eventos Críticos / Fallas (Pág.)</div>
          <div v-if="loading" class="skeleton skeleton-text"></div>
          <div v-else class="stat-value">{{ criticalCount }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="color: #3b82f6; background: rgba(59,130,246,0.12)">⏱️</div>
        <div class="stat-info">
          <div class="stat-label">Último Evento Recibido</div>
          <div v-if="loading" class="skeleton skeleton-text"></div>
          <div v-else class="stat-value" style="font-size: 20px;">{{ lastLogTime }}</div>
        </div>
      </div>
    </div>

    <!-- Error Alert -->
    <div v-if="error" class="alert-error">
      <span>⚠</span> {{ error }}
    </div>

    <!-- Filter Bar -->
    <div class="logs-filters">
      <div class="filter-field search-wrapper">
        <span class="search-icon">🔍</span>
        <input
          v-model="searchActor"
          type="search"
          placeholder="Buscar por correo de usuario..."
          class="search-input"
          @input="handleSearchInput"
          id="logs-filter-actor"
        />
      </div>

      <select 
        v-model="filterCategory" 
        class="filter-select" 
        @change="handleCategoryChange"
        id="logs-filter-category"
      >
        <option value="">Todas las categorías</option>
        <option value="auth">Autenticación (auth)</option>
        <option value="asset">Activos (asset)</option>
        <option value="maintenance">Mantenimientos (maintenance)</option>
        <option value="report">Reportes (report)</option>
        <option value="user">Usuarios del sistema (user)</option>
        <option value="employee">Empleados (employee)</option>
        <option value="department">Departamentos (department)</option>
      </select>

      <div class="filter-field subaction-wrapper">
        <input
          v-model="searchAction"
          type="text"
          placeholder="Buscar acción (ej. success, created)..."
          class="search-input compact"
          @input="handleSearchInput"
          id="logs-filter-action"
        />
      </div>

      <div class="date-range-fields">
        <div class="date-field">
          <span class="date-label">Desde:</span>
          <input 
            v-model="startDate" 
            type="date" 
            class="filter-date" 
            id="logs-filter-start"
          />
        </div>
        <div class="date-field">
          <span class="date-label">Hasta:</span>
          <input 
            v-model="endDate" 
            type="date" 
            class="filter-date" 
            id="logs-filter-end"
          />
        </div>
      </div>
    </div>

    <!-- Loading Skeleton Table -->
    <div v-if="loading" class="skeleton-table">
      <div v-for="n in 8" :key="n" class="skeleton-row"></div>
    </div>

    <!-- Main Table -->
    <div v-else class="logs-table-wrapper">
      <table class="logs-table">
        <thead>
          <tr>
            <th style="width: 200px;">Fecha y Hora</th>
            <th style="width: 260px;">Usuario / Actor</th>
            <th style="width: 180px;">Acción</th>
            <th>Resumen de Actividad</th>
            <th style="width: 100px; text-align: center;">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="log in logs" :key="log.id">
            <!-- Normal Row -->
            <tr 
              class="log-row" 
              :class="{ 'log-row--expanded': expandedLogId === log.id }"
              @click="toggleExpand(log.id)"
            >
              <td class="date-cell">
                {{ formatDate(log.createdAt) }}
              </td>
              <td>
                <div class="actor-cell">
                  <div class="actor-avatar">
                    {{ log.actorEmail[0]?.toUpperCase() ?? 'S' }}
                  </div>
                  <span class="actor-email" :title="log.actorEmail">{{ log.actorEmail }}</span>
                </div>
              </td>
              <td>
                <span class="badge" :class="getActionClass(log.action)">
                  {{ formatAction(log.action) }}
                </span>
              </td>
              <td class="summary-cell text-muted">
                {{ getFriendlyMetadataSummary(log) }}
              </td>
              <td class="action-cell-btn" style="text-align: center;">
                <button class="btn-toggle-expand" aria-label="Expandir fila">
                  {{ expandedLogId === log.id ? '▲ Ocultar' : '▼ Detalles' }}
                </button>
              </td>
            </tr>

            <!-- Expanded Details Row -->
            <tr v-if="expandedLogId === log.id" class="details-row">
              <td colspan="5">
                <div class="details-container">
                  <div class="details-meta-grid">
                    <div class="meta-section">
                      <h3 class="details-subtitle">Detalles del Evento</h3>
                      <ul class="meta-list">
                        <li><strong>ID de Auditoría:</strong> <code>{{ log.id }}</code></li>
                        <li><strong>Identificador de Actor:</strong> <code>{{ log.actorUserId ?? 'N/A' }}</code></li>
                        <li><strong>Clave de Acción:</strong> <code>{{ log.action }}</code></li>
                        <li><strong>Marca de Tiempo:</strong> <code>{{ log.createdAt }}</code></li>
                      </ul>
                    </div>
                    
                    <div class="meta-section">
                      <h3 class="details-subtitle">Navegador e IP</h3>
                      <ul class="meta-list">
                        <li><strong>Dirección IP:</strong> <span>{{ log.metadata?.ip ?? 'No registrada' }}</span></li>
                        <li><strong>Cliente/User Agent:</strong> <span class="ua-text" :title="log.metadata?.userAgent">{{ log.metadata?.userAgent ?? 'No registrado' }}</span></li>
                      </ul>
                    </div>
                  </div>

                  <div class="json-metadata-section" v-if="log.metadata && Object.keys(log.metadata).length > 0">
                    <h3 class="details-subtitle">Metadatos de Operación (JSON)</h3>
                    <pre class="json-box"><code>{{ JSON.stringify(log.metadata, null, 2) }}</code></pre>
                  </div>
                </div>
              </td>
            </tr>
          </template>

          <!-- Empty State -->
          <tr v-if="logs.length === 0">
            <td colspan="5" class="empty-state">
              <div class="empty-icon">🛡️</div>
              <div>No se encontraron registros de auditoría que coincidan con los filtros aplicados.</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div v-if="!loading && logs.length > 0" class="logs-pagination">
      <div class="pagination-info">
        Mostrando registros <strong>{{ (page - 1) * limit + 1 }}</strong> - 
        <strong>{{ Math.min(page * limit, total) }}</strong> de <strong>{{ total }}</strong>
      </div>

      <div class="pagination-controls">
        <select v-model="limit" class="page-size-select" id="logs-page-size">
          <option :value="10">10 por página</option>
          <option :value="20">20 por página</option>
          <option :value="50">50 por página</option>
          <option :value="100">100 por página</option>
        </select>

        <button 
          class="btn-page" 
          :disabled="page === 1" 
          @click="prevPage"
          id="btn-logs-prev"
        >
          ◀ Anterior
        </button>
        <span class="page-indicator">Página <strong>{{ page }}</strong> de <strong>{{ totalPages }}</strong></span>
        <button 
          class="btn-page" 
          :disabled="page === totalPages" 
          @click="nextPage"
          id="btn-logs-next"
        >
          Siguiente ▶
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ─── Layout ─── */
.logs-page {
  padding: 28px 32px;
  max-width: 1280px;
  margin: 0 auto;
}
@media (max-width: 768px) {
  .logs-page { padding: 16px; }
}

/* ─── Header ─── */
.logs-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 28px;
  flex-wrap: wrap;
}
.logs-header-text { flex: 1; }
.logs-title {
  margin: 0 0 4px;
  font-size: 28px;
  font-weight: 700;
  color: var(--text-h);
  display: flex;
  align-items: center;
  gap: 10px;
}
.logs-title-icon { font-size: 26px; }
.logs-subtitle { margin: 0; font-size: 14px; color: var(--text); }
.logs-header-actions { display: flex; gap: 10px; flex-wrap: wrap; }

/* ─── Stats Grid ─── */
.logs-stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}
.stat-card {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.02);
}
.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}
.stat-info { flex: 1; }
.stat-label { color: var(--text); font-size: 12px; font-weight: 500; margin-bottom: 2px; }
.stat-value { color: var(--text-h); font-size: 24px; font-weight: 700; line-height: 1.1; }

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
}

/* ─── Filter Bar ─── */
.logs-filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: 20px;
}
.filter-field {
  display: flex;
  align-items: center;
  position: relative;
}
.search-wrapper { flex: 2; min-width: 240px; }
.subaction-wrapper { flex: 1.2; min-width: 180px; }
.search-icon {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 14px;
  pointer-events: none;
}
.search-input {
  width: 100%;
  padding: 9px 12px 9px 36px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text-h);
  font-size: 14px;
  box-sizing: border-box;
  transition: border-color 0.18s, box-shadow 0.18s;
}
.search-input.compact {
  padding-left: 12px;
}
.search-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-bg);
}
.filter-select {
  padding: 9px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text-h);
  font-size: 14px;
  cursor: pointer;
  transition: border-color 0.18s;
}
.filter-select:focus {
  outline: none;
  border-color: var(--accent);
}
.date-range-fields {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.date-field {
  display: flex;
  align-items: center;
  gap: 6px;
}
.date-label {
  font-size: 13px;
  color: var(--text);
  white-space: nowrap;
}
.filter-date {
  padding: 8px 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text-h);
  font-size: 13px;
  outline: none;
}
.filter-date:focus {
  border-color: var(--accent);
}

/* ─── Table ─── */
.logs-table-wrapper {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.02);
}
.logs-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 900px;
  font-size: 14px;
}
.logs-table thead tr {
  background: var(--code-bg);
  border-bottom: 1px solid var(--border);
}
.logs-table th {
  padding: 12px 16px;
  text-align: left;
  font-weight: 600;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text);
}
.log-row {
  border-bottom: 1px solid var(--border);
  cursor: pointer;
  transition: background 0.15s;
}
.log-row:hover {
  background: var(--accent-bg);
}
.log-row--expanded {
  background: var(--accent-bg);
  border-bottom-color: transparent;
}
.logs-table td {
  padding: 12px 16px;
  vertical-align: middle;
}
.date-cell {
  font-family: var(--mono);
  font-size: 13px;
  color: var(--text-h);
}

/* Actor Cell styling */
.actor-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.actor-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--border);
  color: var(--text-h);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 12px;
  flex-shrink: 0;
}
.actor-email {
  font-weight: 500;
  color: var(--text-h);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 210px;
}

/* Badges styling */
.badge {
  font-size: 11px;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 12px;
  text-transform: capitalize;
  display: inline-block;
  white-space: nowrap;
}
.badge-success { background: rgba(34, 197, 94, 0.12); color: #16a34a; border: 1px solid rgba(34, 197, 94, 0.25); }
.badge-danger { background: rgba(220, 38, 38, 0.12); color: #dc2626; border: 1px solid rgba(220, 38, 38, 0.25); }
.badge-auth { background: rgba(16, 185, 129, 0.12); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.25); }
.badge-asset { background: rgba(59, 130, 246, 0.12); color: #3b82f6; border: 1px solid rgba(59, 130, 246, 0.25); }
.badge-maintenance { background: rgba(245, 158, 11, 0.12); color: #d97706; border: 1px solid rgba(245, 158, 11, 0.25); }
.badge-report { background: rgba(139, 92, 246, 0.12); color: #8b5cf6; border: 1px solid rgba(139, 92, 246, 0.25); }
.badge-secondary { background: var(--code-bg); color: var(--text); border: 1px solid var(--border); }

.summary-cell {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 320px;
}
.text-muted { color: var(--text); opacity: 0.85; }

.btn-toggle-expand {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text);
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s;
}
.log-row:hover .btn-toggle-expand {
  border-color: var(--accent-border);
  color: var(--accent);
}

/* Details Row */
.details-row {
  background: var(--code-bg);
  border-bottom: 1px solid var(--border);
}
.details-row td {
  padding: 0 !important;
}
.details-container {
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.details-meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
}
@media (max-width: 768px) {
  .details-meta-grid { grid-template-columns: 1fr; gap: 12px; }
}
.details-subtitle {
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  color: var(--text-h);
  margin: 0 0 8px;
  letter-spacing: 0.05em;
}
.meta-list {
  list-style: none;
  padding: 0;
  margin: 0;
  font-size: 13px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.meta-list li {
  display: flex;
  gap: 8px;
  align-items: baseline;
}
.meta-list code {
  font-size: 12px;
}
.ua-text {
  font-size: 12px;
  color: var(--text);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.json-metadata-section {
  display: flex;
  flex-direction: column;
}
.json-box {
  background: #1e1e24;
  color: #a3e635;
  border-radius: 8px;
  padding: 12px;
  font-size: 12px;
  font-family: var(--mono);
  overflow-x: auto;
  margin: 0;
  border: 1px solid #2e303a;
  max-height: 250px;
}

/* ─── Skeleton ─── */
.skeleton-table { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
.skeleton-row {
  height: 52px;
  border-radius: 8px;
  background: linear-gradient(90deg, var(--border) 25%, var(--code-bg) 50%, var(--border) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}
.skeleton-text {
  height: 20px;
  width: 60px;
  border-radius: 6px;
}
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.empty-state {
  text-align: center;
  padding: 48px !important;
  color: var(--text);
}
.empty-icon { font-size: 32px; margin-bottom: 8px; opacity: 0.5; }

/* ─── Pagination ─── */
.logs-pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 20px;
  flex-wrap: wrap;
  gap: 16px;
  font-size: 13px;
}
.pagination-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}
.page-size-select {
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text-h);
  font-size: 13px;
  outline: none;
}
.btn-page {
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--bg);
  color: var(--text-h);
  cursor: pointer;
  font-weight: 500;
  transition: all 0.15s;
}
.btn-page:hover:not(:disabled) {
  border-color: var(--accent);
  background: var(--accent-bg);
  color: var(--accent);
}
.btn-page:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* ─── Errors ─── */
.alert-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 8px;
  background: rgba(220, 38, 38, 0.09);
  border: 1px solid rgba(220, 38, 38, 0.3);
  color: #dc2626;
  font-size: 14px;
  margin-bottom: 14px;
}
</style>
