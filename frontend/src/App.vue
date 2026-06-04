<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from './stores/auth.store.js';
import { listNotifications, markAsRead, markAllAsRead } from './api/notifications.api.js';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

const showNavbar = computed(() => {
  return auth.isAuthenticated && route.name !== 'login';
});

const isAdmin = computed(() => {
  return auth.user?.role === 'admin';
});

const canViewReports = computed(() => {
  return ['admin', 'manager'].includes(auth.user?.role);
});

const userEmail = computed(() => auth.user?.email ?? '');
const userRole = computed(() => {
  const role = auth.user?.role;
  if (role === 'admin') return 'Administrador';
  if (role === 'manager') return 'Gestor';
  if (role === 'tech') return 'Técnico';
  return 'Usuario';
});

// Notifications Dropdown State
const showDropdown = ref(false);
const notifications = ref([]);
let pollInterval = null;

const unreadCount = computed(() => {
  return notifications.value.filter((n) => !n.read).length;
});

const recentNotifications = computed(() => {
  return [...notifications.value]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);
});

async function fetchNotifications() {
  if (!auth.isAuthenticated) return;
  try {
    notifications.value = await listNotifications();
  } catch (err) {
    console.error('Error fetching notifications in header:', err);
  }
}

async function readNotification(n) {
  showDropdown.value = false;
  try {
    if (!n.read) {
      const updated = await markAsRead(n.id);
      notifications.value = notifications.value.map((item) => item.id === n.id ? updated : item);
    }
    // Navigate to source
    if (n.metadata?.ticketId) {
      router.push('/tickets');
    } else if (n.type === 'maintenance') {
      router.push('/maintenances');
    } else {
      router.push('/assets');
    }
  } catch (err) {
    console.error('Error marking read', err);
  }
}

async function markAllNotificationsRead() {
  try {
    await markAllAsRead();
    notifications.value = notifications.value.map((item) => ({ ...item, read: true }));
  } catch (err) {
    console.error('Error marking all read', err);
  }
}

// Watch authentication to start/stop polling
watch(() => auth.isAuthenticated, (isAuth) => {
  if (isAuth) {
    fetchNotifications();
    startPolling();
  } else {
    stopPolling();
    notifications.value = [];
  }
}, { immediate: true });

function startPolling() {
  stopPolling();
  // Poll every 60 seconds
  pollInterval = setInterval(fetchNotifications, 60000);
}

function stopPolling() {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
}

function handleDocumentClick(e) {
  const bell = document.querySelector('.bell-container');
  if (bell && !bell.contains(e.target)) {
    showDropdown.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick);
  if (auth.isAuthenticated) {
    fetchNotifications();
    startPolling();
  }
});

onUnmounted(() => {
  document.removeEventListener('click', handleDocumentClick);
  stopPolling();
});
</script>

<template>
  <div id="app-container">
    <header v-if="showNavbar" class="app-header">
      <div class="header-content">
        <div class="logo-section">
          <span class="logo-icon">🏢</span>
          <span class="logo-text">AMS</span>
        </div>
        <nav class="nav-links">
          <router-link to="/dashboard" class="nav-link" active-class="nav-link--active">Escritorio</router-link>
          <router-link to="/assets" class="nav-link" active-class="nav-link--active">Activos</router-link>
          <router-link to="/maintenances" class="nav-link" active-class="nav-link--active">Mantenimientos</router-link>
          <router-link to="/tickets" class="nav-link" active-class="nav-link--active">Tickets</router-link>
          <router-link v-if="canViewReports" to="/calendar" class="nav-link" active-class="nav-link--active">Calendario</router-link>
          <router-link v-if="canViewReports" to="/reports" class="nav-link" active-class="nav-link--active">Reportes</router-link>
          <router-link v-if="isAdmin" to="/admin/employees" class="nav-link" active-class="nav-link--active">Personal</router-link>
          <router-link v-if="isAdmin" to="/admin/departments" class="nav-link" active-class="nav-link--active">Departamentos</router-link>
          <router-link v-if="isAdmin" to="/admin/users" class="nav-link" active-class="nav-link--active">Usuarios</router-link>
          <router-link v-if="isAdmin" to="/admin/logs" class="nav-link" active-class="nav-link--active">Auditoría</router-link>
        </nav>
        <div class="user-section">
          <!-- Notification Bell -->
          <div class="bell-container">
            <button class="bell-btn" @click="showDropdown = !showDropdown" aria-label="Notificaciones">
              <span class="bell-icon-emoji">🔔</span>
              <span v-if="unreadCount > 0" class="bell-badge">{{ unreadCount }}</span>
            </button>
            
            <!-- Dropdown Menu -->
            <transition name="dropdown-fade">
              <div v-if="showDropdown" class="bell-dropdown">
                <div class="dropdown-header">
                  <span>Notificaciones</span>
                  <button v-if="unreadCount > 0" class="btn-link" @click="markAllNotificationsRead">
                    Marcar todo leído
                  </button>
                </div>
                
                <div class="dropdown-list">
                  <div 
                    v-for="n in recentNotifications" 
                    :key="n.id" 
                    class="dropdown-item"
                    :class="{ 'dropdown-item--unread': !n.read }"
                    @click="readNotification(n)"
                  >
                    <div class="item-title-row">
                      <span class="item-dot" :class="`item-dot--${n.type}`"></span>
                      <strong class="item-title">{{ n.title }}</strong>
                    </div>
                    <p class="item-message">{{ n.message }}</p>
                    <span class="item-time">{{ new Date(n.createdAt).toLocaleTimeString('es-MX', {hour: '2-digit', minute:'2-digit'}) }}</span>
                  </div>
                  
                  <div v-if="notifications.length === 0" class="dropdown-empty">
                    Sin notificaciones
                  </div>
                </div>
                
                <router-link to="/notifications" class="dropdown-footer" @click="showDropdown = false">
                  Ver todas las notificaciones
                </router-link>
              </div>
            </transition>
          </div>

          <div class="user-info">
            <span class="user-email">{{ userEmail }}</span>
            <span class="user-badge" :class="`user-badge--${auth.user?.role}`">{{ userRole }}</span>
          </div>
          <button class="logout-btn" @click="auth.logout()">Salir ✕</button>
        </div>
      </div>
    </header>
    <main class="app-main">
      <router-view />
    </main>
  </div>
