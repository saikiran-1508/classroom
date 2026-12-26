import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const TAU=Math.PI*2
export const rng=(seed:number)=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
export function group(parent:T.Object3D,x=0,y=0,z=0){
  const o=new T.Group()
  o.position.set(x,y,z);parent.add(o);return o
}
const cube=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,16,11)
const tube=new T.CylinderGeometry(1,1,1,16), cone=new T.CylinderGeometry(.02,1,1,12)
const paint=new Map<string,T.MeshLambertMaterial>()
function make(o:T.Object3D,g:T.BufferGeometry,c:string,x:number,y:number,z:number){
  if(!paint.has(c))paint.set(c,new T.MeshLambertMaterial({color:c}))
  const m=new T.Mesh(g,paint.get(c)!)
  m.position.set(x,y,z);o.add(m);return m
}
export function box(o:T.Object3D,c:string,x:number,y:number,z:number,w:number,h:number,d:number,r=0){
  const mesh=make(o,r?new RoundedBoxGeometry(w,h,d,1,r):cube,c,x,y,z)
  if(!r)mesh.scale.set(w,h,d)
  return mesh
}
export function ball(o:T.Object3D,c:string,x:number,y:number,z:number,w:number,h=w,d=w){
  const m=make(o,sphere,c,x,y,z);m.scale.set(w,h,d);return m
}
export function cyl(o:T.Object3D,c:string,x:number,y:number,z:number,r:number,h:number,taper=false){
  const m=make(o,taper?cone:tube,c,x,y,z);m.scale.set(r,h,r);return m
}
export type Point=[number,number,number]
export function rod(parent:T.Object3D,c:string,from:Point,to:Point,r:number){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),mid=a.clone().lerp(b,.5)
  const m=cyl(parent,c,mid.x,mid.y,mid.z,r,a.distanceTo(b))
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  return m
}
const vertexMat=new T.MeshLambertMaterial({vertexColors:true})
// Flatten rigid colored parts into one draw call. Leave joints and printed surfaces separate.
export function batch(root:T.Object3D){
  const parts:T.BufferGeometry[]=[]
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  const remove:T.Mesh[]=[]
  root.traverse(obj=>{
    if(!(obj instanceof T.Mesh)||!obj.material.isMeshLambertMaterial||obj.material.map||obj.material===vertexMat)return
    const geom=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone()
    geom.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,obj.matrixWorld))
    geom.deleteAttribute('uv')
    const colors=new Float32Array(geom.attributes.position.count*3)
    for(let i=0;i<colors.length;i+=3)obj.material.color.toArray(colors,i)
    geom.setAttribute('color',new T.BufferAttribute(colors,3))
    remove.push(obj);parts.push(geom)
  })
  if(!parts.length)return
  const mesh=new T.Mesh(mergeGeometries(parts),vertexMat)
  remove.forEach(m=>m.removeFromParent())
  for(const g of parts)g.dispose()
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  return mesh
}
export function texture(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
  const el=document.createElement('canvas');el.width=w;el.height=h
  draw(el.getContext('2d')!)
  const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
export function panel(parent:T.Object3D,map:T.Texture,x:number,y:number,z:number,w:number,h:number,lit=true){
  const material=lit?new T.MeshLambertMaterial({map}):new T.MeshBasicMaterial({map})
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material)
  mesh.position.set(x,y,z);parent.add(mesh);mesh.receiveShadow=lit;return mesh
}
const shade=texture(64,64,c=>{
  const g=c.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'rgba(50,24,18,.42)');g.addColorStop(.55,'rgba(50,24,18,.22)');g.addColorStop(1,'rgba(50,24,18,0)')
  c.fillStyle=g;c.fillRect(0,0,64,64)
})
const shadowMat=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
const plane=new T.PlaneGeometry(1,1)
export function shadow(o:T.Object3D,x:number,z:number,w:number,d:number,y=.008){
  const m=new T.Mesh(plane,shadowMat);m.position.set(x,y,z);m.scale.set(w,d,1);m.rotation.x=-Math.PI/2;o.add(m)
}
