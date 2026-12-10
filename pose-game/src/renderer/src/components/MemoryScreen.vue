<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { computeJoints, drawFigure, hitTest, makePose, matchScore, type PartId } from '../game/skeleton'
import { LEVELS, MEMORY_START, nextInKind } from '../game/levels'
import { fmtTime, go, openLeaderboard, state, submitResult } from '../store'

const canvas = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D

const W = 800
const H = 480
const PLAYER_X = 200
const TEMPLATE_X = 600
const FIG_Y = 250
const WIN_SCORE = 85
const SHOW_MS = 5000
const BLINK_MS = 3000 

const levelIndex = ref(state.level)
const phase = ref<'show' | 'recall'>('show') 
const countdown = ref(5)
const barVisible = ref(false)
const score = ref(0)
const time = ref(0)
const won = ref(false)
const sending = ref(false)
const result = ref<SubmitResult | null>(null)
const submitError = ref('')

const player = makePose()
let template = LEVELS[levelIndex.value].pose
let dragging: PartId | null = null
let hovered: PartId | null = null
let showStartedAt = 0
let startedAt = 0
let attempt = 0
let timerId: ReturnType<typeof setInterval>
let grabJoint = { x: 0, y: 0, parentAngle: 0 }
let lastMouseAngle = 0

function wrap(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a))
}

function render(): void {
  ctx.clearRect(0, 0, W, H)

  ctx.save()
  ctx.setLineDash([10, 10])
  ctx.lineWidth = 3
  ctx.strokeStyle = 'rgba(20, 20, 20, 0.3)'
  ctx.beginPath()
  ctx.moveTo(W / 2, 20)
  ctx.lineTo(W / 2, H - 20)
  ctx.stroke()
  ctx.restore()
  const hidden = phase.value === 'recall' && !won.value

  ctx.fillStyle = '#141414'
  ctx.font = '700 20px Rubik, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('Ты', PLAYER_X, 30)
  if (!hidden) {
    ctx.fillText('Цель', TEMPLATE_X, 30)
    drawFigure(ctx, template, TEMPLATE_X, FIG_Y, '#6b6b6b')
  }
  drawFigure(ctx, player, PLAYER_X, FIG_Y, '#FFD400')

  if (hidden) {
    ctx.fillStyle = '#141414'
    ctx.fillRect(W / 2, 0, W / 2, H)
    ctx.fillStyle = '#FFD400'
    ctx.font = '700 46px Rubik, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('Вспоминай!', TEMPLATE_X, H / 2 + 16)
  }
}

function beginRecall(): void {
  phase.value = 'recall'
  barVisible.value = true
  startedAt = performance.now() 
  render()
}

function tick(): void {
  const now = performance.now()
  if (phase.value === 'show') {
    const left = SHOW_MS - (now - showStartedAt)
    countdown.value = Math.max(0, Math.ceil(left / 1000))
    if (left <= 0) beginRecall()
  } else if (!won.value) {
    time.value = now - startedAt
    barVisible.value = Math.floor(time.value / BLINK_MS) % 2 === 0
  }
}

function update(): void {
  if (!won.value) {
    score.value = Math.round(matchScore(player, template) * 100)
    if (score.value >= WIN_SCORE) win()
  }
  render()
}

function win(): void {
  won.value = true
  time.value = Math.round(performance.now() - startedAt)
  barVisible.value = true
  dragging = null
  hovered = null
  canvas.value!.style.cursor = 'default'
  void sendResult()
}

async function sendResult(): Promise<void> {
  if (!state.user) return
  const mine = attempt
  sending.value = true
  submitError.value = ''
  const r = await submitResult(levelIndex.value, time.value, score.value)
  if (mine !== attempt) return
  sending.value = false
  if (r.ok) result.value = r.data
  else submitError.value = r.error
}

function startLevel(i: number): void {
  attempt++
  levelIndex.value = i
  state.level = i
  template = LEVELS[i].pose
  Object.assign(player, makePose())
  won.value = false
  result.value = null
  submitError.value = ''
  sending.value = false
  dragging = null
  hovered = null
  phase.value = 'show'
  countdown.value = SHOW_MS / 1000
  barVisible.value = false
  time.value = 0
  score.value = Math.round(matchScore(player, template) * 100)
  showStartedAt = performance.now()
  render()
}

const restart = (): void => startLevel(levelIndex.value)
const nextLevel = (): void => {
  const n = nextInKind(levelIndex.value)
  if (n !== null) startLevel(n)
}

function mousePos(e: MouseEvent): { x: number; y: number } {
  const el = canvas.value!
  const r = el.getBoundingClientRect()
  return {
    x: ((e.clientX - r.left - el.clientLeft) * W) / el.clientWidth,
    y: ((e.clientY - r.top - el.clientTop) * H) / el.clientHeight
  }
}

function pick(mx: number, my: number): PartId | null {
  const id = hitTest(ctx, player, PLAYER_X, FIG_Y, mx, my)
  return id === 'hips' ? null : id
}

function onDown(e: MouseEvent): void {
  if (won.value || phase.value !== 'recall') return // пока показывается шаблон, двигать нельзя
  const { x, y } = mousePos(e)
  dragging = pick(x, y)
  if (dragging) {
    grabJoint = computeJoints(player, PLAYER_X, FIG_Y)[dragging]
    lastMouseAngle = Math.atan2(y - grabJoint.y, x - grabJoint.x)
    canvas.value!.style.cursor = 'grabbing'
  }
}

