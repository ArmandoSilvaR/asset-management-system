<script setup>
import { computed, onMounted, ref } from 'vue';
import { useAuthStore } from '../stores/auth.store.js';
import { listAssets } from '../api/assets.api.js';
import {
  listMaintenances,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
} from '../api/maintenances.api.js';

const auth = useAuthStore();
const canWrite = computed(() => ['admin', 'manager'].includes(auth.user?.role));
const canUpdateStatus = computed(() => ['admin', 'manager', 'tech'].includes(auth.user?.role));
const isAdmin = computed(() => auth.user?.role === 'admin');

const loading = ref(false);
const saving = ref(false);
const error = ref('');
const successMsg = ref('');
const maintenances = ref([]);
const assets = ref([]);

// Search and Filter state
const search = ref('');
const filterStatus = ref('all');
const filterType = ref('all');

// Modals
const showCreateModal = ref(false);
const showEditModal = ref(false);
const selectedMaint = ref(null);

// Forms
const createForm = ref({
  assetId: '',
  title: '',
  type: 'preventive',
  scheduledDate: '',
  description: '',
  cost: 0,
  technician: '',
});

const editForm = ref({
  status: 'scheduled',
  completedDate: '',
  cost: 0,
  technician: '',
  description: '',
  postMaintenanceStatus: 'available',
});

// Maps and Lists
const assetMap = computed(() => {
  const m = {};
  assets.value.forEach((a) => {
    m[a.id] = a;
  });
  return m;
});

// Status configuration
const statusConfig = {
  scheduled: { label: 'Programado', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.1)', border: 'rgba(59, 130, 246, 0.2)' },
  in_progress: { label: 'En Curso', color: '#d97706', bg: 'rgba(217, 119, 6, 0.1)', border: 'rgba(217, 119, 6, 0.2)' },
  completed: { label: 'Completado', color: '#16a34a', bg: 'rgba(22, 163, 74, 0.1)', border: 'rgba(22, 163, 74, 0.2)' },
  cancelled: { label: 'Cancelado', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.1)', border: 'rgba(220, 38, 38, 0.2)' },
};

const typeLabels = {
  preventive: 'Preventivo',
  corrective: 'Correctivo',
  predictive: 'Predictivo',
  upgrade: 'Actualización',
  other: 'Otro',
};

// Filtered and Sorted Maintenances
const filteredMaintenances = computed(() => {
  const q = search.value.toLowerCase().trim();
  return [...maintenances.value]
    .filter((m) => {
      const asset = assetMap.value[m.assetId];
      const assetName = asset ? asset.name.toLowerCase() : '';
      const assetSerial = asset ? asset.serialNumber.toLowerCase() : '';
      const title = m.title.toLowerCase();
      const tech = (m.technician ?? '').toLowerCase();

      const matchesSearch =
        !q ||
        title.includes(q) ||
        assetName.includes(q) ||
        assetSerial.includes(q) ||
        tech.includes(q);

      const matchesStatus = filterStatus.value === 'all' || m.status === filterStatus.value;
      const matchesType = filterType.value === 'all' || m.type === filterType.value;

      return matchesSearch && matchesStatus && matchesType;
    })
    .sort((a, b) => new Date(b.scheduledDate) - new Date(a.scheduledDate));
});

// KPIs
const totalCost = computed(() => {
  return maintenances.value
    .filter((m) => m.status === 'completed')
    .reduce((sum, m) => sum + (Number(m.cost) || 0), 0);
});

const activeCount = computed(() => {
  return maintenances.value.filter((m) => m.status === 'in_progress').length;
});

const upcomingCount = computed(() => {
  const today = new Date();
  return maintenances.value.filter((m) => m.status === 'scheduled' && new Date(m.scheduledDate) >= today).length;
});

const overdueCount = computed(() => {
  const today = new Date();
  // Set time of today to beginning of day for fair comparison
  today.setHours(0, 0, 0, 0);
  return listMaintenancesScheduledBefore(today).length;
});

function listMaintenancesScheduledBefore(date) {
  return maintenances.value.filter((m) => m.status === 'scheduled' && new Date(m.scheduledDate) < date);
}

