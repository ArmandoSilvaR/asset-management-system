<script setup>
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { useAuthStore } from '../stores/auth.store.js';
import { getDashboardStats } from '../api/stats.api.js';

const auth = useAuthStore();
const userLabel = computed(() => auth.user?.email ?? '(unknown)');
const isAdmin = computed(() => auth.user?.role === 'admin');
const canManageAssets = computed(() => ['admin', 'manager', 'tech', 'user'].includes(auth.user?.role));

const loading = ref(true);
const error = ref('');
const stats = ref({
  totalAssets: 0,
  totalEmployees: 0,
  totalDepartments: 0,
  totalValue: 0,
  assetsByStatus: { available: 0, assigned: 0, maintenance: 0, retired: 0 },
  recentActivity: [],
  maintenanceStats: { total: 0, scheduled: 0, inProgress: 0, completed: 0, cancelled: 0, totalCost: 0 }
});

const formatter = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN'
});

const statusColors = {
  available: '#16a34a',
  assigned: '#0284c7',
  maintenance: '#d97706',
  retired: '#dc2626'
};

const statusLabels = {
  available: 'Disponibles',
  assigned: 'Asignados',
  maintenance: 'Mantenimiento',
  retired: 'Retirados'
};

const totalStatusCount = computed(() => {
  return stats.value.totalAssets || 1; // avoid division by zero
});

async function loadStats() {
  loading.value = true;
  error.value = '';
  try {
    stats.value = await getDashboardStats();
  } catch (err) {
    error.value = 'Error al cargar las métricas. Intente de nuevo.';
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  auth.hydrateUser().then(() => {
    if (auth.isAuthenticated) {
      loadStats();
    }
  });
});
</script>

