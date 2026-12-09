import { IpcRenderer } from "@electron-toolkit/preload";

export {}

declare global {
  type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string }

  interface SubmitResult {
    isBest: boolean
    bestMs: number
    rank: number
  }

  interface LeaderboardEntry {
    rank: number
    username: string
    timeMs: number
  }

  interface LevelBest {
    level: number
    timeMs: number
  }

  interface Window {
    api: {
      register(username: string, password: string): Promise<ApiResult<{ username: string }>>
      login(username: string, password: string): Promise<ApiResult<{ username: string }>>
      logout(): Promise<void>
      restore(): Promise<ApiResult<{ username: string}>>
      submitScore(level: number, timeMs: number, accuracy: number): Promise<ApiResult<SubmitResult>>
      leaderboard(level: number): Promise<ApiResult<LeaderboardEntry[]>>
      progress(): Promise<ApiResult<LevelBest[]>>
      quit(): Promise<void>
    }
  }
}
