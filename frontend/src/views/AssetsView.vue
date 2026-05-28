<script setup>
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { listAssets, deleteAsset } from '../api/assets.api.js';
import { useAuthStore } from '../stores/auth.store.js';

const auth = useAuthStore();
const canWrite = computed(() => ['admin', 'manager'].includes(auth.user?.role));

const loading = ref(false);
const error = ref('');
const assets = ref([]);

async function refresh() {
  loading.value = true;
  error.value = '';
  try {
    assets.value = await listAssets();
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to load assets';
  } finally {
    loading.value = false;
  }
}

async function onDelete(a) {
  if (!confirm(`Eliminar activo ${a.name} (${a.serialNumber})?`)) return;
  loading.value = true;
  error.value = '';
  try {
    await deleteAsset(a.id);
    assets.value = assets.value.filter((x) => x.id !== a.id);
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to delete asset';
  } finally {
    loading.value = false;
  }
}

const sortedAssets = computed(() =>
  [...assets.value].sort((a, b) => String(a.name).localeCompare(String(b.name))),
);

onMounted(refresh);
</script>

<template>
  <div style="padding: 24px; text-align: left;">
    <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
      <div>
        <h1 style="margin: 0 0 6px;">Activos</h1>
        <p style="margin: 0;">Inventario empresarial.</p>
      </div>
      <div style="display: flex; gap: 8px; align-items: center;">
        <button type="button" style="padding: 10px 12px;" @click="refresh" :disabled="loading">
          Refrescar
        </button>
        <RouterLink v-if="canWrite" to="/assets/new">Nuevo activo</RouterLink>
      </div>
    </div>

    <p v-if="error" style="color: #c0392b; margin: 16px 0 0;">{{ error }}</p>

    <div style="margin-top: 16px; overflow-x: auto; border: 1px solid #e5e4e7;">
      <table style="width: 100%; border-collapse: collapse; min-width: 980px;">
        <thead>
          <tr style="text-align: left; border-bottom: 1px solid #e5e4e7;">
            <th style="padding: 10px;">Nombre</th>
            <th style="padding: 10px;">Categoría</th>
            <th style="padding: 10px;">Serie</th>
            <th style="padding: 10px;">Compra</th>
            <th style="padding: 10px;">Costo</th>
            <th style="padding: 10px;">Ubicación</th>
            <th style="padding: 10px;">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in sortedAssets" :key="a.id" style="border-bottom: 1px solid #e5e4e7;">
            <td style="padding: 10px;">{{ a.name }}</td>
            <td style="padding: 10px;">{{ a.category }}</td>
            <td style="padding: 10px;"><code>{{ a.serialNumber }}</code></td>
            <td style="padding: 10px;">{{ a.purchaseDate }}</td>
            <td style="padding: 10px;">{{ a.cost }}</td>
            <td style="padding: 10px;">
              {{ a.location?.site }}
              <span v-if="a.location?.area"> / {{ a.location.area }}</span>
              <span v-if="a.location?.room"> / {{ a.location.room }}</span>
            </td>
            <td style="padding: 10px; display: flex; gap: 10px;">
              <RouterLink v-if="canWrite" :to="`/assets/${a.id}/edit`">Editar</RouterLink>
              <button v-if="canWrite" type="button" @click="onDelete(a)">Eliminar</button>
            </td>
          </tr>
          <tr v-if="!loading && sortedAssets.length === 0">
            <td colspan="7" style="padding: 12px;">No hay activos todavía.</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

