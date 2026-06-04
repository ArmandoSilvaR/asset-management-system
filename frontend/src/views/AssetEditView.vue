<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { createAsset, getAsset, updateAsset, getAssetHistory } from '../api/assets.api.js';
import { listEmployees } from '../api/employees.api.js';
import { listDepartments } from '../api/departments.api.js';
import { useAuthStore } from '../stores/auth.store.js';

const auth = useAuthStore();
const canWrite = computed(() => ['admin', 'manager'].includes(auth.user?.role));

const route = useRoute();
const router = useRouter();

const id = computed(() => (route.params.id ? String(route.params.id) : null));
const isNew = computed(() => !id.value);

const loading = ref(false);
const error = ref('');

const employees = ref([]);
const departments = ref([]);
const legacyAssignedTo = ref('');
const history = ref([]);

const form = ref({
  name: '',
  category: '',
  serialNumber: '',
  status: 'available',
  assignedToEmployeeId: '',
  assignedToDeptId: '',
  purchaseDate: '',
  cost: 0,
  warrantyProvider: '',
  warrantyExpiresAt: '',
  warrantyMonths: '',
  depreciationMethod: 'straight_line',
  depreciationUsefulLifeMonths: '',
  depreciationSalvageValue: 0,
  locationSite: '',
  locationArea: '',
  locationRoom: '',
});

function toPayload() {
  const warranty = {};
  if (form.value.warrantyProvider) warranty.provider = form.value.warrantyProvider;
  if (form.value.warrantyExpiresAt) warranty.expiresAt = form.value.warrantyExpiresAt;
  if (form.value.warrantyMonths !== '') warranty.months = Number(form.value.warrantyMonths);

  const depreciation = {};
  depreciation.method = form.value.depreciationMethod || 'straight_line';
  if (form.value.depreciationUsefulLifeMonths !== '') {
    depreciation.usefulLifeMonths = Number(form.value.depreciationUsefulLifeMonths);
  }
  if (form.value.depreciationSalvageValue !== '') {
    depreciation.salvageValue = Number(form.value.depreciationSalvageValue) || 0;
  }

  return {
    name: form.value.name,
    category: form.value.category,
    serialNumber: form.value.serialNumber,
    status: form.value.status,
    assignedToEmployeeId: form.value.assignedToEmployeeId || null,
    assignedToDeptId: form.value.assignedToDeptId || null,
    purchaseDate: form.value.purchaseDate,
    cost: Number(form.value.cost),
    warranty: Object.keys(warranty).length ? warranty : null,
    depreciation: Object.keys(depreciation).length ? depreciation : null,
    location: {
      site: form.value.locationSite,
      area: form.value.locationArea || null,
      room: form.value.locationRoom || null,
    },
  };
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [emps, depts] = await Promise.all([
      listEmployees().catch(() => []),
      listDepartments().catch(() => []),
    ]);
    employees.value = emps;
    departments.value = depts;

    if (!isNew.value) {
      const [a, hist] = await Promise.all([
        getAsset(id.value),
        getAssetHistory(id.value).catch(() => [])
      ]);
      history.value = hist;

      form.value.name = a.name ?? '';
      form.value.category = a.category ?? '';
      form.value.serialNumber = a.serialNumber ?? '';
      form.value.status = a.status ?? 'available';
      form.value.assignedToEmployeeId = a.assignedToEmployeeId ?? '';
      form.value.assignedToDeptId = a.assignedToDeptId ?? '';
      form.value.purchaseDate = a.purchaseDate ?? '';
      form.value.cost = a.cost ?? 0;
      form.value.warrantyProvider = a.warranty?.provider ?? '';
      form.value.warrantyExpiresAt = a.warranty?.expiresAt ?? '';
      form.value.warrantyMonths = a.warranty?.months ?? '';
      form.value.depreciationMethod = a.depreciation?.method ?? 'straight_line';
      form.value.depreciationUsefulLifeMonths = a.depreciation?.usefulLifeMonths ?? '';
      form.value.depreciationSalvageValue = a.depreciation?.salvageValue ?? 0;
      form.value.locationSite = a.location?.site ?? '';
      form.value.locationArea = a.location?.area ?? '';
      form.value.locationRoom = a.location?.room ?? '';

      if (a.assignedTo && !a.assignedToEmployeeId && !a.assignedToDeptId) {
        legacyAssignedTo.value = a.assignedTo;
      }
    }
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to load data';
  } finally {
    loading.value = false;
  }
}

async function onSubmit() {
  if (!canWrite.value) return;
  loading.value = true;
  error.value = '';
  try {
    if (isNew.value) {
      await createAsset(toPayload());
      router.push('/assets');
    } else {
      await updateAsset(id.value, toPayload());
      await load(); // Reload to fetch updated history
      alert('Activo guardado correctamente.');
    }
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to save asset';
    loading.value = false;
  }
}

