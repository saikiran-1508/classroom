import type {Pose} from './world'

export function turnDirection(left:boolean,right:boolean){
  return Number(left)-Number(right)
}

export function turnCamera(pose:Pose,yaw:number,pitch:number){
  pose.yaw+=yaw
  pose.pitch=Math.max(-1.28,Math.min(1.11,pose.pitch+pitch))
}

export function mouseTurn(pose:Pose,dx:number,dy:number,sensitivity:number){
  const speed=.00365*sensitivity
  turnCamera(pose,-dx*speed,-dy*speed)
}
