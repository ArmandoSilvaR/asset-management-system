<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { createAsset, getAsset, updateAsset } from '../api/assets.api.js';
import { useAuthStore } from '../stores/auth.store.js';

const auth = useAuthStore();
const canWrite = computed(() => ['admin', 'manager'].includes(auth.user?.role));

const route = useRoute();
const router = useRouter();

const id = computed(() => (route.params.id ? String(route.params.id) : null));
const isNew = computed(() => !id.value);

const loading = ref(false);
const error = ref('');

const form = ref({
  name: '',
  category: '',
  serialNumber: '',
  status: 'available',
  assignedTo: null,
  purchaseDate: '',
  cost: 0,
  warrantyProvider: '',
  warrantyExpiresAt: '',
  warrantyMonths: '',
  locationSite: '',
  locationArea: '',
  locationRoom: '',
});

function toPayload() {
  const warranty = {};
  if (form.value.warrantyProvider) warranty.provider = form.value.warrantyProvider;
  if (form.value.warrantyExpiresAt) warranty.expiresAt = form.value.warrantyExpiresAt;
  if (form.value.warrantyMonths !== '') warranty.months = Number(form.value.warrantyMonths);

  return {
    name: form.value.name,
    category: form.value.category,
    serialNumber: form.value.serialNumber,
    status: form.value.status,
    assignedTo: form.value.assignedTo || null,
    purchaseDate: form.value.purchaseDate,
    cost: Number(form.value.cost),
    warranty: Object.keys(warranty).length ? warranty : null,
    location: {
      site: form.value.locationSite,
      area: form.value.locationArea || null,
      room: form.value.locationRoom || null,
    },
  };
}

async function load() {
  if (isNew.value) return;
  loading.value = true;
  error.value = '';
  try {
    const a = await getAsset(id.value);
    form.value.name = a.name ?? '';
    form.value.category = a.category ?? '';
    form.value.serialNumber = a.serialNumber ?? '';
    form.value.status = a.status ?? 'available';
    form.value.assignedTo = a.assignedTo ?? null;
    form.value.purchaseDate = a.purchaseDate ?? '';
    form.value.cost = a.cost ?? 0;
    form.value.warrantyProvider = a.warranty?.provider ?? '';
    form.value.warrantyExpiresAt = a.warranty?.expiresAt ?? '';
    form.value.warrantyMonths = a.warranty?.months ?? '';
    form.value.locationSite = a.location?.site ?? '';
    form.value.locationArea = a.location?.area ?? '';
    form.value.locationRoom = a.location?.room ?? '';
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to load asset';
  } finally {
    loading.value = false;
  }
}

async function onSubmit() {
  if (!canWrite.value) return;
  loading.value = true;
  error.value = '';
  try {
    if (isNew.value) {
      await createAsset(toPayload());
    } else {
      await updateAsset(id.value, toPayload());
    }
    router.push('/assets');
  } catch (e) {
    error.value = e?.response?.data?.message ?? 'Failed to save asset';
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div style="max-width: 820px; margin: 24px auto; padding: 24px; text-align: left;">
    <h1 style="margin: 0 0 8px;">{{ isNew ? 'Nuevo activo' : 'Editar activo' }}</h1>
    <p style="margin: 0 0 16px;">
      <a href="/assets" @click.prevent="$router.push('/assets')">Volver a Activos</a>
    </p>

    <p v-if="!canWrite" style="color: #c0392b; margin: 0 0 12px;">
      No tienes permisos para crear/editar activos.
    </p>
    <p v-if="error" style="color: #c0392b; margin: 0 0 12px;">{{ error }}</p>

    <form @submit.prevent="onSubmit">
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
        <label style="grid-column: 1 / -1;">
          <div style="margin-bottom: 6px;">Nombre</div>
          <input v-model="form.name" required style="width: 100%; padding: 10px;" />
        </label>

        <label>
          <div style="margin-bottom: 6px;">Categoría</div>
          <input v-model="form.category" required style="width: 100%; padding: 10px;" />
        </label>

        <label>
          <div style="margin-bottom: 6px;">Número de serie</div>
          <input v-model="form.serialNumber" required style="width: 100%; padding: 10px;" />
        </label>

        <label>
          <div style="margin-bottom: 6px;">Estado</div>
          <select v-model="form.status" style="width: 100%; padding: 10px;">
            <option value="available">available</option>
            <option value="assigned">assigned</option>
            <option value="maintenance">maintenance</option>
            <option value="retired">retired</option>
          </select>
        </label>

        <label>
          <div style="margin-bottom: 6px;">Asignado a (opcional)</div>
          <input v-model="form.assignedTo" style="width: 100%; padding: 10px;" />
        </label>

        <label>
          <div style="margin-bottom: 6px;">Fecha de compra</div>
          <input v-model="form.purchaseDate" type="date" required style="width: 100%; padding: 10px;" />
        </label>

        <label>
          <div style="margin-bottom: 6px;">Costo</div>
          <input v-model.number="form.cost" type="number" min="0" step="0.01" required style="width: 100%; padding: 10px;" />
        </label>

        <div style="grid-column: 1 / -1; padding-top: 8px;">
          <h2 style="margin: 0 0 8px;">Garantía (opcional)</h2>
        </div>

        <label>
          <div style="margin-bottom: 6px;">Proveedor</div>
          <input v-model="form.warrantyProvider" style="width: 100%; padding: 10px;" />
        </label>

        <label>
          <div style="margin-bottom: 6px;">Vence</div>
          <input v-model="form.warrantyExpiresAt" type="date" style="width: 100%; padding: 10px;" />
        </label>

        <label>
          <div style="margin-bottom: 6px;">Meses</div>
          <input v-model="form.warrantyMonths" type="number" min="0" step="1" style="width: 100%; padding: 10px;" />
        </label>

        <div style="grid-column: 1 / -1; padding-top: 8px;">
          <h2 style="margin: 0 0 8px;">Ubicación</h2>
        </div>

        <label>
          <div style="margin-bottom: 6px;">Sede / Site</div>
          <input v-model="form.locationSite" required style="width: 100%; padding: 10px;" />
        </label>

        <label>
          <div style="margin-bottom: 6px;">Área (opcional)</div>
          <input v-model="form.locationArea" style="width: 100%; padding: 10px;" />
        </label>

        <label>
          <div style="margin-bottom: 6px;">Sala (opcional)</div>
          <input v-model="form.locationRoom" style="width: 100%; padding: 10px;" />
        </label>
      </div>

      <div style="margin-top: 16px; display: flex; gap: 10px;">
        <button type="submit" style="padding: 10px 12px;" :disabled="loading || !canWrite">
          {{ loading ? 'Guardando…' : 'Guardar' }}
        </button>
      </div>
    </form>
  </div>
</template>