function getActionLabel(action) {
  switch(action) {
    case 'asset.created': return 'Activo Registrado';
    case 'asset.updated': return 'Activo Modificado';
    case 'asset.assigned': return 'Cambio de Asignación';
    default: return action;
  }
}

function getActionIcon(action) {
  switch(action) {
    case 'asset.created': return '✨';
    case 'asset.updated': return '📝';
    case 'asset.assigned': return '🔄';
    default: return '📌';
  }
}

onMounted(load);
</script>

<template>
  <div style="max-width: 820px; margin: 24px auto; padding: 24px; text-align: left;">
    <h1 style="margin: 0 0 8px;">{{ isNew ? 'Nuevo activo' : 'Editar activo' }}</h1>
    <p style="margin: 0 0 16px;">
      <a href="/assets" @click.prevent="$router.push('/assets')" style="color: var(--accent); text-decoration: none;">← Volver a Activos</a>
    </p>

    <p v-if="!canWrite" style="color: #dc2626; margin: 0 0 12px; background: rgba(220,38,38,0.1); padding: 12px; border-radius: 8px;">
      No tienes permisos para crear/editar activos.
    </p>
    <p v-if="error" style="color: #dc2626; margin: 0 0 12px; background: rgba(220,38,38,0.1); padding: 12px; border-radius: 8px;">
      {{ error }}
    </p>

    <form @submit.prevent="onSubmit">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
        <!-- Basic info -->
        <label style="grid-column: 1 / -1;">
          <div style="margin-bottom: 6px; font-weight: 500;">Nombre</div>
          <input v-model="form.name" required class="form-input" />
        </label>

        <label>
          <div style="margin-bottom: 6px; font-weight: 500;">Categoría</div>
          <input v-model="form.category" required class="form-input" />
        </label>

        <label>
          <div style="margin-bottom: 6px; font-weight: 500;">Número de serie</div>
          <input v-model="form.serialNumber" required class="form-input" />
        </label>

        <label>
          <div style="margin-bottom: 6px; font-weight: 500;">Estado</div>
          <select v-model="form.status" class="form-input">
            <option value="available">Disponible</option>
            <option value="assigned">Asignado</option>
            <option value="maintenance">Mantenimiento</option>
            <option value="retired">Retirado</option>
          </select>
        </label>

        <!-- Assignment info -->
        <div style="grid-column: 1 / -1; padding-top: 12px; border-top: 1px solid var(--border);">
          <h2 style="margin: 0 0 12px; font-size: 18px;">Asignación</h2>
          
          <div v-if="legacyAssignedTo" style="margin-bottom: 12px; padding: 10px; background: var(--code-bg); border-radius: 6px; font-size: 14px;">
            <span style="color: var(--text);">Asignación legacy:</span> <strong>{{ legacyAssignedTo }}</strong>
            <br>
            <span style="font-size: 12px; color: var(--text);">Al seleccionar un empleado o departamento, este valor será reemplazado.</span>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px;">
            <label>
              <div style="margin-bottom: 6px; font-weight: 500;">Empleado Responsable (opcional)</div>
              <select v-model="form.assignedToEmployeeId" class="form-input">
                <option value="">Sin asignar</option>
                <option v-for="e in employees" :key="e.id" :value="e.id">{{ e.firstName }} {{ e.lastName }}</option>
              </select>
            </label>

            <label>
              <div style="margin-bottom: 6px; font-weight: 500;">Departamento Custodio (opcional)</div>
              <select v-model="form.assignedToDeptId" class="form-input">
                <option value="">Sin asignar</option>
                <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option>
              </select>
            </label>
          </div>
        </div>

        <!-- Purchase & Financials -->
        <div style="grid-column: 1 / -1; padding-top: 12px; border-top: 1px solid var(--border);">
          <h2 style="margin: 0 0 12px; font-size: 18px;">Detalles de compra</h2>
        </div>

        <label>
          <div style="margin-bottom: 6px; font-weight: 500;">Fecha de compra</div>
          <input v-model="form.purchaseDate" type="date" required class="form-input" />
        </label>

        <label>
          <div style="margin-bottom: 6px; font-weight: 500;">Costo</div>
          <input v-model.number="form.cost" type="number" min="0" step="0.01" required class="form-input" />
        </label>

        <!-- Warranty -->
        <div style="grid-column: 1 / -1; padding-top: 12px;">
          <h2 style="margin: 0 0 12px; font-size: 18px;">Garantía (opcional)</h2>
        </div>

        <label>
          <div style="margin-bottom: 6px; font-weight: 500;">Proveedor</div>
          <input v-model="form.warrantyProvider" class="form-input" />
        </label>

        <label>
          <div style="margin-bottom: 6px; font-weight: 500;">Vence</div>
          <input v-model="form.warrantyExpiresAt" type="date" class="form-input" />
        </label>

        <label>
          <div style="margin-bottom: 6px; font-weight: 500;">Meses</div>
          <input v-model="form.warrantyMonths" type="number" min="0" step="1" class="form-input" />
        </label>

        <!-- Location -->
        <div style="grid-column: 1 / -1; padding-top: 12px; border-top: 1px solid var(--border);">
          <h2 style="margin: 0 0 12px; font-size: 18px;">Ubicación</h2>
        </div>

        <label style="grid-column: 1 / -1;">
          <div style="margin-bottom: 6px; font-weight: 500;">Sede / Site</div>
          <input v-model="form.locationSite" required class="form-input" />
        </label>

        <label>
          <div style="margin-bottom: 6px; font-weight: 500;">Área (opcional)</div>
          <input v-model="form.locationArea" class="form-input" />
        </label>

        <label>
          <div style="margin-bottom: 6px; font-weight: 500;">Sala (opcional)</div>
          <input v-model="form.locationRoom" class="form-input" />
        </label>
      </div>

      <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--border); display: flex; gap: 10px;">
        <button type="submit" class="btn btn-primary" :disabled="loading || !canWrite" style="padding: 10px 20px;">
          {{ loading ? 'Guardando…' : 'Guardar Activo' }}
        </button>
      </div>
    </form>

    <!-- History Timeline (Only for existing assets) -->
    <div v-if="!isNew && history.length > 0" class="history-section">
      <h2 class="history-title">Historial de Actividad</h2>
      
      <div class="timeline">
        <div v-for="(log, idx) in history" :key="log.id" class="timeline-item">
          <div class="timeline-icon">{{ getActionIcon(log.action) }}</div>
          <div class="timeline-content">
            <div class="timeline-header">
              <span class="timeline-action">{{ getActionLabel(log.action) }}</span>
              <span class="timeline-time">{{ new Date(log.createdAt).toLocaleString() }}</span>
            </div>
            <div class="timeline-actor">Realizado por: <strong>{{ log.actorEmail }}</strong></div>
            
            <div v-if="log.action === 'asset.updated' && log.metadata?.changed" class="timeline-changes">
              <div v-for="(change, field) in log.metadata.changed" :key="field" class="change-item">
                <span class="change-field">{{ field }}:</span>
                <span class="change-from">{{ JSON.stringify(change.from) }}</span>
                <span class="change-arrow">→</span>
                <span class="change-to">{{ JSON.stringify(change.to) }}</span>
              </div>
            </div>

            <div v-if="log.action === 'asset.assigned'" class="timeline-changes">
              <div class="change-item" v-if="log.metadata?.status">
                <span class="change-field">Estado:</span>
                <span class="change-to">{{ log.metadata.status }}</span>
              </div>
              <div class="change-item" v-if="log.metadata?.notes">
                <span class="change-field">Notas:</span>
                <span class="change-to">{{ log.metadata.notes }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.form-input {
  width: 100%;
  padding: 10px 12px;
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

/* History Section */
.history-section {
  margin-top: 40px;
  padding-top: 32px;
  border-top: 2px dashed var(--border);
}
.history-title {
  margin: 0 0 24px;
  font-size: 20px;
  color: var(--text-h);
}
.timeline {
  display: flex;
  flex-direction: column;
  gap: 0;
  position: relative;
}
.timeline::before {
  content: '';
  position: absolute;
  top: 10px;
  bottom: 20px;
  left: 17px;
  width: 2px;
  background: var(--border);
  z-index: 0;
}
.timeline-item {
  display: flex;
  gap: 16px;
  position: relative;
  z-index: 1;
  margin-bottom: 24px;
}
.timeline-icon {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--code-bg);
  border: 2px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}
.timeline-content {
  flex: 1;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.02);
}
.timeline-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}
.timeline-action {
  font-weight: 600;
  color: var(--text-h);
  font-size: 15px;
}
.timeline-time {
  font-size: 12px;
  color: var(--text);
}
.timeline-actor {
  font-size: 13px;
  color: var(--text);
  margin-bottom: 12px;
}
.timeline-changes {
  background: var(--code-bg);
  border-radius: 6px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.change-item {
  font-family: var(--mono);
  font-size: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.change-field {
  color: var(--text);
  font-weight: 600;
}
.change-from {
  text-decoration: line-through;
  color: #dc2626;
  background: rgba(220,38,38,0.1);
  padding: 2px 6px;
  border-radius: 4px;
}
.change-arrow {
  color: var(--text);
}
.change-to {
  color: #16a34a;
  background: rgba(22,163,74,0.1);
  padding: 2px 6px;
  border-radius: 4px;
}
</style>
