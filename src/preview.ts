import * as T from 'three'
import type {createRoom} from './room'
import type {Student} from './students'
import {spawn} from './world'

const startingAngle=.56
const startingElevation=.49
const teacher=spawn()
const look=['Hand raised','On phone','Taking notes','Listening','Listening','Looking away','Listening','Taking notes'] as const

/** The same 3D room has an outside camera at home and a walking camera in class. */
export class Preview {
  camera=new T.OrthographicCamera(-9,9,7,-7,.05,80)
  angle=startingAngle
  elevation=startingElevation
  target=startingAngle
  targetElevation=startingElevation
  updated=true
  private previous=0
  resize(aspect:number){
    const width=Math.max(18.6,13.8*aspect)
    const cam=this.camera
    cam.left=-width/2;cam.right=width/2
    cam.top=width/(aspect*2);cam.bottom=-cam.top
    cam.updateProjectionMatrix()
    this.updated=true
  }
  reset(){
    this.target=this.angle+Math.atan2(Math.sin(startingAngle-this.angle),Math.cos(startingAngle-this.angle))
    this.targetElevation=startingElevation
    this.updated=true
  }
  turn(angle:number,tilt=0){
    this.target+=angle
    this.targetElevation=T.MathUtils.clamp(this.targetElevation+tilt,.24,.55)
    this.updated=true
  }
  render(ms:number,dt:number,room:ReturnType<typeof createRoom>,students:Student[],still:boolean){
    const moving=Math.abs(this.angle-this.target)+Math.abs(this.elevation-this.targetElevation)>.0002
    if(!this.updated&&!moving&&(still||ms-this.previous<62))return false
    const blend=still||!moving?1:1-Math.exp(-dt*18)
    this.angle+=(this.target-this.angle)*blend
    this.elevation+=(this.targetElevation-this.elevation)*blend
    const radius=26*Math.cos(this.elevation)
    this.camera.position.set(radius*Math.sin(this.angle),1.82+26*Math.sin(this.elevation),radius*Math.cos(this.angle))
    this.camera.lookAt(0,1.82,0)
    room.setCutaway(true,this.angle)
    for(const s of students){
      const id=s.seat.id
      s.update(ms/1000,dt,teacher,id<2?look[id]:look[2+id%6],still,0)
    }
    this.updated=false;this.previous=ms
    return true
  }
}
