import { reactive } from 'vue'

export type Screen = 'auth' | 'menu' | 'levels' | 'game' | 'leaderboard'

// Общее состояние приложения: какой экран открыт, кто играет, лучшие времена
export const state = reactive({
  ready: false,
  screen: 'auth' as Screen,
  user: null as string | null, // null = игра без входа
  level: 0, // текущий уровень (индекс)
  lbLevel: 0, // уровень, открытый в рейтинге
  lbFrom: 'menu' as 'menu' | 'levels', // куда вернуться из рейтинга
  bests: {} as Record<number, number> // лучшие времена игрока, мс
})

export function go(screen: Screen): void {
  state.screen = screen
}

export function openLeaderboard(level: number, from: 'menu' | 'levels'): void {
  state.lbLevel = level
  state.lbFrom = from
  go('leaderboard')
}

export async function loadBests(): Promise<void> {
  state.bests = {}
  if (!state.user) return
  const r = await window.api.progress()
  if (r.ok) for (const b of r.data) state.bests[b.level] = b.timeMs
}

export async function submitResult(
  level: number,
  timeMs: number,
  accuracy: number
): Promise<ApiResult<SubmitResult>> {
  const r = await window.api.submitScore(level, timeMs, accuracy)
  if (r.ok && r.data.isBest) state.bests[level] = r.data.bestMs
  return r
}

export async function logout(): Promise<void> {
  await window.api.logout()
  state.user = null
  state.bests = {}
  go('auth')
}

// Миллисекунды -> секунды строкой: 12345 -> "12.35"
export function fmtTime(ms: number, digits = 2): string {
  return (ms / 1000).toFixed(digits)
}

export async function restoreSession(): Promise<void>{
  const r = await window.api.restore()
  if (r.ok){
    state.user = r.data.username
    await loadBests()
    go('menu')
  }
}