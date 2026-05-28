<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { listEmployees, createEmployee, updateEmployee } from '../api/employees.api.js';
import { listDepartments } from '../api/departments.api.js';
import { listUsers } from '../api/users.api.js';

/* ─── State ─── */
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const successMsg = ref('');
const employees = ref([]);
const departments = ref([]);
const users = ref([]);
const searchQuery = ref('');
const filterDept = ref('');
const filterStatus = ref('all');

/* ─── Modal ─── */
const showModal = ref(false);
const modalMode = ref('create'); // 'create' | 'edit'
const editTarget = ref(null);

const form = ref({
  firstName: '',
  lastName: '',
  employeeCode: '',
  jobTitle: '',
  departmentId: '',
  userId: '',
  phone: '',
  isActive: true,
});

/* ─── Computed ─── */
const filteredEmployees = computed(() => {
  const q = searchQuery.value.toLowerCase();
  return [...employees.value]
    .filter((e) => {
      const fullName = `${e.firstName} ${e.lastName}`.toLowerCase();
      const matchSearch =
        !q ||
        fullName.includes(q) ||
        (e.jobTitle ?? '').toLowerCase().includes(q) ||
        (e.employeeCode ?? '').toLowerCase().includes(q) ||
        (e.phone ?? '').toLowerCase().includes(q);

      const dept = filterDept.value;
      const matchDept = !dept || e.departmentId === dept;

      const matchStatus =
        filterStatus.value === 'all' ||
        (filterStatus.value === 'active' && e.isActive) ||
        (filterStatus.value === 'inactive' && !e.isActive);

      return matchSearch && matchDept && matchStatus;
    })
    .sort((a, b) =>
      `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`),
    );
});

const deptMap = computed(() => {
  const m = {};
  departments.value.forEach((d) => (m[d.id] = d.name));
  return m;
});

const userMap = computed(() => {
  const m = {};
  users.value.forEach((u) => (m[u.id] = u.email));
  return m;
});

const activeDepts = computed(() => departments.value.filter((d) => d.isActive !== false));

