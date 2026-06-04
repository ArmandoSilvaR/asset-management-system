<script setup>
import { computed, onMounted, ref } from 'vue';
import { listAssets } from '../api/assets.api.js';
import { listMaintenances } from '../api/maintenances.api.js';

const loading = ref(false);
const error = ref('');
const assets = ref([]);
const maintenances = ref([]);
const currentMonth = ref(startOfMonth(new Date()));
const selectedDateKey = ref(toDateKey(new Date()));
const activeType = ref('all');

const monthFormatter = new Intl.DateTimeFormat('es-MX', {
  month: 'long',
  year: 'numeric',
});

const dayFormatter = new Intl.DateTimeFormat('es-MX', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const timeFormatter = new Intl.DateTimeFormat('es-MX', {
  hour: '2-digit',
  minute: '2-digit',
});

const statusLabels = {
  scheduled: 'Programado',
  in_progress: 'En curso',
  completed: 'Completado',
  cancelled: 'Cancelado',
};

const typeLabels = {
  preventive: 'Preventivo',
  corrective: 'Correctivo',
  predictive: 'Predictivo',
  upgrade: 'Actualizacion',
  other: 'Otro',
};

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function toDateKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addMonths(date, months) {
  const next = new Date(date);
  const originalDay = next.getDate();
  next.setMonth(next.getMonth() + Number(months));
  if (next.getDate() !== originalDay) {
    next.setDate(0);
  }
  return next;
}

function parseWarrantyEnd(asset) {
  if (asset.warranty?.expiresAt) return new Date(asset.warranty.expiresAt);
  if (asset.purchaseDate && asset.warranty?.months) {
    return addMonths(new Date(asset.purchaseDate), asset.warranty.months);
  }
  return null;
}

function getAsset(assetId) {
  return assets.value.find((asset) => asset.id === assetId);
}

const calendarEvents = computed(() => {
  const maintenanceEvents = maintenances.value
    .filter((item) => item.scheduledDate)
    .map((item) => {
      const asset = getAsset(item.assetId);
      const eventDate = new Date(item.scheduledDate);
      return {
        id: `maintenance-${item.id}`,
        kind: 'maintenance',
        date: eventDate,
        dateKey: toDateKey(eventDate),
        title: item.title,
        subtitle: asset?.name ?? 'Activo no encontrado',
        detail: item.technician || typeLabels[item.type] || 'Sin tecnico asignado',
        status: item.status,
        badge: statusLabels[item.status] ?? item.status,
        raw: item,
      };
    });

  const warrantyEvents = assets.value
    .map((asset) => {
      const eventDate = parseWarrantyEnd(asset);
      if (!eventDate || Number.isNaN(eventDate.getTime())) return null;
      return {
        id: `warranty-${asset.id}`,
        kind: 'warranty',
        date: eventDate,
        dateKey: toDateKey(eventDate),
        title: 'Vence garantia',
        subtitle: asset.name,
        detail: `Serie ${asset.serialNumber}`,
        status: 'warranty',
        badge: 'Garantia',
        raw: asset,
      };
    })
    .filter(Boolean);

  return [...maintenanceEvents, ...warrantyEvents].sort((a, b) => a.date - b.date);
});

const filteredEvents = computed(() => {
  if (activeType.value === 'all') return calendarEvents.value;
  return calendarEvents.value.filter((event) => event.kind === activeType.value);
});

const eventsByDate = computed(() => {
  return filteredEvents.value.reduce((groups, event) => {
    groups[event.dateKey] = groups[event.dateKey] ?? [];
    groups[event.dateKey].push(event);
    return groups;
  }, {});
});

const calendarDays = computed(() => {
  const first = currentMonth.value;
  const offset = first.getDay();
  const start = new Date(first);
  start.setDate(first.getDate() - offset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    const dateKey = toDateKey(date);
    return {
      date,
      dateKey,
      number: date.getDate(),
      inCurrentMonth: date.getMonth() === first.getMonth(),
      isToday: dateKey === toDateKey(new Date()),
      events: eventsByDate.value[dateKey] ?? [],
    };
  });
});

const selectedEvents = computed(() => eventsByDate.value[selectedDateKey.value] ?? []);

