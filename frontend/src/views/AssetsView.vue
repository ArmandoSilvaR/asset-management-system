<script setup>
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { listAssets, deleteAsset, assignAsset } from '../api/assets.api.js';
import { listEmployees } from '../api/employees.api.js';
import { listDepartments } from '../api/departments.api.js';
import { listMaintenances } from '../api/maintenances.api.js';
import { useAuthStore } from '../stores/auth.store.js';

const auth = useAuthStore();
const canWrite = computed(() => ['admin', 'manager'].includes(auth.user?.role));
const isAdmin = computed(() => auth.user?.role === 'admin');

const loading = ref(false);
const error = ref('');
const assets = ref([]);
const employees = ref([]);
const departments = ref([]);

const showModal = ref(false);
const assignTarget = ref(null);
const assignForm = ref({ employeeId: '', deptId: '', notes: '' });
const assigning = ref(false);

const empMap = computed(() => {
  const m = {};
  employees.value.forEach((e) => {
    m[e.id] = `${e.firstName} ${e.lastName}`;
  });
  return m;
});

const deptMap = computed(() => {
  const m = {};
  departments.value.forEach((d) => {
    m[d.id] = d.name;
  });
  return m;
});

const sortedAssets = computed(() =>
  [...assets.value].sort((a, b) => String(a.name).localeCompare(String(b.name))),
);

async function refresh() {
  loading.value = true;
  error.value = '';
  try {
    const [as, emps, depts] = await Promise.all([
      listAssets(),
      listEmployees().catch(() => []),
      listDepartments().catch(() => []),
    ]);
    assets.value = as;
    employees.value = emps;
    departments.value = depts;
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to load data';
  } finally {
    loading.value = false;
  }
}

async function onDelete(a) {
  if (!confirm(`Eliminar activo ${a.name} (${a.serialNumber})?`)) return;
  loading.value = true;
  error.value = '';
  try {
    await deleteAsset(a.id);
    assets.value = assets.value.filter((x) => x.id !== a.id);
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to delete asset';
  } finally {
    loading.value = false;
  }
}

function openAssignModal(a) {
  assignTarget.value = a;
  assignForm.value = {
    employeeId: a.assignedToEmployeeId ?? '',
    deptId: a.assignedToDeptId ?? '',
    notes: a.assignmentNotes ?? '',
  };
  showModal.value = true;
}

function closeAssignModal() {
  showModal.value = false;
  assignTarget.value = null;
}

async function onAssignSubmit() {
  if (!assignTarget.value) return;
  assigning.value = true;
  try {
    const payload = {
      employeeId: assignForm.value.employeeId || null,
      deptId: assignForm.value.deptId || null,
      notes: assignForm.value.notes || null,
    };
    const updated = await assignAsset(assignTarget.value.id, payload);
    assets.value = assets.value.map(a => a.id === updated.id ? updated : a);
    closeAssignModal();
  } catch(e) {
    alert(e?.response?.data?.message ?? 'Failed to assign asset');
  } finally {
    assigning.value = false;
  }
}

async function releaseAsset() {
  if (!assignTarget.value) return;
  assigning.value = true;
  try {
    const payload = { employeeId: null, deptId: null, notes: null };
    const updated = await assignAsset(assignTarget.value.id, payload);
    assets.value = assets.value.map(a => a.id === updated.id ? updated : a);
    closeAssignModal();
  } catch(e) {
    alert(e?.response?.data?.message ?? 'Failed to release asset');
  } finally {
    assigning.value = false;
  }
}

function getStatusBadge(status) {
  switch (status) {
    case 'available': return { label: 'Disponible', color: '#16a34a', bg: 'rgba(34,197,94,0.1)' };
    case 'assigned': return { label: 'Asignado', color: '#0284c7', bg: 'rgba(14,165,233,0.1)' };
    case 'maintenance': return { label: 'Mantenimiento', color: '#d97706', bg: 'rgba(245,158,11,0.1)' };
    case 'retired': return { label: 'Retirado', color: '#dc2626', bg: 'rgba(220,38,38,0.1)' };
    default: return { label: status, color: '#6b7280', bg: 'rgba(107,114,128,0.1)' };
  }
}

