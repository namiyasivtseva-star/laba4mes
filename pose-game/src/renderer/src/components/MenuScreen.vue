<script setup lang="ts">
import { go, logout, openLeaderboard, state } from '../store'


function quit(): void {
  void window.api.quit()
}
</script>

<template>
  <div class="screen">
    <div class="center">
      <h1 class="title">CopyCat!</h1>
      <p class="subtitle">Повтори позу серого человечка</p>
    </div>

    <div class="buttons">
      <button class="btn wide" @click="go('levels')">Играть</button>
      <button class="btn mint wide" @click="openLeaderboard(0, 'menu')">Рейтинг</button>
      <button class="btn pink wide" @click="quit">Выход</button>
    </div>
    <button v-if="state.user" class="btn logout-btn" @click="logout">
      Выйти из аккаунта
    </button>
  </div>
</template>

<style scoped>
.center {
  text-align: center;
  margin-bottom: 16px;
}
.title {
  margin: 0 0 20px 0;
}

.subtitle {
  margin: 0;
}
.who {
  margin: 0;
  font-weight: 700;
}
.buttons {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.logout-btn {
  position: fixed;
  right: 24px;
  bottom: 24px;
  font-size: 16px;
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 0;
  min-width: auto;
  width: auto;
}

.logout-btn:hover {
  background: transparent;
  text-decoration: underline;
  transform: none;
}
</style>