/* ─── Actions ─── */
async function refresh() {
  loading.value = true;
  error.value = '';
  try {
    const [emps, depts, usrs] = await Promise.all([
      listEmployees(),
      listDepartments(),
      listUsers(),
    ]);
    employees.value = emps;
    departments.value = depts;
    users.value = usrs;
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Error al cargar datos';
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  modalMode.value = 'create';
  editTarget.value = null;
  form.value = {
    firstName: '',
    lastName: '',
    employeeCode: '',
    jobTitle: '',
    departmentId: '',
    userId: '',
    phone: '',
    isActive: true,
  };
  showModal.value = true;
}

function openEdit(emp) {
  modalMode.value = 'edit';
  editTarget.value = emp;
  form.value = {
    firstName: emp.firstName,
    lastName: emp.lastName,
    employeeCode: emp.employeeCode ?? '',
    jobTitle: emp.jobTitle ?? '',
    departmentId: emp.departmentId ?? '',
    userId: emp.userId ?? '',
    phone: emp.phone ?? '',
    isActive: emp.isActive,
  };
  showModal.value = true;
}

function closeModal() {
  showModal.value = false;
  error.value = '';
}

function flashSuccess(msg) {
  successMsg.value = msg;
  setTimeout(() => (successMsg.value = ''), 3000);
}

async function onSubmit() {
  saving.value = true;
  error.value = '';
  const payload = {
    firstName: form.value.firstName.trim(),
    lastName: form.value.lastName.trim(),
    employeeCode: form.value.employeeCode.trim() || null,
    jobTitle: form.value.jobTitle.trim() || null,
    departmentId: form.value.departmentId || null,
    userId: form.value.userId || null,
    phone: form.value.phone.trim() || null,
    isActive: form.value.isActive,
  };
  try {
    if (modalMode.value === 'create') {
      const emp = await createEmployee(payload);
      employees.value = [emp, ...employees.value];
      flashSuccess('Empleado creado correctamente');
    } else {
      const updated = await updateEmployee(editTarget.value.id, payload);
      employees.value = employees.value.map((e) => (e.id === updated.id ? updated : e));
      flashSuccess('Empleado actualizado correctamente');
    }
    closeModal();
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Error al guardar';
  } finally {
    saving.value = false;
  }
}

async function toggleActive(emp) {
  try {
    const updated = await updateEmployee(emp.id, { isActive: !emp.isActive });
    employees.value = employees.value.map((e) => (e.id === updated.id ? updated : e));
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Error al actualizar estado';
  }
}

onMounted(refresh);
</script>

<template>
  <div class="emp-page">
    <!-- Header -->
    <div class="emp-header">
      <div class="emp-header-text">
        <h1 class="emp-title">
          <span class="emp-title-icon">👥</span> Empleados
        </h1>
        <p class="emp-subtitle">Gestión de personal para asignación de activos</p>
      </div>
      <div class="emp-header-actions">
        <button class="btn btn-ghost" :disabled="loading" @click="refresh" id="btn-refresh">
          <span class="btn-icon">↺</span> Refrescar
        </button>
        <button class="btn btn-primary" @click="openCreate" id="btn-new-employee">
          <span class="btn-icon">＋</span> Nuevo empleado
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
    <div v-if="error && !showModal" class="alert-error">
      <span>⚠</span> {{ error }}
    </div>

    <!-- Filters -->
    <div class="emp-filters">
      <div class="search-wrapper">
        <span class="search-icon">🔍</span>
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Buscar por nombre, puesto o código..."
          class="search-input"
          id="emp-search"
        />
      </div>
      <select v-model="filterDept" class="filter-select" id="filter-dept">
        <option value="">Todos los departamentos</option>
        <option v-for="d in departments" :key="d.id" :value="d.id">{{ d.name }}</option>
      </select>
      <select v-model="filterStatus" class="filter-select" id="filter-status">
        <option value="all">Todos los estados</option>
        <option value="active">Activos</option>
        <option value="inactive">Inactivos</option>
      </select>
    </div>

    <!-- Stats bar -->
    <div class="emp-stats">
      <div class="stat-chip">
        <span class="stat-num">{{ employees.length }}</span>
        <span class="stat-label">Total</span>
      </div>
      <div class="stat-chip stat-chip--active">
        <span class="stat-num">{{ employees.filter((e) => e.isActive).length }}</span>
        <span class="stat-label">Activos</span>
      </div>
      <div class="stat-chip stat-chip--inactive">
        <span class="stat-num">{{ employees.filter((e) => !e.isActive).length }}</span>
        <span class="stat-label">Inactivos</span>
      </div>
      <div class="stat-chip stat-chip--filter" v-if="filteredEmployees.length !== employees.length">
        <span class="stat-num">{{ filteredEmployees.length }}</span>
        <span class="stat-label">Filtrados</span>
      </div>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading" class="skeleton-table">
      <div v-for="n in 5" :key="n" class="skeleton-row"></div>
    </div>

    <!-- Table -->
    <div v-else class="emp-table-wrapper">
      <table class="emp-table">
        <thead>
          <tr>
            <th>Empleado</th>
            <th>Código</th>
            <th>Puesto</th>
            <th>Departamento</th>
            <th>Usuario vinculado</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="emp in filteredEmployees"
            :key="emp.id"
            class="emp-row"
          >
            <!-- Name + phone -->
            <td>
              <div class="emp-name-cell">
                <div class="emp-avatar">
                  {{ emp.firstName[0] }}{{ emp.lastName[0] }}
                </div>
                <div>
                  <div class="emp-fullname">{{ emp.firstName }} {{ emp.lastName }}</div>
                  <div v-if="emp.phone" class="emp-phone">📞 {{ emp.phone }}</div>
                </div>
              </div>
            </td>
            <!-- Code -->
            <td>
              <span v-if="emp.employeeCode" class="code-badge">{{ emp.employeeCode }}</span>
              <span v-else class="text-muted">—</span>
            </td>
            <!-- Job title -->
            <td>
              <span v-if="emp.jobTitle">{{ emp.jobTitle }}</span>
              <span v-else class="text-muted">—</span>
            </td>
            <!-- Department -->
            <td>
              <span v-if="emp.departmentId" class="dept-badge">
                {{ deptMap[emp.departmentId] ?? emp.departmentId }}
              </span>
              <span v-else class="text-muted">—</span>
            </td>
            <!-- Linked user -->
            <td>
              <span v-if="emp.userId" class="user-badge">
                {{ userMap[emp.userId] ?? emp.userId }}
              </span>
              <span v-else class="text-muted">Sin vincular</span>
            </td>
            <!-- Status toggle -->
            <td>
              <button
                class="status-badge"
                :class="emp.isActive ? 'status-active' : 'status-inactive'"
                @click="toggleActive(emp)"
                :title="emp.isActive ? 'Clic para desactivar' : 'Clic para activar'"
              >
                {{ emp.isActive ? '● Activo' : '○ Inactivo' }}
              </button>
            </td>
            <!-- Actions -->
            <td>
              <button class="btn btn-sm btn-outline" @click="openEdit(emp)">
                Editar
              </button>
            </td>
          </tr>
          <!-- Empty state -->
          <tr v-if="filteredEmployees.length === 0">
            <td colspan="7" class="empty-state">
              <div class="empty-icon">👤</div>
              <div v-if="searchQuery || filterDept || filterStatus !== 'all'">
                No se encontraron empleados con los filtros aplicados.
              </div>
              <div v-else>
                Aún no hay empleados registrados.<br />
                <button class="btn btn-primary btn-sm" style="margin-top: 12px" @click="openCreate">
                  Crear primer empleado
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal -->
    <transition name="modal">
      <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
        <div class="modal-box" role="dialog" aria-modal="true">
          <div class="modal-header">
            <h2 class="modal-title">
              {{ modalMode === 'create' ? '➕ Nuevo empleado' : '✏️ Editar empleado' }}
            </h2>
            <button class="modal-close" @click="closeModal" aria-label="Cerrar">✕</button>
          </div>

          <div v-if="error" class="alert-error" style="margin: 0 0 12px;">
            <span>⚠</span> {{ error }}
          </div>

          <form @submit.prevent="onSubmit" class="modal-form" id="employee-form">
            <div class="form-row">
              <div class="form-field">
                <label class="form-label" for="f-firstName">Nombre <span class="required">*</span></label>
                <input
                  id="f-firstName"
                  v-model="form.firstName"
                  required
                  type="text"
                  class="form-input"
                  placeholder="Juan"
                />
              </div>
              <div class="form-field">
                <label class="form-label" for="f-lastName">Apellido <span class="required">*</span></label>
                <input
                  id="f-lastName"
                  v-model="form.lastName"
                  required
                  type="text"
                  class="form-input"
                  placeholder="Pérez"
                />
              </div>
            </div>

            <div class="form-row">
              <div class="form-field">
                <label class="form-label" for="f-empCode">Código de empleado</label>
                <input
                  id="f-empCode"
                  v-model="form.employeeCode"
                  type="text"
                  class="form-input"
                  placeholder="EMP-001"
                />
              </div>
              <div class="form-field">
                <label class="form-label" for="f-phone">Teléfono</label>
                <input
                  id="f-phone"
                  v-model="form.phone"
                  type="tel"
                  class="form-input"
                  placeholder="+52 55 1234 5678"
                />
              </div>
            </div>

            <div class="form-field">
              <label class="form-label" for="f-jobTitle">Puesto</label>
              <input
                id="f-jobTitle"
                v-model="form.jobTitle"
                type="text"
                class="form-input"
                placeholder="Analista de TI"
              />
            </div>

            <div class="form-row">
              <div class="form-field">
                <label class="form-label" for="f-dept">Departamento</label>
                <select id="f-dept" v-model="form.departmentId" class="form-input">
                  <option value="">Sin departamento</option>
                  <option v-for="d in activeDepts" :key="d.id" :value="d.id">
                    {{ d.name }}
                  </option>
                </select>
              </div>
              <div class="form-field">
                <label class="form-label" for="f-user">Usuario del sistema</label>
                <select id="f-user" v-model="form.userId" class="form-input">
                  <option value="">Sin vincular</option>
                  <option v-for="u in users" :key="u.id" :value="u.id">
                    {{ u.email }} ({{ u.role }})
                  </option>
                </select>
              </div>
            </div>

            <div class="form-field form-field--checkbox">
              <label class="checkbox-label" for="f-isActive">
                <input
                  id="f-isActive"
                  v-model="form.isActive"
                  type="checkbox"
                  class="checkbox-input"
                />
                <span class="checkbox-text">Empleado activo</span>
              </label>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" @click="closeModal" :disabled="saving">
                Cancelar
              </button>
              <button type="submit" class="btn btn-primary" :disabled="saving" id="btn-save-employee">
                <span v-if="saving" class="spinner"></span>
                {{ saving ? 'Guardando…' : modalMode === 'create' ? 'Crear empleado' : 'Guardar cambios' }}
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
.emp-page {
  padding: 28px 32px;
  max-width: 1200px;
  margin: 0 auto;
}

/* ─── Header ─── */
.emp-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}
.emp-header-text { flex: 1; }
.emp-title {
  margin: 0 0 4px;
  font-size: 28px;
  font-weight: 700;
  color: var(--text-h);
  display: flex;
  align-items: center;
  gap: 10px;
}
.emp-title-icon { font-size: 26px; }
.emp-subtitle { margin: 0; font-size: 14px; color: var(--text); }
.emp-header-actions { display: flex; gap: 10px; flex-wrap: wrap; }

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

