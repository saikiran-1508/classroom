import type {Coach} from './coach'
import type {MediaControls} from './media'
import type {Practice} from './practice'
import {relevance,type Feedback} from './relevance'

type Recognition={
  continuous:boolean,lang:string,
  start(track?:MediaStreamTrack):void,abort():void,
  onresult:(event:{results:SpeechRecognitionResultList,resultIndex:number})=>void,
  onerror:(event:{error:string})=>void,onend:()=>void
}
type SpeechAPI={SpeechRecognition?:new()=>Recognition,webkitSpeechRecognition?:new()=>Recognition}
const browser=window as SpeechAPI
const Recognizer=browser.SpeechRecognition||browser.webkitSpeechRecognition
const el=(id:string)=>document.getElementById(id)!
const language=(navigator.language||'en-US').startsWith('en')?navigator.language:'en-US'

export class VoiceCoach {
  private api:Coach
  private media:MediaControls
  private notify:(text:string)=>void
  private practice?:Practice
  private mode:'browser'|'groq'='browser'
  private ownsMic=false
  private controller?:AbortController
  private timer=0
  private capture?:MediaRecorder
  private listener?:Recognition
  private heard=''
  private previous=''
  private started=false
  private display=el('coach-bar')
  private status=el('coach-status')
  private tip=el('coach-tip')
  get active(){return !!this.practice}
  constructor(media:MediaControls,api:Coach,notify:(text:string)=>void){
    this.api=api;this.media=media;this.notify=notify
    this.media.onMediaChange=()=>this.sync()
    el('stop-coach').onclick=()=>this.stop()
    window.addEventListener('pagehide',()=>this.stop())
  }
  options(){
    if(this.api.connected&&typeof MediaRecorder!=='undefined'){
      return '<p>Groq transcribes short microphone clips and checks how they connect to your lesson. You’ll get a suggestion about every 10 seconds while speaking.</p>'+
        '<p class="quote">Starting sends microphone audio, transcripts and lesson context to Groq. Your saved video stays here. Only start if everyone in earshot agrees.</p>'+
        '<button class="primary" data-act="voice-groq">Start Groq voice coach</button>'
    }
    if(Recognizer){
      return '<p>Your browser can transcribe English speech. The classroom checks for lesson keywords and suggests a way back when the connection is unclear.</p>'+
        '<p class="quote">Your browser may send microphone audio to its speech service. Only start if everyone in earshot agrees.</p>'+
        '<p class="muted">For feedback on meaning, connect Groq from home under Settings.</p>'+
        '<button class="primary" data-act="voice-browser">Start browser voice coach</button>'
    }
    return '<p>Speech recognition is unavailable here. Open the local classroom in Chrome or Edge and connect Groq in Settings, or use a typed explanation.</p>'
  }
  async start(practice:Practice,mode:'browser'|'groq'){
    if(this.active||this.media.mic.pending||document.hidden)return
    this.practice=practice;this.mode=mode
    this.ownsMic=!this.media.mic.active
    this.started=false;this.heard=this.previous=''
    this.display.hidden=false
    el('voice-coach').setAttribute('aria-pressed','true')
    el('voice-coach').querySelector('span')!.textContent='Stop coach'
    el('heard').textContent=''
    this.update('Starting coach','Allow microphone access to start.')
    await this.media.mic.enable()
    if(this.practice!==practice)return
    this.started=true
    this.sync()
  }
  private update(title:string,tip:string,kind='neutral'){
    this.status.textContent=title
    this.tip.textContent=tip
    this.display.dataset.state=kind
  }
  private suspend(){
    this.controller?.abort();this.controller=undefined
    clearInterval(this.timer)
    const rec=this.capture
    this.capture=undefined
    if(rec&&rec.state!=='inactive')rec.stop()
    const listener=this.listener
    this.listener=undefined
    listener?.abort()
    this.heard=this.previous=''
  }
  stop(message=''){
    if(!this.practice)return
    this.practice=undefined;this.started=false
    this.suspend()
    this.display.hidden=true
    el('heard').textContent=''
    el('voice-coach').setAttribute('aria-pressed','false')
    el('voice-coach').querySelector('span')!.textContent='Voice coach'
    if(this.ownsMic&&!this.media.recording&&(this.media.mic.active||this.media.mic.pending))this.media.mic.disable()
    if(message)this.notify(message)
  }
  private sync(){
    if(!this.practice||!this.started)return
    const mic=this.media.mic
    if(!mic.active){this.stop();return}
    if(mic.paused||mic.track?.muted||document.hidden||this.media.open||el('modal').hasAttribute('open')){
      this.suspend()
      this.update('Coach paused','Return to class to continue.')
      return
    }
    if(this.controller)return
    const signal=(this.controller=new AbortController()).signal
    const track=mic.track!
    try{
      if(this.mode==='groq')this.groq(track,signal)
      else this.browser(track,signal)
    }catch{this.stop('Voice coach could not start. Try a typed explanation under Teach.')}
  }
  private feedback(text:string,feedback:Feedback,source:string){
    if(!this.practice)return
    const {status,tip}=feedback
    const title=status==='drift'?'Possibly off topic':status==='related'?'On topic':'Make the link clear'
    const log=this.practice.coaching
    if(status==='drift')log.drifts++
    log.tip=tip
    this.update(title+' · '+source,tip,status)
    el('heard').textContent='“'+text+'”'
    this.previous=text.slice(-650)
    // Speech can affect the simulated class without being graded or added to prompts.
    if(status==='related')for(const learner of this.practice.learners)learner.focus(this.practice.elapsed,.45)
  }
  private browser(track:MediaStreamTrack,signal:AbortSignal){
    if(!Recognizer)throw Error('Recognition unavailable')
    const recognition=this.listener=new Recognizer()
    recognition.continuous=true;recognition.lang=language
    this.update('Listening · Keyword check','Speak a few sentences about your topic.')
    let restart=0
    recognition.onresult=e=>{
      if(signal.aborted||!this.practice)return
      restart=0
      for(let i=e.resultIndex;i<e.results.length;i++){
        const result=e.results[i]
        if(result.isFinal&&result[0]?.transcript)this.heard=(this.heard+' '+result[0].transcript).trim().slice(-1100)
      }
      if(!this.heard)return
      el('heard').textContent='“'+this.heard+'”'
      if(this.heard.split(/\s+/).length<8)return
      const result=relevance(this.heard,this.practice.topic)
      if(result.status==='unclear'&&this.heard.split(/\s+/).length<12)return
      this.feedback(this.heard,result,'Keyword check')
      this.heard=''
    }
    recognition.onerror=e=>{
      if(signal.aborted||e.error==='no-speech')return
      this.stop('Browser speech service unavailable. Check mic permission or use Teach → Explain in your own words.')
    }
    recognition.onend=()=>{
      if(signal.aborted)return
      if(++restart>3){this.stop('Speech recognition stopped. You can restart the coach.');return}
      this.timer=window.setTimeout(()=>{
        if(!signal.aborted)try{recognition.start(track)}catch{this.stop('Could not resume speech recognition.')}
      },500)
    }
    recognition.start(track)
  }
  private groq(track:MediaStreamTrack,signal:AbortSignal){
    const mimeType=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t))
    if(!mimeType)throw Error('No supported audio format')
    this.update('Listening · Groq','Explain the topic. Your first tip will appear after about 10 seconds.')
    const stream=new MediaStream([track])
    let busy=false
    const next=()=>{
      if(signal.aborted)return
      const rec=this.capture=new MediaRecorder(stream,{mimeType,audioBitsPerSecond:48000})
      const parts:Blob[]=[]
      let samples=0,voiced=0
      rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
      rec.onerror=()=>{if(!signal.aborted)this.stop('Audio capture stopped. Try restarting the coach.')}
      rec.onstop=async()=>{
        if(signal.aborted||!this.practice)return
        try{next()}catch{this.stop('Audio capture was interrupted.');return}
        if(busy||voiced<3||!parts.length)return
        busy=true
        try{
          const text=await this.api.transcribe(new Blob(parts,{type:mimeType}),signal)
          if(signal.aborted||!this.practice||!text)return
          el('heard').textContent='“'+text+'”'
          const lesson=this.practice.topic
          try{
            const result=await this.api.feedback(lesson,text,this.previous,signal)
            if(!signal.aborted)this.feedback(text,result,'Groq')
          }catch{
            if(!signal.aborted)this.feedback(text,relevance(text,lesson),'Keyword fallback')
          }
        }catch{if(!signal.aborted)this.stop('Groq could not transcribe speech. Check your connection and microphone.')}
        finally{busy=false}
      }
      rec.start()
      this.timer=window.setInterval(()=>{
        if(this.media.mic.signal.current.level!=='No signal')voiced++
        if(++samples>=50){
          clearInterval(this.timer)
          if(rec.state==='recording')rec.stop()
        }
      },200)
    }
    next()
  }
}
