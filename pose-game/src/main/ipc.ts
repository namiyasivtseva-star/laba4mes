import { app, ipcMain, safeStorage} from 'electron'
import * as grpc from '@grpc/grpc-js'
import * as protoLoader from '@grpc/proto-loader'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import protoPath from '../../resources/game.proto?asset'
import * as dgram from 'node:dgram'
import * as os from 'node:os'

const DEFAULT_ADDRESS = 'localhost:50051'
const DISCOVERY_PORT = 50052

type Result<T> = { ok: true; data: T } | { ok: false; error: string }

let client: any
let token = '' 
let currentUser = ''
let ready: Promise<void> = Promise.resolve()
const sessionFile = (): string => join(app.getPath('userData'), 'session.json')


function saveSession(): void{
  try {
    const raw = JSON.stringify({token, username: currentUser})
    const file = safeStorage.isEncryptionAvailable()
     ? { enc: true, value: safeStorage.encryptString(raw).toString('base64')}
      : { enc: false, value: raw}
    writeFileSync(sessionFile(), JSON.stringify(file))
  } catch {
    //ну бб чувак
  }
}

function loadSession(): {token: string; username: string} | null {
  try{
    const file = JSON.parse(readFileSync(sessionFile(), 'utf8')) as {enc:boolean; value: string}
    const raw = file.enc
     ? safeStorage.decryptString(Buffer.from(file.value, 'base64'))
      : file.value
    const s = JSON.parse(raw) as {token?: string; username?: string}
    return s.token && s.username ? { token: s.token, username: s.username} : null
  } catch {
    return null
  }
}

function clearSession(): void {
  token = ''
  currentUser = ''
  try{
    rmSync(sessionFile(), {force:true})
  }catch{
    //error
  }
}

function broadcasts(): string[]{
    const list = ['255.255.255.255', '127.0.0.1']
  for (const i of Object.values(os.networkInterfaces()).flat()) {
    if (!i || i.family !== 'IPv4' || i.internal) continue
    const ip = i.address.split('.').map(Number)
    const mask = i.netmask.split('.').map(Number)
    list.push(ip.map((b, k) => b | (~mask[k] & 255)).join('.'))
  }
  return list
}

function discoverServer(timeoutMs = 1500): Promise<string | null> {
  return new Promise((resolve) => {
    const sock = dgram.createSocket('udp4')
    function done(addr: string | null): void {
      clearTimeout(timer)
      try {
        sock.close()
      } catch {
        // уже закрыт
      }
      resolve(addr)
    }
    const timer = setTimeout(() => done(null), timeoutMs)
    sock.on('error', () => done(null))
    sock.on('message', (msg, rinfo) => {
      const m = /^POSE_SERVER:(\d+)$/.exec(msg.toString())
      if (m) done(rinfo.address + ':' + m[1])
    })
    sock.bind(() => {
      sock.setBroadcast(true)
      for (const addr of broadcasts()) sock.send('POSE_DISCOVER', DISCOVERY_PORT, addr, () => {})
    })
  })
}

async function resolveAddress(): Promise<string> {
  return (await discoverServer()) ?? DEFAULT_ADDRESS
}

async function createClient(): Promise<void> {
  const definition = protoLoader.loadSync(protoPath, { defaults: true, oneofs: true })
  const proto = grpc.loadPackageDefinition(definition) as any
  client = new proto.pose.Game(await resolveAddress(), grpc.credentials.createInsecure())
}

async function call<T>(method: string, request: object, withAuth = false): Promise<T> {
  await ready
  return new Promise((resolve, reject) => {
    const metadata = new grpc.Metadata()
    if (withAuth && token) metadata.set('authorization', token)
    client[method](
      request,
      metadata,
      { deadline: Date.now() + 5000 },
      (err: grpc.ServiceError | null, reply: T) => (err ? reject(err) : resolve(reply))
    )
  })
}

function describe(e: unknown): string {
  const err = e as { code?: number; details?: string; message?: string }
  if (err.code === grpc.status.UNAVAILABLE || err.code === grpc.status.DEADLINE_EXCEEDED) {
    return 'Сервер недоступен. Запустите сервер и попробуйте снова.'
  }
  return err.details || err.message || 'Неизвестная ошибка'
}

async function run<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() }
  } catch (e) {
    return { ok: false, error: describe(e) }
  }
}

async function authenticate(method: 'Register' | 'Login', username: string, password: string) {
  const reply = await call<{ token: string; username: string }>(method, { username, password })
  token = reply.token
  currentUser = reply.username
  saveSession()
  return { username: reply.username }
}

export function registerIpc(): void {
  ready = createClient()

  ipcMain.handle('auth:register', (_e, username: string, password: string) =>
    run(() => authenticate('Register', username, password))
  )
  ipcMain.handle('auth:login', (_e, username: string, password: string) =>
    run(() => authenticate('Login', username, password))
  )
  ipcMain.handle('auth:logout', () => {
    clearSession()
  })
  ipcMain.handle('auth:restore', async (): Promise<Result<{ username: string }>> => {
    const saved = loadSession()
    if (!saved) return { ok: false, error: '' }
    token = saved.token
    currentUser = saved.username
    try {
      await call('GetProgress', {}, true)
    } catch (e) {
      if ((e as { code?: number }).code === grpc.status.UNAUTHENTICATED) {
        clearSession()
        return { ok: false, error: '' }
      }
    }
    return { ok: true, data: { username: saved.username } }
  })

  ipcMain.handle('score:submit', (_e, level: number, timeMs: number, accuracy: number) =>
    run(() =>
      call<{ isBest: boolean; bestMs: number; rank: number }>(
        'SubmitScore',
        { level, timeMs, accuracy },
        true
      )
    )
  )

  ipcMain.handle('leaderboard:get', (_e, level: number) =>
    run(async () => {
      const reply = await call<{ entries: { rank: number; username: string; timeMs: number }[] }>(
        'GetLeaderboard',
        { level, limit: 20 }
      )
      return reply.entries
    })
  )

  ipcMain.handle('progress:get', () =>
    run(async () => {
      const reply = await call<{ bests: { level: number; timeMs: number }[] }>(
        'GetProgress',
        {},
        true
      )
      return reply.bests
    })
  )

  ipcMain.handle('app:quit', () => app.quit())
}
