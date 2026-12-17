import * as crypto from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'

export interface User {
  id: number
  username: string
  salt: string
  hash: string
}

interface Score {
  userId: number
  level: number
  timeMs: number
  accuracy: number
  at: number
}

interface Data {
  nextId: number
  users: User[]
  scores: Score[] // один лучший результат на пару (игрок, уровень)
  sessions: Record<string, number> // токен -> id игрока
}

const FILE = path.join(__dirname, '..', 'data.json')

function load(): Data {
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8')) as Data
  } catch {
    return { nextId: 1, users: [], scores: [], sessions: {} }
  }
}

const data = load()

function save(): void {
  const tmp = FILE + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2))
  fs.renameSync(tmp, FILE)
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex')
}

const sameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase()

export function createUser(username: string, password: string): User | null {
  if (data.users.some((u) => sameName(u.username, username))) return null
  const salt = crypto.randomBytes(16).toString('hex')
  const user: User = { id: data.nextId++, username, salt, hash: hashPassword(password, salt) }
  data.users.push(user)
  save()
  return user
}

export function checkLogin(username: string, password: string): User | null {
  const user = data.users.find((u) => sameName(u.username, username))
  if (!user) return null
  const expected = Buffer.from(user.hash, 'hex')
  const actual = Buffer.from(hashPassword(password, user.salt), 'hex')
  return crypto.timingSafeEqual(expected, actual) ? user : null
}

export function createSession(userId: number): string {
  const token = crypto.randomBytes(24).toString('hex')
  data.sessions[token] = userId
  save()
  return token
}

export function userByToken(token: string): User | null {
  const id = data.sessions[token]
  return data.users.find((u) => u.id === id) ?? null
}

function sortedScores(level: number): Score[] {
  return data.scores
    .filter((s) => s.level === level)
    .sort((a, b) => a.timeMs - b.timeMs || a.at - b.at)
}

function rankOf(userId: number, level: number): number {
  return sortedScores(level).findIndex((s) => s.userId === userId) + 1
}

export function submitScore(
  userId: number,
  level: number,
  timeMs: number,
  accuracy: number
): { isBest: boolean; bestMs: number; rank: number } {
  const old = data.scores.find((s) => s.userId === userId && s.level === level)
  let isBest = false
  if (!old) {
    data.scores.push({ userId, level, timeMs, accuracy, at: Date.now() })
    isBest = true
  } else if (timeMs < old.timeMs) {
    old.timeMs = timeMs
    old.accuracy = accuracy
    old.at = Date.now()
    isBest = true
  }
  if (isBest) save()
  const best = data.scores.find((s) => s.userId === userId && s.level === level)!.timeMs
  return { isBest, bestMs: best, rank: rankOf(userId, level) }
}

export function leaderboard(
  level: number,
  limit: number
): { rank: number; username: string; timeMs: number }[] {
  return sortedScores(level)
    .slice(0, limit)
    .map((s, i) => ({
      rank: i + 1,
      username: data.users.find((u) => u.id === s.userId)?.username ?? '?',
      timeMs: s.timeMs
    }))
}

export function progress(userId: number): { level: number; timeMs: number }[] {
  return data.scores
    .filter((s) => s.userId === userId)
    .map((s) => ({ level: s.level, timeMs: s.timeMs }))
}