// Actions
async function loadData() {
  loading.value = true;
  error.value = '';
  try {
    const [mList, aList] = await Promise.all([listMaintenances(), listAssets()]);
    maintenances.value = mList;
    assets.value = aList;
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al cargar los datos de mantenimiento.';
  } finally {
    loading.value = false;
  }
}

function flashSuccess(msg) {
  successMsg.value = msg;
  setTimeout(() => (successMsg.value = ''), 3000);
}

function openCreate() {
  createForm.value = {
    assetId: '',
    title: '',
    type: 'preventive',
    scheduledDate: new Date().toISOString().substring(0, 16),
    description: '',
    cost: 0,
    technician: '',
  };
  showCreateModal.value = true;
}

async function handleCreate() {
  saving.value = true;
  error.value = '';
  try {
    const payload = {
      ...createForm.value,
      cost: Number(createForm.value.cost) || 0,
    };
    const response = await createMaintenance(payload);
    maintenances.value = [response, ...maintenances.value];
    showCreateModal.value = false;
    flashSuccess('Mantenimiento programado correctamente');
    
    // Refresh data to reflect any changes in asset status if applicable
    await loadData();
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al crear mantenimiento';
  } finally {
    saving.value = false;
  }
}

function openEdit(maint) {
  selectedMaint.value = maint;
  editForm.value = {
    status: maint.status,
    completedDate: maint.completedDate ? maint.completedDate.substring(0, 16) : new Date().toISOString().substring(0, 16),
    cost: maint.cost || 0,
    technician: maint.technician || '',
    description: maint.description || '',
    postMaintenanceStatus: 'available',
  };
  showEditModal.value = true;
}

async function handleUpdate() {
  if (!selectedMaint.value) return;
  saving.value = true;
  error.value = '';
  try {
    const payload = {
      status: editForm.value.status,
      cost: Number(editForm.value.cost) || 0,
      technician: editForm.value.technician || null,
      description: editForm.value.description || null,
    };

    if (editForm.value.status === 'completed') {
      payload.completedDate = new Date(editForm.value.completedDate).toISOString();
      payload.postMaintenanceStatus = editForm.value.postMaintenanceStatus;
    }

    const response = await updateMaintenance(selectedMaint.value.id, payload);
    maintenances.value = maintenances.value.map((m) => m.id === response.id ? response : m);
    showEditModal.value = false;
    flashSuccess('Registro de mantenimiento actualizado');
    
    // Refresh to update assets list state
    await loadData();
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al actualizar mantenimiento';
  } finally {
    saving.value = false;
  }
}

async function handleDelete(maint) {
  if (!confirm(`¿Eliminar la programación de mantenimiento "${maint.title}"?`)) return;
  loading.value = true;
  try {
    await deleteMaintenance(maint.id);
    maintenances.value = maintenances.value.filter((m) => m.id !== maint.id);
    flashSuccess('Programación eliminada');
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al eliminar mantenimiento';
  } finally {
    loading.value = false;
  }
}

const formatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
});

