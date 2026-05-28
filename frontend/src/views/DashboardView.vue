<script setup>
import { computed, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { useAuthStore } from '../stores/auth.store.js';

const auth = useAuthStore();
const userLabel = computed(() => auth.user?.email ?? '(unknown)');
const isAdmin = computed(() => auth.user?.role === 'admin');
const canManageAssets = computed(() => ['admin', 'manager', 'tech', 'user'].includes(auth.user?.role));

onMounted(() => {
  auth.hydrateUser();
});
</script>

<template>
  <div style="padding: 24px; text-align: left;">
    <h1 style="margin: 0 0 8px;">Dashboard</h1>
    <p style="margin: 0 0 16px;">
      Sesión iniciada como <strong>{{ userLabel }}</strong>
      <span v-if="auth.user?.role"> ({{ auth.user.role }})</span>
    </p>

    <p v-if="canManageAssets" style="margin: 0 0 12px;">
      <RouterLink to="/assets">Ver activos</RouterLink>
    </p>

    <p v-if="isAdmin" style="margin: 0 0 16px;">
      <RouterLink to="/admin/users">Administrar usuarios</RouterLink>
    </p>

    <p v-if="isAdmin" style="margin: 0 0 16px;">
      <RouterLink to="/admin/departments">Administrar departamentos</RouterLink>
    </p>

    <p v-if="isAdmin" style="margin: 0 0 16px;">
      <RouterLink to="/admin/employees">Administrar empleados</RouterLink>
    </p>

    <button type="button" style="padding: 10px 12px;" @click="auth.logout()">
      Cerrar sesión
    </button>
  </div>
</template>