const selectedDateLabel = computed(() => {
  const date = new Date(`${selectedDateKey.value}T00:00:00`);
  return dayFormatter.format(date);
});

const upcomingEvents = computed(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const limit = new Date(today);
  limit.setDate(today.getDate() + 30);
  return calendarEvents.value.filter((event) => event.date >= today && event.date <= limit);
});

const overdueEvents = computed(() => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return calendarEvents.value.filter((event) => {
    if (event.date >= today) return false;
    return event.kind === 'warranty' || event.raw?.status === 'scheduled';
  });
});

const maintenanceCount = computed(() => calendarEvents.value.filter((event) => event.kind === 'maintenance').length);
const warrantyCount = computed(() => calendarEvents.value.filter((event) => event.kind === 'warranty').length);

async function loadData() {
  loading.value = true;
  error.value = '';
  try {
    const [maintenanceList, assetList] = await Promise.all([listMaintenances(), listAssets()]);
    maintenances.value = maintenanceList;
    assets.value = assetList;
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al cargar el calendario.';
  } finally {
    loading.value = false;
  }
}

function previousMonth() {
  currentMonth.value = new Date(currentMonth.value.getFullYear(), currentMonth.value.getMonth() - 1, 1);
}

function nextMonth() {
  currentMonth.value = new Date(currentMonth.value.getFullYear(), currentMonth.value.getMonth() + 1, 1);
}

function goToToday() {
  const today = new Date();
  currentMonth.value = startOfMonth(today);
  selectedDateKey.value = toDateKey(today);
}

function selectDay(day) {
  selectedDateKey.value = day.dateKey;
}

function eventClass(event) {
  return {
    'event-pill--maintenance': event.kind === 'maintenance',
    'event-pill--warranty': event.kind === 'warranty',
    [`event-pill--${event.status}`]: event.kind === 'maintenance',
  };
}

function formatEventTime(event) {
  if (event.kind === 'warranty') return 'Todo el dia';
  return timeFormatter.format(event.date);
}

onMounted(loadData);
</script>

<template>
  <div class="calendar-page">
    <div class="calendar-header">
      <div>
        <h1 class="calendar-title">Calendario operativo</h1>
        <p class="calendar-subtitle">Mantenimientos programados y vencimientos de garantias.</p>
      </div>
      <div class="header-actions">
        <button class="btn btn-ghost" :disabled="loading" @click="loadData">Refrescar</button>
        <button class="btn btn-primary" @click="goToToday">Hoy</button>
      </div>
    </div>

    <div v-if="error" class="alert-error">{{ error }}</div>

    <div class="summary-grid">
      <div class="summary-item">
        <span class="summary-label">Mantenimientos</span>
        <strong>{{ maintenanceCount }}</strong>
      </div>
      <div class="summary-item">
        <span class="summary-label">Garantias</span>
        <strong>{{ warrantyCount }}</strong>
      </div>
      <div class="summary-item">
        <span class="summary-label">Proximos 30 dias</span>
        <strong>{{ upcomingEvents.length }}</strong>
      </div>
      <div class="summary-item summary-item--danger">
        <span class="summary-label">Vencidos / atrasados</span>
        <strong>{{ overdueEvents.length }}</strong>
      </div>
    </div>

    <div class="calendar-toolbar">
      <div class="month-nav">
        <button class="icon-btn" aria-label="Mes anterior" @click="previousMonth">‹</button>
        <h2>{{ monthFormatter.format(currentMonth) }}</h2>
        <button class="icon-btn" aria-label="Mes siguiente" @click="nextMonth">›</button>
      </div>

      <div class="segmented">
        <button :class="{ active: activeType === 'all' }" @click="activeType = 'all'">Todo</button>
        <button :class="{ active: activeType === 'maintenance' }" @click="activeType = 'maintenance'">Mantenimientos</button>
        <button :class="{ active: activeType === 'warranty' }" @click="activeType = 'warranty'">Garantias</button>
      </div>
    </div>

    <div class="calendar-layout">
      <section class="calendar-shell" aria-label="Calendario mensual">
        <div class="weekday-row">
          <span>Dom</span>
          <span>Lun</span>
          <span>Mar</span>
          <span>Mie</span>
          <span>Jue</span>
          <span>Vie</span>
          <span>Sab</span>
        </div>

        <div v-if="loading" class="calendar-loading">
          <div v-for="n in 12" :key="n" class="skeleton-block"></div>
        </div>

        <div v-else class="month-grid">
          <button
            v-for="day in calendarDays"
            :key="day.dateKey"
            type="button"
            class="day-cell"
            :class="{
              'day-cell--muted': !day.inCurrentMonth,
              'day-cell--today': day.isToday,
              'day-cell--selected': day.dateKey === selectedDateKey,
            }"
            @click="selectDay(day)"
          >
            <span class="day-number">{{ day.number }}</span>
            <span class="day-events">
              <span
                v-for="event in day.events.slice(0, 3)"
                :key="event.id"
                class="event-dot"
                :class="eventClass(event)"
                :title="`${event.title} - ${event.subtitle}`"
              ></span>
              <span v-if="day.events.length > 3" class="event-more">+{{ day.events.length - 3 }}</span>
            </span>
          </button>
        </div>
      </section>

      <aside class="agenda-panel">
        <div class="agenda-header">
          <span class="agenda-eyebrow">Agenda del dia</span>
          <h2>{{ selectedDateLabel }}</h2>
        </div>

        <div v-if="selectedEvents.length === 0" class="empty-state">
          No hay eventos para esta fecha.
        </div>

        <div v-else class="agenda-list">
          <article v-for="event in selectedEvents" :key="event.id" class="agenda-item">
            <div class="agenda-time">{{ formatEventTime(event) }}</div>
            <div class="agenda-body">
              <span class="event-pill" :class="eventClass(event)">{{ event.badge }}</span>
              <h3>{{ event.title }}</h3>
              <p>{{ event.subtitle }}</p>
              <small>{{ event.detail }}</small>
            </div>
          </article>
        </div>

        <div class="legend">
          <span><i class="legend-dot legend-dot--maintenance"></i>Mantenimiento</span>
          <span><i class="legend-dot legend-dot--warranty"></i>Garantia</span>
        </div>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.calendar-page {
  max-width: 1280px;
  margin: 0 auto;
  padding: 28px 32px;
  text-align: left;
}

