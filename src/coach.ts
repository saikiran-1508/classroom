import {localTopics,makeLesson} from './topics.ts'
import type {Lesson,Focus} from './lessons.ts'
import {icon} from './icons.ts'
import type {Feedback} from './relevance'

export const safe=(value:string)=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const field=(id:string)=>el<HTMLInputElement>(id)
type Payload={connected?:boolean,choices?:Focus[],reply?:string,error?:string}

export class Coach {
  connected=false
  available=false
  private current=0
  private subject=''
  private saved?:{subject:string,choices:Focus[],source:string}
  private show:(title:string,body:string)=>void
  private select:(lesson:Lesson)=>void
  constructor(show:(title:string,body:string)=>void,select:(lesson:Lesson)=>void){
    this.show=show;this.select=select
    el('custom-topic').onclick=()=>this.topics()
    if(location.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)){
      void this.request({action:'status'}).then(data=>{
        this.available=true;this.connected=!!data.connected;this.refresh()
      }).catch(()=>{})
    }
  }
  private async request(body:object,signal=AbortSignal.timeout(20000)):Promise<Payload>{
    const res=await fetch('/api/classroom',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
    const data=await res.json() as Payload
    if(!res.ok)throw new Error(data.error||'Service unavailable.')
    return data
  }
  async answer(context:object,signal:AbortSignal){
    const data=await this.request({...context,action:'answer'},AbortSignal.any([signal,AbortSignal.timeout(19000)]))
    if(!data.reply)throw new Error('Empty response')
    return data.reply
  }
  async feedback(lesson:Lesson,speech:string,previous:string,signal:AbortSignal){
    const data=await this.request({action:'coach',topic:lesson.title,goal:lesson.goal,idea:lesson.focus?.idea||lesson.steps[2].line,
      speech,previous},AbortSignal.any([signal,AbortSignal.timeout(19000)])) as Feedback
    if(!data.tip||!['related','drift','unclear'].includes(data.status))throw new Error('No feedback')
    return data
  }
  async transcribe(audio:Blob,signal:AbortSignal):Promise<string>{
    const res=await fetch('/api/coach-audio',{method:'POST',body:audio,signal:AbortSignal.any([signal,AbortSignal.timeout(18000)]),
      headers:{'Content-Type':audio.type.split(';')[0]}})
    if(!res.ok)throw new Error('Could not transcribe audio')
    return (await res.json()).text
  }
  private refresh(){
    const label=el('connect-groq')
    if(label)label.textContent=this.connected?'Groq connected · Manage':'Connect Groq'
    const info=el('topic-mode')
    if(info)info.textContent=this.connected?'Groq will suggest four subtopics. Only lesson text is sent.':'Local suggestions · Connect Groq for generated lessons and replies.'
  }
  settings(back:()=>void){
    const panel=el('modal').querySelector('.sheet')!
    const btn=document.createElement('button')
    btn.className='choice';btn.id='connect-groq';btn.onclick=()=>this.connection(back)
    panel.querySelector('.title')!.after(btn);this.refresh()
  }
  private connection(back:()=>void){
    const body=!this.available?'<p>Open the local development server to connect Groq. This copy runs offline.</p>':
      this.connected?'<p>Groq is connected to this local server. Typed lesson content, questions and recent replies are sent to Groq. Audio is sent only if you start the Groq voice coach. Videos stay local.</p><button class="choice" id="disconnect">Disconnect Groq</button>':
      '<p>Use a fresh Groq key. This local server keeps it in memory until you disconnect or restart the server.</p>'+
      '<form class="editor" id="groq-form"><label for="groq-key">Groq API key</label><input id="groq-key" type="password" autocomplete="off" placeholder="gsk_…" maxlength="180" required>'+
      '<p class="muted">Groq receives typed lesson content, student context and questions. Only the optional Groq voice coach sends audio. Videos stay local.</p><button class="primary">Connect Groq</button></form>'
    this.show('Groq connection',body+'<p role="status" id="connection-status" hidden></p><button id="connection-back" class="quiet">Back</button>')
    el('connection-back').onclick=back
    const status=el('connection-status')
    const update=async(button:HTMLButtonElement,key?:string)=>{
      button.disabled=true;status.hidden=false;status.textContent='Checking connection…'
      try{
        const data=await this.request(key?{action:'connect',key}:{action:'disconnect'})
        this.connected=!!data.connected
        if(status.isConnected&&el<HTMLDialogElement>('modal').open)back()
      }catch(error){status.textContent=error instanceof Error?error.message:'Could not connect.'}
      finally{button.disabled=false}
    }
    const form=el<HTMLFormElement>('groq-form')
    if(form)form.onsubmit=e=>{
      e.preventDefault()
      const key=field('groq-key').value.trim()
      field('groq-key').value=''
      if(key)void update(form.querySelector('button')!,key)
    }
    const disconnect=el<HTMLButtonElement>('disconnect')
    if(disconnect)disconnect.onclick=()=>update(disconnect)
  }
  topics(restore=false){
    this.show('Create a lesson',
      '<form id="topic-form" class="editor"><label for="subject">What would you like to teach?</label>'+
      '<input id="subject" value="'+safe(this.subject)+'" maxlength="72" placeholder="Try photosynthesis or Python" required autocomplete="off">'+
      '<button class="primary" id="suggest">'+icon('book')+'Suggest subtopics</button></form>'+
      '<p id="topic-mode" class="muted"></p><div id="suggestions" aria-live="polite"></div><button class="quiet" id="connect-groq"></button>')
    this.refresh()
    const input=field('subject'),results=el('suggestions'),button=el<HTMLButtonElement>('suggest')
    input.focus();input.select()
    el('connect-groq').onclick=()=>this.connection(()=>this.topics())
    input.oninput=()=>{this.subject=input.value;this.current++;results.replaceChildren();el('topic-mode').hidden=false;button.disabled=false}
    el<HTMLFormElement>('topic-form').onsubmit=async e=>{
      e.preventDefault()
      const subject=this.subject=input.value.trim()
      if(!subject){input.focus();return}
      const ticket=++this.current
      button.disabled=true
      const cached=restore&&this.saved?.subject===subject?this.saved:undefined
      restore=false
      let choices:Focus[]|undefined=cached?.choices,source=cached?.source||'Local suggestions'
      if(!cached&&this.connected){
        results.textContent='Finding subtopics…'
        try{choices=(await this.request({action:'topics',topic:subject})).choices;source='Groq suggestions · Review before teaching'}
        catch{source='Groq unavailable · Showing local suggestions'}
      }
      if(!results.isConnected||ticket!==this.current)return
      button.disabled=false
      choices??=localTopics(subject)
      this.saved={subject,choices,source}
      el('topic-mode').hidden=true
      results.innerHTML='<p class="muted">'+source+'</p><div id="subtopics"></div><button id="own-focus" class="quiet">Write your own subtopic</button>'
      for(const focus of choices){
        const option=document.createElement('button')
        option.className='choice subtopic'
        option.innerHTML='<span><strong>'+safe(focus.title)+'</strong><small>'+safe(focus.question)+'</small></span>'+icon('next')
        option.onclick=()=>this.review(subject,focus)
        el('subtopics').append(option)
      }
      el('own-focus').onclick=()=>this.review(subject,{title:'',idea:'',example:'',question:'',answer:''})
    }
    if(restore&&this.saved)el<HTMLFormElement>('topic-form').requestSubmit()
  }
  private review(subject:string,focus:Focus){
    this.show('Lesson outline','<p>'+safe(subject)+'</p>'+
      '<form class="editor" id="outline"><label for="subtopic">Subtopic</label><input id="subtopic" maxlength="72" required>'+
      '<label for="idea">Key idea</label><textarea id="idea" rows="3" maxlength="250" placeholder="What should the class remember?"></textarea>'+
      '<label for="example">Example</label><textarea id="example" rows="2" maxlength="250" placeholder="Choose a familiar example"></textarea>'+
      '<label for="question">Student question</label><textarea id="question" rows="2" maxlength="200" placeholder="What might a student ask?"></textarea>'+
      '<label for="answer">Suggested answer</label><textarea id="answer" rows="2" maxlength="250" placeholder="One or two sentences"></textarea>'+
      '<button class="primary">Use this lesson</button></form><button class="quiet" id="change-focus">Back to subtopics</button>')
    field('subtopic').value=focus.title
    for(const k of ['idea','example','question','answer'] as const)field(k).value=focus[k]
    el('change-focus').onclick=()=>this.topics(true)
    el<HTMLFormElement>('outline').onsubmit=e=>{
      e.preventDefault()
      const title=field('subtopic').value.trim()
      if(!title){field('subtopic').focus();return}
      this.select(makeLesson(subject,{title,idea:field('idea').value.trim(),example:field('example').value.trim(),
        question:field('question').value.trim()||'How would you explain '+title+'?',answer:field('answer').value.trim()}))
    }
  }
}