<template>
  <div class="dash-page">
    <div class="dash-header">
      <div>
        <h1 class="dash-title">Hola, {{ userLabel }} 👋</h1>
        <p class="dash-subtitle">Resumen general del estado de activos de la empresa.</p>
      </div>
    </div>

    <div v-if="error" class="alert-error">
      <span>⚠</span> {{ error }}
    </div>

    <!-- KPI Grid -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-icon" style="color: #8b5cf6; background: rgba(139,92,246,0.15)">📦</div>
        <div class="kpi-info">
          <div class="kpi-label">Activos Totales</div>
          <div v-if="loading" class="skeleton skeleton-text"></div>
          <div v-else class="kpi-value">{{ stats.totalAssets }}</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="color: #10b981; background: rgba(16,185,129,0.15)">💲</div>
        <div class="kpi-info">
          <div class="kpi-label">Valor de Inventario</div>
          <div v-if="loading" class="skeleton skeleton-text"></div>
          <div v-else class="kpi-value">{{ formatter.format(stats.totalValue) }}</div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="color: #aa3bff; background: rgba(170, 59, 255, 0.15)">🛠️</div>
        <div class="kpi-info">
          <div class="kpi-label">Servicios Activos</div>
          <div v-if="loading" class="skeleton skeleton-text"></div>
          <div v-else class="kpi-value">
            {{ stats.maintenanceStats?.inProgress ?? 0 }}
            <span style="font-size: 13px; font-weight: normal; color: var(--text)">
              ({{ stats.maintenanceStats?.scheduled ?? 0 }} prog.)
            </span>
          </div>
        </div>
      </div>
      <div class="kpi-card">
        <div class="kpi-icon" style="color: #ef4444; background: rgba(239, 68, 68, 0.15)">💸</div>
        <div class="kpi-info">
          <div class="kpi-label">Gasto Mantenimiento</div>
          <div v-if="loading" class="skeleton skeleton-text"></div>
          <div v-else class="kpi-value" style="font-size: 22px;">{{ formatter.format(stats.maintenanceStats?.totalCost ?? 0) }}</div>
        </div>
      </div>
    </div>

    <div class="dash-grid">
      <!-- Status Distribution -->
      <div class="dash-panel">
        <h2 class="panel-title">Estado de Activos</h2>
        
        <div v-if="loading" style="padding: 20px 0;">
          <div class="skeleton" style="height: 20px; border-radius: 10px; margin-bottom: 20px;"></div>
          <div class="skeleton" style="height: 15px; width: 60%; margin-bottom: 10px;"></div>
          <div class="skeleton" style="height: 15px; width: 40%;"></div>
        </div>
        
        <div v-else>
          <!-- Progress Bar -->
          <div class="progress-bar-wrapper">
            <div 
              v-for="(count, status) in stats.assetsByStatus" 
              :key="status"
              class="progress-segment"
              :style="{ 
                width: `${(count / totalStatusCount) * 100}%`,
                backgroundColor: statusColors[status]
              }"
              :title="`${statusLabels[status]}: ${count}`"
            ></div>
          </div>
          
          <!-- Legend -->
          <div class="status-legend">
            <div v-for="(count, status) in stats.assetsByStatus" :key="status" class="legend-item">
              <div class="legend-color" :style="{ backgroundColor: statusColors[status] }"></div>
              <div class="legend-info">
                <span class="legend-label">{{ statusLabels[status] }}</span>
                <span class="legend-count">{{ count }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="dash-panel">
        <h2 class="panel-title">Acciones Rápidas</h2>
        <div class="actions-grid">
          <RouterLink v-if="canManageAssets" to="/assets" class="action-card">
            <span class="action-icon">📦</span>
            <span class="action-text">Ver Activos</span>
          </RouterLink>
          <RouterLink v-if="canManageAssets" to="/maintenances" class="action-card">
            <span class="action-icon">🛠️</span>
            <span class="action-text">Mantenimientos</span>
          </RouterLink>
          <RouterLink v-if="isAdmin" to="/admin/employees" class="action-card">
            <span class="action-icon">👥</span>
            <span class="action-text">Empleados</span>
          </RouterLink>
          <RouterLink v-if="isAdmin" to="/admin/departments" class="action-card">
            <span class="action-icon">🏢</span>
            <span class="action-text">Departamentos</span>
          </RouterLink>
          <RouterLink v-if="isAdmin" to="/admin/logs" class="action-card">
            <span class="action-icon">🛡️</span>
            <span class="action-text">Auditoría</span>
          </RouterLink>
        </div>
      </div>
    </div>

    <!-- Recent Activity -->
    <div class="dash-panel" style="margin-top: 24px;">
      <h2 class="panel-title">Actividad Reciente</h2>
      
      <div v-if="loading" style="padding: 10px 0;">
        <div v-for="n in 3" :key="n" class="skeleton" style="height: 40px; margin-bottom: 12px; border-radius: 8px;"></div>
      </div>
      
      <div v-else-if="stats.recentActivity.length === 0" class="empty-state">
        No hay actividad registrada recientemente.
      </div>
      
      <div v-else class="activity-list">
        <div v-for="log in stats.recentActivity" :key="log.id" class="activity-item">
          <div class="activity-bullet"></div>
          <div class="activity-content">
            <div class="activity-header">
              <span class="activity-action">{{ log.action }}</span>
              <span class="activity-time">{{ new Date(log.createdAt).toLocaleString() }}</span>
            </div>
            <div class="activity-actor">Por: {{ log.actorEmail }}</div>
            <div class="activity-meta" v-if="log.metadata && Object.keys(log.metadata).length > 0">
              <pre>{{ JSON.stringify(log.metadata, null, 2) }}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* ─── Layout ─── */
.dash-page {
  padding: 32px 40px;
  max-width: 1280px;
  margin: 0 auto;
}
@media (max-width: 768px) {
  .dash-page { padding: 20px; }
}

/* ─── Header ─── */
.dash-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 32px;
  flex-wrap: wrap;
  gap: 16px;
}
.dash-title {
  margin: 0 0 4px;
  font-size: 32px;
  font-weight: 700;
  color: var(--text-h);
}
.dash-subtitle {
  margin: 0;
  color: var(--text);
  font-size: 16px;
}

