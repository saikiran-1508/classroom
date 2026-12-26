export type Bounds = {x:number, z:number, w:number, d:number}
export type Seat = {id:number,x:number,z:number,name:string}
export type Pose = {x:number,z:number,yaw:number,pitch:number}
export const names=['Meera','Rahul','Asha','Noah','Priya','Kabir','Riya','Sam','Kiran','Sofia','Ishaan','Lily','Amir','Eva','Rohan','Divya','Omar','Maya','Zoya','Alex']
export const spawn=():Pose=>({x:0,z:5.24,yaw:0,pitch:-.137})
export function seating(size:number){
  const seats:Seat[]=[]
  const count=size===20?5:3
  for(let r=0;r<count;r++){
    const xs=size===10&&r===0?[-1.42,1.42]:
      size===10&&r===2?[-3.98,-1.17,1.17,3.98]:[-3.78,-1.33,1.33,3.78]
    const z=size===20?2.32-r*1.51:1.89-r*2.34
    for(const x of xs)seats.push({x,z,id:seats.length,name:names[seats.length]})
  }
  return seats
}
export const furniture:Bounds[]=[
  {x:0,z:-5.63,w:6.25,d:.7}, {x:-4.94,z:-5.14,w:.78,d:.78},
  {x:4.86,z:-5.37,w:1.56,d:1.1}, {x:-4.49,z:4.41,w:1.88,d:.94},
  {x:5.68,z:-1.1,w:.62,d:3.7}, {x:5.2,z:5.43,w:.61,d:.61},
]
const walls:Bounds[]=[
  {x:-6.17,z:0,w:.45,d:12.5},{x:0,z:6.14,w:12.4,d:.45},{x:0,z:-6.14,w:12.4,d:.45},
  {x:6.15,z:-1.5,w:.45,d:9.2},{x:6.15,z:5.55,w:.45,d:1.3},
  {x:7.6,z:2.53,w:3.3,d:.3},{x:7.6,z:5.47,w:3.3,d:.3},{x:9.15,z:4,w:.3,d:3.1}
]
export function colliders(seats:Seat[]){
  return [...walls,...furniture,...seats.map(s=>({x:s.x,z:s.z,w:1.5,d:1.36}))]
}
export const radius=.255
export function canStand(x:number,z:number,obstacles:Bounds[]){
  return !obstacles.some(b=>Math.abs(x-b.x)<b.w/2+radius&&Math.abs(z-b.z)<b.d/2+radius)
}
// Substeps prevent tunnelling. Separate axes allow sliding along furniture.
export function walk(p:Pose,forward:number,right:number,distance:number,obstacles:Bounds[]){
  const norm=Math.max(1,Math.hypot(forward,right))
  const steps=Math.max(1,Math.ceil(distance/.08))
  const scale=distance/norm/steps
  const dx=(right*Math.cos(p.yaw)-forward*Math.sin(p.yaw))*scale
  const dz=(-forward*Math.cos(p.yaw)-right*Math.sin(p.yaw))*scale
  const x=p.x,z=p.z
  for(let i=0;i<steps;i++){
    if(canStand(p.x+dx,p.z,obstacles))p.x+=dx
    if(canStand(p.x,p.z+dz,obstacles))p.z+=dz
  }
  return Math.hypot(p.x-x,p.z-z)
}