/* ─── Filters ─── */
.emp-filters {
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
  transition: border-color 0.18s, box-shadow 0.18s;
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

/* ─── Stats ─── */
.emp-stats {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 18px;
}
.stat-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  border-radius: 20px;
  background: var(--code-bg);
  border: 1px solid var(--border);
  font-size: 13px;
}
.stat-chip--active { border-color: #22c55e44; background: #22c55e14; }
.stat-chip--inactive { border-color: #f59e0b44; background: #f59e0b11; }
.stat-chip--filter { border-color: var(--accent-border); background: var(--accent-bg); }
.stat-num { font-weight: 700; color: var(--text-h); font-size: 14px; }
.stat-label { color: var(--text); }

/* ─── Skeleton loader ─── */
.skeleton-table { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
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

/* ─── Table ─── */
.emp-table-wrapper {
  overflow-x: auto;
  border: 1px solid var(--border);
  border-radius: 12px;
}
.emp-table {
  width: 100%;
  border-collapse: collapse;
  min-width: 860px;
  font-size: 14px;
}
.emp-table thead tr {
  background: var(--code-bg);
  border-bottom: 1px solid var(--border);
}
.emp-table th {
  padding: 12px 14px;
  text-align: left;
  font-weight: 600;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text);
  white-space: nowrap;
}
.emp-row {
  border-bottom: 1px solid var(--border);
  transition: background 0.15s;
}
.emp-row:last-child { border-bottom: none; }
.emp-row:hover { background: var(--accent-bg); }
.emp-table td { padding: 12px 14px; vertical-align: middle; }

/* ─── Cell components ─── */
.emp-name-cell { display: flex; align-items: center; gap: 12px; }
.emp-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--accent-bg);
  border: 1.5px solid var(--accent-border);
  color: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 13px;
  flex-shrink: 0;
  text-transform: uppercase;
}
.emp-fullname { font-weight: 600; color: var(--text-h); }
.emp-phone { font-size: 12px; color: var(--text); margin-top: 2px; }

