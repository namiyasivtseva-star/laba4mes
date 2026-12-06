export type PartId =
  | 'hips' | 'chest' | 'head'
  | 'lUpperArm' | 'lForearm' | 'rUpperArm' | 'rForearm'
  | 'lThigh' | 'lShin' | 'rThigh' | 'rShin'

// Поза: id части -> угол поворота в радианах (относительно родителя)
export type Pose = Record<PartId, number>

interface PartDef {
  id: PartId
  parent: PartId | null
  pivot: { x: number; y: number } // сустав, в координатах родителя
  rect: { x: number; y: number; w: number; h: number } // прямоугольник, в координатах самой части
}

// Родители всегда идут раньше детей
export const PARTS: PartDef[] = [
  { id: 'hips', parent: null, pivot: { x: 0, y: 0 }, rect: { x: -40, y: -40, w: 80, h: 80 } },
  { id: 'chest', parent: 'hips', pivot: { x: 0, y: -40 }, rect: { x: -40, y: -80, w: 80, h: 80 } },
  { id: 'head', parent: 'chest', pivot: { x: 0, y: -80 }, rect: { x: -25, y: -50, w: 50, h: 50 } },

  { id: 'lUpperArm', parent: 'chest', pivot: { x: -56, y: -72 }, rect: { x: -14, y: 0, w: 28, h: 70 } },
  { id: 'lForearm', parent: 'lUpperArm', pivot: { x: 0, y: 70 }, rect: { x: -14, y: 0, w: 28, h: 70 } },
  { id: 'rUpperArm', parent: 'chest', pivot: { x: 56, y: -72 }, rect: { x: -14, y: 0, w: 28, h: 70 } },
  { id: 'rForearm', parent: 'rUpperArm', pivot: { x: 0, y: 70 }, rect: { x: -14, y: 0, w: 28, h: 70 } },

  { id: 'lThigh', parent: 'hips', pivot: { x: -20, y: 40 }, rect: { x: -16, y: 0, w: 32, h: 80 } },
  { id: 'lShin', parent: 'lThigh', pivot: { x: 0, y: 80 }, rect: { x: -16, y: 0, w: 32, h: 80 } },
  { id: 'rThigh', parent: 'hips', pivot: { x: 20, y: 40 }, rect: { x: -16, y: 0, w: 32, h: 80 } },
  { id: 'rShin', parent: 'rThigh', pivot: { x: 0, y: 80 }, rect: { x: -16, y: 0, w: 32, h: 80 } }
]

const BY_ID = Object.fromEntries(PARTS.map((p) => [p.id, p])) as Record<PartId, PartDef>

const CHILDREN = {} as Record<PartId, PartId[]>
for (const p of PARTS) CHILDREN[p.id] = []
for (const p of PARTS) if (p.parent) CHILDREN[p.parent].push(p.id)

export const deg = (d: number): number => (d * Math.PI) / 180

export function makePose(overrides: Partial<Pose> = {}): Pose {
  const pose = {} as Pose
  for (const p of PARTS) pose[p.id] = 0
  return { ...pose, ...overrides }
}

// ---------- Отрисовка ----------

function drawPart(ctx: CanvasRenderingContext2D, id: PartId, pose: Pose, fill: string): void {
  const def = BY_ID[id]
  ctx.save()
  ctx.translate(def.pivot.x, def.pivot.y)
  ctx.rotate(pose[id])
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.roundRect(def.rect.x, def.rect.y, def.rect.w, def.rect.h, 6)
  ctx.fill()
  ctx.stroke()
  for (const child of CHILDREN[id]) drawPart(ctx, child, pose, fill)
  ctx.restore()
}

// (x, y) это центр нижней половины туловища
export function drawFigure(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  x: number,
  y: number,
  fill: string,
  lineWidth = 4
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.lineWidth = lineWidth
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#111'
  drawPart(ctx, 'hips', pose, fill)
  ctx.restore()
}

// ---------- Какая часть под курсором ----------

export function hitTest(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  x: number,
  y: number,
  mx: number,
  my: number
): PartId | null {
  let found: PartId | null = null
  ctx.save()
  ctx.translate(x, y)
  const visit = (id: PartId): void => {
    const def = BY_ID[id]
    ctx.save()
    ctx.translate(def.pivot.x, def.pivot.y)
    ctx.rotate(pose[id])
    ctx.beginPath()
    ctx.roundRect(def.rect.x, def.rect.y, def.rect.w, def.rect.h, 6)
    if (ctx.isPointInPath(mx, my)) found = id // последняя найденная побеждает (дети сверху)
    for (const child of CHILDREN[id]) visit(child)
    ctx.restore()
  }
  visit('hips')
  ctx.restore()
  return found
}

// ---------- Положение суставов на канвасе ----------

export interface Joint {
  x: number
  y: number
  parentAngle: number // суммарный поворот всех предков
}

export function computeJoints(pose: Pose, x: number, y: number): Record<PartId, Joint> {
  const joints = {} as Record<PartId, Joint>
  const worldAngle = {} as Record<PartId, number>
  for (const p of PARTS) {
    const parentAngle = p.parent ? worldAngle[p.parent] : 0
    const origin = p.parent ? joints[p.parent] : { x, y }
    const c = Math.cos(parentAngle)
    const s = Math.sin(parentAngle)
    joints[p.id] = {
      x: origin.x + c * p.pivot.x - s * p.pivot.y,
      y: origin.y + s * p.pivot.x + c * p.pivot.y,
      parentAngle
    }
    worldAngle[p.id] = parentAngle + pose[p.id]
  }
  return joints
}

// ---------- Совпадение с шаблоном ----------

// Допуск: при отклонении части на столько и больше она даёт 0 очков
const TOLERANCE = deg(40)

// Разница углов с учётом круга: 359° и 1° отличаются на 2°, а не на 358°
function angleDiff(a: number, b: number): number {
  const d = a - b
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))
}

// От 0 до 1. Туловище (hips) не считаем: оно не вращается.
export function matchScore(player: Pose, target: Pose): number {
  const ids = PARTS.filter((p) => p.id !== 'hips').map((p) => p.id)
  let sum = 0
  for (const id of ids) {
    sum += Math.max(0, 1 - angleDiff(player[id], target[id]) / TOLERANCE)
  }
  return sum / ids.length
}
