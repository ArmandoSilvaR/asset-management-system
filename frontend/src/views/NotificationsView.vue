<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import {
  listNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
} from '../api/notifications.api.js';

const router = useRouter();

const loading = ref(false);
const error = ref('');
const successMsg = ref('');
const notifications = ref([]);

// Filters
const filterState = ref('all'); // 'all' | 'unread' | 'read'
const filterType = ref('all'); // 'all' | 'warranty' | 'maintenance' | 'critical'

async function loadNotifications() {
  loading.value = true;
  error.value = '';
  try {
    notifications.value = await listNotifications();
  } catch (err) {
    error.value = err?.response?.data?.message ?? 'Error al cargar las notificaciones';
  } finally {
    loading.value = false;
  }
}

async function handleMarkAsRead(n) {
  try {
    const updated = await markAsRead(n.id);
    notifications.value = notifications.value.map((item) => item.id === n.id ? updated : item);
  } catch (err) {
    alert('Error al marcar como leída');
  }
}

async function handleMarkAllAsRead() {
  try {
    await markAllAsRead();
    notifications.value = notifications.value.map((item) => ({ ...item, read: true }));
    flashSuccess('Todas las notificaciones marcadas como leídas');
  } catch (err) {
    alert('Error al marcar todas como leídas');
  }
}

async function handleDelete(n) {
  if (!confirm('¿Eliminar esta notificación?')) return;
  try {
    await deleteNotification(n.id);
    notifications.value = notifications.value.filter((item) => item.id !== n.id);
    flashSuccess('Notificación eliminada');
  } catch (err) {
    alert('Error al eliminar la notificación');
  }
}

function flashSuccess(msg) {
  successMsg.value = msg;
  setTimeout(() => (successMsg.value = ''), 3000);
}

function navigateToSource(n) {
  if (n.metadata?.ticketId) {
    router.push('/tickets');
  } else if (n.type === 'maintenance' && n.metadata?.maintenanceId) {
    router.push('/maintenances');
  } else if (n.type === 'warranty' && n.metadata?.assetId) {
    router.push('/assets');
  } else if (n.metadata?.assetId) {
    router.push('/assets');
  }
}

