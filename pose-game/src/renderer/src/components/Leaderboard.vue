<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { LEVELS, MEMORY_START } from '../game/levels'
import { fmtTime, go, state } from '../store'

const entries = ref<LeaderboardEntry[]>([])
const loading = ref(false)
const error = ref('')

async function load(level: number): Promise<void> {
  state.lbLevel = level
  loading.value = true
  error.value = ''
  const r = await window.api.leaderboard(level)
  if (state.lbLevel !== level) return // за время загрузки переключили уровень
  loading.value = false
  if (r.ok) {
    entries.value = r.data
  } else {
    entries.value = []
    error.value = r.error
  }
}

onMounted(() => load(state.lbLevel))
</script>

<template>
  <div class="screen">
    <h1 class="page-title">Рейтинг по времени</h1>

    <div class="tabs">
      <template v-for="(lvl, i) in LEVELS" :key="i">
        <div v-if="i === MEMORY_START" class="break"/>
        <button class = "tab" :class="{active:state.lbLevel===i}" @clicl="load(i)">
          {{ i+1 }}. {{ lvl.name }}
        </button> 
      </template>
    </div>

    <div class="card board">
      <p v-if="loading" class="note">Загрузка…</p>

      <div v-else-if="error" class="fail">
        <p class="error">{{ error }}</p>
        <button class="btn small" @click="load(state.lbLevel)">Повторить</button>
      </div>

      <p v-else-if="entries.length === 0" class="note">
        Здесь пока пусто. Пройдите уровень первым!
      </p>

      <table v-else>
        <thead>
          <tr>
            <th>Место</th>
            <th>Игрок</th>
            <th>Время</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in entries" :key="e.rank" :class="{ me: e.username === state.user }">
            <td>
              <span class="place" :class="'p' + e.rank">{{ e.rank }}</span>
            </td>
            <td>{{ e.username }}</td>
            <td>{{ fmtTime(e.timeMs) }} с</td>
          </tr>
        </tbody>
      </table>
    </div>

    <button class="btn white" @click="go(state.lbFrom)">Назад</button>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  max-width: 900px;
}
.tab {
  font: inherit;
  font-weight: 700;
  font-size: 15px;
  padding: 7px 10px;
  background: var(--paper);
  border: 3px solid var(--ink);
  border-radius: 10px;
  cursor: pointer;
}
.tab.active {
  background: var(--yellow);
  box-shadow: 3px 3px 0 var(--ink);
}
.board {
  width: 560px;
  height: 400px;
  padding: 16px 24px;
  overflow-y: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 19px;
}
th {
  text-align: left;
  padding-bottom: 8px;
  border-bottom: 3px solid var(--ink);
}
td {
  padding: 8px 0;
  border-bottom: 2px dashed rgba(20, 20, 20, 0.3);
}
th:last-child,
td:last-child {
  text-align: right;
}
tr.me {
  background: #fff1a8;
  font-weight: 700;
}
.place {
  display: inline-grid;
  place-items: center;
  width: 34px;
  height: 34px;
  font-weight: 700;
  border: 3px solid var(--ink);
  border-radius: 50%;
  background: var(--paper);
}
.p1 {
  background: var(--yellow);
}
.p2 {
  background: #d9d9d9;
}
.p3 {
  background: #68b2cd;
}
.note {
  margin: 120px 0 0;
  text-align: center;
  font-size: 20px;
  font-weight: 700;
}
.fail {
  margin-top: 100px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}
.break {
  flex-basis: 100%;
  height: 0;
}
</style>
