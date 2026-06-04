<script setup>
import { computed, onMounted, ref } from 'vue';
import { listAssets } from '../api/assets.api.js';
import { createTicket, listTickets, updateTicket } from '../api/tickets.api.js';
import { useAuthStore } from '../stores/auth.store.js';

const auth = useAuthStore();
const canManage = computed(() => ['admin', 'manager', 'tech'].includes(auth.user?.role));

const loading = ref(false);
const saving = ref(false);
const error = ref('');
const successMsg = ref('');
const tickets = ref([]);
const assets = ref([]);
const filterStatus = ref('all');
const filterPriority = ref('all');
const search = ref('');

const form = ref({
  assetId: '',
  title: '',
  description: '',
  priority: 'medium',
});

const editForms = ref({});

const statusLabels = {
  open: 'Abierto',
  in_progress: 'En proceso',
  resolved: 'Resuelto',
  closed: 'Cerrado',
};

const priorityLabels = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  critical: 'Critica',
};

const statusOptions = [
  { value: 'open', label: 'Abierto' },
  { value: 'in_progress', label: 'En proceso' },
  { value: 'resolved', label: 'Resuelto' },
  { value: 'closed', label: 'Cerrado' },
];

const priorityOptions = [
  { value: 'low', label: 'Baja' },
  { value: 'medium', label: 'Media' },
  { value: 'high', label: 'Alta' },
  { value: 'critical', label: 'Critica' },
];

