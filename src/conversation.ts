import type {Practice} from './practice'
import type {Student} from './students'
import type {Coach} from './coach'
import {localReply} from './learners'
import {svg} from './icons'

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const absent=(state:string)=>['Leaving','Outside','Returning'].includes(state)
export class Conversation{
  private panel=el('conversation')
  private field=el<HTMLTextAreaElement>('ask')
  private stand=el<HTMLButtonElement>('stand')
  private dialogue=el('dialogue')
  private request?:AbortController
  private coach:Coach
  private lesson!:Practice
  private student?:Student
  get id(){return this.student?.seat.id??-1}
  get open(){return !this.panel.hidden}
  constructor(coach:Coach){
    this.coach=coach
    el('close-chat').onclick=()=>this.close()
    this.stand.onclick=()=>{
      if(!this.student||absent(this.student.activity))return
      const up=!this.lesson.learners[this.id].standing
      this.lesson.stand(this.id,up)
      this.sync()
    }
    this.field.onkeydown=e=>{
      if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
        e.preventDefault();void this.ask(this.field.value)
      }
    }
    el('question-form').onsubmit=e=>{e.preventDefault();void this.ask(this.field.value)}
    el('ask-lesson').onclick=()=>void this.ask(this.lesson.topic.focus?.question||'What did you learn about '+this.lesson.topic.title+'?')
    el('ask-example').onclick=()=>void this.ask('Can you give an example of '+(this.lesson.topic.focus?.title||this.lesson.topic.title)+'?')
  }
  close(){
    this.request?.abort()
    this.request=undefined;this.student=undefined
    this.panel.hidden=true
    this.field.blur()
    el('hud').classList.remove('with-chat')
  }
  select(lesson:Practice,student:Student,x:number){
    this.close()
    this.lesson=lesson;this.student=student
    const p=lesson.learners[this.id]
    this.panel.hidden=false
    this.panel.dataset.dock=x<innerWidth/2?'right':'left'
    el('hud').classList.add('with-chat')
    el('student-name').textContent=p.name
    this.panel.querySelector('.student-initial')!.textContent=p.name[0]
    el('student-role').textContent=p.role
    this.field.value='';this.field.placeholder='Ask '+p.name+' a question…'
    this.dialogue.replaceChildren()
    const hint=document.createElement('p')
    hint.className='observation'
    hint.textContent=p.style+'.'
    this.dialogue.append(hint)
    if(!p.turns.length&&student.activity==='Hand raised')this.bubble(this.id===0?lesson.topic.question:'Could you give another example?')
    for(const turn of p.turns){this.bubble(turn.teacher,true);this.bubble(turn.student)}
    this.source()
    this.sync()
  }
  private source(){
    const last=this.lesson.learners[this.id].turns.at(-1)
    el('answer-source').textContent=last?.source||(this.coach.connected?'Groq · Sends lesson text and questions':'Local practice · Scripted replies')
  }
  private bubble(text:string,teacher=false){
    const node=document.createElement('p')
    node.className=teacher?'teacher-line':'student-line'
    node.textContent=text
    this.dialogue.append(node)
    this.dialogue.scrollTop=this.dialogue.scrollHeight
    return node
  }
  sync(){
    if(!this.student)return
    const state=this.student.activity,p=this.lesson.learners[this.id]
    const away=absent(state)
    const label=state+' · '+p.attention+'% focus'
    if(el('student-state').textContent!==label){
      el('student-state').textContent=label
      el('attention-fill').style.width=p.attention+'%'
      el('attention-fill').style.background=p.attention>55?'#16835f':'#d58928'
    }
    const disabled=away||!!this.request
    if(this.field.disabled!==away)this.field.disabled=away
    if(el<HTMLButtonElement>('send-question').disabled!==disabled){
      for(const control of this.panel.querySelectorAll<HTMLButtonElement>('.quick-ask button,form button'))control.disabled=disabled
    }
    if(this.stand.disabled!==away)this.stand.disabled=away
    if(away&&this.request){this.close();return}
    if(this.stand.getAttribute('aria-pressed')!==String(p.standing)){
      this.stand.setAttribute('aria-pressed',String(p.standing))
      this.stand.querySelector('i')!.innerHTML=svg(p.standing?'down':'hand')
      this.stand.querySelector('span')!.textContent=p.standing?'Sit down':'Stand up'
    }
  }
  private async ask(input:string){
    const teacher=input.trim()
    if(!teacher||!this.student||this.request||absent(this.student.activity))return
    const student=this.student,lesson=this.lesson,p=lesson.learners[this.id],topic=lesson.topic
    const state=student.activity
    const request=this.request=new AbortController()
    this.field.value=''
    this.bubble(teacher,true)
    const node=this.bubble(p.name+' is thinking…')
    node.classList.add('pending')
    this.sync()
    p.focus(lesson.elapsed)
    let reply='',source='Local practice · Scripted reply'
    if(this.coach.connected){
      try{
        reply=await this.coach.answer({topic:topic.title,idea:topic.focus?.idea||topic.steps[2].line,
          example:topic.focus?.example||topic.steps[1].line,explanation:lesson.explanation,name:p.name,
          personality:p.role+'. '+p.style,state:state+', focus '+p.attention+'%',history:p.turns.slice(-4),question:teacher},request.signal)
        source='Groq · AI student response'
      }catch{source='Groq unavailable · Local reply'}
    }else await new Promise(resolve=>setTimeout(resolve,440+this.id%5*112))
    if(request.signal.aborted||this.request!==request)return
    if(!reply)reply=localReply(p,topic,teacher,state,lesson.explanation)
    this.request=undefined
    p.turns.push({teacher,student:reply,source})
    node.textContent=reply;node.classList.remove('pending')
    this.dialogue.scrollTop=this.dialogue.scrollHeight
    lesson.speak(this.id)
    this.source();this.sync()
  }
}
