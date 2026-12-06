<script setup lang="ts">
import { computed } from 'vue'
import { state } from './store'
import AuthScreen from './components/AuthScreen.vue'
import MenuScreen from './components/MenuScreen.vue'
import LevelSelect from './components/LevelSelect.vue'
import GameScreen from './components/GameScreen.vue'
import Leaderboard from './components/Leaderboard.vue'

const screens = {
  auth: AuthScreen,
  menu: MenuScreen,
  levels: LevelSelect,
  game: GameScreen,
  leaderboard: Leaderboard
}

const current = computed(() => screens[state.screen])
</script>

<template>
  <Transition name="fade" mode="out-in">
    <component :is="current" :key="state.screen" />
  </Transition>
</template>