const filteredTickets = computed(() => {
  const q = search.value.trim().toLowerCase();
  return tickets.value
    .filter((ticket) => {
      const matchesStatus = filterStatus.value === 'all' || ticket.status === filterStatus.value;
      const matchesPriority = filterPriority.value === 'all' || ticket.priority === filterPriority.value;
      const searchable = [
        ticket.title,
        ticket.description,
        ticket.assetName,
        ticket.assetSerialNumber,
        ticket.reportedByEmail,
      ].join(' ').toLowerCase();
      return matchesStatus && matchesPriority && (!q || searchable.includes(q));
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
});

const openCount = computed(() => tickets.value.filter((ticket) => ticket.status === 'open').length);
const progressCount = computed(() => tickets.value.filter((ticket) => ticket.status === 'in_progress').length);
const resolvedCount = computed(() => tickets.value.filter((ticket) => ['resolved', 'closed'].includes(ticket.status)).length);

async function loadData() {
  loading.value = true;
  error.value = '';
  try {
    const [ticketList, assetList] = await Promise.all([listTickets(), listAssets()]);
    tickets.value = ticketList;
    assets.value = assetList;
    editForms.value = Object.fromEntries(
      ticketList.map((ticket) => [
        ticket.id,
        {
          status: ticket.status,
          priority: ticket.priority,
          resolutionNotes: ticket.resolutionNotes ?? '',
        },
      ]),
    );
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al cargar tickets.';
  } finally {
    loading.value = false;
  }
}

function flashSuccess(message) {
  successMsg.value = message;
  setTimeout(() => {
    successMsg.value = '';
  }, 3000);
}

async function handleCreate() {
  saving.value = true;
  error.value = '';
  try {
    const ticket = await createTicket({ ...form.value });
    tickets.value = [ticket, ...tickets.value];
    editForms.value[ticket.id] = {
      status: ticket.status,
      priority: ticket.priority,
      resolutionNotes: ticket.resolutionNotes ?? '',
    };
    form.value = {
      assetId: '',
      title: '',
      description: '',
      priority: 'medium',
    };
    flashSuccess('Ticket creado correctamente');
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al crear el ticket.';
  } finally {
    saving.value = false;
  }
}

async function handleUpdate(ticket) {
  const patch = editForms.value[ticket.id];
  if (!patch) return;

  saving.value = true;
  error.value = '';
  try {
    const updated = await updateTicket(ticket.id, {
      status: patch.status,
      priority: patch.priority,
      resolutionNotes: patch.resolutionNotes || null,
    });
    tickets.value = tickets.value.map((item) => item.id === updated.id ? updated : item);
    editForms.value[updated.id] = {
      status: updated.status,
      priority: updated.priority,
      resolutionNotes: updated.resolutionNotes ?? '',
    };
    flashSuccess('Ticket actualizado');
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al actualizar el ticket.';
  } finally {
    saving.value = false;
  }
}

function formatDate(value) {
  if (!value) return '-';
  return new Date(value).toLocaleString('es-MX', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
}

function priorityClass(priority) {
  return `priority-${priority}`;
}

function statusClass(status) {
  return `status-${status}`;
}

onMounted(loadData);
</script>

<template>
  <div class="tickets-page">
    <div class="tickets-header">
      <div>
        <h1 class="tickets-title">Tickets de soporte</h1>
        <p class="tickets-subtitle">Reporta problemas de activos y da seguimiento a incidencias tecnicas.</p>
      </div>
      <button class="btn btn-ghost" :disabled="loading" @click="loadData">Refrescar</button>
    </div>

    <transition name="toast">
      <div v-if="successMsg" class="toast">{{ successMsg }}</div>
    </transition>

    <div v-if="error" class="alert-error">{{ error }}</div>

    <div class="summary-grid">
      <div class="summary-item">
        <span>Total</span>
        <strong>{{ tickets.length }}</strong>
      </div>
      <div class="summary-item">
        <span>Abiertos</span>
        <strong>{{ openCount }}</strong>
      </div>
      <div class="summary-item">
        <span>En proceso</span>
        <strong>{{ progressCount }}</strong>
      </div>
      <div class="summary-item">
        <span>Resueltos</span>
        <strong>{{ resolvedCount }}</strong>
      </div>
    </div>

    <section class="report-panel">
      <h2>Reportar problema</h2>
      <form class="ticket-form" @submit.prevent="handleCreate">
        <div class="form-field">
          <label for="ticket-asset">Activo</label>
          <select id="ticket-asset" v-model="form.assetId" required>
            <option value="" disabled>Selecciona un activo</option>
            <option v-for="asset in assets" :key="asset.id" :value="asset.id">
              {{ asset.name }} - {{ asset.serialNumber }}
            </option>
          </select>
        </div>

        <div class="form-field">
          <label for="ticket-priority">Prioridad</label>
          <select id="ticket-priority" v-model="form.priority">
            <option v-for="option in priorityOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </div>

        <div class="form-field form-field--wide">
          <label for="ticket-title">Titulo</label>
          <input
            id="ticket-title"
            v-model="form.title"
            type="text"
            required
            placeholder="Ej. La laptop no enciende"
          />
        </div>

        <div class="form-field form-field--wide">
          <label for="ticket-description">Descripcion</label>
          <textarea
            id="ticket-description"
            v-model="form.description"
            required
            rows="3"
            placeholder="Describe el problema, cuando ocurrio y cualquier detalle util."
          ></textarea>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" type="submit" :disabled="saving">
            {{ saving ? 'Guardando...' : 'Crear ticket' }}
          </button>
        </div>
      </form>
    </section>

    <div class="filters">
      <input v-model="search" type="search" placeholder="Buscar por activo, titulo o empleado..." />
      <select v-model="filterStatus">
        <option value="all">Todos los estados</option>
        <option v-for="option in statusOptions" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
      <select v-model="filterPriority">
        <option value="all">Todas las prioridades</option>
        <option v-for="option in priorityOptions" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </div>

    <div v-if="loading" class="loading-list">
      <div v-for="n in 4" :key="n" class="skeleton"></div>
    </div>

    <div v-else class="ticket-list">
      <article v-for="ticket in filteredTickets" :key="ticket.id" class="ticket-card">
        <div class="ticket-main">
          <div class="ticket-topline">
            <span class="status-badge" :class="statusClass(ticket.status)">
              {{ statusLabels[ticket.status] }}
            </span>
            <span class="priority-badge" :class="priorityClass(ticket.priority)">
              {{ priorityLabels[ticket.priority] }}
            </span>
            <span class="ticket-date">{{ formatDate(ticket.createdAt) }}</span>
          </div>

          <h3>{{ ticket.title }}</h3>
          <p>{{ ticket.description }}</p>

          <div class="ticket-meta">
            <span>Activo: <strong>{{ ticket.assetName ?? ticket.assetId }}</strong></span>
            <span v-if="ticket.assetSerialNumber">Serie: <code>{{ ticket.assetSerialNumber }}</code></span>
            <span v-if="canManage && ticket.reportedByEmail">Reporto: {{ ticket.reportedByEmail }}</span>
          </div>

          <div v-if="ticket.resolutionNotes" class="resolution-box">
            <strong>Notas de resolucion:</strong>
            <span>{{ ticket.resolutionNotes }}</span>
          </div>
        </div>

        <form v-if="canManage" class="manage-form" @submit.prevent="handleUpdate(ticket)">
          <label>
            Estado
            <select v-model="editForms[ticket.id].status">
              <option v-for="option in statusOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </label>

          <label>
            Prioridad
            <select v-model="editForms[ticket.id].priority">
              <option v-for="option in priorityOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </label>

          <label class="notes-label">
            Notas
            <textarea v-model="editForms[ticket.id].resolutionNotes" rows="3"></textarea>
          </label>

          <button class="btn btn-primary" type="submit" :disabled="saving">Actualizar</button>
        </form>
      </article>

      <div v-if="filteredTickets.length === 0" class="empty-state">
        No hay tickets con esos filtros.
      </div>
    </div>
  </div>
</template>

<style scoped>
.tickets-page {
  max-width: 1220px;
  margin: 0 auto;
  padding: 28px 32px;
  text-align: left;
}

.tickets-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  margin-bottom: 22px;
}

.tickets-title {
  margin: 0 0 4px;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 0;
}

.tickets-subtitle {
  color: var(--text);
  font-size: 15px;
}

.btn {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 9px 16px;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

.btn-primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.btn-ghost {
  background: var(--bg);
  color: var(--text-h);
}

.alert-error {
  margin-bottom: 16px;
  padding: 11px 14px;
  border-radius: 8px;
  border: 1px solid rgba(220, 38, 38, 0.25);
  background: rgba(220, 38, 38, 0.08);
  color: #dc2626;
}

.toast {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 20;
  padding: 12px 18px;
  border-radius: 8px;
  background: #16a34a;
  color: #fff;
  box-shadow: var(--shadow);
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.summary-item,
.report-panel,
.ticket-card {
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
}

.summary-item {
  padding: 14px;
}

.summary-item span {
  display: block;
  color: var(--text);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
}

.summary-item strong {
  color: var(--text-h);
  font-size: 24px;
}

.report-panel {
  padding: 18px;
  margin-bottom: 18px;
}

.report-panel h2 {
  margin: 0 0 14px;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0;
}

.ticket-form {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 14px;
}

.form-field,
.manage-form label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--text-h);
  font-size: 13px;
  font-weight: 700;
}

.form-field--wide,
.form-actions {
  grid-column: 1 / -1;
}

input,
select,
textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid var(--border);
  border-radius: 7px;
  background: var(--bg);
  color: var(--text-h);
  padding: 9px 11px;
  font: inherit;
  font-size: 14px;
}

textarea {
  resize: vertical;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
}

.filters {
  display: grid;
  grid-template-columns: minmax(240px, 1fr) 180px 190px;
  gap: 10px;
  margin-bottom: 16px;
}

.ticket-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ticket-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 18px;
  padding: 16px;
}

