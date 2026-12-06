import { deg, makePose, type Pose } from './skeleton'

export interface Level {
  name: string
  pose: Pose
}

// Чтобы добавить уровень, допишите блок { name, pose } в массив.
// Не забудьте обновить LEVEL_COUNT в server/src/server.ts.
export const LEVELS: Level[] = [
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
  }
]
