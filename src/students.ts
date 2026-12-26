import * as T from 'three'
import {group,rod,ball,cyl,box,batch,shadow,TAU,type Point} from './geometry'
import type {Seat,Pose} from './world'

const looks=[
  ['#b16b48','#2c2030','#e67c37','#ffd48c'],['#cf8660','#211f2c','#268582','#d7f1df'],
  ['#eda97c','#793c29','#8266ab','#f0d1ef'],['#835037','#241c24','#507bba','#d6eaf4'],
  ['#9f5e40','#301e21','#dd5751','#f9ced0'],['#edb486','#392928','#efae42','#fff2bf'],
  ['#e6a772','#6c3426','#459a73','#d3f4d8'],['#77452e','#1c1a20','#e57541','#ffe7ae'],
  ['#be7859','#291f27','#6572a5','#d2e3ff'],['#e7ac85','#ac5e37','#cd667c','#ffcfcc']
]
const iron='#455359',wood='#b27449',honey='#efb674',ink='#292538'
export type Activity='Listening'|'Hand raised'|'On phone'|'Taking notes'|'Looking away'|'Talking'|'Leaving'|'Outside'|'Returning'|'Standing'
export const attentive=(a:Activity)=>['Listening','Hand raised','Taking notes','Talking','Standing'].includes(a)

function desk(o:T.Group,id:number){
  const base=group(o),chair=group(o)
  for(const x of [-.595,.595]){
    for(const z of [.145,.582]){
      cyl(base,iron,x,.384,z,.037,.75)
      cyl(base,ink,x,.042,z,.048,.072)
    }
    for(const z of [-.59,-.16])rod(chair,iron,[x*.59,.026,z],[x*.48,.49,z+.03],.031)
    rod(chair,iron,[x*.48,.382,-.54],[x*.48,.96,-.634],.031)
  }
  box(chair,wood,0,.486,-.337,.808,.087,.59,.036)
  box(chair,wood,0,.859,-.617,.82,.305,.084,.043).rotation.x=-.121
  box(base,'#a56642',0,.604,.586,1.32,.245,.066,.021)
  box(base,'#d99658',0,.718,.358,1.409,.089,.714,.038)
  box(base,honey,0,.754,.358,1.414,.046,.719,.02)
  box(base,iron,0,.634,.12,1.237,.04,.414)
  const note=group(base,0,.79,.338);note.rotation.y=id%2?.119:-.132
  for(const side of [-1,1]){
    box(note,'#e3d7bb',side*.152,0,0,.31,.024,.387,.008)
    box(note,'#fff5d9',side*.152,.014,0,.295,.012,.379)
    for(let i=0;i<6;i++)box(note,'#acc3bf',side*.149,.021,-.111+i*.045,.24,.002,.004)
  }
  rod(note,'#d4892b',[.224,.023,-.158],[.15,.025,.122],.011)
  if(id%3!==2){
    const books=group(base,(id%2?-.483:.49),.804,.37);books.rotation.y=.125
    for(let i=0;i<1+id%2;i++){
      const b=group(books,0,i*.063,0);b.rotation.y=i*-.24
      box(b,looks[(id+i+1)%10][2],0,0,0,.279,.059,.349,.01)
      box(b,'#fff0cf',0,0,.008,.27,.04,.344)
    }
  }else{
    cyl(base,looks[id%10][2],.508,.935,.455,.074,.316)
    cyl(base,iron,.508,1.115,.455,.047,.046)
  }
  batch(base);batch(chair)
  shadow(o,0,0,2.24,2.11)
  for(let x of [-.59,.59])shadow(o,x,.37,.42,1.13)
  return chair
}

