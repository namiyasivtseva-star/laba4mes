<script setup lang="ts">
import { ref } from 'vue'
import { go, loadBests, state } from '../store'

const mode = ref<'login' | 'register'>('login')
const username = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)

async function submit(): Promise<void> {
  error.value = ''
  const name = username.value.trim()
  if (name.length < 3) {
    error.value = 'Имя должно быть не короче 3 символов'
    return
  }
  if (password.value.length < 4) {
    error.value = 'Пароль должен быть не короче 4 символов'
    return
  }
  busy.value = true
  const r =
    mode.value === 'login'
      ? await window.api.login(name, password.value)
      : await window.api.register(name, password.value)
  busy.value = false
  if (!r.ok) {
    error.value = r.error
    return
  }
  state.user = r.data.username
  await loadBests()
  go('menu')
}

function playAsGuest(): void {
  state.user = null
  state.bests = {}
  go('menu')
}
</script>

<template>
  <div class="screen">
    <h1 class="title">CopyCat!</h1>
    <p class="subtitle">Войдите, чтобы попасть в рейтинг</p>

    <form class="card auth pop" @submit.prevent="submit">
      <div class="tabs">
        <button
          type="button"
          class="tab"
          :class="{ active: mode === 'login' }"
          @click="mode = 'login'"
        >
          Вход
        </button>
        <button
          type="button"
          class="tab"
          :class="{ active: mode === 'register' }"
          @click="mode = 'register'"
        >
          Регистрация
        </button>
      </div>

      <input v-model="username" class="input" placeholder="Имя игрока" autocomplete="off" maxlength="16" />
      <input
        v-model="password"
        class="input"
        type="password"
        placeholder="Пароль"
        autocomplete="off"
        maxlength="64"
      />

      <p v-if="error" class="error">{{ error }}</p>

      <button class="btn" type="submit" :disabled="busy">
        {{ busy ? 'Подождите…' : mode === 'login' ? 'Войти' : 'Создать аккаунт' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.auth {
  width: 380px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.tabs {
  display: flex;
  gap: 10px;
}
.tab {
  flex: 1;
  font: inherit;
  font-weight: 700;
  font-size: 16px;
  padding: 8px;
  background: var(--bg);
  border: 3px solid var(--ink);
  border-radius: 10px;
  cursor: pointer;
}
.tab.active {
  background: var(--mint);
  box-shadow: 3px 3px 0 var(--ink);
}
</style>