const filteredNotifications = computed(() => {
  return [...notifications.value]
    .filter((n) => {
      const matchState =
        filterState.value === 'all' ||
        (filterState.value === 'unread' && !n.read) ||
        (filterState.value === 'read' && n.read);

      const matchType = filterType.value === 'all' || n.type === filterType.value;

      return matchState && matchType;
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
});

const unreadCount = computed(() => {
  return notifications.value.filter((n) => !n.read).length;
});

function getTypeConfig(type) {
  switch (type) {
    case 'critical':
      return { label: 'Crítico', color: '#dc2626', bg: 'rgba(220,38,38,0.06)', border: '#dc2626', icon: '⚠️' };
    case 'warranty':
      return { label: 'Garantía', color: '#d97706', bg: 'rgba(217,119,6,0.06)', border: '#d97706', icon: '📅' };
    case 'maintenance':
      return { label: 'Mantenimiento', color: '#0284c7', bg: 'rgba(2,132,199,0.06)', border: '#0284c7', icon: '🔧' };
    default:
      return { label: 'Sistema', color: '#6b7280', bg: 'rgba(107,114,128,0.06)', border: '#6b7280', icon: '🔔' };
  }
}

function formatNotifyDate(isoStr) {
  return new Date(isoStr).toLocaleString('es-MX', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

onMounted(() => {
  loadNotifications();
});
</script>

<template>
  <div class="notify-page">
    <!-- Header -->
    <div class="notify-header">
      <div class="notify-header-text">
        <h1 class="notify-title">
          <span class="notify-title-icon">🔔</span> Notificaciones
        </h1>
        <p class="notify-subtitle">Alertas del sistema sobre garantías, mantenimientos y eventos críticos</p>
      </div>
      <div class="notify-header-actions">
        <button class="btn btn-ghost" :disabled="loading" @click="loadNotifications">
          Refrescar
        </button>
        <button
          class="btn btn-primary"
          :disabled="unreadCount === 0"
          @click="handleMarkAllAsRead"
        >
          Marcar todo como leído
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
    <div v-if="error" class="alert-error" style="margin-bottom: 20px;">
      <span>⚠</span> {{ error }}
    </div>

    <!-- Stats Bar & Filters -->
    <div class="filter-bar-wrapper">
      <div class="notify-stats">
        <div class="stat-chip">
          <span class="stat-num">{{ notifications.length }}</span>
          <span class="stat-label">Total</span>
        </div>
        <div class="stat-chip" :class="{ 'stat-chip--unread': unreadCount > 0 }">
          <span class="stat-num">{{ unreadCount }}</span>
          <span class="stat-label">Sin leer</span>
        </div>
      </div>

      <div class="notify-filters">
        <select v-model="filterState" class="filter-select">
          <option value="all">Ver todas</option>
          <option value="unread">Sin leer</option>
          <option value="read">Leídas</option>
        </select>
        
        <select v-model="filterType" class="filter-select">
          <option value="all">Todos los tipos</option>
          <option value="critical">Críticas</option>
          <option value="warranty">Garantías</option>
          <option value="maintenance">Mantenimiento</option>
        </select>
      </div>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="loading" class="skeleton-list">
      <div v-for="n in 4" :key="n" class="skeleton-card"></div>
    </div>

    <!-- List -->
    <div v-else class="notify-list">
      <div
        v-for="n in filteredNotifications"
        :key="n.id"
        class="notify-card"
        :class="{ 'notify-card--read': n.read }"
        :style="{
          borderLeftColor: getTypeConfig(n.type).border,
          backgroundColor: n.read ? 'var(--bg)' : getTypeConfig(n.type).bg
        }"
      >
        <div class="notify-icon" :style="{ color: getTypeConfig(n.type).color }">
          {{ getTypeConfig(n.type).icon }}
        </div>
        
        <div class="notify-body">
          <div class="notify-meta-row">
            <span class="notify-badge" :style="{ color: getTypeConfig(n.type).color, borderColor: getTypeConfig(n.type).color }">
              {{ getTypeConfig(n.type).label }}
            </span>
            <span class="notify-time">{{ formatNotifyDate(n.createdAt) }}</span>
          </div>
          
          <h3 class="notify-card-title">{{ n.title }}</h3>
          <p class="notify-message">{{ n.message }}</p>
          
          <div class="notify-actions-row">
            <button
              v-if="!n.read"
              class="action-link"
              @click="handleMarkAsRead(n)"
            >
              Marcar como leída
            </button>
            <button
              v-if="n.metadata && Object.keys(n.metadata).length > 0"
              class="action-link action-link--nav"
              @click="navigateToSource(n)"
            >
              Ver origen ➜
            </button>
            <button class="action-link action-link--delete" @click="handleDelete(n)">
              Eliminar
            </button>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-if="filteredNotifications.length === 0" class="empty-state">
        <div class="empty-icon">🎉</div>
        <h3>No hay notificaciones</h3>
        <p>Estás al día. No se encontraron alertas con los filtros seleccionados.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ─── Layout ─── */
.notify-page {
  padding: 28px 32px;
  max-width: 900px;
  margin: 0 auto;
  text-align: left;
}

/* ─── Header ─── */
.notify-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}
.notify-header-text { flex: 1; }
.notify-title {
  margin: 0 0 4px;
  font-size: 28px;
  font-weight: 700;
  color: var(--text-h);
  display: flex;
  align-items: center;
  gap: 10px;
}
.notify-title-icon { font-size: 26px; }
.notify-subtitle { margin: 0; font-size: 14px; color: var(--text); }
.notify-header-actions { display: flex; gap: 10px; flex-wrap: wrap; }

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

/* ─── Filter & Stats bar ─── */
.filter-bar-wrapper {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 20px;
  background: var(--code-bg);
  padding: 12px 18px;
  border-radius: 12px;
  border: 1px solid var(--border);
}

.notify-stats { display: flex; gap: 8px; }
.stat-chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 20px;
  background: var(--bg);
  border: 1px solid var(--border);
  font-size: 13px;
}
.stat-chip--unread { border-color: rgba(220,38,38,0.3); background: rgba(220,38,38,0.04); }
.stat-num { font-weight: 700; color: var(--text-h); }
.stat-label { color: var(--text); }

.notify-filters { display: flex; gap: 8px; }
.filter-select {
  padding: 6px 12px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--bg);
  color: var(--text-h);
  font-size: 13px;
  cursor: pointer;
}
.filter-select:focus { outline: none; border-color: var(--accent); }

/* ─── Notifications List ─── */
.notify-list { display: flex; flex-direction: column; gap: 14px; }
.notify-card {
  display: flex;
  gap: 16px;
  padding: 16px 20px;
  border-radius: 12px;
  border: 1px solid var(--border);
  border-left-width: 5px;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02);
  transition: all 0.2s;
}
.notify-card--read {
  opacity: 0.75;
  box-shadow: none;
}
.notify-card:hover {
  box-shadow: var(--shadow);
  transform: translateX(2px);
}

.notify-icon {
  font-size: 22px;
  margin-top: 2px;
}

.notify-body { flex: 1; display: flex; flex-direction: column; }
.notify-meta-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; }
.notify-badge {
  font-size: 10px;
  font-weight: 700;
  padding: 1px 6px;
  border-radius: 4px;
  text-transform: uppercase;
  border: 1px solid currentColor;
}
.notify-time { font-size: 12px; color: var(--text); }

.notify-card-title {
  margin: 0 0 6px;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-h);
}

.notify-message {
  margin: 0 0 12px;
  font-size: 14px;
  color: var(--text);
  line-height: 1.5;
}

.notify-actions-row { display: flex; gap: 14px; flex-wrap: wrap; }
.action-link {
  background: none;
  border: none;
  font-size: 13px;
  font-weight: 500;
  color: var(--accent);
  cursor: pointer;
  padding: 0;
  transition: opacity 0.15s;
}
.action-link:hover { opacity: 0.8; text-decoration: underline; }
.action-link--nav { color: #0284c7; }
.action-link--delete { color: #dc2626; margin-left: auto; }

/* ─── Skeleton Loader ─── */
.skeleton-list { display: flex; flex-direction: column; gap: 14px; }
.skeleton-card {
  height: 110px;
  border-radius: 12px;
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
  padding: 56px 24px;
  color: var(--text);
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 12px;
}
.empty-icon { font-size: 38px; margin-bottom: 12px; }
.empty-state h3 { margin: 0 0 6px; font-size: 18px; color: var(--text-h); }
.empty-state p { margin: 0; font-size: 14px; }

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
</style>