.calendar-header,
.calendar-toolbar {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.calendar-header {
  margin-bottom: 22px;
}

.calendar-title {
  margin: 0 0 4px;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: 0;
}

.calendar-subtitle {
  color: var(--text);
  font-size: 15px;
}

.header-actions {
  display: flex;
  gap: 10px;
}

.btn,
.icon-btn,
.segmented button {
  border: 1px solid var(--border);
  border-radius: 8px;
  cursor: pointer;
  font: inherit;
  font-size: 14px;
  transition: all 0.18s ease;
}

.btn {
  padding: 9px 16px;
  font-weight: 600;
}

.btn:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.btn-primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.btn-ghost,
.icon-btn,
.segmented button {
  background: var(--bg);
  color: var(--text-h);
}

.btn:hover:not(:disabled),
.icon-btn:hover,
.segmented button:hover {
  border-color: var(--accent-border);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.08);
}

.alert-error {
  margin-bottom: 18px;
  padding: 11px 14px;
  border-radius: 8px;
  border: 1px solid rgba(220, 38, 38, 0.25);
  background: rgba(220, 38, 38, 0.08);
  color: #dc2626;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 22px;
}

.summary-item {
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 14px;
  background: var(--bg);
}

.summary-item--danger strong {
  color: #dc2626;
}

.summary-label {
  display: block;
  margin-bottom: 4px;
  color: var(--text);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
}

.summary-item strong {
  color: var(--text-h);
  font-size: 24px;
  line-height: 1;
}

.calendar-toolbar {
  align-items: center;
  margin-bottom: 14px;
}

.month-nav {
  display: flex;
  align-items: center;
  gap: 12px;
}

.month-nav h2,
.agenda-header h2 {
  margin: 0;
  color: var(--text-h);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: capitalize;
}

.icon-btn {
  width: 36px;
  height: 36px;
  padding: 0;
  font-size: 26px;
  line-height: 1;
}

.segmented {
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--border);
  border-radius: 10px;
  background: var(--code-bg);
}

.segmented button {
  min-height: 34px;
  padding: 6px 12px;
  border-color: transparent;
  background: transparent;
}