const showHistoryModal = ref(false);
const historyTarget = ref(null);
const allMaintenances = ref([]);

const historyEvents = computed(() => {
  if (!historyTarget.value) return [];
  return allMaintenances.value
    .filter((m) => m.assetId === historyTarget.value.id)
    .sort((a, b) => new Date(b.scheduledDate) - new Date(a.scheduledDate));
});

async function openHistoryModal(a) {
  historyTarget.value = a;
  showHistoryModal.value = true;
  try {
    allMaintenances.value = await listMaintenances();
  } catch (err) {
    console.error('Failed to load maintenances', err);
  }
}

function closeHistoryModal() {
  showHistoryModal.value = false;
  historyTarget.value = null;
}

function formatMaintDate(isoStr) {
  if (!isoStr) return '';
  return new Date(isoStr).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const maintTypeLabels = {
  preventive: 'Preventivo',
  corrective: 'Correctivo',
  predictive: 'Predictivo',
  upgrade: 'Actualización',
  other: 'Otro',
};

const maintStatusLabels = {
  scheduled: 'Programado',
  in_progress: 'En Curso',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

const maintStatusColors = {
  scheduled: '#3b82f6',
  in_progress: '#d97706',
  completed: '#16a34a',
  cancelled: '#dc2626',
};

onMounted(refresh);
</script>

<template>
  <div style="padding: 24px; text-align: left;">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 24px;">
      <div>
        <h1 style="margin: 0 0 6px;">Activos</h1>
        <p style="margin: 0;">Inventario empresarial.</p>
      </div>
      <div style="display: flex; gap: 8px; align-items: center;">
        <button type="button" class="btn btn-ghost" @click="refresh" :disabled="loading">
          Refrescar
        </button>
        <RouterLink v-if="canWrite" to="/assets/new" class="btn btn-primary">Nuevo activo</RouterLink>
      </div>
    </div>

    <p v-if="error" style="color: #c0392b; margin: 16px 0 0;">{{ error }}</p>

    <div style="margin-top: 16px; overflow-x: auto; border: 1px solid var(--border); border-radius: 8px;">
      <table style="width: 100%; border-collapse: collapse; min-width: 980px;">
        <thead style="background: var(--code-bg)">
          <tr style="text-align: left; border-bottom: 1px solid var(--border);">
            <th style="padding: 12px;">Nombre</th>
            <th style="padding: 12px;">Categoría</th>
            <th style="padding: 12px;">Serie</th>
            <th style="padding: 12px;">Estado</th>
            <th style="padding: 12px;">Responsable</th>
            <th style="padding: 12px;">Ubicación</th>
            <th style="padding: 12px;">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in sortedAssets" :key="a.id" style="border-bottom: 1px solid var(--border);">
            <td style="padding: 12px;">{{ a.name }}</td>
            <td style="padding: 12px;">{{ a.category }}</td>
            <td style="padding: 12px;"><code>{{ a.serialNumber }}</code></td>
            <td style="padding: 12px;">
              <span class="status-badge" :style="{ color: getStatusBadge(a.status).color, background: getStatusBadge(a.status).bg }">
                {{ getStatusBadge(a.status).label }}
              </span>
            </td>
            <td style="padding: 12px;">
              <div v-if="a.assignedToEmployeeId || a.assignedToDeptId">
                <div v-if="a.assignedToEmployeeId" class="emp-badge">👤 {{ empMap[a.assignedToEmployeeId] ?? a.assignedToEmployeeId }}</div>
                <div v-if="a.assignedToDeptId" class="dept-badge">🏢 {{ deptMap[a.assignedToDeptId] ?? a.assignedToDeptId }}</div>
              </div>
              <div v-else-if="a.assignedTo">
                <span class="legacy-badge">{{ a.assignedTo }}</span>
              </div>
              <div v-else>
                <span style="color: var(--text); opacity: 0.5;">Sin asignar</span>
              </div>
            </td>
            <td style="padding: 12px;">
              {{ a.location?.site }}
              <span v-if="a.location?.area"> / {{ a.location.area }}</span>
              <span v-if="a.location?.room"> / {{ a.location.room }}</span>
            </td>
            <td style="padding: 12px; display: flex; gap: 8px; flex-wrap: wrap;">
              <button v-if="isAdmin" type="button" class="btn btn-sm btn-outline" @click="openAssignModal(a)">
                Asignar
              </button>
              <button type="button" class="btn btn-sm btn-ghost" @click="openHistoryModal(a)">
                ⚙️ Historial
              </button>
              <RouterLink v-if="canWrite" :to="`/assets/${a.id}/edit`" class="btn btn-sm btn-ghost" style="text-decoration: none;">Editar</RouterLink>
              <button v-if="canWrite" type="button" class="btn btn-sm btn-ghost" style="color: #dc2626;" @click="onDelete(a)">Eliminar</button>
            </td>
          </tr>
          <tr v-if="!loading && sortedAssets.length === 0">
            <td colspan="7" style="padding: 24px; text-align: center; color: var(--text);">No hay activos todavía.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Assign Modal -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeAssignModal">
      <div class="modal-box">
        <div class="modal-header">
          <h2 style="margin: 0; font-size: 18px;">Asignar Activo</h2>
          <button class="modal-close" @click="closeAssignModal">✕</button>
        </div>
        <p style="margin: 0 0 16px; font-size: 14px; color: var(--text);">
          Asignando: <strong>{{ assignTarget?.name }}</strong> (<code>{{ assignTarget?.serialNumber }}</code>)
        </p>

        <form @submit.prevent="onAssignSubmit">
          <div style="display: flex; flex-direction: column; gap: 12px; margin-bottom: 20px;">
            <label>
              <div style="margin-bottom: 6px; font-weight: 500; font-size: 14px;">Empleado Responsable</div>
              <select v-model="assignForm.employeeId" class="form-input">
                <option value="">Sin empleado asignado</option>
                <option v-for="e in employees" :key="e.id" :value="e.id">{{ e.firstName }} {{ e.lastName }}</option>
              </select>
            </label>

            <label>
              <div style="margin-bottom: 6px; font-weight: 500; font-size: 14px;">Departamento Custodio</div>
              <select v-model="assignForm.deptId" class="form-input">
                <option value="">Sin departamento asignado</option>
                <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option>
              </select>
            </label>

            <label>
              <div style="margin-bottom: 6px; font-weight: 500; font-size: 14px;">Notas de Asignación</div>
              <textarea v-model="assignForm.notes" class="form-input" rows="3" placeholder="Detalles sobre el estado al entregar, etc..."></textarea>
            </label>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border); padding-top: 16px;">
            <button type="button" class="btn btn-ghost" style="color: #dc2626;" @click="releaseAsset" :disabled="assigning">
              Liberar activo
            </button>
            <div style="display: flex; gap: 10px;">
              <button type="button" class="btn btn-ghost" @click="closeAssignModal" :disabled="assigning">Cancelar</button>
              <button type="submit" class="btn btn-primary" :disabled="assigning">Guardar asignación</button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <!-- History Timeline Modal -->
    <div v-if="showHistoryModal" class="modal-overlay" @click.self="closeHistoryModal">
      <div class="modal-box" style="max-width: 550px;">
        <div class="modal-header">
          <h2 style="margin: 0; font-size: 18px;">Historial de Mantenimientos</h2>
          <button class="modal-close" @click="closeHistoryModal">✕</button>
        </div>
        <p style="margin: 0 0 20px; font-size: 14px; color: var(--text);">
          Activo: <strong>{{ historyTarget?.name }}</strong> (<code>{{ historyTarget?.serialNumber }}</code>)
        </p>

        <!-- Timeline -->
        <div v-if="historyEvents.length === 0" style="padding: 24px 0; text-align: center; color: var(--text); font-size: 14px;">
          Este activo no registra mantenimientos aún.
          <div style="margin-top: 14px;" v-if="canWrite">
            <RouterLink to="/maintenances" class="btn btn-primary btn-sm" style="text-decoration: none;">
              Programar Mantenimiento
            </RouterLink>
          </div>
        </div>
        
        <div v-else class="timeline-container" style="max-height: 380px; overflow-y: auto; padding: 4px 4px 4px 12px; margin-bottom: 20px;">
          <div v-for="m in historyEvents" :key="m.id" class="timeline-event" style="display: flex; gap: 16px; position: relative; padding-bottom: 20px;">
            <!-- Indicator Line and Dot -->
            <div class="timeline-marker" style="display: flex; flex-direction: column; align-items: center; position: relative; width: 14px; flex-shrink: 0;">
              <div 
                class="timeline-dot" 
                :style="{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: maintStatusColors[m.status] ?? '#6b7280',
                  border: '2px solid var(--bg)',
                  zIndex: 2,
                  marginTop: '4px'
                }"
              ></div>
              <div 
                class="timeline-line" 
                style="position: absolute; top: 12px; bottom: -20px; width: 2px; background: var(--border); z-index: 1;"
              ></div>
            </div>

            <!-- Content Card -->
            <div class="timeline-content" style="flex: 1; background: var(--code-bg); padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border);">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 4px;">
                <span style="font-weight: 600; color: var(--text-h); font-size: 14px;">{{ m.title }}</span>
                <span 
                  style="font-size: 11px; font-weight: 600; padding: 1px 6px; border-radius: 10px; white-space: nowrap;"
                  :style="{
                    color: maintStatusColors[m.status],
                    backgroundColor: maintStatusColors[m.status] + '14',
                    border: '1px solid ' + maintStatusColors[m.status] + '33'
                  }"
                >
                  {{ maintStatusLabels[m.status] }}
                </span>
              </div>
              <div style="font-size: 12px; color: var(--text); margin-bottom: 6px; display: flex; flex-wrap: wrap; gap: 8px;">
                <span>📅 {{ formatMaintDate(m.scheduledDate) }}</span>
                <span>•</span>
                <span>🔧 {{ maintTypeLabels[m.type] }}</span>
                <span v-if="m.cost">•</span>
                <span v-if="m.cost" style="font-family: var(--mono); font-weight: 600; color: var(--text-h);">{{ new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(m.cost) }}</span>
              </div>
              <p v-if="m.description" style="font-size: 12px; color: var(--text); margin: 0; white-space: pre-line; background: rgba(0,0,0,0.02); padding: 6px 8px; border-radius: 4px;">
                {{ m.description }}
              </p>
              <div v-if="m.technician" style="font-size: 11px; color: var(--text); margin-top: 6px; font-style: italic;">
                Técnico: {{ m.technician }}
              </div>
            </div>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; border-top: 1px solid var(--border); padding-top: 16px;">
          <button type="button" class="btn btn-ghost" @click="closeHistoryModal">Cerrar</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  border: none;
  transition: all 0.15s ease;
}
.btn:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-primary { background: var(--accent); color: #fff; }
.btn-primary:hover:not(:disabled) { filter: brightness(1.1); }
.btn-ghost { background: transparent; color: var(--text-h); border: 1px solid transparent; }
.btn-ghost:hover:not(:disabled) { background: var(--code-bg); }
.btn-outline { background: transparent; color: var(--accent); border: 1px solid var(--accent-border); }
.btn-outline:hover:not(:disabled) { background: var(--accent-bg); }
.btn-sm { padding: 4px 10px; font-size: 13px; }

.status-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 600;
}
.emp-badge {
  font-size: 13px;
  color: var(--text-h);
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 4px;
}
.dept-badge {
  font-size: 12px;
  color: #3b82f6;
  background: rgba(59, 130, 246, 0.1);
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.legacy-badge {
  font-size: 13px;
  color: var(--text);
  font-style: italic;
}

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
  max-width: 500px;
  padding: 24px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
}
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.modal-close {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  color: var(--text);
}
.form-input {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
  color: var(--text-h);
  font-size: 14px;
  box-sizing: border-box;
}
.form-input:focus {
  outline: none;
  border-color: var(--accent);
}
</style>
