<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { state, restoreSession } from './store'
import AuthScreen from './components/AuthScreen.vue'
import MenuScreen from './components/MenuScreen.vue'
import LevelSelect from './components/LevelSelect.vue'
import GameScreen from './components/GameScreen.vue'
import Leaderboard from './components/Leaderboard.vue'
import MemoryScreen from './components/MemoryScreen.vue'

const screens = {
  auth: AuthScreen,
  menu: MenuScreen,
  levels: LevelSelect,
  game: GameScreen,
  leaderboard: Leaderboard,
  memory: MemoryScreen
}

const current = computed(() => screens[state.screen])

onMounted(async () =>{
  await restoreSession()
  state.ready = true
})
</script>

<template>
  <Transition name="fade" mode="out-in">
    <component :is="current" v-if="state.ready" :key="state.screen" />
    <div v-else class="screen">
      <p class="subtitle">Подождите...</p>
    </div>
  </Transition>
</template>
