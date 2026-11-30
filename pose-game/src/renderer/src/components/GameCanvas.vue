<script setup lang="ts">
import { LEVELS } from '../game/levels'
import { onMounted, onUnmounted,ref } from 'vue'
import { 
  drawFigure, 
  makePose,
  hitTest,
  computeJoints,
  matchScore,
  type PartId 
} from '../game/skeleton'

const canvas = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D

const W = 800
const H = 480
const PLAYER_X = 200
const TEMPLATE_X = 600
const FIG_Y = 225
const WIN_SCORE = 0.9 
const score = ref(0)
const won = ref(false)
const levelIndex = ref(0)
const time = ref(0) 
let startedAt = 0
let started = false
let grabJoint = { x: 0, y: 0, parentAngle: 0 }
let lastMouseAngle = 0
let timerId: ReturnType<typeof setInterval>
let finishedAt = 0

const player = makePose()

let template = LEVELS[0].pose
let hovered: PartId | null = null
let dragging: PartId | null = null

function wrap(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a))
}

function render(): void {
  ctx.clearRect(0, 0, W, H)
  ctx.fillStyle = '#fff7e6'
  ctx.fillRect(0, 0, W, H)
  drawFigure(ctx, template, TEMPLATE_X, FIG_Y, '#6b6b6b')
  drawFigure(ctx, player, PLAYER_X, FIG_Y, '#FFD400')
  if (!won.value){
    score.value = Math.round(matchScore(player, template)*100)
    if (score.value >= WIN_SCORE * 100){
      won.value = true
      finishedAt = performance.now()
      time.value = finishedAt - startedAt
      dragging = null
      hovered = null
      canvas.value!.style.cursor = 'default'
    }
  }
}

function startLevel(i: number): void {
  levelIndex.value = i
  template = LEVELS[i].pose
  Object.assign(player, makePose()) 
  won.value = false
  score.value = 0
  dragging = null
  hovered = null
  time.value = 0
  started = false
  render()
}

function restart(): void {
  startLevel(levelIndex.value)
}

function nextLevel(): void {
  if (levelIndex.value < LEVELS.length - 1) startLevel(levelIndex.value + 1)
}

function mousePos(e: MouseEvent): { x: number; y: number } {
  const el = canvas.value!
  const r = el.getBoundingClientRect()
  return {
    x: ((e.clientX - r.left) * el.width) / r.width,
    y: ((e.clientY - r.top) * el.height) / r.height
  }
}

function pick(mx: number, my: number): PartId | null {
  const id = hitTest(ctx, player, PLAYER_X, FIG_Y, mx, my)
  return id === 'hips' ? null : id
}

function onDown(e: MouseEvent): void {
  if (won.value) return
  const { x, y } = mousePos(e)
  dragging = pick(x, y)
  if (dragging){
    if (!started) {
      started = true
      startedAt = performance.now() 
    }
    grabJoint = computeJoints(player, PLAYER_X, FIG_Y)[dragging]
    lastMouseAngle = Math.atan2(y - grabJoint.y, x - grabJoint.x)
    canvas.value!.style.cursor = 'grabbing'
  } 
  render()
}

function onMove(e: MouseEvent): void {
  if (won.value) return
  const { x, y } = mousePos(e)
  if (dragging) {
    if (Math.hypot(x - grabJoint.x, y - grabJoint.y) > 10) {
      const now = Math.atan2(y - grabJoint.y, x - grabJoint.x)
      player[dragging] = wrap(player[dragging] + wrap(now - lastMouseAngle))
      lastMouseAngle = now
    }
  } else {
    hovered = pick(x, y)
    canvas.value!.style.cursor = hovered ? 'grab' : 'default'
  }
  render()
}

function onUp(): void {
  dragging = null
  canvas.value!.style.cursor = hovered ? 'grab' : 'default'
  render()
}

onMounted(() => {
  ctx = canvas.value!.getContext('2d')!
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
  timerId = setInterval(() => {
    if (started && !won.value) time.value = performance.now() - startedAt
  }, 100)
  startLevel(0)
})

onUnmounted(() => {
  window.removeEventListener('mousemove', onMove)
  window.removeEventListener('mouseup', onUp)
  clearInterval(timerId)
})

</script>

<template>
  <div class="game">
    <div class="hud">
      <div class="level">Уровень {{ levelIndex + 1 }} из {{ LEVELS.length }}: {{ LEVELS[levelIndex].name }}</div>
      <div class="accuracy">
        <div class="bar"><div class="fill" :style="{ width: score + '%' }" /></div>
        <span>{{ score }}%</span>
      </div>
      <div class="timer">{{ (time / 1000).toFixed(1) }} с</div>
    </div>

    <div class="field">
      <canvas ref="canvas" :width="W" :height="H" @mousedown="onDown" />

      <div v-if="won" class="overlay">
        <div class="card">
          <h2>Победа!</h2>
          <p>Время: {{ (time / 1000).toFixed(2) }} с</p>
          <div class="buttons">
            <button @click="restart">Заново</button>
            <button v-if="levelIndex < LEVELS.length - 1" @click="nextLevel">Дальше</button>
          </div>
          <p v-if="levelIndex === LEVELS.length - 1" class="done">Все уровни пройдены!</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.game { display: flex; flex-direction: column; align-items: center; gap: 12px; }

.hud { display: flex; flex-direction: column; align-items: center; gap: 6px; font-weight: bold; }
.level { font-size: 20px; }
.accuracy { display: flex; align-items: center; gap: 12px; font-size: 18px; }
.bar { width: 280px; height: 18px; border: 3px solid #111; border-radius: 8px; overflow: hidden; background: #fff; }
.fill { height: 100%; background: #FFD400; transition: width 0.15s; }
.timer { font-size: 22px; }

.field { position: relative; width: fit-content; }
canvas { display: block; }

.overlay { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; background: rgba(255, 247, 230, 0.75); }
.card { background: #fff; border: 4px solid #111; border-radius: 12px; box-shadow: 6px 6px 0 #111; padding: 24px 36px; text-align: center; }
.card h2 { margin: 0 0 8px; font-size: 32px; }
.card p { margin: 6px 0; font-size: 22px; font-weight: bold; }
.buttons { display: flex; gap: 12px; justify-content: center; margin-top: 16px; }
.done { color: #2a9d4a; }

button { padding: 8px 18px; font-size: 18px; font-weight: bold; border: 3px solid #111; border-radius: 8px; background: #FFD400; cursor: pointer; box-shadow: 3px 3px 0 #111; }
button:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 #111; }
</style>