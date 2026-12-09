// Мост между окном игры и main-процессом: в окне доступен только объект window.api
import { contextBridge, ipcRenderer } from 'electron'

const api = {
  register: (username: string, password: string) =>
    ipcRenderer.invoke('auth:register', username, password),
  login: (username: string, password: string) =>
    ipcRenderer.invoke('auth:login', username, password),
  logout: () => ipcRenderer.invoke('auth:logout'),
  restore: () => ipcRenderer.invoke('auth:restore'),
  submitScore: (level: number, timeMs: number, accuracy: number) =>
    ipcRenderer.invoke('score:submit', level, timeMs, accuracy),
  leaderboard: (level: number) => ipcRenderer.invoke('leaderboard:get', level),
  progress: () => ipcRenderer.invoke('progress:get'),
  quit: () => ipcRenderer.invoke('app:quit')
}

contextBridge.exposeInMainWorld('api', api)