</template>

<style>
#app-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
}

.app-header {
  background: var(--bg);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 32px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

@media (max-width: 768px) {
  .header-content {
    padding: 12px 16px;
    height: auto;
    flex-direction: column;
    gap: 12px;
  }
}

.logo-section {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 700;
  font-size: 18px;
  color: var(--text-h);
}

.logo-icon {
  font-size: 22px;
}

.logo-text {
  letter-spacing: 0.5px;
  background: linear-gradient(135deg, var(--accent) 0%, #3b82f6 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.nav-links {
  display: flex;
  gap: 6px;
  flex: 1;
  justify-content: center;
}

@media (max-width: 768px) {
  .nav-links {
    width: 100%;
    flex-wrap: wrap;
    justify-content: center;
  }
}

.nav-link {
  padding: 8px 14px;
  border-radius: 6px;
  color: var(--text);
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.15s ease;
}

.nav-link:hover {
  background: var(--code-bg);
  color: var(--text-h);
}

.nav-link--active {
  background: var(--accent-bg);
  color: var(--accent);
  font-weight: 600;
}

.user-section {
  display: flex;
  align-items: center;
  gap: 16px;
}

@media (max-width: 768px) {
  .user-section {
    width: 100%;
    justify-content: space-between;
    border-top: 1px solid var(--border);
    padding-top: 10px;
  }
}

.user-info {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-size: 12px;
}

@media (max-width: 768px) {
  .user-info {
    align-items: flex-start;
  }
}

.user-email {
  font-weight: 500;
  color: var(--text-h);
}

.user-badge {
  font-size: 10px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
  margin-top: 2px;
  text-transform: uppercase;
}

.user-badge--admin {
  background: rgba(168, 85, 247, 0.12);
  color: #a855f7;
  border: 1px solid rgba(168, 85, 247, 0.2);
}

.user-badge--manager {
  background: rgba(59, 130, 246, 0.12);
  color: #3b82f6;
  border: 1px solid rgba(59, 130, 246, 0.2);
}

.user-badge--tech {
  background: rgba(245, 158, 11, 0.12);
  color: #d97706;
  border: 1px solid rgba(245, 158, 11, 0.2);
}

.user-badge--user {
  background: var(--code-bg);
  color: var(--text);
  border: 1px solid var(--border);
}

.logout-btn {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text);
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s;
}

.logout-btn:hover {
  background: rgba(220, 38, 38, 0.08);
  border-color: rgba(220, 38, 38, 0.3);
  color: #dc2626;
}

.app-main {
  flex: 1;
  width: 100%;
}

/* Bell navbar styling */
.bell-container {
  position: relative;
  display: inline-block;
}

.bell-btn {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  padding: 8px;
  border-radius: 50%;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s;
}

.bell-btn:hover {
  background: var(--code-bg);
}

.bell-icon-emoji {
  line-height: 1;
}

.bell-badge {
  position: absolute;
  top: 2px;
  right: 2px;
  background: #dc2626;
  color: white;
  font-size: 10px;
  font-weight: 700;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1.5px solid var(--bg);
}

.bell-dropdown {
  position: absolute;
  top: 48px;
  right: 0;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  width: 320px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
  z-index: 1000;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  text-align: left;
}

.dropdown-header {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-h);
}

.btn-link {
  background: none;
  border: none;
  color: var(--accent);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  padding: 0;
}
.btn-link:hover {
  text-decoration: underline;
}

.dropdown-list {
  max-height: 280px;
  overflow-y: auto;
}

.dropdown-item {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border);
  cursor: pointer;
  transition: background 0.15s;
  display: flex;
  flex-direction: column;
}

.dropdown-item:last-child {
  border-bottom: none;
}

.dropdown-item:hover {
  background: var(--code-bg);
}

.dropdown-item--unread {
  background: var(--accent-bg);
}

.item-title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;
}

.item-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}
.item-dot--critical { background: #dc2626; }
.item-dot--warranty { background: #d97706; }
.item-dot--maintenance { background: #0284c7; }

.item-title {
  font-size: 13px;
  color: var(--text-h);
  font-weight: 600;
}

.item-message {
  margin: 0;
  font-size: 12px;
  color: var(--text);
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-time {
  font-size: 10px;
  color: var(--text);
  margin-top: 4px;
  align-self: flex-end;
}

.dropdown-empty {
  padding: 24px;
  text-align: center;
  color: var(--text);
  font-size: 13px;
}

.dropdown-footer {
  padding: 10px;
  text-align: center;
  border-top: 1px solid var(--border);
  font-size: 12px;
  font-weight: 500;
  color: var(--accent);
  text-decoration: none;
  background: var(--code-bg);
  transition: background 0.15s;
}
.dropdown-footer:hover {
  background: var(--border);
}

.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition: opacity 0.15s, transform 0.15s;
}

.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
