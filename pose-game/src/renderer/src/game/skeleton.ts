export type PartId =
  | 'hips' | 'chest' | 'head'
  | 'lUpperArm' | 'lForearm' | 'rUpperArm' | 'rForearm'
  | 'lThigh' | 'lShin' | 'rThigh' | 'rShin'


export type Pose = Record<PartId, number>

interface PartDef {
  id: PartId
  parent: PartId | null
  pivot: { x: number; y: number }
  rect: { x: number; y: number; w: number; h: number }
}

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

const UP: PartId[] = ['chest', 'head']
export function dirOf(id: PartId):number {
  return UP.includes(id) ? -Math.PI / 2 : Math.PI/2
}

function drawPart(
  ctx: CanvasRenderingContext2D,
  id: PartId, 
  pose: Pose, 
  fill: string,
): void {
  const def = BY_ID[id]
  ctx.save()
  ctx.translate(def.pivot.x, def.pivot.y)
  ctx.rotate(pose[id])
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.roundRect(def.rect.x, def.rect.y, def.rect.w, def.rect.h, 6)
  ctx.fill()
  ctx.stroke()
  for (const child of CHILDREN[id]) drawPart(ctx, child, pose, fill) // дети наследуют поворот
  ctx.restore()
}

export function drawFigure(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  x: number,
  y: number,
  fill: string,
): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.lineWidth = 4
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#111'
  drawPart(ctx, 'hips', pose, fill)
  ctx.restore()
}

export function hitTest(
  ctx: CanvasRenderingContext2D,
  pose: Pose,
  x: number,
  y: number, 
  mx: number,
  my: number,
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
    if (ctx.isPointInPath(mx, my)) found = id
    for (const child of CHILDREN[id]) visit(child)
    ctx.restore()
  }
  visit('hips')
  ctx.restore()
  return found
}

export interface Joint{
  x: number
  y: number
  parentAngle: number
}

export function computeJoints(
  pose: Pose,
  x: number,
  y: number
): Record<PartId, Joint> {
  const joints = {} as Record<PartId, Joint>
  const worldAngle = {} as Record<PartId, number>
  for (const p of PARTS){
    const parentAngle = p.parent ? worldAngle[p.parent] : 0
    const origin = p.parent ? joints[p.parent] : {x, y}
    const c = Math.cos(parentAngle)
    const s = Math.sin(parentAngle)
    joints[p.id] = {
      x:origin.x + c*p.pivot.x - s*p.pivot.y,
      y:origin.y + s*p.pivot.y + c*p.pivot.y,
      parentAngle
    }
    worldAngle[p.id] = parentAngle + pose[p.id]
  }
  return joints
}

const TOLERANCE = deg(40)

function angleDiff(a: number, b: number): number {
  const d = a - b
  return Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))
}


export function matchScore(player: Pose, target: Pose): number {
  const ids = PARTS.filter((p) => p.id !== 'hips').map((p) => p.id)
  let sum = 0
  for (const id of ids) {
    sum += Math.max(0, 1 - angleDiff(player[id], target[id]) / TOLERANCE)
  }
  return sum / ids.length
}