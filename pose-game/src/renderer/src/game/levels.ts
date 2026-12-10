import { deg, makePose, type Pose } from './skeleton'

export interface Level {
  name: string
  pose: Pose
  kind?: 'normal' | 'memory' // без kind уровень обычный
}

export const LEVELS: Level[] = [
  //обычные уровни
  {
    name: 'Разминка',
    pose: makePose({
      head: deg(15),
      lUpperArm: deg(90),
      rUpperArm: deg(-90),
      lThigh: deg(20),
      rThigh: deg(-20)
    })
  },
  {
    name: 'Фламинго',
    pose: makePose({
      head: deg(10),
      lUpperArm: deg(120),
      lForearm: deg(-30),
      rUpperArm: deg(-30),
      rThigh: deg(-60),
      rShin: deg(90)
    })
  },
  {
    name: 'Танцор',
    pose: makePose({
      head: deg(-15),
      chest: deg(10),
      lUpperArm: deg(150),
      lForearm: deg(40),
      rUpperArm: deg(-100),
      rForearm: deg(-60),
      lThigh: deg(30),
      lShin: deg(-45),
      rThigh: deg(-25),
      rShin: deg(50)
    })
  },
  {
    name: 'Дерево',
    pose: makePose({
      head: deg(-8),
      lUpperArm: deg(170),
      lForearm: deg(-20),
      rUpperArm: deg(-170),
      rForearm: deg(20),
      rThigh: deg(-70),
      rShin: deg(130)
    })
  },
  {
    name: 'Боец',
    pose: makePose({
      head: deg(8),
      chest: deg(10),
      lUpperArm: deg(80),
      lForearm: deg(-90),
      rUpperArm: deg(-60),
      rForearm: deg(100),
      lThigh: deg(35),
      lShin: deg(-20),
      rThigh: deg(-30),
      rShin: deg(25)
    })
  },
  {
    name: 'Чемпион',
    pose: makePose({
      head: deg(-12),
      chest: deg(-6),
      lUpperArm: deg(170),
      lForearm: deg(-10),
      rUpperArm: deg(-40),
      rForearm: deg(110),
      lThigh: deg(12),
      lShin: deg(-8),
      rThigh: deg(-30),
      rShin: deg(20)
    })
  },
  {
    name: 'Звезда',
    kind: 'memory',
    pose: makePose({
      head: deg(6),
      lUpperArm: deg(135),
      lForearm: deg(-15),
      rUpperArm: deg(-135),
      rForearm: deg(15),
      lThigh: deg(30),
      lShin: deg(-10),
      rThigh: deg(-30),
      rShin: deg(10)
    })
  },
  {
    name: 'Бегун',
    kind: 'memory',
    pose: makePose({
      head: deg(-6),
      chest: deg(8),
      lUpperArm: deg(45),
      lForearm: deg(-60),
      rUpperArm: deg(-75),
      rForearm: deg(80),
      lThigh: deg(70),
      lShin: deg(-60),
      rThigh: deg(-8),
      rShin: deg(4)
    })
  },
  {
    name: 'Аист',
    kind: 'memory',
    pose: makePose({
      head: deg(10),
      lUpperArm: deg(90),
      lForearm: deg(20),
      rUpperArm: deg(-90),
      rForearm: deg(-20),
      lThigh: deg(5),
      rThigh: deg(-85),
      rShin: deg(90)
    })
  },
  {
    name: 'Боксёр',
    kind: 'memory',
    pose: makePose({
      head: deg(-5),
      chest: deg(6),
      lUpperArm: deg(20),
      lForearm: deg(150),
      rUpperArm: deg(-20),
      rForearm: deg(-150),
      lThigh: deg(20),
      lShin: deg(-10),
      rThigh: deg(-25),
      rShin: deg(12)
    })
  },
  {
    name: 'Воин',
    kind: 'memory',
    pose: makePose({
      head: deg(12),
      lUpperArm: deg(95),
      lForearm: deg(5),
      rUpperArm: deg(-95),
      rForearm: deg(-5),
      lThigh: deg(55),
      lShin: deg(-55),
      rThigh: deg(-35)
    })
  },
  {
    name: 'Привет',
    kind: 'memory',
    pose: makePose({
      head: deg(14),
      chest: deg(-5),
      lUpperArm: deg(20),
      lForearm: deg(10),
      rUpperArm: deg(-160),
      rForearm: deg(-35),
      lThigh: deg(8),
      rThigh: deg(-8)
    })
  }
]

export const MEMORY_START = LEVELS.findIndex((l) => l.kind === 'memory')

export function nextInKind(i: number): number | null {
  const kind = LEVELS[i].kind ?? 'normal'
  const n = LEVELS.findIndex((l, j) => j > i && (l.kind ?? 'normal') === kind)
  return n === -1 ? null : n
}