.segmented button.active {
  background: var(--bg);
  border-color: var(--border);
  color: var(--accent);
  font-weight: 700;
}

.calendar-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 330px;
  gap: 18px;
  align-items: start;
}

.calendar-shell,
.agenda-panel {
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--bg);
  overflow: hidden;
}

.weekday-row,
.month-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
}

.weekday-row {
  border-bottom: 1px solid var(--border);
  background: var(--code-bg);
}

.weekday-row span {
  padding: 10px 8px;
  text-align: center;
  color: var(--text);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
}

.month-grid {
  min-height: 620px;
}

.day-cell {
  min-height: 104px;
  padding: 9px;
  border: 0;
  border-right: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  background: var(--bg);
  color: var(--text-h);
  text-align: left;
}

.day-cell:nth-child(7n) {
  border-right: 0;
}

.day-cell:nth-last-child(-n + 7) {
  border-bottom: 0;
}

.day-cell:hover {
  background: var(--accent-bg);
}

.day-cell--muted {
  color: var(--text);
  background: rgba(0, 0, 0, 0.015);
}

.day-cell--today .day-number {
  background: var(--accent);
  color: #fff;
}

.day-cell--selected {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}

.day-number {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  font-size: 13px;
  font-weight: 700;
}

.day-events {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
  margin-top: 10px;
}

.event-dot {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  background: #0284c7;
}

.event-more {
  color: var(--text);
  font-size: 11px;
  font-weight: 700;
}

.event-pill {
  display: inline-flex;
  width: fit-content;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 700;
  border: 1px solid transparent;
}

.event-pill--maintenance {
  background: rgba(2, 132, 199, 0.13);
  border-color: rgba(2, 132, 199, 0.25);
  color: #0284c7;
}

.event-pill--warranty {
  background: rgba(217, 119, 6, 0.13);
  border-color: rgba(217, 119, 6, 0.25);
  color: #d97706;
}

.event-pill--completed {
  background: rgba(22, 163, 74, 0.13);
  border-color: rgba(22, 163, 74, 0.25);
  color: #16a34a;
}

.event-pill--cancelled {
  background: rgba(220, 38, 38, 0.1);
  border-color: rgba(220, 38, 38, 0.24);
  color: #dc2626;
}

.agenda-panel {
  padding: 18px;
}

.agenda-header {
  margin-bottom: 16px;
}

.agenda-eyebrow {
  display: block;
  margin-bottom: 4px;
  color: var(--text);
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
}

.agenda-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.agenda-item {
  display: grid;
  grid-template-columns: 70px minmax(0, 1fr);
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border);
}

.agenda-item:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}

.agenda-time {
  color: var(--text);
  font-size: 12px;
  font-weight: 700;
}

.agenda-body h3 {
  margin: 8px 0 2px;
  color: var(--text-h);
  font-size: 15px;
  font-weight: 700;
}

.agenda-body p {
  color: var(--text-h);
  font-size: 13px;
}

.agenda-body small {
  color: var(--text);
  font-size: 12px;
}

.empty-state {
  padding: 24px 0;
  color: var(--text);
  text-align: center;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 20px;
  padding-top: 14px;
  border-top: 1px solid var(--border);
  color: var(--text);
  font-size: 12px;
}

.legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.legend-dot {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 999px;
}

.legend-dot--maintenance {
  background: #0284c7;
}

.legend-dot--warranty {
  background: #d97706;
}

.calendar-loading {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  padding: 16px;
}

.skeleton-block {
  height: 80px;
  border-radius: 8px;
  background: linear-gradient(90deg, var(--border) 25%, var(--code-bg) 50%, var(--border) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;
}

@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

@media (max-width: 980px) {
  .calendar-layout {
    grid-template-columns: 1fr;
  }

  .summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .calendar-page {
    padding: 20px 14px;
  }

  .summary-grid {
    grid-template-columns: 1fr;
  }

  .segmented {
    width: 100%;
    overflow-x: auto;
  }

  .month-grid {
    min-height: auto;
  }

  .day-cell {
    min-height: 76px;
    padding: 6px;
  }

  .day-number {
    width: 24px;
    height: 24px;
  }
}
</style>
