<script setup>
import { computed, onMounted, ref } from 'vue';
import { listUsers, createUser, updateUser } from '../api/users.api.js';

const loading = ref(false);
const error = ref('');
const users = ref([]);

const showCreate = ref(false);
const newEmail = ref('');
const newPassword = ref('');
const newRole = ref('user');
const newIsActive = ref(true);

const sortedUsers = computed(() =>
  [...users.value].sort((a, b) => String(a.email).localeCompare(String(b.email))),
);

async function refresh() {
  loading.value = true;
  error.value = '';
  try {
    users.value = await listUsers();
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to load users';
  } finally {
    loading.value = false;
  }
}

async function onCreate() {
  loading.value = true;
  error.value = '';
  try {
    const user = await createUser({
      email: newEmail.value,
      password: newPassword.value,
      role: newRole.value,
      isActive: newIsActive.value,
    });
    users.value = [user, ...users.value];
    showCreate.value = false;
    newEmail.value = '';
    newPassword.value = '';
    newRole.value = 'user';
    newIsActive.value = true;
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to create user';
  } finally {
    loading.value = false;
  }
}

async function onUpdate(user, patch) {
  loading.value = true;
  error.value = '';
  try {
    const updated = await updateUser(user.id, patch);
    users.value = users.value.map((u) => (u.id === updated.id ? updated : u));
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to update user';
  } finally {
    loading.value = false;
  }
}

onMounted(refresh);
</script>

<template>
  <div style="padding: 24px; text-align: left;">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
      <div>
        <h1 style="margin: 0 0 6px;">Usuarios</h1>
        <p style="margin: 0;">Administración de roles y acceso.</p>
      </div>
      <div style="display: flex; gap: 8px;">
        <button type="button" style="padding: 10px 12px;" @click="refresh" :disabled="loading">
          Refrescar
        </button>
        <button type="button" style="padding: 10px 12px;" @click="showCreate = !showCreate">
          {{ showCreate ? 'Cerrar' : 'Nuevo usuario' }}
        </button>
      </div>
    </div>

    <p v-if="error" style="color: #c0392b; margin: 16px 0 0;">{{ error }}</p>

    <div v-if="showCreate" style="margin-top: 16px; padding: 16px; border: 1px solid #e5e4e7;">
      <h2 style="margin: 0 0 12px;">Crear usuario</h2>
      <div style="display: grid; gap: 10px; grid-template-columns: 1fr 1fr;">
        <label style="grid-column: 1 / -1;">
          <div style="margin-bottom: 6px;">Correo</div>
          <input v-model="newEmail" type="email" required style="width: 100%; padding: 10px;" />
        </label>
        <label style="grid-column: 1 / -1;">
          <div style="margin-bottom: 6px;">Contraseña</div>
          <input v-model="newPassword" type="password" required minlength="6" style="width: 100%; padding: 10px;" />
        </label>
        <label>
          <div style="margin-bottom: 6px;">Rol</div>
          <select v-model="newRole" style="width: 100%; padding: 10px;">
            <option value="admin">admin</option>
            <option value="manager">manager</option>
            <option value="tech">tech</option>
            <option value="user">user</option>
          </select>
        </label>
        <label style="display: flex; align-items: center; gap: 8px; margin-top: 22px;">
          <input v-model="newIsActive" type="checkbox" />
          Activo
        </label>
      </div>
      <div style="margin-top: 12px;">
        <button type="button" style="padding: 10px 12px;" :disabled="loading" @click="onCreate">
          Crear
        </button>
      </div>
    </div>

    <div style="margin-top: 16px; overflow-x: auto; border: 1px solid #e5e4e7;">
      <table style="width: 100%; border-collapse: collapse; min-width: 720px;">
        <thead>
          <tr style="text-align: left; border-bottom: 1px solid #e5e4e7;">
            <th style="padding: 10px;">Email</th>
            <th style="padding: 10px;">Rol</th>
            <th style="padding: 10px;">Activo</th>
            <th style="padding: 10px;">Último login</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in sortedUsers" :key="u.id" style="border-bottom: 1px solid #e5e4e7;">
            <td style="padding: 10px;">{{ u.email }}</td>
            <td style="padding: 10px;">
              <select
                :value="u.role"
                style="padding: 8px;"
                @change="onUpdate(u, { role: $event.target.value })"
              >
                <option value="admin">admin</option>
                <option value="manager">manager</option>
                <option value="tech">tech</option>
                <option value="user">user</option>
              </select>
            </td>
            <td style="padding: 10px;">
              <input
                type="checkbox"
                :checked="u.isActive"
                @change="onUpdate(u, { isActive: $event.target.checked })"
              />
            </td>
            <td style="padding: 10px;">{{ u.lastLoginAt || '-' }}</td>
          </tr>
          <tr v-if="!loading && sortedUsers.length === 0">
            <td colspan="4" style="padding: 12px;">No hay usuarios todavía.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

