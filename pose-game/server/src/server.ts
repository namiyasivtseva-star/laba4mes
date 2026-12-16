import * as grpc from '@grpc/grpc-js'
import * as protoLoader from '@grpc/proto-loader'
import * as path from 'node:path'
import * as db from './db'
import * as os from 'node:os'
import * as dgram from 'node:dgram'

const PORT = process.env.PORT ?? '50051'
const DISCOVERY_PORT = 50052 //UPD
const LEVEL_COUNT = 12 
const MIN_ACCURACY = 80

const PROTO_PATH = path.join(__dirname, '..', '..', 'resources', 'game.proto')
const definition = protoLoader.loadSync(PROTO_PATH, { defaults: true, oneofs: true })

const proto = grpc.loadPackageDefinition(definition) as any

type Call = grpc.ServerUnaryCall<any, any> // eslint-disable-line @typescript-eslint/no-explicit-any
type Reply = grpc.sendUnaryData<any> // eslint-disable-line @typescript-eslint/no-explicit-any

function fail(cb: Reply, code: grpc.status, details: string): void {
  cb({ code, details })
}


function authUser(call: Call): db.User | null {
  const token = call.metadata.get('authorization')[0]
  return typeof token === 'string' && token ? db.userByToken(token) : null
}

function validateCredentials(username: unknown, password: unknown): string | null {
  if (typeof username !== 'string' || !/^[\p{L}\p{N}_]{3,16}$/u.test(username.trim())) {
    return 'Имя: 3–16 символов, только буквы, цифры и _'
  }
  if (typeof password !== 'string' || password.length < 4 || password.length > 64) {
    return 'Пароль: от 4 до 64 символов'
  }
  return null
}

function validLevel(level: unknown): level is number {
  return Number.isInteger(level) && (level as number) >= 0 && (level as number) < LEVEL_COUNT
}

const handlers: grpc.UntypedServiceImplementation = {
  Register: (call: Call, cb: Reply) => {
    const { username, password } = call.request
    const error = validateCredentials(username, password)
    if (error) return fail(cb, grpc.status.INVALID_ARGUMENT, error)
    const user = db.createUser(username.trim(), password)
    if (!user) return fail(cb, grpc.status.ALREADY_EXISTS, 'Это имя уже занято')
    cb(null, { token: db.createSession(user.id), username: user.username })
  },

  Login: (call: Call, cb: Reply) => {
    const { username, password } = call.request
    const user =
      typeof username === 'string' && typeof password === 'string'
        ? db.checkLogin(username.trim(), password)
        : null
    if (!user) return fail(cb, grpc.status.UNAUTHENTICATED, 'Неверное имя или пароль')
    cb(null, { token: db.createSession(user.id), username: user.username })
  },

  SubmitScore: (call: Call, cb: Reply) => {
    const user = authUser(call)
    if (!user) return fail(cb, grpc.status.UNAUTHENTICATED, 'Войдите в аккаунт, чтобы сохранять результаты')
    const { level, timeMs, accuracy } = call.request
    if (!validLevel(level)) return fail(cb, grpc.status.INVALID_ARGUMENT, 'Такого уровня нет')
    if (timeMs < 1000 || timeMs > 3_600_000) {
      return fail(cb, grpc.status.INVALID_ARGUMENT, 'Некорректное время')
    }
    if (accuracy < MIN_ACCURACY || accuracy > 100) {
      return fail(cb, grpc.status.INVALID_ARGUMENT, 'Недостаточная точность')
    }
    cb(null, db.submitScore(user.id, level, timeMs, accuracy))
  },

  GetLeaderboard: (call: Call, cb: Reply) => {
    const { level } = call.request
    if (!validLevel(level)) return fail(cb, grpc.status.INVALID_ARGUMENT, 'Такого уровня нет')
    const limit = Math.min(Math.max(call.request.limit || 20, 1), 100)
    cb(null, { entries: db.leaderboard(level, limit) })
  },

  GetProgress: (call: Call, cb: Reply) => {
    const user = authUser(call)
    if (!user) return fail(cb, grpc.status.UNAUTHENTICATED, 'Войдите в аккаунт')
    cb(null, { bests: db.progress(user.id) })
  }
}

const server = new grpc.Server()
server.addService(proto.pose.Game.service, handlers)
server.bindAsync(`0.0.0.0:${PORT}`, grpc.ServerCredentials.createInsecure(), (err, port) => {
  if (err) {
    console.error('Не удалось запустить сервер:', err.message)
    process.exit(1)
  }
  console.log(`Сервер игры запущен на порту ${port}`)
})

const discovery = dgram.createSocket({type: 'udp4', reuseAddr: true})
discovery.on('message',  (msg, rinfo) => {
  if(msg.toString().trim() == 'POSE_DISCOVER'){
    discovery.send('POSE_SERVER:' + PORT, rinfo.port, rinfo.address)
  }
})
discovery.on('error', (e)=>console.error('Не получилось подключиться к :', e.message))
discovery.bind(DISCOVERY_PORT)

for (const i of Object.values(os.networkInterfaces()).flat()){
  if (i && i.family === 'IPv4' && !i.internal){
    console.log('Gaddamn: ' + i.address + ':' +PORT)
  }
}