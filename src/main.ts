import './style.css'
import './home.css'
import './media.css'
import './interaction.css'
import './lesson.css'
import {MediaControls} from './media'
import {Coach,safe} from './coach'
import {Conversation} from './conversation'
import {LessonLibrary} from './library'
import {VoiceCoach} from './voice'
import {relevance} from './relevance'
import * as T from 'three'
import {createRoom} from './room'
import {makeStudent,attentive,type Student} from './students'
import {colliders,walk,spawn,seating} from './world'
import {Practice} from './practice'
import {Preview} from './preview'
import {mouseTurn,turnCamera,turnDirection} from './controls'
import {svg,icon} from './icons'

const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
const view=el<HTMLCanvasElement>('view'),modal=el<HTMLDialogElement>('modal')
const keys=new Set<string>(),touches=new Map<number,string>()
const taps=new Map<string,number>()
const controls=[...document.querySelectorAll<HTMLButtonElement>('[data-key]')]
document.querySelectorAll<HTMLElement>('[data-icon]').forEach(i=>i.innerHTML=svg(i.dataset.icon!))
const media=new MediaControls(view,release)
if(location.protocol!=='file:'){
  const studioLink=document.createElement('a')
  studioLink.href='/studio/'
  studioLink.title='Open agent workspace'
  studioLink.setAttribute('aria-label','Open agent workspace')
  studioLink.innerHTML=icon('group')+'<span>Agent studio</span>'
  document.querySelector('.nav-actions')!.prepend(studioLink)
}
const timeString=(t:number)=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':')
const camera=new T.PerspectiveCamera(63,1,.045,55)
const scene=new T.Scene()
const skyColor=new T.Color('#c5e9ec')
const preview=new Preview()
const studio=el('studio')
let home=true,sessionSize=0,autoMouse=false,ready=false
let renderer:T.WebGLRenderer
let room:ReturnType<typeof createRoom>
function changeBoard(page:number){room.setBoard(page,lesson.topic)}
let size=10,students:Student[]=[],obstacles=colliders([]),tags:HTMLButtonElement[]=[]
let pose=spawn(),lesson=new Practice()
let boardReturn:ReturnType<typeof spawn>|null=null
let bob=0,distance=0,sense=1,still=matchMedia('(prefers-reduced-motion:reduce)').matches
let drag:{id:number,x:number,y:number,moved:number}|null=null
let last=0,notification=0,focus=-1
let precision=1,shadowDirty=true,frames=0,total=0
const pointer=new T.Vector3()
const library=new LessonLibrary(selected=>{room.setBoard(0,selected);preview.updated=true},dismiss)
const coach=new Coach(show,selected=>library.add(selected))
const chat=new Conversation(coach)
const toast=(text:string,duration=4800)=>{
  const node=el('toast')
  node.innerHTML=icon('teach')+'<span></span>';node.querySelector('span')!.textContent=text;node.hidden=false
  clearTimeout(notification);notification=window.setTimeout(()=>node.hidden=true,duration)
}
const voice=new VoiceCoach(media,coach,toast)
function resize(){
  const w=view.clientWidth,h=view.clientHeight
  if(!w||!h)return
  preview.resize(w/h)
  camera.aspect=w/h
  camera.fov=Math.max(60,Math.min(112,Math.max(73-8*camera.aspect,2*Math.atan(.655/camera.aspect)*180/Math.PI)))
  camera.updateProjectionMatrix()
  const density=home?Math.max(window.devicePixelRatio,1.4):window.devicePixelRatio
  renderer.setPixelRatio(Math.min(density,home?2:1.45,Math.sqrt(2_100_000/(w*h)))*(home?1:precision))
  renderer.setSize(w,h,false)
}
function rebuild(){
  for(const s of students){
    // Dispose of merged character geometry. All students share the materials.
    s.root.traverse(m=>{if(m instanceof T.Mesh&&m.material.vertexColors)m.geometry.dispose()})
    s.root.removeFromParent()
  }
  const seats=seating(size)
  obstacles=colliders(seats)
  students=seats.map(s=>makeStudent(scene,s))
  el('count').textContent=size+' students'
  el('labels').replaceChildren()
  tags=students.map(({seat})=>{
    const b=document.createElement('button');b.className='tag';b.hidden=true
    b.onclick=()=>interact(seat.id)
    el('labels').append(b);return b
  })
  preview.updated=shadowDirty=true
}
function reset(selected=lesson.topic){
  voice.stop()
  chat.close()
  lesson=new Practice(selected);pose=spawn();distance=0;bob=0;last=0;shadowDirty=true;boardReturn=null
  el('room-name').textContent=selected.short
  media.setLesson(selected.title)
  updateLessonButtons()
  changeBoard(0);el('hint').style.opacity='1';el('toast').hidden=true
}
function selectSize(count:number){
  if(size!==count||students.length===0){size=count;rebuild()}
  for(const b of document.querySelectorAll<HTMLButtonElement>('[data-size]'))b.setAttribute('aria-pressed',String(Number(b.dataset.size)===size))
}
function savePreferences(){
  try{localStorage.setItem('classroom.preferences',JSON.stringify({autoMouse,still,sense}))}catch{/* Storage is optional for offline files. */}
}
function enter(resume:boolean,event:MouseEvent){
  if(!ready||!home)return
  release()
  if(resume&&sessionSize){selectSize(sessionSize);changeBoard(lesson.board)}
  else reset(library.selected)
  sessionSize=size
  home=false
  document.title='Classroom AI · '+lesson.topic.title
  el('lobby').hidden=true
  el('game').prepend(view)
  view.setAttribute('aria-label','First person classroom. Walk with WASD. Turn with Q and E or the mouse.')
  room.setCutaway(false);scene.background=skyColor
  el('hud').hidden=false
  preview.updated=shadowDirty=true
  last=frames=total=0
  resize()
  if(autoMouse&&event.detail>0&&(!(event instanceof PointerEvent)||event.pointerType==='mouse')&&matchMedia('(any-pointer:fine)').matches)requestLook()
}
function goHome(finish=false){
  voice.stop()
  chat.close()
  dismiss()
  if(document.pointerLockElement)document.exitPointerLock()
  home=true
  document.title='Classroom AI · Home'
  if(finish)sessionSize=0
  studio.append(view)
  view.setAttribute('aria-label','Classroom model. Drag or press Q and E to rotate.')
  el('hud').hidden=true;el('lobby').hidden=false;el('lobby').scrollTop=0
  library.choose(lesson.topic)
  el('resume').hidden=!sessionSize
  el('resume').textContent='Resume '+lesson.topic.short.toLowerCase()+' · '+sessionSize+' students · '+timeString(lesson.elapsed)
  el('start').querySelector('span')!.textContent=sessionSize?'Start new class':'Start class'
  media.stop(true)
  el('toast').hidden=true
  scene.background=null
  preview.reset();shadowDirty=true
  resize()
}
function init(){
  try{
    renderer=new T.WebGLRenderer({canvas:view,antialias:true,alpha:true,powerPreference:'high-performance'})
    renderer.shadowMap.enabled=true
    renderer.shadowMap.type=T.PCFShadowMap
    renderer.shadowMap.autoUpdate=false
    resize();window.addEventListener('resize',resize)
    new ResizeObserver(()=>{if(home)resize()}).observe(studio)
    room=createRoom(scene)
    library.choose(library.selected)
    try{
      const prefs=JSON.parse(localStorage.getItem('classroom.preferences')||'{}')
      if(typeof prefs.autoMouse==='boolean')autoMouse=prefs.autoMouse
      if(typeof prefs.still==='boolean')still=prefs.still
      if(typeof prefs.sense==='number')sense=T.MathUtils.clamp(prefs.sense,.4,2)
    }catch{/* Defaults also work when browser storage is unavailable. */}
    el('game').classList.toggle('reduced',still)
    selectSize(size)
    ready=true
    requestAnimationFrame(loop)
  }catch(error){
    console.error(error)
    el('loading').textContent='The 3D classroom could not start. Open this file in an up-to-date browser with WebGL 2 and graphics acceleration enabled.'
  }
}
const aliases:Record<string,string>={ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'}
const held=(code:string)=>keys.has(code)||Array.from(touches.values()).includes(code)||taps.has(code)
function release(){
  keys.clear();touches.clear();taps.clear();drag=null
  el('student-hover').hidden=true
  view.classList.remove('target')
  for(const b of controls)b.classList.remove('held')
}
function rotate(dx:number,dy:number){
  if(home){preview.turn(-dx*.008,dy*.003);return}
  if(Math.abs(dx)+Math.abs(dy)>0)boardReturn=null
  mouseTurn(pose,dx,dy,sense)
}
function lookAt(x:number,y:number,z:number){
  const dx=x-pose.x,dz=z-pose.z
  pose.yaw=Math.atan2(-dx,-dz)
  pose.pitch=Math.atan2(y-1.68,Math.hypot(dx,dz))
}
function requestLook(){
  if(home||modal.open)return
  chat.close()
  if(document.pointerLockElement){document.exitPointerLock();return}
  const fallback=()=>{if(!home&&!modal.open)toast('Drag to look around, or turn with Q and E.')}
  if(!view.requestPointerLock){fallback();return}
  try{view.requestPointerLock()?.catch(fallback)}catch{fallback()}
}
document.addEventListener('pointerlockchange',()=>{
  const locked=document.pointerLockElement===view
  hideHover()
  if(locked&&(home||modal.open||media.open||chat.open)){document.exitPointerLock();return}
  drag=null
  el('mouse-look').setAttribute('aria-pressed',String(locked))
  el('look-hint').textContent=locked?'Esc to release':'Drag or F to look'
  if(!home&&!modal.open&&distance>3)toast(locked?'Mouse look on. Press Esc for the cursor.':'Cursor released. Press F for mouse look.',2500)
})
function consumeTaps(dt:number){
  for(const [key,t] of taps)if(t<=dt)taps.delete(key);else taps.set(key,t-dt)
}
function movement(dt:number){
  const forward=+held('KeyW')-+held('KeyS'),right=+held('KeyD')-+held('KeyA')
  const turn=turnDirection(held('KeyQ'),held('KeyE'))
  const tilt=+held('KeyI')-+held('KeyK')
  if(turn||tilt||forward||right)boardReturn=null
  turnCamera(pose,turn*dt*1.79,tilt*dt*1.22)
  const len=walk(pose,forward,right,(held('ShiftLeft')||held('ShiftRight')?4.55:2.62)*dt,obstacles)
  distance+=len;bob+=((len>.0001&&!still?1:0)-bob)*Math.min(1,dt*14)
  camera.position.set(pose.x,1.68+.021*bob*Math.sin(distance*6.38),pose.z)
  camera.rotation.set(pose.pitch,pose.yaw,.005*bob*Math.cos(distance*3.19),'YXZ')
  camera.updateMatrixWorld()
  for(const b of controls)b.classList.toggle('held',held(b.dataset.key!))
  consumeTaps(dt)
  el('hint').style.opacity=distance>3?'0':'1'
}
function project(pos:T.Vector3){
  pointer.copy(pos).project(camera)
  return {x:(pointer.x+1)*view.clientWidth/2,y:(1-pointer.y)*view.clientHeight/2,inView:Math.abs(pointer.x)<1&&Math.abs(pointer.y)<1&&Math.abs(pointer.z)<1}
}
function updateClass(time:number,dt:number){
  let focused=0,present=0,closest=2.45,next=-1
  const t=lesson.elapsed
  const pinned:{x:number,y:number}[]=[]
  for(const [id,s] of students.entries()){
    const prev=s.activity,action=lesson.activity(s.seat,pose,size)
    s.update(time,dt,pose,action,still,t%150,lesson.learners[id].standing)
    if(prev!==action||s.rising||action==='Leaving'||action==='Returning')shadowDirty=true
    if(!boardReturn&&prev==='On phone'&&action==='Listening'&&lesson.nearbyUntil[id]>t)toast(s.seat.name+' puts the phone away.',2200)
    if(prev!=='Leaving'&&action==='Leaving')toast(s.seat.name+' is heading to the door.',2700)
    if(action!=='Outside')present++
    if(attentive(action))focused++
    const screen=project(s.anchor),tag=tags[id]
    const pin=action==='Hand raised'||action==='On phone'||action==='Standing'||action==='Talking'||chat.id===id
    const show=pin&&screen.inView&&screen.x>54&&screen.x<innerWidth-54&&screen.y>107&&screen.y<innerHeight-90&&pose.x<5.97&&
      !pinned.some(v=>Math.abs(v.x-screen.x)<109&&Math.abs(v.y-screen.y)<43)
    tag.hidden=!show
    if(show){
      pinned.push(screen)
      if(tag.dataset.kind!==action){
        tag.dataset.kind=action
        tag.classList.toggle('phone',action==='On phone')
        tag.innerHTML=icon(action==='Hand raised'?'hand':action==='On phone'?'phone':'teach')+s.seat.name
        tag.setAttribute('aria-label',s.seat.name+' · '+action)
      }
      tag.style.transform='translate('+Math.round(screen.x)+'px,'+Math.round(screen.y)+'px)'
    }
    const dx=s.anchor.x-pose.x,dz=s.anchor.z-pose.z,r=Math.hypot(dx,dz)
    if(r<closest&&(-dx*Math.sin(pose.yaw)-dz*Math.cos(pose.yaw))>.57*r&&action!=='Outside'){
      closest=r;next=id
    }
  }
  if(pose.z>2.4&&Math.abs(pose.x)<3.28&&Math.cos(pose.yaw)<-.59)next=-2
  if(boardReturn)next=-3
  if(focus!==next){
    focus=next
    el('prompt').hidden=next===-1
    if(next!==-1)el('prompt').innerHTML='<kbd>Space</kbd>'+(next===-3?'Return to class':next===-2?'Use board':'Talk to '+students[next].seat.name)
  }
  el('focus').textContent=focused+' / '+present
  lesson.observe(focused,present,dt)
  el('time').textContent=timeString(t)
  chat.sync()
}
let anim=0
function loop(ms:number){
  requestAnimationFrame(loop)
  if(modal.open||media.open||document.hidden){last=0;return}
  const raw=last?(ms-last)/1000:0,dt=Math.min(raw,.1)
  last=ms
  if(home){
    const turn=turnDirection(held('KeyQ'),held('KeyE'))
    if(turn)preview.turn(turn*dt*1.79)
    consumeTaps(dt)
    if(!preview.render(ms,dt,room,students,still))return
  }else{
    movement(dt)
    lesson.elapsed+=Math.min(raw,.5)
    anim+=dt
    updateClass(anim,dt)
  }
  if(shadowDirty){renderer.shadowMap.needsUpdate=true;shadowDirty=false}
  renderer.render(scene,home?preview.camera:camera)
  if(!home)media.afterFrame(ms)
  if(!el('loading').hidden)el('loading').hidden=true
  if(home)return
  if(raw>0&&raw<.6){frames++;total+=raw}
  if(frames>=45){
    if(total/frames>.038&&precision>.65){precision*=.8;resize()}
    frames=0;total=0
  }
}
function dismiss(){
  release();if(modal.open)modal.close()
  last=0
}
function show(title:string,body:string){
  chat.close()
  release()
  if(document.pointerLockElement)document.exitPointerLock()
  el('toast').hidden=true
  modal.innerHTML='<div class="sheet"><div class="title"><h2 id="title">'+safe(title)+'</h2><button aria-label="Close" data-act="close">'+icon('close')+'</button></div>'+body+'</div>'
  if(!modal.open)modal.showModal()
  media.dialog(title==='Practice paused')
  modal.scrollTop=0
}
const button=(key:string,label:string,cls='choice')=>'<button class="'+cls+'" data-act="'+key+'">'+label+'</button>'
function help(){
  const rows=[['W A S D','Walk in four directions'],['Q E','Turn left and right'],['I K','Look up and down'],['Shift','Walk faster'],['F','Capture or release the mouse'],['Space','Interact up close'],['T C','Teach or see your class'],['M','Toggle microphone'],['R','Start or stop recording'],['V','Voice coach'],['L','Complete lesson or view summary'],['X','Exam or results'],['Esc','Release mouse, close or pause']]
  show('How to play','<p>Click a student from anywhere, or press C to pick a name. Ask them to stand, type a question and press Enter. Drag to look or press F to capture the mouse. Esc frees it again.</p>'+
    rows.map(([key,description])=>'<div class="row"><span>'+description+'</span><kbd>'+key+'</kbd></div>').join('')+
    '<p>Q turns left and E turns right. Try walking toward Rahul, calling on Meera and turning to see the board. Press T to teach.</p>'+
    button('close',home?'Got it':'Back to class','primary'))
}
function options(){
  return '<label class="row">Mouse look on entry<input type="checkbox" id="auto-look" '+(autoMouse?'checked':'')+'></label>'+
   '<p class="muted">When you start with a mouse, moving it turns the camera. Esc frees the cursor. Q and E always work.</p>'+
   '<label class="row">Look sensitivity<input id="sense" type="range" min=".4" max="2" step=".1" value="'+sense+'"></label>'+
   '<label class="row">Reduced motion<input type="checkbox" id="still" '+(still?'checked':'')+'></label>'
}
function bindOptions(){
  el('auto-look').onchange=()=>{autoMouse=el<HTMLInputElement>('auto-look').checked;savePreferences()}
  el('sense').oninput=()=>{sense=el<HTMLInputElement>('sense').valueAsNumber;savePreferences()}
  el('still').onchange=()=>{
    still=el<HTMLInputElement>('still').checked
    el('game').classList.toggle('reduced',still)
    preview.updated=true;savePreferences()
  }
}
function pause(){
  show('Practice paused','<label class="row">Class size<select id="capacity"><option value="10">10 students</option><option value="20">20 students</option></select></label>'+
   '<p class="muted">Restarting or changing class size saves the current recording and starts a new lesson.</p>'+
   options()+'<div class="action-list">'+button('close',icon('play')+'Resume','primary')+button('home','Return to the starting view')+button('help','How to play')+button('report','Resume and review practice')+button('lobby',icon('home')+'Home screen')+button('reset','Restart lesson','quiet')+'</div>')
  const capacity=el<HTMLSelectElement>('capacity')
  capacity.value=String(size)
  capacity.onchange=()=>{media.stop();selectSize(Number(capacity.value));sessionSize=size;reset();dismiss()}
  bindOptions()
}
function roster(){
  show('Your class','<p>Select anyone to ask a question or have them stand. Focus reflects simulated behavior.</p><div class="grid">'+students.map(({seat,activity:a})=>
    button('student-'+seat.id,icon(a==='Hand raised'?'hand':a==='On phone'?'phone':a==='Taking notes'?'book':'eye')+'<div><strong>'+seat.name+'</strong><span>'+a+' · '+lesson.learners[seat.id].attention+'%</span><span>'+lesson.learners[seat.id].role+'</span></div>')).join('')+'</div>'+button('close','Back to class','primary'))
}
function teach(){
  const completed=lesson.completed
  const done=completed.every(Boolean)
  show(lesson.topic.title,'<p>'+safe(lesson.topic.goal)+' Choose a teaching move.</p>'+button('explain',icon('teach')+'Explain in your own words','primary')+'<div class="action-list">'+
    lesson.topic.steps.map(({title},i)=>button('move-'+i,icon(completed[i]?'check':i===1?'book':'teach')+safe(title),completed[i]?'choice done':'choice')).join('')+
    '</div><div class="action-list">'+button('board','Look at the board',done?'choice':'primary')+
    button('complete',icon('complete')+(lesson.markedComplete?'Lesson summary':'Complete lesson'),done?'primary':'choice')+
    button('questions',icon('exam')+examLabel())+
    button('report','Review this practice','quiet')+'</div>'+
    '<p class="muted">'+(coach.connected?'Groq student replies':'Local student replies')+' · Click a student to ask a question.</p>')
}
function explain(){
  show('Explain to the class','<p>'+safe(lesson.topic.goal)+'</p><form id="explain-form" class="editor">'+
    '<label for="explanation">Your explanation</label><textarea maxlength="650" rows="6" id="explanation" placeholder="Try using an example and explaining why it works." required></textarea>'+
    '<p class="muted">Students react to topic words, examples and reasoning cues. '+(coach.connected?'Groq will use this text when answering questions.':'Try Voice coach for spoken explanations.')+'</p>'+
    '<button class="primary">Share with class</button></form>')
  const text=el<HTMLTextAreaElement>('explanation')
  text.value=lesson.explanation;text.focus()
  el<HTMLFormElement>('explain-form').onsubmit=event=>{
    event.preventDefault()
    if(!text.value.trim())return
    const feedback=relevance(text.value.trim(),lesson.topic)
    const tip=lesson.explain(text.value.trim())
    dismiss();toast(feedback.status==='drift'?'Possibly off topic. '+feedback.tip:tip,6800)
  }
}
function toggleVoice(){
  if(voice.active){voice.stop();return}
  show('Voice coach','<p class="coach-topic">'+safe(lesson.topic.title)+'</p>'+voice.options()+
    '<p class="muted">Coaching is separate from recording. It pauses in menus and stops when you mute the mic or leave the lesson. Suggestions can be wrong and do not affect your exam score.</p>'+
    button('explain','Type an explanation instead','quiet'))
}
function interact(id:number){
  if(id===-3&&boardReturn){pose=boardReturn;boardReturn=null;return}
  if(id===-2){teach();return}
  if(id<0)return
  const s=students[id]
  if(['Outside','Leaving','Returning'].includes(s.activity)){
    dismiss();toast(s.seat.name+' is away from their seat. Try again when they return.');return
  }
  const fromList=modal.open
  dismiss()
  if(document.pointerLockElement)document.exitPointerLock()
  boardReturn=null
  const viewPoint=project(s.anchor)
  if(fromList||!viewPoint.inView)lookAt(s.anchor.x,1.32,s.anchor.z)
  chat.select(lesson,s,fromList?innerWidth/2:viewPoint.x)
}
function updateLessonButtons(){
  el('complete-lesson').querySelector('span')!.textContent=lesson.markedComplete?'Lesson summary':'Complete lesson'
  el('exam').querySelector('span')!.textContent=lesson.interview.finished?'Results':lesson.interview.answers.length?'Resume exam':'Exam'
}
function examLabel(){
  return lesson.interview.finished?'View exam results':lesson.interview.answers.length?'Continue exam':'Start exam'
}
function completeLesson(){
  voice.stop()
  lesson.markedComplete=true
  library.record(lesson.topic,true,lesson.interview.score)
  updateLessonButtons()
  report(true)
}
function askQuestion(){
  voice.stop()
  const quiz=lesson.interview
  if(quiz.finished){report();return}
  const q=quiz.current
  show('Teaching exam','<p class="exam-topic">'+safe(lesson.topic.title)+'</p>'+
    '<div class="row"><strong>'+q.student+' asks</strong><span>Question '+(quiz.answers.length+1)+' of '+quiz.questions.length+'</span></div>'+
    '<div aria-hidden="true" class="exam-progress">'+quiz.questions.map((_,i)=>'<span class="'+(i<quiz.answers.length?'done':i===quiz.answers.length?'current':'')+'"></span>').join('')+'</div>'+
    '<p class="quote">'+safe(q.prompt)+'</p><p>Choose the best reply for your student.</p><div class="action-list exam-options">'+
    q.replies.map((reply,i)=>button('answer-'+i,'<b>'+'ABC'[i]+'</b><span>'+safe(reply)+'</span>')).join('')+'</div>'+button('close','Return to class','quiet'))
}
function answerQuestion(index:number){
  const result=lesson.interview.answer(index)
  if(!result)return
  const {correct,q}=result
  updateLessonButtons()
  if(lesson.interview.finished)library.record(lesson.topic,lesson.markedComplete,lesson.interview.score)
  show(correct?'Good explanation':'Try a different explanation',
    (correct?'':'<p>Your reply was “'+safe(q.replies[index])+'”</p><p>A better reply</p>')+
    '<p class="quote">'+safe(q.replies[q.correct])+'</p><p>'+safe(q.reason)+'</p>'+
    button('questions',lesson.interview.finished?'See results':'Next question','primary'))
}
function report(completion=false){
  const progress=lesson.completed
  const advice=lesson.topic.advice
  const quiz=lesson.interview
  const result=quiz.finished?'<div class="result"><strong>'+quiz.score+'%</strong><div>Teaching exam<br><small>'+
    quiz.answers.filter((a,i)=>a===quiz.questions[i].correct).length+' of '+quiz.questions.length+' replies correct</small></div></div>':''
  const coaching=lesson.coaching
  const guided=progress.filter(Boolean).length
  show(completion?'Lesson completed':quiz.finished?'Exam results':'Practice review',
    '<div class="review-title">'+icon(quiz.finished?'trophy':'complete')+'<strong>'+safe(lesson.topic.title)+'</strong></div>'+result+
    (completion?button('questions',icon('exam')+examLabel(),'primary'):'')+
    '<div class="row"><strong>'+guided+' of 4 guided steps completed</strong><span>'+timeString(lesson.elapsed)+'</span></div>'+
    '<div class="step-progress" style="--completed:'+guided*25+'%"></div>'+
    lesson.topic.steps.map(({title},i)=>'<div class="row">'+safe(title)+'<strong>'+(progress[i]?'Done':'Try it')+'</strong></div>').join('')+
    '<p>'+lesson.learners.filter(p=>p.turns.length).length+' of '+size+' students questioned · '+lesson.learners.reduce((total,p)=>total+p.turns.length,0)+' replies</p>'+
    (lesson.averageFocus==null?'':'<p>Average simulated class focus · '+lesson.averageFocus+'%</p>')+
    (coaching.tip?'<p class="coach-note"><strong>Voice coach · '+coaching.drifts+' possible topic shift'+(coaching.drifts===1?'':'s')+'</strong><br>'+safe(coaching.tip)+'</p>':'')+
    '<p class="quote">'+safe(advice[progress.indexOf(false)]||quiz.questions.find((q,i)=>quiz.answers[i]!==undefined&&quiz.answers[i]!==q.correct)?.reason||'You covered all four steps. Try another topic or a different class size.')+'</p><p class="muted">Only your three exam replies count toward the exam score.</p>'+
    '<div class="action-list">'+(!completion?button(quiz.finished?'retry-quiz':'questions',icon('exam')+(quiz.finished?'Retake exam':examLabel()),'primary'):'')+
    (!lesson.markedComplete?button('complete',icon('complete')+'Complete lesson'):'')+
    button('finish',icon('home')+'Finish and return home')+button('close','Return to class','quiet')+button('reset','Restart lesson','quiet')+'</div>')
}
modal.onclick=event=>{
  const key=(event.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act
  if(event.target===modal){dismiss();return}
  if(!key)return
  if(key==='lobby'||key==='finish'){goHome(key==='finish');return}
  if(key==='retry-quiz'){lesson.interview.answers=[];updateLessonButtons();askQuestion();return}
  if(key==='complete'){completeLesson();return}
  if(key==='voice-groq'||key==='voice-browser'){dismiss();void voice.start(lesson,key==='voice-groq'?'groq':'browser');return}
  if(key==='questions'){askQuestion();return}
  if(key==='explain'){explain();return}
  if(key.startsWith('answer-')){answerQuestion(Number(key.slice(7)));return}
  if(key.startsWith('student-')){interact(Number(key.slice(8)));return}
  if(key==='help'){help();return}
  if(key==='report'){media.setPaused(false);report();return}
  dismiss()
  if(key==='reset'){media.stop();reset();return}
  if(key==='home'){pose=spawn();boardReturn=null;bob=0;distance=0;return}
  if(key==='board'){
    boardReturn??={...pose};bob=0
    pose.x=0;pose.z=5.86-Math.max(3.87,3.05/(Math.tan(camera.fov*Math.PI/360)*camera.aspect))
    lookAt(0,2.04,6)
  }
  if(key.startsWith('move-')){
    const n=Number(key.slice(5))
    const response=lesson.action(n)
    const invite=lesson.completed.every(Boolean)&&!lesson.interview.finished
    toast(response+(invite?' Select Complete lesson or start the exam.':''),invite?8200:6000)
    if(n===1||n===3)changeBoard(lesson.board)
  }
}
document.addEventListener('keydown',e=>{
  if(!ready||media.open||e.altKey||e.ctrlKey||e.metaKey)return
  if(chat.open&&e.code==='Escape'){e.preventDefault();chat.close();return}
  if(e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
  const code=aliases[e.code]||e.code
  if(!e.repeat&&media.shortcut(code)){e.preventDefault();return}
  if(modal.open)return
  if(home){
    if(code==='KeyQ'||code==='KeyE'){
      e.preventDefault()
      if(!e.repeat)taps.set(code,.1)
      keys.add(code)
    }else if(code==='KeyH'&&!e.repeat)help()
    else if(code==='Enter'&&!e.repeat&&document.activeElement===document.body)el('start').click()
    return
  }
  if((code==='Enter'||code==='Space')&&document.activeElement instanceof HTMLButtonElement&&document.activeElement.matches(':focus-visible'))return
  if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','KeyI','KeyK','ShiftLeft','ShiftRight'].includes(code)){
    e.preventDefault()
    if(!e.repeat&&!code.startsWith('Shift'))taps.set(code,.073)
    keys.add(code);return
  }
  if(e.repeat)return
  switch(code){
    case 'Space':e.preventDefault();interact(focus);break
    case 'KeyC':roster();break
    case 'KeyT':teach();break
    case 'KeyV':toggleVoice();break
    case 'KeyL':completeLesson();break
    case 'KeyX':askQuestion();break
    case 'KeyF':requestLook();break
    case 'KeyH':help();break
    case 'Escape':if(!document.pointerLockElement)pause();break
  }
})
document.addEventListener('keyup',e=>keys.delete(aliases[e.code]||e.code))
for(const b of controls){
  b.onpointerdown=e=>{
    e.preventDefault()
    if(e.button!==0)return
    b.setPointerCapture(e.pointerId);touches.set(e.pointerId,b.dataset.key!);taps.set(b.dataset.key!,.115)
  }
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{touches.delete(e.pointerId)}
  b.onclick=e=>{if(e.detail===0)taps.set(b.dataset.key!,.125)}
  b.oncontextmenu=e=>e.preventDefault()
}
const ray=new T.Raycaster(),aim=new T.Vector2()
function pick(x:number,y:number){
  aim.set(x/innerWidth*2-1,1-2*y/innerHeight)
  ray.setFromCamera(aim,camera)
  const hit=ray.intersectObjects(scene.children,true).find(h=>{
    for(let item:T.Object3D|null=h.object;item;item=item.parent)if(!item.visible)return false
    return !((h.object as T.Mesh).material as T.Material)?.transparent
  })
  if(!hit)return
  let item=hit.object
  while(item.parent&&item.parent!==scene)item=item.parent
  return {id:students.findIndex(s=>s.root===item),point:hit.point}
}
const hover=el('student-hover')
let lastHover=0
function hideHover(){hover.hidden=true;view.classList.remove('target')}
view.onpointerleave=hideHover
view.onpointerdown=e=>{
  if(modal.open||e.button!==0||drag)return
  hideHover()
  if(!document.pointerLockElement)view.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:0}
}
view.onpointermove=e=>{
  if(!home&&!drag&&e.pointerType==='mouse'&&!document.pointerLockElement&&performance.now()-lastHover>48){
    lastHover=performance.now()
    const id=pick(e.clientX,e.clientY)?.id??-1
    if(id<0){hideHover();return}
    hover.textContent='Ask '+students[id].seat.name
    hover.hidden=false;view.classList.add('target')
    hover.style.left=Math.min(e.clientX+15,innerWidth-hover.offsetWidth-10)+'px'
    hover.style.top=Math.max(e.clientY-36,10)+'px'
  }
  if(document.pointerLockElement||!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.moved+=Math.abs(dx)+Math.abs(dy)
  drag.x=e.clientX;drag.y=e.clientY
  rotate(dx*(e.pointerType==='touch'?1.56:1),dy*(e.pointerType==='touch'?1.56:1))
}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===view&&!modal.open&&!home)rotate(e.movementX,e.movementY)})
view.onpointerup=e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(home){drag=null;return}
  if(drag.moved<7){
    const hit=document.pointerLockElement?pick(innerWidth/2,innerHeight/2):pick(e.clientX,e.clientY)
    if(hit&&hit.id!==-1)interact(hit.id)
    else if(hit&&hit.point.z>5.7&&Math.abs(hit.point.x)<2.76&&hit.point.y>.73&&hit.point.y<3.45)teach()
    else if(chat.open)chat.close()
    else if(document.pointerLockElement&&focus!==-1)interact(focus)
  }
  drag=null
}
view.onlostpointercapture=view.onpointercancel=()=>{drag=null}
window.addEventListener('blur',release)
document.addEventListener('visibilitychange',()=>{last=0;release()})
el('pause').onclick=pause;el('help').onclick=help;el('roster').onclick=roster;el('teach').onclick=teach
el('prompt').onclick=()=>interact(focus)
el('mouse-look').onclick=requestLook
el('go-home').onclick=()=>goHome()
el('home-help').onclick=help
function settings(){show('Settings',options()+button('close','Done','primary'));bindOptions();coach.settings(settings)}
el('settings').onclick=settings
el('start').onclick=e=>media.enter(()=>enter(false,e))
el('resume').onclick=e=>media.enter(()=>enter(true,e))
el('orbit-left').onclick=()=>preview.turn(Math.PI/4)
el('orbit-right').onclick=()=>preview.turn(-Math.PI/4)
el('orbit-reset').onclick=()=>preview.reset()
el('browse-topics').onclick=()=>library.browse(show,()=>coach.topics())
el('complete-lesson').onclick=completeLesson
el('exam').onclick=askQuestion
el('voice-coach').onclick=toggleVoice
for(const button of document.querySelectorAll<HTMLButtonElement>('[data-size]'))button.onclick=()=>selectSize(Number(button.dataset.size))
requestAnimationFrame(init)