function head(parent:T.Group,id:number){
  const [skin,hair,shirt]=looks[id%10],h=group(parent,0,1.353,0)
  const style=id%10
  ball(h,skin,0,.009,0,.258,.277,.247)
  ball(h,skin,0,-.051,.245,.029,.023,.024)
  for(const s of [-1,1]){
    ball(h,skin,s*.253,-.01,.001,.047,.063,.044)
    ball(h,'#bc6554',s*.266,-.016,.039,.021,.032,.009)
    if([0,2,4,6,9].includes(style))ball(h,'#ffce5c',s*.264,-.061,.038,.02)
    const brow=ball(h,hair,s*.094,.055,.229,.049,.011,.009)
    brow.rotation.y=s*.404;brow.rotation.z=-s*.08
    ball(h,'#fff8e6',s*.091,-.008,.228,.035,.041,.014)
    ball(h,ink,s*.088,-.01,.241,.023,.032,.012)
    ball(h,'#fffbee',s*.09-.006,.005,.253,.007)
    if([0,5,8].includes(style)){
      const frame=new T.Mesh(new T.TorusGeometry(.071,.009,6,28),new T.MeshLambertMaterial({color:'#372733'}))
      frame.position.set(s*.098,-.007,.257);frame.scale.y=.91;h.add(frame)
      rod(h,ink,[s*.166,0,.244],[s*.265,.008,.02],.008)
      rod(h,ink,[0,0,.261],[s*.031,0,.259],.009)
    }
  }
  for(let i=-2;i<2;i++)rod(h,'#732f32',[i*.021,-.113+i*i*.003,.229],[(i+1)*.021,-.113+(i+1)**2*.003,.229],.006)
  ball(h,hair,0,.101,-.054,.279,.242,.265)
  const long=[0,2,4,6,9].includes(style)
  if(long){
    ball(h,hair,0,-.078,-.15,.274,.287,.158)
    for(const s of [-1,1]){
      ball(h,hair,.22*s,.099,.053,.056,.135,.101).rotation.z=s*.24
      ball(h,hair,.132*s,.2,.151,.166,.092,.108).rotation.z=s*-.464
      if(style===0||style===4)ball(h,hair,s*.216,-.19,-.086,.068,.294,.126).rotation.z=s*.124
    }
    if(style===0||style===6){
      ball(h,shirt,0,.307,-.126,.132,.054,.132)
      ball(h,hair,0,.398,-.16,.155,.136,.166)
    }
    if(style===2||style===9)for(let s of [-1,1])ball(h,hair,s*.235,.24,-.144,.114,.125,.119)
  }else if(style===3||style===7){
    for(let i=0;i<14;i++){
      const t=i/14*TAU
      ball(h,hair,.216*Math.sin(t),.177+.02*Math.cos(i*13),.195*Math.cos(t),.094,.116,.096)
    }
    ball(h,hair,0,.241,.044,.205,.134,.192)
  }else{
    for(let i=-2;i<=2;i++)ball(h,hair,i*.085,.194+i*.014,.184-Math.abs(i)*.03,.112,.101,.104).rotation.z=.26
    if(style===5) {
      ball(h,'#476d80',0,.238,0,.283,.15,.28)
      ball(h,'#395a70',0,.166,.242,.257,.027,.169)
    }
  }
  batch(h)
  return h
}
function arm(parent:T.Group,id:number,side:number,mode:'rest'|'hand'|'phone'|'write'){
  const [skin,,shirt,cuff]=looks[id%10]
  const a=group(parent,side*.212,1.007,0)
  const raised=mode==='hand',phone=mode==='phone'
  const elbow:Point=raised?[side*.19,.196,.024]:[side*.139,-.155,.213]
  const wrist:Point=raised?[side*.177,.526,.057]:phone?[side*.024,.031,.425]:[side*-.092,-.146,.531]
  ball(a,shirt,0,0,0,.102,.109,.11)
  rod(a,shirt,[0,0,0],elbow,.094);ball(a,shirt,...elbow,.095)
  rod(a,shirt,elbow,wrist,.078)
  const mid=elbow.map((v,i)=>v*.13+wrist[i]*.87) as Point
  rod(a,cuff,mid,wrist,.081)
  const [x,y,z]=wrist
  ball(a,skin,x,y+(raised?.076:.005),z+(raised?0:.047),.069,raised?.092:.055,.064)
  if(raised){
    for(let i=-1;i<=2;i++)ball(a,skin,x+.029*i-.014,y+.151-Math.abs(i)*.009,z,.018,.063,.021)
    ball(a,skin,x-side*.057,y+.072,z+.018,.035,.05,.032)
  }
  if(phone){
    const ph=group(a,x-side*.055,y+.084,z+.017);ph.rotation.x=-.274;ph.rotation.z=side*.18
    box(ph,'#233746',0,0,0,.155,.258,.037,.015)
    box(ph,'#92e0ed',0,0,-.02,.135,.226,.008)
    ball(ph,'#5e747b',.043,.097,.021,.018,.018,.006)
  }
  if(mode==='write')rod(a,'#d98129',[x+.04,y-.034,z+.09],[x-.037,y+.16,z-.009],.014)
  batch(a)
  return a
}
export function makeStudent(scene:T.Scene,seat:Seat){
  const {x,z,id}=seat,root=group(scene,x,0,z)
  const chair=desk(root,id)
  const person=group(root,0,0,-.307),torso=group(person)
  const [skin,,shirt,cuff]=looks[id%10]
  box(torso,shirt,0,.846,0,.492,.508,.348,.141)
  ball(torso,shirt,0,.648,0,.248,.147,.172)
  cyl(torso,skin,0,1.093,0,.104,.222)
  cyl(torso,cuff,0,1.074,0,.149,.045)
  if(id%2===0){
    ball(torso,shirt,0,1.039,-.11,.241,.124,.157)
    for(const s of [-1,1])rod(torso,cuff,[s*.046,1.075,.14],[s*.068,.878,.18],.011)
  }else{
    for(const s of [-1,1]){
      box(torso,cuff,s*.072,1.028,.154,.113,.094,.02,.01).rotation.z=s*.475
      ball(torso,cuff,0,.975-.062*s,.174,.013)
    }
  }
  batch(torso)
  const legs=[-1,1].map(s=>{
    const g=group(person,s*.134,.565,0)
    rod(g,'#374762',[0,0,0],[0,-.086,.346],.106)
    ball(g,'#374762',0,-.086,.346,.106)
    rod(g,'#374762',[0,-.086,.346],[0,-.446,.294],.086)
    box(g,'#eee8d5',0,-.482,.351,.193,.131,.32,.053)
    box(g,'#6c6759',0,-.537,.351,.195,.042,.322,.018)
    batch(g);return g
  })
  const face=head(person,id)
  const rest=[arm(person,id,-1,'rest'),arm(person,id,1,'rest')]
  const raised=arm(person,id,-1,'hand'),phone=arm(person,id,1,'phone'),write=arm(person,id,1,'write')
  const stride=[-1,1].map(s=>{
    const leg=group(person,s*.118,.602,0)
    rod(leg,'#374762',[0,0,0],[0,-.673,0],.089)
    box(leg,'#eee8d5',0,-.728,.051,.19,.132,.32,.053)
    box(leg,'#6c6759',0,-.78,.051,.192,.042,.32,.017)
    batch(leg)
    const arm=group(person,s*.237,1.017,0)
    ball(arm,shirt,0,0,0,.103)
    rod(arm,shirt,[0,0,0],[s*.069,-.48,.049],.087)
    ball(arm,skin,s*.069,-.52,.06,.071,.086,.063)
    batch(arm)
    return {leg,arm}
  })
  const anchor=new T.Vector3()
  let action:Activity='Listening',rise=0
  return {seat,root,anchor,person,get activity(){return action},get rising(){return rise>0&&rise<1},
    update(time:number,dt:number,p:Pose,next:Activity,still:boolean,phase:number,standing=false){
      action=next
      const look=next==='Listening'||next==='Hand raised'||next==='Talking'||standing
      const away=next==='Looking away',talk=next==='Talking'
      const f=still?0:Math.sin(time*(1.83+id*.053)+id)
      const blend=still?1:1-Math.exp(-dt*5)
      const yaw=look?T.MathUtils.clamp(Math.atan2(p.x-x,p.z-z+.307),-1.06,1.06):away?1.01:-.06
      const pitch=look?-.058:away?.078:.388
      face.rotation.y+=(yaw+.04*f-face.rotation.y)*blend
      face.rotation.x+=(pitch+(talk?.08*Math.sin(time*11):.027*f)-face.rotation.x)*blend
      face.rotation.z=.036*f
      face.position.y=1.353+.006*f
      raised.visible=next==='Hand raised';raised.rotation.z=.083*f
      phone.visible=next==='On phone';write.visible=next==='Taking notes'
      write.rotation.y=still?0:.109*Math.sin(time*7)
      rest[0].visible=!raised.visible;rest[1].visible=!(phone.visible||write.visible)
      const exiting=next==='Leaving'||next==='Outside'||next==='Returning'
      rise=still||exiting?Number(standing):T.MathUtils.clamp(rise+(standing?dt:-dt)*2.35,0,1)
      const lift=rise*rise*(3-2*rise)
      chair.position.z=exiting?-.16:-.225*lift
      torso.rotation.x=Math.sin(lift*Math.PI)*.12
      const upright=exiting||lift>.28
      person.visible=next!=='Outside'
      legs.forEach(l=>l.visible=!upright)
      stride.forEach(({leg,arm},i)=>{
        leg.visible=arm.visible=upright
        if(upright){
          rest[i].visible=false
          leg.scale.y=exiting?1:(.602+lift*.33)/.8
          leg.rotation.x=exiting&&!still?(i?1:-1)*Math.sin(time*6.8)*.33:0
          arm.rotation.x=exiting?-leg.rotation.x:talk&&!still&&i===1?-.6+.12*Math.sin(time*6):-.09
          arm.rotation.z=exiting?0:(i?1:-1)*.11
        }
      })
      if(exiting){
        // The outermost seat has a clear path to the side aisle and the door.
        const path=[[x,z-.307],[4.96,z-.307],[4.96,4],[7.76,4]]
        const u=next==='Returning'?1-(phase-77)/10:T.MathUtils.clamp((phase-59)/10,0,1)
        const lengths=[4.96-x,4-z+.307,2.8]
        let t=u*(lengths[0]+lengths[1]+lengths[2]),index=0
        while(index<2&&t>lengths[index]){t-=lengths[index];index++}
        t/=lengths[index]
        const a=path[index],b=path[index+1]
        person.position.set(T.MathUtils.lerp(a[0],b[0],t)-x,.20+f*.018,T.MathUtils.lerp(a[1],b[1],t)-z)
        person.rotation.y=Math.atan2(b[0]-a[0],b[1]-a[1])+(next==='Returning'?Math.PI:0)
        face.rotation.set(0,0,0)
      }else{
        person.position.set(0,.33*lift,-.307+.14*lift);person.rotation.y=0
      }
      anchor.set(person.position.x+x,person.position.y+1.82,person.position.z+z)
    }
  }
}
export type Student=ReturnType<typeof makeStudent>