function formatDate(isoStr) {
  if (!isoStr) return '—';
  return new Date(isoStr).toLocaleString('es-MX', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

onMounted(() => {
  loadData();
});
</script>

<template>
  <div class="maint-page">
    <!-- Header -->
    <div class="maint-header">
      <div class="maint-header-text">
        <h1 class="maint-title">
          <span class="maint-title-icon">🛠️</span> Mantenimientos
        </h1>
        <p class="maint-subtitle">Programación y registro de servicios preventivos y correctivos</p>
      </div>
      <div class="maint-header-actions">
        <button class="btn btn-ghost" :disabled="loading" @click="loadData" id="btn-refresh">
          <span class="btn-icon">↺</span> Refrescar
        </button>
        <button v-if="canWrite" class="btn btn-primary" @click="openCreate" id="btn-new-maint">
          <span class="btn-icon">＋</span> Programar Mantenimiento
        </button>
      </div>
    </div>

    <!-- Success toast -->
    <transition name="toast">
      <div v-if="successMsg" class="toast toast-success">
        <span>✓</span> {{ successMsg }}
      </div>
    </transition>

    <!-- Error banner -->
    <div v-if="error && !showCreateModal && !showEditModal" class="alert-error">
      <span>⚠</span> {{ error }}
    </div>

    <!-- KPI Grid -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-icon" style="color: #aa3bff; background: rgba(170,59,255,0.1)">💸</div>
        <div class="kpi-info">
          <div class="kpi-label">Inversión en Mantenimiento</div>
          <div class="kpi-value">{{ formatter.format(totalCost) }}</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="color: #d97706; background: rgba(217,119,6,0.1)">⚙️</div>
        <div class="kpi-info">
          <div class="kpi-label">Mantenimientos en Curso</div>
          <div class="kpi-value">{{ activeCount }}</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="color: #3b82f6; background: rgba(59,130,246,0.1)">📅</div>
        <div class="kpi-info">
          <div class="kpi-label">Próximos Agendados</div>
          <div class="kpi-value">{{ upcomingCount }}</div>
        </div>
      </div>
      <div class="kpi-card" :class="{ 'kpi-card--danger': overdueCount > 0 }">
        <div class="kpi-icon" :style="overdueCount > 0 ? 'color: #dc2626; background: rgba(220,38,38,0.1)' : 'color: #16a34a; background: rgba(22,163,74,0.1)'">⚠️</div>
        <div class="kpi-info">
          <div class="kpi-label">Servicios Atrasados</div>
          <div class="kpi-value">{{ overdueCount }}</div>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="maint-filters">
      <div class="search-wrapper">
        <span class="search-icon">🔍</span>
        <input
          v-model="search"
          type="search"
          placeholder="Buscar por activo, título o técnico..."
          class="search-input"
          id="maint-search"
        />
      </div>
      <select v-model="filterStatus" class="filter-select" id="filter-status">
        <option value="all">Todos los estados</option>
        <option value="scheduled">Programados</option>
        <option value="in_progress">En curso</option>
        <option value="completed">Completados</option>
        <option value="cancelled">Cancelados</option>
      </select>
      <select v-model="filterType" class="filter-select" id="filter-type">
        <option value="all">Todos los tipos</option>
        <option value="preventive">Preventivos</option>
        <option value="corrective">Correctivos</option>
        <option value="predictive">Predictivos</option>
        <option value="upgrade">Actualizaciones</option>
        <option value="other">Otros</option>
      </select>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="skeleton-table">
      <div v-for="n in 5" :key="n" class="skeleton-row"></div>
    </div>

    <!-- Table -->
    <div v-else class="table-wrapper">
      <table class="maint-table">
        <thead>
          <tr>
            <th>Activo</th>
            <th>Título / Razón</th>
            <th>Tipo</th>
            <th>Fecha Programada</th>
            <th>Técnico / Proveedor</th>
            <th>Estado</th>
            <th>Costo</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="m in filteredMaintenances" :key="m.id" class="maint-row">
            <!-- Asset info -->
            <td>
              <div class="asset-cell">
                <span class="asset-name">{{ assetMap[m.assetId]?.name ?? 'Activo no encontrado' }}</span>
                <span class="asset-serial"><code>{{ assetMap[m.assetId]?.serialNumber ?? m.assetId }}</code></span>
              </div>
            </td>
            <!-- Title -->
            <td>
              <div class="title-cell">
                <strong>{{ m.title }}</strong>
                <span v-if="m.description" class="desc-preview" :title="m.description">
                  {{ m.description.length > 50 ? m.description.substring(0, 48) + '...' : m.description }}
                </span>
              </div>
            </td>
            <!-- Type -->
            <td>
              <span class="type-badge">{{ typeLabels[m.type] }}</span>
            </td>
            <!-- Date -->
            <td>
              <span class="date-text">{{ formatDate(m.scheduledDate) }}</span>
            </td>
            <!-- Tech -->
            <td>
              <span>{{ m.technician ?? 'No asignado' }}</span>
            </td>
            <!-- Status -->
            <td>
              <span
                class="status-badge"
                :style="{
                  color: statusConfig[m.status]?.color,
                  backgroundColor: statusConfig[m.status]?.bg,
                  borderColor: statusConfig[m.status]?.border
                }"
              >
                {{ statusConfig[m.status]?.label }}
              </span>
            </td>
            <!-- Cost -->
            <td>
              <span class="cost-text">{{ formatter.format(m.cost) }}</span>
            </td>
            <!-- Actions -->
            <td>
              <div style="display: flex; gap: 6px;">
                <button
                  v-if="canUpdateStatus"
                  class="btn btn-sm btn-outline"
                  @click="openEdit(m)"
                >
                  Gestionar
                </button>
                <button
                  v-if="canWrite"
                  class="btn btn-sm btn-ghost"
                  style="color: #dc2626;"
                  @click="handleDelete(m)"
                >
                  Eliminar
                </button>
              </div>
            </td>
          </tr>
          <tr v-if="filteredMaintenances.length === 0">
            <td colspan="8" class="empty-state">
              <div class="empty-icon">🛠️</div>
              <div>No se encontraron registros de mantenimiento.</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Create Modal -->
    <transition name="modal">
      <div v-if="showCreateModal" class="modal-overlay" @click.self="showCreateModal = false">
        <div class="modal-box" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2 class="modal-title">➕ Programar Mantenimiento</h2>
            <button class="modal-close" @click="showCreateModal = false">✕</button>
          </div>

          <div v-if="error" class="alert-error" style="margin: 0 0 16px;">
            <span>⚠</span> {{ error }}
          </div>

          <form @submit.prevent="handleCreate" class="modal-form">
            <div class="form-field">
              <label class="form-label" for="c-asset">Activo <span class="required">*</span></label>
              <select id="c-asset" v-model="createForm.assetId" required class="form-input">
                <option value="" disabled>Seleccione un activo...</option>
                <option v-for="a in assets" :key="a.id" :value="a.id" :disabled="a.status === 'retired'">
                  {{ a.name }} (Serie: {{ a.serialNumber }} - {{ a.status }})
                </option>
              </select>
            </div>

            <div class="form-field">
              <label class="form-label" for="c-title">Título / Razón de Mantenimiento <span class="required">*</span></label>
              <input
                id="c-title"
                v-model="createForm.title"
                required
                type="text"
                class="form-input"
                placeholder="Ej. Cambio de bujías, Calibración anual..."
              />
            </div>

            <div class="form-row">
              <div class="form-field">
                <label class="form-label" for="c-type">Tipo de Servicio <span class="required">*</span></label>
                <select id="c-type" v-model="createForm.type" required class="form-input">
                  <option value="preventive">Preventivo</option>
                  <option value="corrective">Correctivo</option>
                  <option value="predictive">Predictivo</option>
                  <option value="upgrade">Actualización / Mejora</option>
                  <option value="other">Otro</option>
                </select>
              </div>

              <div class="form-field">
                <label class="form-label" for="c-date">Fecha Programada <span class="required">*</span></label>
                <input
                  id="c-date"
                  v-model="createForm.scheduledDate"
                  required
                  type="datetime-local"
                  class="form-input"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="form-field">
                <label class="form-label" for="c-cost">Costo Estimado (MXN)</label>
                <input
                  id="c-cost"
                  v-model="createForm.cost"
                  type="number"
                  step="0.01"
                  min="0"
                  class="form-input"
                />
              </div>

              <div class="form-field">
                <label class="form-label" for="c-tech">Técnico / Proveedor</label>
                <input
                  id="c-tech"
                  v-model="createForm.technician"
                  type="text"
                  class="form-input"
                  placeholder="Ej. ServisCorp, Juan Pérez..."
                />
              </div>
            </div>

            <div class="form-field">
              <label class="form-label" for="c-desc">Notas / Descripción</label>
              <textarea
                id="c-desc"
                v-model="createForm.description"
                class="form-input"
                rows="3"
                placeholder="Detalle los síntomas, el alcance de la inspección o partes requeridas..."
              ></textarea>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" @click="showCreateModal = false" :disabled="saving">
                Cancelar
              </button>
              <button type="submit" class="btn btn-primary" :disabled="saving">
                <span v-if="saving" class="spinner"></span>
                {{ saving ? 'Programando...' : 'Programar' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </transition>

    <!-- Edit/Manage Modal -->
    <transition name="modal">
      <div v-if="showEditModal" class="modal-overlay" @click.self="showEditModal = false">
        <div class="modal-box" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2 class="modal-title">⚙️ Gestionar Mantenimiento</h2>
            <button class="modal-close" @click="showEditModal = false">✕</button>
          </div>

          <div v-if="error" class="alert-error" style="margin: 0 0 16px;">
            <span>⚠</span> {{ error }}
          </div>

          <div class="maint-summary-card">
            <h4>{{ selectedMaint?.title }}</h4>
            <p>
              Activo: <strong>{{ assetMap[selectedMaint?.assetId]?.name }}</strong> (Serie: {{ assetMap[selectedMaint?.assetId]?.serialNumber }})
            </p>
            <p>Fecha programada: {{ formatDate(selectedMaint?.scheduledDate) }}</p>
            <p>Tipo: {{ typeLabels[selectedMaint?.type] }}</p>
          </div>

          <form @submit.prevent="handleUpdate" class="modal-form">
            <div class="form-field">
              <label class="form-label" for="e-status">Estado de Mantenimiento <span class="required">*</span></label>
              <select id="e-status" v-model="editForm.status" required class="form-input">
                <option value="scheduled">Programado</option>
                <option value="in_progress">En Curso (El activo cambiará a 'Mantenimiento')</option>
                <option value="completed">Completado</option>
                <option value="cancelled">Cancelado</option>
              </select>
            </div>

            <!-- Fields if completed -->
            <div v-if="editForm.status === 'completed'" class="completion-fields">
              <div class="form-row">
                <div class="form-field">
                  <label class="form-label" for="e-compdate">Fecha de Finalización <span class="required">*</span></label>
                  <input
                    id="e-compdate"
                    v-model="editForm.completedDate"
                    required
                    type="datetime-local"
                    class="form-input"
                  />
                </div>
                <div class="form-field">
                  <label class="form-label" for="e-poststatus">Estado Final del Activo <span class="required">*</span></label>
                  <select id="e-poststatus" v-model="editForm.postMaintenanceStatus" required class="form-input">
                    <option value="available">Disponible (Recomendado)</option>
                    <option value="retired">Retirado (Por daños irreparables)</option>
                  </select>
                </div>
              </div>
            </div>

            <div class="form-row">
              <div class="form-field">
                <label class="form-label" for="e-cost">Costo Final (MXN)</label>
                <input
                  id="e-cost"
                  v-model="editForm.cost"
                  type="number"
                  step="0.01"
                  min="0"
                  class="form-input"
                />
              </div>

              <div class="form-field">
                <label class="form-label" for="e-tech">Técnico encargado</label>
                <input
                  id="e-tech"
                  v-model="editForm.technician"
                  type="text"
                  class="form-input"
                />
              </div>
            </div>

            <div class="form-field">
              <label class="form-label" for="e-desc">Notas del Servicio / Diagnóstico</label>
              <textarea
                id="e-desc"
                v-model="editForm.description"
                class="form-input"
                rows="3"
                placeholder="Escriba los detalles de lo realizado, refacciones cambiadas, etc..."
              ></textarea>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" @click="showEditModal = false" :disabled="saving">
                Cancelar
              </button>
              <button type="submit" class="btn btn-primary" :disabled="saving">
                <span v-if="saving" class="spinner"></span>
                {{ saving ? 'Guardando...' : 'Guardar Cambios' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </transition>
  </div>
</template>

<style scoped>
/* ─── Layout ─── */
.maint-page {
  padding: 28px 32px;
  max-width: 1200px;
  margin: 0 auto;
  text-align: left;
}

/* ─── Header ─── */
.maint-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}
.maint-header-text { flex: 1; }
.maint-title {
  margin: 0 0 4px;
  font-size: 28px;
  font-weight: 700;
  color: var(--text-h);
  display: flex;
  align-items: center;
  gap: 10px;
}
.maint-title-icon { font-size: 26px; }
.maint-subtitle { margin: 0; font-size: 14px; color: var(--text); }
.maint-header-actions { display: flex; gap: 10px; flex-wrap: wrap; }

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
.btn-primary {
  background: var(--accent);
  color: #fff;
}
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
.btn-sm { padding: 5px 12px; font-size: 13px; }
.btn-icon { font-size: 16px; line-height: 1; }

/* ─── KPI Grid ─── */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}
.kpi-card {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 18px;
  display: flex;
  align-items: center;
  gap: 16px;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.03);
  transition: all 0.2s;
}
.kpi-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow);
}
.kpi-card--danger {
  border-color: rgba(220, 38, 38, 0.3);
  background: rgba(220, 38, 38, 0.02);
}
.kpi-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}
.kpi-info { flex: 1; }
.kpi-label { color: var(--text); font-size: 13px; margin-bottom: 2px; }
.kpi-value { color: var(--text-h); font-size: 22px; font-weight: 700; }