/* ─── Buttons ─── */
.btn {
  padding: 8px 16px;
  border-radius: 8px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}
.btn-ghost {
  background: var(--code-bg);
  color: var(--text-h);
}
.btn-ghost:hover {
  filter: brightness(0.95);
}

/* ─── Alerts ─── */
.alert-error {
  padding: 12px 16px;
  border-radius: 8px;
  background: rgba(220, 38, 38, 0.1);
  color: #dc2626;
  margin-bottom: 24px;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* ─── KPI Grid ─── */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}
.kpi-card {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 20px;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
  transition: transform 0.2s, box-shadow 0.2s;
}
.kpi-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
}
.kpi-icon {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
}
.kpi-info {
  flex: 1;
}
.kpi-label {
  color: var(--text);
  font-size: 14px;
  margin-bottom: 4px;
  font-weight: 500;
}
.kpi-value {
  color: var(--text-h);
  font-size: 28px;
  font-weight: 700;
  line-height: 1.1;
}

/* ─── Panels ─── */
.dash-grid {
  display: grid;
  grid-template-columns: 2fr 1.5fr;
  gap: 24px;
}
@media (max-width: 900px) {
  .dash-grid { grid-template-columns: 1fr; }
}

.dash-panel {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 24px;
  box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
}
.panel-title {
  margin: 0 0 20px;
  font-size: 18px;
  font-weight: 600;
  color: var(--text-h);
}

/* ─── Status Bar ─── */
.progress-bar-wrapper {
  display: flex;
  height: 24px;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 24px;
  background: var(--code-bg); /* fallback */
}
.progress-segment {
  height: 100%;
  transition: width 1s ease-in-out;
}

.status-legend {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 12px;
}
.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}
.legend-info {
  display: flex;
  flex-direction: column;
}
.legend-label {
  font-size: 13px;
  color: var(--text);
}
.legend-count {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-h);
}

/* ─── Actions Grid ─── */
.actions-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
.action-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  border-radius: 12px;
  background: var(--code-bg);
  text-decoration: none;
  color: var(--text-h);
  transition: all 0.2s;
  border: 1px solid transparent;
}
.action-card:hover {
  background: var(--bg);
  border-color: var(--accent);
  box-shadow: 0 4px 12px rgba(170, 59, 255, 0.15);
  transform: translateY(-2px);
}
.action-icon {
  font-size: 28px;
  margin-bottom: 8px;
}
.action-text {
  font-size: 14px;
  font-weight: 500;
  text-align: center;
}

/* ─── Activity List ─── */
.activity-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.activity-item {
  display: flex;
  gap: 16px;
  position: relative;
}
.activity-item:not(:last-child)::before {
  content: '';
  position: absolute;
  left: 5px;
  top: 20px;
  bottom: -20px;
  width: 2px;
  background: var(--border);
}
.activity-bullet {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--accent);
  margin-top: 4px;
  position: relative;
  z-index: 1;
}
.activity-content {
  flex: 1;
  background: var(--code-bg);
  padding: 16px;
  border-radius: 12px;
}
.activity-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 4px;
}
.activity-action {
  font-weight: 600;
  color: var(--text-h);
  font-size: 15px;
}
.activity-time {
  font-size: 13px;
  color: var(--text);
}
.activity-actor {
  font-size: 13px;
  color: var(--text);
  margin-bottom: 8px;
}
.activity-meta pre {
  background: rgba(0,0,0,0.05);
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 12px;
  overflow-x: auto;
  margin: 0;
  color: var(--text);
}

/* ─── Skeleton ─── */
.skeleton {
  background: linear-gradient(90deg, var(--border) 25%, var(--code-bg) 50%, var(--border) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
}
.skeleton-text {
  height: 28px;
  width: 80px;
  border-radius: 6px;
}
@keyframes shimmer {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.empty-state {
  text-align: center;
  padding: 32px;
  color: var(--text);
  font-size: 15px;
}
</style>
