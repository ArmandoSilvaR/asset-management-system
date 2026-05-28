<script setup>
import { computed, onMounted, ref } from 'vue';
import { listDepartments, createDepartment, updateDepartment } from '../api/departments.api.js';

const loading = ref(false);
const error = ref('');
const departments = ref([]);

const showCreate = ref(false);
const newName = ref('');
const newCode = ref('');
const newDescription = ref('');
const newIsActive = ref(true);

const sorted = computed(() =>
  [...departments.value].sort((a, b) => String(a.name).localeCompare(String(b.name))),
);

async function refresh() {
  loading.value = true;
  error.value = '';
  try {
    departments.value = await listDepartments();
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to load departments';
  } finally {
    loading.value = false;
  }
}

async function onCreate() {
  loading.value = true;
  error.value = '';
  try {
    const dep = await createDepartment({
      name: newName.value,
      code: newCode.value || null,
      description: newDescription.value || null,
      isActive: newIsActive.value,
    });
    departments.value = [dep, ...departments.value];
    showCreate.value = false;
    newName.value = '';
    newCode.value = '';
    newDescription.value = '';
    newIsActive.value = true;
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to create department';
  } finally {
    loading.value = false;
  }
}

async function onUpdate(dep, patch) {
  loading.value = true;
  error.value = '';
  try {
    const updated = await updateDepartment(dep.id, patch);
    departments.value = departments.value.map((d) => (d.id === updated.id ? updated : d));
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to update department';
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
        <h1 style="margin: 0 0 6px;">Departamentos</h1>
        <p style="margin: 0;">Administración de departamentos.</p>
      </div>
      <div style="display: flex; gap: 8px;">
        <button type="button" style="padding: 10px 12px;" @click="refresh" :disabled="loading">
          Refrescar
        </button>
        <button type="button" style="padding: 10px 12px;" @click="showCreate = !showCreate">
          {{ showCreate ? 'Cerrar' : 'Nuevo departamento' }}
        </button>
      </div>
    </div>

    <p v-if="error" style="color: #c0392b; margin: 16px 0 0;">{{ error }}</p>

    <div v-if="showCreate" style="margin-top: 16px; padding: 16px; border: 1px solid #e5e4e7;">
      <h2 style="margin: 0 0 12px;">Crear departamento</h2>
      <div style="display: grid; gap: 10px; grid-template-columns: 1fr 1fr;">
        <label style="grid-column: 1 / -1;">
          <div style="margin-bottom: 6px;">Nombre</div>
          <input v-model="newName" required style="width: 100%; padding: 10px;" />
        </label>
        <label>
          <div style="margin-bottom: 6px;">Código (opcional)</div>
          <input v-model="newCode" style="width: 100%; padding: 10px;" />
        </label>
        <label style="display: flex; align-items: center; gap: 8px; margin-top: 22px;">
          <input v-model="newIsActive" type="checkbox" />
          Activo
        </label>
        <label style="grid-column: 1 / -1;">
          <div style="margin-bottom: 6px;">Descripción (opcional)</div>
          <input v-model="newDescription" style="width: 100%; padding: 10px;" />
        </label>
      </div>
      <div style="margin-top: 12px;">
        <button type="button" style="padding: 10px 12px;" :disabled="loading" @click="onCreate">
          Crear
        </button>
      </div>
    </div>

    <div style="margin-top: 16px; overflow-x: auto; border: 1px solid #e5e4e7;">
      <table style="width: 100%; border-collapse: collapse; min-width: 860px;">
        <thead>
          <tr style="text-align: left; border-bottom: 1px solid #e5e4e7;">
            <th style="padding: 10px;">Nombre</th>
            <th style="padding: 10px;">Código</th>
            <th style="padding: 10px;">Activo</th>
            <th style="padding: 10px;">Descripción</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="d in sorted" :key="d.id" style="border-bottom: 1px solid #e5e4e7;">
            <td style="padding: 10px;">{{ d.name }}</td>
            <td style="padding: 10px;">
              <input
                :value="d.code ?? ''"
                style="padding: 8px; width: 140px;"
                @change="onUpdate(d, { code: $event.target.value || null })"
              />
            </td>
            <td style="padding: 10px;">
              <input
                type="checkbox"
                :checked="d.isActive"
                @change="onUpdate(d, { isActive: $event.target.checked })"
              />
            </td>
            <td style="padding: 10px;">
              <input
                :value="d.description ?? ''"
                style="padding: 8px; width: 100%;"
                @change="onUpdate(d, { description: $event.target.value || null })"
              />
            </td>
          </tr>
          <tr v-if="!loading && sorted.length === 0">
            <td colspan="4" style="padding: 12px;">No hay departamentos todavía.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