/* ─── Filters ─── */
.maint-filters {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}
.search-wrapper {
  position: relative;
  flex: 1;
  min-width: 220px;
}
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
  transition: all 0.18s;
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
.filter-select:focus { outline: none; border-color: var(--accent); }

/* ─── Table ─── */
.table-wrapper {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
}
.maint-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 900px;
  font-size: 14px;
}
.maint-table thead tr {
  background: var(--code-bg);
  border-bottom: 1px solid var(--border);
}
.maint-table th {
  padding: 12px 14px;
  text-align: left;
  font-weight: 600;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text);
}
.maint-row {
  border-bottom: 1px solid var(--border);
  transition: background 0.15s;
}
.maint-row:last-child { border-bottom: none; }
.maint-row:hover { background: var(--accent-bg); }
.maint-table td { padding: 12px 14px; vertical-align: middle; }

/* Cells formatting */
.asset-cell { display: flex; flex-direction: column; }
.asset-name { font-weight: 600; color: var(--text-h); }
.asset-serial { font-size: 12px; color: var(--text); margin-top: 2px; }
.title-cell { display: flex; flex-direction: column; }
.desc-preview { font-size: 12px; color: var(--text); margin-top: 2px; }

.status-badge {
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
  border: 1px solid transparent;
  display: inline-block;
  white-space: nowrap;
}
.type-badge {
  font-size: 12px;
  background: var(--code-bg);
  padding: 3px 8px;
  border-radius: 5px;
  color: var(--text-h);
  border: 1px solid var(--border);
}
.date-text { font-size: 13px; color: var(--text-h); }
.cost-text { font-family: var(--mono); font-weight: 600; color: var(--text-h); }

