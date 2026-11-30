import { deg, makePose, type Pose } from './skeleton'

export interface Level {
  name: string
  pose: Pose
}

export const LEVELS: Level[] = [
  {
    name: 'Звезда',
    pose: makePose({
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
  }
]