.ticket-topline {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 10px;
}

.ticket-card h3 {
  margin: 0 0 6px;
  color: var(--text-h);
  font-size: 18px;
}

.ticket-card p {
  color: var(--text);
  font-size: 14px;
}

.ticket-date {
  margin-left: auto;
  color: var(--text);
  font-size: 12px;
}

.status-badge,
.priority-badge {
  display: inline-flex;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
}

.status-open { background: rgba(2, 132, 199, 0.12); color: #0284c7; }
.status-in_progress { background: rgba(217, 119, 6, 0.12); color: #d97706; }
.status-resolved { background: rgba(22, 163, 74, 0.12); color: #16a34a; }
.status-closed { background: rgba(107, 114, 128, 0.12); color: #6b7280; }

.priority-low { background: rgba(22, 163, 74, 0.12); color: #16a34a; }
.priority-medium { background: rgba(2, 132, 199, 0.12); color: #0284c7; }
.priority-high { background: rgba(217, 119, 6, 0.12); color: #d97706; }
.priority-critical { background: rgba(220, 38, 38, 0.12); color: #dc2626; }

.ticket-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 14px;
  margin-top: 12px;
  color: var(--text);
  font-size: 13px;
}

.resolution-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 12px;
  padding: 10px;
  border-radius: 7px;
  background: var(--code-bg);
  color: var(--text);
  font-size: 13px;
}

.manage-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.notes-label {
  flex: 1;
}

.loading-list {
  display: grid;
  gap: 10px;
}

.skeleton {
  height: 108px;
  border-radius: 8px;
  background: linear-gradient(90deg, var(--border) 25%, var(--code-bg) 50%, var(--border) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.empty-state {
  padding: 28px;
  color: var(--text);
  text-align: center;
}

@media (max-width: 900px) {
  .summary-grid,
  .ticket-form,
  .filters,
  .ticket-card {
    grid-template-columns: 1fr;
  }

  .ticket-date {
    margin-left: 0;
  }
}

@media (max-width: 640px) {
  .tickets-page {
    padding: 20px 14px;
  }

  .tickets-header {
    flex-direction: column;
  }
}
</style>