function onMove(e: MouseEvent): void {
  if (won.value || phase.value !== 'recall') return
  const { x, y } = mousePos(e)
  if (dragging) {
    grabJoint = computeJoints(player, PLAYER_X, FIG_Y)[dragging]
    if (Math.hypot(x - grabJoint.x, y - grabJoint.y) > 10) {
      const now = Math.atan2(y - grabJoint.y, x - grabJoint.x)
      player[dragging] = wrap(player[dragging] + wrap(now - lastMouseAngle))
      lastMouseAngle = now
      update()
    }
  } else {
    hovered = pick(x, y)
    canvas.value!.style.cursor = hovered ? 'grab' : 'default'
  }
}

function onUp(): void {
  dragging = null
  if (canvas.value) canvas.value.style.cursor = hovered ? 'grab' : 'default'
}

onMounted(() => {
  ctx = canvas.value!.getContext('2d')!
  window.addEventListener('mousemove', onMove)
  window.addEventListener('mouseup', onUp)
  timerId = setInterval(tick, 100)
  startLevel(state.level)
  void document.fonts.ready.then(render)
})

onUnmounted(() => {
  window.removeEventListener('mousemove', onMove)
  window.removeEventListener('mouseup', onUp)
  clearInterval(timerId)
})
</script>

<template>
  <div class="screen">
    <div class="topbar">
      <button class="btn small white" @click="go('levels')">К уровням</button>
      <div class="lvl">На память {{ levelIndex - MEMORY_START + 1 }}: {{ LEVELS[levelIndex].name }}</div>
      <div class="user">{{ state.user ?? 'Гость' }}</div>
    </div>

    <div class="hud">
      <div class="accuracy" :class="{ off: !barVisible }">
        <div class="bar">
          <div class="fill" :style="{ width: score + '%' }" />
        </div>
        <span class="pct">{{ score }}%</span>
      </div>
      <div class="timer">
        {{ phase === 'show' ? 'Запомни: ' + countdown + ' с' : fmtTime(time, 1) + ' с' }}
      </div>
    </div>

    <div class="field">
      <canvas ref="canvas" :width="W" :height="H" @mousedown="onDown" />

      <div v-if="won" class="overlay">
        <div class="card win pop">
          <h2>Победа!</h2>
          <div class="big">{{ fmtTime(time) }} с</div>

          <template v-if="state.user">
            <p v-if="sending" class="info">Сохраняем результат…</p>
            <template v-else-if="result">
              <p v-if="result.isBest" class="info record">Новый личный рекорд!</p>
              <p v-else class="info">Ваш рекорд: {{ fmtTime(result.bestMs) }} с</p>
              <p class="info">Место в рейтинге уровня: {{ result.rank }}</p>
            </template>
            <div v-else-if="submitError" class="fail">
              <p class="error">{{ submitError }}</p>
              <button class="btn small" @click="sendResult">Отправить ещё раз</button>
            </div>
          </template>
          <p v-else class="info">Войдите в аккаунт, чтобы попасть в рейтинг</p>

          <div class="buttons">
            <button class="btn" @click="restart">Заново</button>
            <button v-if="nextInKind(levelIndex) !== null" class="btn mint" @click="nextLevel">
              Дальше
            </button>
            <button v-else class="btn mint" @click="go('levels')">К уровням</button>
            <button class="btn blue" @click="openLeaderboard(levelIndex, 'levels')">Рейтинг</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.screen {
  gap: 10px;
}
.topbar {
  width: 808px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.lvl {
  font-size: 22px;
  font-weight: 700;
}
.user {
  min-width: 110px;
  text-align: right;
  font-weight: 700;
}
.hud {
  width: 808px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.accuracy {
  display: flex;
  align-items: center;
  gap: 12px;
  transition: opacity 0.25s;
}
.accuracy.off {
  opacity: 0;
}
.bar {
  width: 400px;
  height: 22px;
  background: var(--paper);
  border: 3px solid var(--ink);
  border-radius: 10px;
  overflow: hidden;
}
.fill {
  height: 100%;
  background: var(--mint);
  border-right: 3px solid var(--ink);
  transition: width 0.12s;
}
.pct {
  min-width: 56px;
  font-size: 22px;
  font-weight: 700;
}
.timer {
  min-width: 190px;
  text-align: right;
  font-size: 26px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.field {
  position: relative;
}
canvas {
  display: block;
  background: #fff7e6;
  border: var(--border);
  border-radius: 16px;
  box-shadow: var(--shadow);
}
.overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 244, 220, 0.75);
  border-radius: 16px;
}
.win {
  min-width: 420px;
  text-align: center;
}
.win h2 {
  margin: 0;
  font-size: 40px;
  text-shadow: 3px 3px 0 var(--yellow);
}
.big {
  margin: 6px 0 10px;
  font-size: 48px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.info {
  margin: 4px 0;
  font-size: 19px;
  font-weight: 700;
}
.record {
  color: #1f9d55;
}
.fail {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
}
.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
  margin-top: 16px;
}
@media (prefers-reduced-motion: reduce) {
  .accuracy {
    transition: none;
  }
}
</style>
