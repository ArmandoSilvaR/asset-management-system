import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth.store.js';
import LoginView from '../views/LoginView.vue';
import DashboardView from '../views/DashboardView.vue';
import AdminUsersView from '../views/AdminUsersView.vue';
import AssetsView from '../views/AssetsView.vue';
import AssetEditView from '../views/AssetEditView.vue';
import AdminDepartmentsView from '../views/AdminDepartmentsView.vue';
import AdminEmployeesView from '../views/AdminEmployeesView.vue';
import MaintenancesView from '../views/MaintenancesView.vue';
import CalendarView from '../views/CalendarView.vue';
import TicketsView from '../views/TicketsView.vue';
import NotificationsView from '../views/NotificationsView.vue';
import ReportsView from '../views/ReportsView.vue';
import AdminLogsView from '../views/AdminLogsView.vue';


const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/dashboard' },
    { path: '/login', name: 'login', component: LoginView },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: DashboardView,
      meta: { requiresAuth: true },
    },
    {
      path: '/assets',
      name: 'assets',
      component: AssetsView,
      meta: { requiresAuth: true },
    },
    {
      path: '/assets/new',
      name: 'asset-new',
      component: AssetEditView,
      meta: { requiresAuth: true, roles: ['admin', 'manager'] },
    },
    {
      path: '/assets/:id/edit',
      name: 'asset-edit',
      component: AssetEditView,
      meta: { requiresAuth: true, roles: ['admin', 'manager'] },
    },
    {
      path: '/maintenances',
      name: 'maintenances',
      component: MaintenancesView,
      meta: { requiresAuth: true },
    },
    {
      path: '/calendar',
      name: 'calendar',
      component: CalendarView,
      meta: { requiresAuth: true, roles: ['admin', 'manager'] },
    },
    {
      path: '/tickets',
      name: 'tickets',
      component: TicketsView,
      meta: { requiresAuth: true },
    },
    {
      path: '/notifications',
      name: 'notifications',
      component: NotificationsView,
      meta: { requiresAuth: true },
    },
    {
      path: '/reports',
      name: 'reports',
      component: ReportsView,
      meta: { requiresAuth: true, roles: ['admin', 'manager'] },
    },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: AdminUsersView,
      meta: { requiresAuth: true, roles: ['admin'] },
    },



    {
      path: '/admin/departments',
      name: 'admin-departments',
      component: AdminDepartmentsView,
      meta: { requiresAuth: true, roles: ['admin'] },
    },
    {
      path: '/admin/employees',
      name: 'admin-employees',
      component: AdminEmployeesView,
      meta: { requiresAuth: true, roles: ['admin'] },
    },
    {
      path: '/admin/logs',
      name: 'admin-logs',
      component: AdminLogsView,
      meta: { requiresAuth: true, roles: ['admin'] },
    },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();

  if (to.meta?.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { next: to.fullPath } };
  }

  if (to.meta?.roles?.length) {
    const role = auth.user?.role;
    if (!role || !to.meta.roles.includes(role)) {
      return { name: 'dashboard' };
    }
  }

  if (to.name === 'login' && auth.isAuthenticated) {
    return { name: 'dashboard' };
  }

  return true;
});

export default router;