.code-badge {
  font-family: var(--mono);
  font-size: 12px;
  padding: 3px 8px;
  border-radius: 5px;
  background: var(--code-bg);
  border: 1px solid var(--border);
  color: var(--text-h);
  letter-spacing: 0.05em;
}
.dept-badge {
  font-size: 12px;
  padding: 3px 10px;
  border-radius: 12px;
  background: rgba(59, 130, 246, 0.12);
  border: 1px solid rgba(59, 130, 246, 0.3);
  color: #3b82f6;
  font-weight: 500;
}
.user-badge {
  font-size: 12px;
  padding: 3px 10px;
  border-radius: 12px;
  background: rgba(168, 85, 247, 0.12);
  border: 1px solid rgba(168, 85, 247, 0.3);
  color: #a855f7;
  font-weight: 500;
}
.text-muted { color: var(--text); opacity: 0.5; font-size: 13px; }

.status-badge {
  font-size: 12px;
  padding: 4px 11px;
  border-radius: 12px;
  border: none;
  cursor: pointer;
  font-weight: 600;
  letter-spacing: 0.02em;
  transition: all 0.18s;
}
.status-badge:hover { transform: scale(1.05); }
.status-active {
  background: rgba(34, 197, 94, 0.14);
  color: #16a34a;
  border: 1px solid rgba(34, 197, 94, 0.35);
}
.status-inactive {
  background: rgba(245, 158, 11, 0.12);
  color: #d97706;
  border: 1px solid rgba(245, 158, 11, 0.35);
}