/* ─── Skeleton Loader ─── */
.skeleton-table { display: flex; flex-direction: column; gap: 8px; }
.skeleton-row {
  height: 52px;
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
.empty-state {
  text-align: center;
  padding: 48px 24px !important;
  color: var(--text);
  font-size: 14px;
}
.empty-icon { font-size: 32px; margin-bottom: 8px; opacity: 0.5; }

/* ─── Alerts & Toast ─── */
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
.toast {
  position: fixed;
  bottom: 28px;
  right: 28px;
  z-index: 9999;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}
.toast-success { background: #16a34a; color: #fff; }
.toast-enter-active, .toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(12px); }

/* ─── Modal ─── */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(2px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.modal-box {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  width: 100%;
  max-width: 580px;
  padding: 24px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  max-height: 90vh;
  overflow-y: auto;
}
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.modal-title { margin: 0; font-size: 20px; font-weight: 600; color: var(--text-h); }
.modal-close { background: none; border: none; font-size: 18px; cursor: pointer; color: var(--text); }

.modal-form { display: flex; flex-direction: column; gap: 14px; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
@media (max-width: 480px) { .form-row { grid-template-columns: 1fr; } }

.form-field { display: flex; flex-direction: column; }
.form-label { margin-bottom: 6px; font-weight: 500; font-size: 13px; color: var(--text-h); }
.required { color: #dc2626; }
.form-input {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
  color: var(--text-h);
  font-size: 14px;
  box-sizing: border-box;
}
.form-input:focus { outline: none; border-color: var(--accent); }

.maint-summary-card {
  background: var(--code-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 12px 16px;
  margin-bottom: 14px;
  font-size: 13px;
}
.maint-summary-card h4 { margin: 0 0 6px; font-size: 14px; color: var(--text-h); }
.maint-summary-card p { margin: 2px 0; color: var(--text); }

.completion-fields {
  background: rgba(22, 163, 74, 0.03);
  border: 1px solid rgba(22, 163, 74, 0.2);
  border-radius: 8px;
  padding: 14px;
  margin-bottom: 2px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  border-top: 1px solid var(--border);
  padding-top: 16px;
  margin-top: 6px;
}

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-radius: 50%;
  border-top-color: #fff;
  animation: spin 0.8s linear infinite;
  display: inline-block;
  margin-right: 4px;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
