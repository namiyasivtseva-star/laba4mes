<script setup lang="ts">
import { computed, ref } from 'vue'
import { LEVELS } from '../game/levels'
import { fmtTime, go, openLeaderboard, state } from '../store'
import PosePreview from './PosePreview.vue'

const colors = ['#8ab4ff', '#7ae7c7', '#ff7eb6', '#ffd400', '#c9a7ff', '#ffb36b']

const tab = ref<'normal' | 'memory'>(LEVELS[state.level]?.kind === 'memory' ? 'memory' : 'normal')

const shown = computed(() =>
  LEVELS.map((lvl, index) => ({ lvl, index })).filter(
    ({ lvl }) => (lvl.kind ?? 'normal') === tab.value
  )
)

function play(i: number): void {
  state.level = i
  go(LEVELS[i].kind === 'memory' ? 'memory' : 'game')
}
</script>

<template>
  <div class="screen">
    <h1 class="page-title">Выберите уровень</h1>

    <div class="tabs">
      <button class="tab" :class="{ active: tab === 'normal' }" @click="tab = 'normal'">
        Обычные
      </button>
      <button class="tab" :class="{ active: tab === 'memory' }" @click="tab = 'memory'">
        На память
      </button>
    </div>

    <p class="hint">
      {{
        tab === 'memory'
          ? 'Позу показывают 5 секунд, потом её нужно вспомнить. Шкала мигает, порог победы 85%.'
          : 'Повтори позу серого человечка. Порог победы 90%.'
      }}
    </p>

    <div class="grid">
      <button
        v-for="(item, n) in shown"
        :key="item.index"
        class="level-card"
        :style="{ background: colors[n % colors.length] }"
        @click="play(item.index)"
      >
        <span class="num">{{ n + 1 }}</span>
        <PosePreview v-if="tab === 'normal'" :pose="item.lvl.pose" color="#6b6b6b" />
        <span v-else class="mystery">?</span>
        <span class="name">{{ item.lvl.name }}</span>
        <span class="best">
          {{
            state.bests[item.index] !== undefined
              ? 'Рекорд: ' + fmtTime(state.bests[item.index]) + ' с'
              : 'Рекорд: —'
          }}
        </span>
      </button>
    </div>

    <div class="row">
      <button class="btn white" @click="go('menu')">В меню</button>
      <button class="btn mint" @click="openLeaderboard(shown[0].index, 'levels')">Рейтинг</button>
    </div>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  gap: 10px;
}
.tab {
  font: inherit;
  font-weight: 700;
  font-size: 18px;
  padding: 8px 22px;
  background: var(--paper);
  border: 3px solid var(--ink);
  border-radius: 10px;
  cursor: pointer;
}
.tab.active {
  background: var(--yellow);
  box-shadow: 3px 3px 0 var(--ink);
}
.hint {
  margin: 0;
  max-width: 640px;
  text-align: center;
  font-size: 16px;
}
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
.mystery {
  height: 150px;
  display: grid;
  place-items: center;
  font-size: 96px;
  font-weight: 700;
  text-shadow: 4px 4px 0 var(--paper);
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