/* ─── Empty state ─── */
.empty-state {
  text-align: center;
  padding: 52px 24px !important;
  color: var(--text);
  font-size: 14px;
  line-height: 1.6;
}
.empty-icon { font-size: 36px; margin-bottom: 10px; opacity: 0.4; }

/* ─── Alerts / Toast ─── */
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
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}
.toast-success {
  background: #16a34a;
  color: #fff;
}
.toast-enter-active, .toast-leave-active { transition: all 0.3s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(12px); }

/* ─── Modal ─── */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.52);
  backdrop-filter: blur(3px);
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.modal-box {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 14px;
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
  padding: 24px 28px;
  box-sizing: border-box;
}
.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}
.modal-title {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--text-h);
}
.modal-close {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  color: var(--text);
  line-height: 1;
  padding: 4px;
  border-radius: 6px;
  transition: background 0.15s, color 0.15s;
}
.modal-close:hover { background: var(--code-bg); color: var(--text-h); }
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
}

/* ─── Form ─── */
.modal-form { display: flex; flex-direction: column; gap: 14px; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.form-field { display: flex; flex-direction: column; gap: 5px; }
.form-label { font-size: 13px; font-weight: 600; color: var(--text-h); }
.required { color: var(--accent); }
.form-input {
  padding: 9px 12px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  color: var(--text-h);
  font-size: 14px;
  transition: border-color 0.18s, box-shadow 0.18s;
  box-sizing: border-box;
  width: 100%;
}
.form-input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-bg);
}
.form-field--checkbox { margin-top: 2px; }
.checkbox-label { display: flex; align-items: center; gap: 10px; cursor: pointer; }
.checkbox-input {
  width: 17px;
  height: 17px;
  accent-color: var(--accent);
  cursor: pointer;
}
.checkbox-text { font-size: 14px; color: var(--text-h); font-weight: 500; }

/* ─── Spinner ─── */
.spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

/* ─── Modal transition ─── */
.modal-enter-active, .modal-leave-active { transition: all 0.25s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-from .modal-box, .modal-leave-to .modal-box { transform: scale(0.94) translateY(16px); }

/* ─── Responsive ─── */
@media (max-width: 640px) {
  .emp-page { padding: 16px; }
  .emp-header { flex-direction: column; }
  .form-row { grid-template-columns: 1fr; }
  .emp-title { font-size: 22px; }
}
</style>
