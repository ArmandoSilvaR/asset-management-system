<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth.store.js';

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const email = ref('');
const password = ref('');

async function onSubmit() {
  await auth.login(email.value, password.value);
  const next = typeof route.query.next === 'string' ? route.query.next : '/dashboard';
  router.replace(next);
}
</script>

<template>
  <div style="max-width: 420px; margin: 48px auto; padding: 24px; text-align: left;">
    <h1 style="margin: 0 0 8px;">Iniciar sesión</h1>
    <p style="margin: 0 0 24px;">Accede con tu correo y contraseña.</p>

    <form @submit.prevent="onSubmit">
      <div style="display: grid; gap: 12px;">
        <label>
          <div style="margin-bottom: 6px;">Correo</div>
          <input v-model="email" type="email" autocomplete="email" required style="width: 100%; padding: 10px;" />
        </label>

        <label>
          <div style="margin-bottom: 6px;">Contraseña</div>
          <input
            v-model="password"
            type="password"
            autocomplete="current-password"
            required
            style="width: 100%; padding: 10px;"
          />
        </label>

        <button type="submit" :disabled="auth.loading" style="padding: 10px 12px;">
          {{ auth.loading ? 'Entrando…' : 'Entrar' }}
        </button>

        <p v-if="auth.error" style="color: #c0392b; margin: 0;">
          {{ auth.error }}
        </p>
      </div>
    </form>
  </div>
</template>

