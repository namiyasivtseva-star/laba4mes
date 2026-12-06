<script setup lang="ts">
import { LEVELS } from '../game/levels'
import { fmtTime, go, openLeaderboard, state } from '../store'
import PosePreview from './PosePreview.vue'

const colors = ['#8ab4ff', '#7ae7c7', '#ff7eb6', '#ffd400', '#c9a7ff']

function play(i: number): void {
  state.level = i
  go('game')
}
</script>

<template>
  <div class="screen">
    <h1 class="page-title">Выберите уровень</h1>

    <div class="grid">
      <button
        v-for="(lvl, i) in LEVELS"
        :key="i"
        class="level-card"
        :style="{ background: colors[i % colors.length] }"
        @click="play(i)"
      >
        <span class="num">{{ i + 1 }}</span>
        <PosePreview :pose="lvl.pose" color="#6b6b6b" />
        <span class="name">{{ lvl.name }}</span>
        <span class="best">
          {{ state.bests[i] !== undefined ? 'Рекорд: ' + fmtTime(state.bests[i]) + ' с' : 'Рекорд: —' }}
        </span>
      </button>
    </div>

    <div class="row">
      <button class="btn white" @click="go('menu')">В меню</button>
      <button class="btn mint" @click="openLeaderboard(0, 'levels')">Рейтинг</button>
    </div>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(3, 230px);
  gap: 20px;
}
.level-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 14px 10px 12px;
  font: inherit;
  color: var(--ink);
  border: var(--border);
  border-radius: 16px;
  box-shadow: var(--shadow);
  cursor: pointer;
  transition:
    transform 0.1s,
    box-shadow 0.1s;
}
.level-card:hover {
  transform: translate(-2px, -2px);
  box-shadow: 8px 8px 0 var(--ink);
}
.level-card:active {
  transform: translate(4px, 4px);
  box-shadow: 2px 2px 0 var(--ink);
}
.num {
  position: absolute;
  top: 8px;
  left: 8px;
  width: 36px;
  height: 36px;
  display: grid;
  place-items: center;
  font-weight: 700;
  font-size: 20px;
  background: var(--paper);
  border: 3px solid var(--ink);
  border-radius: 50%;
}
.name {
  font-size: 22px;
  font-weight: 700;
}
.best {
  font-size: 15px;
}
.row {
  display: flex;
  gap: 16px;
}
</style>
