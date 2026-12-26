import * as T from 'three'
import {group,box,ball,cyl,rod,shadow,texture,panel,batch,rng,TAU} from './geometry'
import type {Lesson} from './lessons'

const oak='#b97748', lightOak='#e6ad71', trim='#f4deac', slate='#386266', paper='#fff1ce'
const colors=['#d85a43','#477b95','#efa738','#509480','#fce7bd','#525478','#da7959']
const random=rng(39)
type Ctx=CanvasRenderingContext2D
function circle(c:Ctx,x:number,y:number,r:number,fill:string){
  c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
}
function wood(){
  return texture(2048,2048,c=>{
    c.fillStyle='#af7351';c.fillRect(0,0,2048,2048)
    for(let row=0;row<32;row++){
      for(let j=-1;j<4;j++){
        const x=j*512+(row%3)*172,y=row*64
        c.fillStyle=['#e4b281','#dba374','#d89a68','#dca577','#e6ac78','#e5ae79'][Math.floor(random()*6)]
        c.fillRect(x+1,y+1,510,62)
        c.fillStyle='#ffdcac';c.fillRect(x+2,y+1,509,1)
        for(let i=0;i<28;i++){
          c.fillStyle=random()<.5?'#6f382812':'#fff2c526'
          c.fillRect(x+random()*270,y+random()*62,20+random()*207,.6+random()*1.5)
        }
      }
    }
    const g=c.createRadialGradient(1024,1024,680,1024,1024,1400)
    g.addColorStop(0,'#61361100');g.addColorStop(1,'#5b310f72');c.fillStyle=g;c.fillRect(0,0,2048,2048)
  })
}
function landscape(w:number,h:number,sunset=false){
  const seed=rng(2)
  return texture(w,h,c=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,sunset?'#ee8a65':'#6dccf1');g.addColorStop(.5,sunset?'#ffce82':'#ecf9f3')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    circle(c,w*.68,h*.26,h*.12,'#fff0bb')
    for(let i=0;i<9;i++){
      const x=seed()*w,y=(.06+seed()*.35)*h
      for(let j=0;j<5;j++)circle(c,x+j*h*.055,y,h*(.035+seed()*.05),'#fff8e6')
    }
    for(let i=0;i<4;i++){
      c.fillStyle=['#94c3bf','#72afa9','#458e82','#246764'][i]
      c.beginPath();c.moveTo(0,h)
      for(let x=0;x<=w+100;x+=w/32)c.lineTo(x,h*(.58+.11*i-.2*seed()))
      c.lineTo(w,h);c.fill()
    }
    for(let i=0;i<50;i++){
      const x=seed()*w,top=(.57+seed()*.33)*h
      c.fillStyle='#21515a';c.beginPath();c.moveTo(x,top);c.lineTo(x-h*.06,h);c.lineTo(x+h*.06,h);c.fill()
    }
  })
}
function science(c:Ctx,page:number,day:boolean){
  const gold='#ffd47f',white='#fff6db',aqua='#92e0d3'
  const arrow=(x:number,y:number,tx:number,ty:number)=>{
    const a=Math.atan2(ty-y,tx-x)
    c.strokeStyle=gold;c.lineWidth=8;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(tx,ty)
    for(const s of [-1,1]){c.moveTo(tx,ty);c.lineTo(tx-28*Math.cos(a+s*.6),ty-28*Math.sin(a+s*.6))}
    c.stroke()
  }
  c.font='40px Georgia'
  if(day){
    circle(c,362,355,84,gold)
    for(let angle=0;angle<TAU;angle+=Math.PI/8){
      c.strokeStyle=gold;c.lineWidth=7;c.beginPath()
      for(const r of [105,130])c.lineTo(362+r*Math.sin(angle),355+r*Math.cos(angle))
      c.stroke()
    }
    for(const y of [289,355,421])arrow(540,y,775,y)
    circle(c,993,355,144,aqua)
    c.fillStyle='#183143';c.beginPath();c.arc(993,355,144,-Math.PI/2,Math.PI/2);c.fill()
    c.strokeStyle=white;c.lineWidth=5;c.beginPath();c.arc(993,355,144,0,TAU);c.stroke()
    circle(c,page===2?1093:893,355,15,'#fa895e')
    c.fillStyle=white;c.fillText('Sun',362,554);c.fillText('Earth',993,554)
    if(page>0){c.fillText('Day',775,258);c.fillText('Night',1236,361)}
  }else{
    circle(c,308,301,69,gold)
    for(const [x,y,r] of [[743,299,58],[795,277,78],[869,299,58]])circle(c,x,y,r,white)
    c.fillStyle=white;c.fillRect(744,294,120,63)
    c.fillStyle='#8fb97d';c.beginPath();c.moveTo(820,510);c.lineTo(1137,358);c.lineTo(1370,510);c.fill()
    c.fillStyle='#7ad2db';c.fillRect(190,510,1180,43)
    arrow(395,476,636,309)
    if(page===2){arrow(944,314,1075,413);arrow(1004,477,745,512)}
    c.fillStyle=white;c.fillText('Lake',465,493)
    if(page>0){c.fillText('Evaporation',484,264);c.fillText('Condensation',820,417)}
    if(page===2)c.fillText('Rain',1120,318)
  }
  c.fillStyle=gold;c.font='48px Georgia'
  c.fillText((day?['What causes sunset?','Earth turns once in about 24 hours.','Half a turn later, is the dot in daylight?']:['Where does a puddle go?','Water vapor cools and forms droplets.','How does water get back to the lake?'])[page],768,637)
}
export function lessonBoard(page:number,topic?:Lesson){
  return texture(1536,704,c=>{
    c.fillStyle='#174844';c.fillRect(0,0,1536,704)
    const r=rng(12)
    for(let i=0;i<20000;i++){c.fillStyle='#eeeec009';c.fillRect(r()*1536,r()*704,2+r()*9,1+r()*4)}
    c.textAlign='center';c.fillStyle='#fff7d9';c.font='bold 82px Georgia'
    if(topic?.focus){
      const f=topic.focus
      c.font='bold 45px DM, sans-serif';c.fillStyle='#96e3d1'
      c.fillText(topic.subject||'',768,85,1400)
      c.font='bold 72px Georgia';c.fillStyle='#fff7d9';c.fillText(f.title,768,188,1390)
      c.fillStyle='#fbd17a';c.fillRect(320,222,896,5)
      c.font='bold 39px DM, sans-serif';c.fillText(['Think about it','Worked example','Explain it back'][page],768,303)
      const text=[f.question,f.example||topic.steps[1].line,f.idea||topic.steps[2].line][page]
      c.fillStyle='#fff7d9'
      let size=58,lines:string[]
      do{
        c.font=size+'px Georgia';lines=['']
        for(const word of text.split(/\s+/)){
          const i=lines.length-1,row=(lines[i]+' '+word).trim()
          if(lines[i]&&c.measureText(row).width>1320)lines.push(word)
          else lines[i]=row
        }
        if(lines.length*size<258)break
        size-=3
      }while(size>25)
      lines.forEach((line,i)=>c.fillText(line,768,501+(i-(lines.length-1)/2)*size*1.24,1370))
      return
    }
    const scienceTopic=topic&&topic.symbol!=='pie'
    c.fillText(scienceTopic?topic.title:['Comparing fractions','The same whole','Try another one'][page],768,132)
    c.strokeStyle='#fbd17a';c.lineWidth=5;c.beginPath();c.moveTo(364,167);c.quadraticCurveTo(640,153,1172,166);c.stroke()
    if(scienceTopic)return science(c,page,topic.symbol==='sun')
    for(let i=0;i<2;i++){
      const y=244+i*163,n=3+i+(page===2?2:0)
      c.fillStyle=i?'#92dfdb':'#ffba73';c.font='68px Georgia';c.fillText('1 / '+n,291,y+68)
      c.fillRect(438,y,854/n,97);c.lineWidth=5;c.strokeStyle='#fdf4d8'
      for(let j=0;j<n;j++)c.strokeRect(438+j*854/n,y,854/n,97)
    }
    c.fillStyle='#ffeba8';c.font='48px Georgia'
    c.fillText(['Which piece is bigger?','More equal pieces, smaller shares.','Which is larger? How do you know?'][page],768,628)
  })
}
function graphic(n:number){
  return texture(352,460,c=>{
    c.fillStyle=['#ffedc2','#244659','#ffb875','#f3debb'][n];c.fillRect(0,0,352,460)
    const fill=['#264d57','#fff0ce','#553c41','#365b60'][n]
    if(n===0){
      for(let i=0;i<6;i++){
        c.fillStyle=['#eba039','#76a090','#df694b','#f3c36d','#346471','#e3976b'][i]
        c.fillRect(44+132*(i%2),40+104*Math.floor(i/2),130,100)
        circle(c,109+132*(i%2),90+104*Math.floor(i/2),46,['#fff2d1','#df6c55','#355f66','#fff1cf','#8fc3bc','#f2c365'][i])
      }
    }else if(n===1){
      for(let i=0;i<55;i++)circle(c,random()*352,random()*360,2,'#f7e4a7')
      circle(c,174,190,93,'#e38164')
      c.strokeStyle='#f1ce7e';c.lineWidth=14;c.beginPath();c.ellipse(174,190,162,32,-.4,0,TAU);c.stroke()
      circle(c,61,74,21,'#f2be70')
    }else if(n===2){
      circle(c,176,167,122,'#ffe7a1')
      for(let j=0;j<3;j++){
        c.fillStyle=['#e48443','#b54d3e','#435764'][j];c.beginPath();c.moveTo(0,310-j*18);c.lineTo(90+j*72,113+j*45);c.lineTo(352,273+j*24);c.lineTo(352,349);c.lineTo(0,349);c.fill()
      }
    }else{
      for(let i=0;i<5;i++)circle(c,176,193,147-i*31,['#46786c','#f5d68b','#d26845','#294d59','#f9f5d3'][i])
    }
    c.textAlign='center';c.fillStyle=fill;c.font='bold 30px Arial'
    c.fillText(['FORM & COLOUR','EXPLORE','AIM HIGH','FOCUS'][n],176,411)
  })
}
function picture(o:T.Object3D,x:number,y:number,z:number,w:number,h:number,n:number){
  box(o,'#996442',x,y,z,w+.1,h+.1,.055)
  panel(o,n===4?landscape(720,380,true):graphic(n),x,y,z+.034,w,h)
}
function plant(o:T.Object3D,x:number,y:number,z:number,s:number){
  const g=group(o,x,y,z);g.scale.setScalar(s)
  cyl(g,'#c46340',0,.23,0,.32,.46)
  cyl(g,'#e58a58',0,.43,0,.36,.12)
  cyl(g,'#58382c',0,.496,0,.305,.012)
  for(let i=0;i<13;i++){
    const leaf=group(g,0,.48,0);leaf.rotation.y=i*2.4
    const w=.12+.055*random(),h=.28+random()*.24
    const branch=group(leaf);branch.rotation.x=.18+i*.093
    rod(branch,'#396945',[0,0,0],[0,h,0],.017)
    ball(branch,['#447d52','#679c54','#81a946','#276852'][i%4],0,h*1.55,0,w,h,.047)
  }
  shadow(g,0,0,1.1,1.1)
}
function shelf(parent:T.Object3D,x:number,z:number,w:number,h:number,levels:number){
  const g=group(parent,x,0,z)
  box(g,'#8a5034',0,h/2,-.22,w,h,.12)
  for(let i=-1;i<=1;i++)box(g,oak,i*w*.48,h/2,0,.075,h,.49)
  for(let l=0;l<=levels;l++){
    const y=.08+(h-.1)*l/levels
    box(g,lightOak,0,y,0,w,.075,.54)
    if(l===levels)break
    for(let s of [-1,1]){
      if((l===0&&s===1)||random()<.18){
        box(g,l%2?'#769a93':'#d6854e',s*w*.24,y+.19,.034,w*.38,.28,.4,.035)
        box(g,'#f9e6c4',s*w*.24,y+.21,.239,.24,.08,.009)
      }else{
        for(let b=0;b<8;b++){
          const height=.21+random()*.145,bx=s*w*.24+(b-3.5)*w*.052
          box(g,colors[Math.floor(random()*7)],bx,y+.04+height/2,.035,w*.049,height,.31)
          box(g,paper,bx,y+.12,.194,w*.034,.016,.008)
        }
      }
    }
  }
  shadow(g,0,.18,w*1.4,1)
}
function notice(o:T.Object3D,x:number,y:number,z:number,w:number,h:number){
  const g=group(o,x,y,z);box(g,oak,0,0,0,w+.14,h+.14,.08)
  box(g,'#cb8c54',0,0,.045,w,h,.02)
  for(let j=0;j<7;j++){
    const note=group(g,(j%4-1.5+(j>=4?.47:0))*w*.22,(j<4?.21:-.21)*h,.07+j*.002)
    note.rotation.z=(random()-.5)*.31
    box(note,[paper,'#8cc6c5','#ffd468','#e99377'][j%4],0,0,0,w*.17,h*.36,.008)
    cyl(note,'#a13b31',0,h*.13,.013,.021,.02).rotation.x=Math.PI/2
    for(let l=0;l<3;l++)box(note,'#956751',-.02,-l*h*.055,.012,w*(l===2?.07:.108),.011,.009)
  }
}
export function createRoom(scene:T.Scene){
  // Only the two far walls are shown when viewing the room from outside.
  const walls=group(scene),decor=group(scene),overhead=group(scene),plinth=group(scene)
  panel(scene,wood(),0,0,0,12,12).rotation.x=-Math.PI/2
  box(plinth,'#b67440',0,-.223,0,12.31,.435,12.31,.09)
  box(plinth,'#e8ae69',0,-.084,0,12.34,.142,12.34,.052)
  box(plinth,'#427868',0,-.479,0,12.08,.19,12.08,.079)
  batch(plinth)!.castShadow=false
  box(walls,'#f7e7ca',0,4.19,0,12,.15,12)
  function wall(g:T.Group,x:number,w:number){
    box(g,'#ffe8c3',x,2.08,-.07,w,4.16,.14)
    box(g,'#699690',x,.54,.012,w,1.08,.044)
    box(g,slate,x,.096,.055,w,.19,.09)
    box(g,slate,x,1.09,.05,w,.085,.12)
    box(g,trim,x,1.16,.061,w,.053,.14)
    box(g,trim,x,3.97,.027,w,.22,.16)
    for(let i=.17;i<w;i+=.44)box(g,'#588b87',x-w/2+i,.6,.039,.018,.91,.019)
  }
  const back=group(scene,0,0,-6);wall(back,0,12)
  const front=group(scene,0,0,6);front.rotation.y=Math.PI;wall(front,0,12)
  const right=group(scene,6,0,0);right.rotation.y=-Math.PI/2;wall(right,-1.45,9.1);wall(right,5.45,1.1)
  box(right,'#ffe8c3',4,3.48,0,1.8,1.34,.14)
  for(const x of [3.08,4.92])box(right,oak,x,1.43,.08,.14,2.86,.25)
  box(right,oak,4,2.84,.08,2,.13,.25)
  box(right,slate,4,3.2,.08,1.02,.35,.07)
  panel(right,texture(512,160,c=>{c.fillStyle=slate;c.fillRect(0,0,512,160);c.font='bold 89px Arial';c.fillStyle=paper;c.textAlign='center';c.fillText('101',256,111)}),4,3.2,.121,1,.31)
  // A small entry hall connects to a fully open doorway.
  box(walls,'#b08c6d',7.5,-.055,4,3.1,.11,3.1)
  for(let s of [-1,1])box(walls,'#edc996',7.5,2,4+s*1.4,3,4,.16)
  box(walls,'#ebd4b2',9.08,2,4,.16,4,3)
  box(walls,paper,7.5,3.19,4,3,.12,3)
  const hall=group(walls,6,0,0);hall.rotation.y=-Math.PI/2
  picture(hall,4,1.65,-2.93,1.83,1.24,4)
  const door=group(scene,6,0,4);door.rotation.y=-Math.PI/2
  box(door,oak,0,1.41,0,1.84,2.82,.09)
  box(door,'#84b4b3',0,1.93,.078,1.24,.92,.08)
  ball(door,'#ffd26f',.62,1.12,.128,.09)
  batch(door)
  const left=group(scene,-6,0,0);left.rotation.y=Math.PI/2
  box(left,'#66968e',0,.51,0,12,1.02,.08)
  box(left,slate,0,.08,.06,12,.16,.12)
  box(left,'#ffe8c3',0,3.88,0,12,.52,.18)
  box(left,trim,0,1,.14,12,.12,.41)
  const sky=panel(left,landscape(2048,600),0,2,-2.4,20,6,false)
  for(let i=-3;i<=3;i++){
    box(left,trim,i*2,2.33,.03,.135,2.69,.21)
    if(i<3)box(left,'#fef3dc',i*2+1,2.33,.015,.047,2.65,.115)
  }
  box(left,trim,0,2.91,.02,12,.07,.15)
  box(left,'#e1a865',0,3.62,.075,12,.17,.23)
  for(const x of [-5.87,-2,2,5.87]){
    for(let j=-2;j<=2;j++)box(left,j%2?'#c77345':'#e39156',x+j*.116,2.38,.2+(j%2)*.05,.164,2.5,.11,.042)
  }
  const windowPlants=group(scene)
  for(let j=0;j<4;j++)plant(windowPlants,-5.82,1.07,-4.7+j*3.1,.37)
  for(const z of [-4.7,-1.55,1.55,4.7]){
    box(walls,'#e8c598',0,4.04,z,12,.14,.19)
    for(const x of [-2.92,2.92]){
      box(overhead,'#525e58',x,3.845,z,2.04,.092,.42,.035)
      for(let s of [-1,1])rod(overhead,'#626666',[x+s*.79,3.84,z],[x+s*.79,4.1,z],.018)
      box(overhead,'#fffdeb',x,3.78,z,1.97,.05,.35)
    }
  }
  for(let i=-1;i<=1;i++)shelf(decor,i*2.07,-5.638,2.04,1.43,3)
  shelf(decor,4.9,-5.58,1.6,2.38,5)
  const rightDecor=group(scene,6,0,0);rightDecor.rotation.y=-Math.PI/2
  for(const z of [-2,-.2])shelf(rightDecor,z,.34,1.8,1.38,3)
  picture(right,-4.35,2.22,.045,1.35,1.75,1);notice(right,-1.13,2.52,.07,3.44,1.65);picture(right,1.68,2.16,.05,1.23,1.65,3)
  notice(back,-4.13,2.22,.08,2.78,1.72)
  picture(back,0,2.47,.068,2.61,1.49,4)
  for(const s of [-1,1])picture(back,s*2.12,2.44,.08,1.05,1.4,s<0?2:0)
  const clock=texture(256,256,c=>{
    c.fillStyle='#fff4db';c.fillRect(0,0,256,256)
    for(let i=0;i<12;i++)circle(c,128+104*Math.sin(i*Math.PI/6),128+104*Math.cos(i*Math.PI/6),5,slate)
    c.strokeStyle='#273d3c';c.lineWidth=9;c.beginPath();c.moveTo(65,90);c.lineTo(128,128);c.lineTo(188,53);c.stroke()
    circle(c,128,128,9,'#bf4b34')
  })
  cyl(back,'#975239',3.41,2.78,.123,.49,.09).rotation.x=Math.PI/2
  const dial=new T.Mesh(new T.CircleGeometry(.431,40),new T.MeshBasicMaterial({map:clock}));dial.position.set(3.41,2.78,.173);back.add(dial)
  // Pennants follow the same shallow sag as their string.
  for(let j=0;j<24;j++){
    const x=j*.48-5.52,y=3.51+.3*(x/5.52)**2
    const g=group(back,x,y,.23)
    const flag=cyl(g,colors[j%7],0,-.124,0,.16,.26,true);flag.rotation.z=Math.PI;flag.scale.z=.01
    box(g,'#674b3c',0,.01,0,.5,.014,.014).rotation.z=x*.02
  }
  plant(decor,-4.94,0,-5.14,1.34);plant(decor,5.2,0,5.43,1.13)
  plant(decor,4.44,2.4,-5.58,.68);plant(decor,2.64,1.46,-5.65,.63)
  plant(rightDecor,.22,1.41,.35,.53)
  const globe=group(decor,-2.57,1.46,-5.64)
  cyl(globe,oak,0,.034,0,.205,.065);cyl(globe,slate,0,.22,0,.035,.36)
  ball(globe,'#438db5',0,.405,0,.324)
  for(let j=0;j<6;j++)ball(globe,'#7caa57',Math.sin(j)*.22,.407+Math.sin(j*2)*.16,Math.cos(j)*.214,.135,.122,.122)
  box(front,oak,0,2.08,.104,5.48,2.58,.14)
  const board=panel(front,lessonBoard(0),0,2.08,.181,5.29,2.41,false)
  box(front,lightOak,0,.795,.194,5.57,.096,.34)
  box(front,'#d86540',1.74,.9,.24,.31,.112,.152,.025)
  for(let i=0;i<4;i++)box(front,[paper,'#ffa9a2','#8bdda3','#ffce62'][i],-1.89+i*.18,.87,.23,.14,.038,.038)
  picture(front,4.3,2.29,.05,1.33,1.69,0);picture(front,-4.3,2.29,.05,1.33,1.69,2)
  const desk=group(decor,-4.49,0,4.41)
  box(desk,oak,0,.505,0,1.77,.91,.82)
  box(desk,lightOak,0,1,0,1.9,.115,.95,.046)
  for(let j=0;j<3;j++)box(desk,colors[j],.42,1.09+j*.067,0,.53,.063,.41).rotation.y=.12*j
  plant(desk,-.58,1.06,0,.61)
  for(const layer of [walls,back,front,left,right])batch(layer)!.castShadow=false
  batch(overhead);batch(rightDecor);batch(windowPlants)
  batch(decor)
  const sun=new T.DirectionalLight(0xffebcd,2.16)
  sun.position.set(-8,10,4.5);sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.1,far:38})
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.017;sun.shadow.bias=-.00024
  const fill=new T.DirectionalLight(0xffecdc,.64);fill.position.set(4,5,5)
  scene.add(sun,fill,new T.HemisphereLight(0xfff7ed,0xffdfca,2.12))
  function setCutaway(on:boolean,angle=0){
    walls.visible=overhead.visible=!on
    plinth.visible=on
    back.visible=!on||Math.cos(angle)>.03
    front.visible=!on||Math.cos(angle)<-.03
    left.visible=windowPlants.visible=!on||Math.sin(angle)>.03
    right.visible=rightDecor.visible=!on||Math.sin(angle)<-.03
    door.visible=on&&right.visible
    if(on){sky.position.set(0,2.3,-.05);sky.scale.set(.60,.44,1)}
    else{sky.position.set(0,2,-2.4);sky.scale.set(1,1,1)}
  }
  return {
    setCutaway,
    setBoard(page:number,topic:Lesson){board.material.map!.dispose();board.material.map=lessonBoard(page,topic)}
  }
}
