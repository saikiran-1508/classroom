import {Microphone} from './microphone'
import {Recorder,canRecord} from './recorder'
import {clock,drawGraph} from './film'
import {icon,svg} from './icons'
import type {Clip} from './archive'

const get=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
const escapeText=(text:string)=>{const node=document.createElement('span');node.textContent=text;return node.innerHTML}
const meter='<div class="meter"><canvas width="320" height="52" aria-hidden="true"></canvas><div class="meter-label"><span></span><small></small></div></div>'
const sizeLabel=(bytes:number)=>bytes>1048576?(bytes/1048576).toFixed(1)+' MB':Math.ceil(bytes/1024)+' KB'
const stamp=(clip:Clip)=>new Date(clip.started).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
const micBtn='<button data-media="mic" aria-label="Mute microphone">'+icon('mic')+'<span>Mic</span></button>'
const stopBtn='<button data-media="stop" aria-label="Stop recording"><i class="record-light"></i><span>Stop</span></button>'

export class MediaControls {
  readonly mic=new Microphone()
  onMediaChange=()=>{}
  get recording(){return this.recorder.recording}
  private recorder:Recorder
  private panel=get<HTMLDialogElement>('media-panel')
  private modal=get<HTMLDialogElement>('modal')
  private arm=get<HTMLInputElement>('record-all')
  private test=false
  private waiting=false
  private url=''
  private generation=0
  private paused=false
  private noteTimer=0
  private onReady?:()=>void
  private activityTimer=0
  private lastError=''
  private returnHome=false
  private name=''
  private get inRoom(){return !get('hud').hidden}
  get open(){return this.panel.open}
  constructor(view:HTMLCanvasElement,release:()=>void){
    this.recorder=new Recorder(view,this.mic)
    this.mic.onChange=this.recorder.onChange=()=>this.sync()
    this.recorder.onNotice=text=>this.notice(text)
    this.recorder.onReady=(id,temporary)=>{
      if(this.returnHome&&!this.inRoom&&!this.open&&!this.modal.open)this.library(id)
      else if(temporary)this.notice('Open Recordings and download your video before closing this tab. Browser storage is unavailable.')
      else this.notice('Recording saved. Open Recordings on the home screen to replay it.')
    }
    this.panel.addEventListener('cancel',event=>{event.preventDefault();this.close()})
    this.panel.addEventListener('click',e=>{if(e.target===this.panel)this.close()})
    this.panel.addEventListener('toggle',()=>{if(this.panel.open)release()})
    this.arm.onchange=()=>this.updateStart()
    get('check-mic').onclick=()=>this.checkMic()
    get('recordings').onclick=()=>this.library()
    get('mic').onclick=()=>this.toggleMic()
    get('record').onclick=()=>this.toggleRecording()
    this.modal.addEventListener('click',e=>{
      const action=(e.target as Element).closest<HTMLElement>('[data-media]')?.dataset.media
      if(action==='mic')this.toggleMic()
      if(action==='stop')this.stop()
    })
    this.modal.addEventListener('close',()=>{if(!this.modal.open)this.setPaused(false)})
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&(this.test||this.waiting))this.close()
      this.setPaused(this.paused)
    })
    window.addEventListener('pagehide',()=>{this.stop();this.revoke()})
    window.addEventListener('beforeunload',e=>{
      if(this.recorder.recording||this.recorder.saving){
        e.preventDefault();e.returnValue=true
      }
    })
    this.updateStart()
  }
  private notice(text:string){
    const node=get('media-note')
    node.textContent=text;node.hidden=false
    clearTimeout(this.noteTimer)
    this.noteTimer=window.setTimeout(()=>node.hidden=true,5400)
  }
  private updateStart(){
    const hasResume=!get('resume').hidden
    get('start').querySelector('span')!.textContent=this.arm.checked?'Start & record':hasResume?'Start new class':'Start class'
    get('record-note').hidden=!this.arm.checked
  }
  private show(title:string,content:string){
    this.revoke()
    get('media-note').hidden=true
    if(document.pointerLockElement)document.exitPointerLock()
    this.panel.innerHTML='<div class="sheet"><div class="title"><h2 id="media-title">'+title+'</h2><button id="media-close" aria-label="Close">'+icon('close')+'</button></div>'+content+'</div>'
    get('media-close').onclick=()=>this.close()
    if(!this.open)this.panel.showModal()
    this.panel.scrollTop=0
  }
  private revoke(){
    this.generation++
    this.panel.querySelector('video')?.pause()
    if(this.url){URL.revokeObjectURL(this.url);this.url=''}
  }
  private close(){
    this.revoke()
    if(this.test||this.waiting)this.mic.stop()
    this.test=this.waiting=false;this.onReady=undefined
    this.panel.close();this.panel.replaceChildren()
  }
  private checkMic(){
    this.test=true
    this.show('Microphone check','<p>Say a sentence in your teaching voice. Aim for a steady green level.</p>'+
      '<div class="sound-test">'+meter+'</div><p id="test-tip" role="status"></p>'+
      '<p class="muted">This checks input volume, including background noise. Nothing is recorded during the check.</p>'+
      '<button class="choice" id="mic-retry" hidden>Try again</button><button class="primary" id="mic-done">Done</button>')
    get('mic-done').onclick=()=>this.close()
    get('mic-retry').onclick=()=>void this.mic.enable()
    void this.mic.enable()
  }
  private async prepare(run:()=>void){
    if(!canRecord()){
      this.show('Recording unavailable','<p>This browser cannot record the classroom. Try Chrome or Edge, or practise without recording.</p>')
      this.arm.checked=false;this.updateStart()
      return
    }
    if(this.recorder.saving){this.notice('Finishing your previous recording. Try again in a moment.');return}
    const ready=this.recorder.prepare()
    this.waiting=true;this.onReady=run
    this.show('Record session','<p id="permission-status" role="status">Allow microphone access in the browser to include your voice.</p>'+
      '<p class="muted">Only classroom video and the microphone are captured. Recordings stay in this browser until you delete them or clear its storage.</p>'+
      '<button id="record-retry" class="primary" hidden>Retry microphone</button>'+
      '<button id="silent-video" class="choice">Record without a microphone</button><button class="quiet" id="cancel-record">Cancel</button>')
    let preparing=false
    const proceed=async(withMic:boolean)=>{
      if(preparing||!this.waiting||this.onReady!==run)return
      preparing=true
      get('record-retry').hidden=get('silent-video').hidden=true
      get('permission-status').textContent='Preparing video. Start speaking when you see the red recording timer.'
      get('permission-status').setAttribute('aria-busy','true')
      await ready
      if(!this.waiting||this.onReady!==run)return
      if(withMic&&!this.mic.active){
        preparing=false
        get('permission-status').removeAttribute('aria-busy')
        get('permission-status').textContent=this.mic.error||'Microphone disconnected.'
        get('record-retry').hidden=get('silent-video').hidden=false
        return
      }
      this.waiting=false;this.onReady=undefined
      this.close()
      run()
    }
    const attempt=async()=>{
      get('record-retry').hidden=true
      get('permission-status').textContent='Allow microphone access in the browser to include your voice.'
      await this.mic.enable()
      if(preparing||!this.waiting||this.onReady!==run)return
      if(this.mic.active)void proceed(true)
      else{
        get('permission-status').textContent=this.mic.error
        get('record-retry').hidden=false
      }
    }
    get('record-retry').onclick=attempt
    get('cancel-record').onclick=()=>this.close()
    get('silent-video').onclick=()=>{this.mic.disable();void proceed(false)}
    await attempt()
  }
  enter(run:()=>void){
    get('media-note').hidden=true
    if(this.arm.checked)void this.prepare(()=>{
      run();this.recorder.start(this.name)
    })
    else run()
  }
  setLesson(name:string){this.name=name}
  private toggleMic(){
    if(this.mic.pending||this.mic.active)this.mic.disable()
    else if(!this.paused&&!document.hidden)void this.mic.enable()
  }
  private toggleRecording(){
    if(this.recorder.recording){this.stop();return}
    if(this.mic.pending||this.paused||document.hidden)return
    void this.prepare(()=>this.recorder.start(this.name))
  }
  shortcut(code:string){
    if(this.open||!this.inRoom)return false
    if(code==='KeyM'){this.toggleMic();return true}
    if(code==='KeyR'&&(!this.modal.open||this.recorder.recording)){this.toggleRecording();return true}
    return false
  }
  stop(home=false){
    this.returnHome=home
    this.recorder.stop()
    if(home){this.arm.checked=false;this.updateStart()}
  }
  setPaused(paused:boolean){
    this.paused=paused
    this.recorder.suspend(paused||document.hidden)
    // Stopping a clip while paused releases its audio context. Refresh controls
    // on resume even if there is no longer a track to re-enable.
    this.sync()
  }
  dialog(paused:boolean){
    this.setPaused(paused||this.paused)
  }
  afterFrame(ms:number){this.recorder.afterFrame(ms)}
  private sync(){
    const {mic,recorder}=this
    const active=mic.active,pending=mic.pending
    const recording=recorder.recording
    const visible=recording||active||pending
    if(this.modal.open){
      const sheet=this.modal.querySelector('.sheet')!
      let strip=sheet.querySelector<HTMLElement>('.audio-controls')
      if(!strip&&visible){
        strip=document.createElement('div');strip.className='audio-controls'
        strip.innerHTML=micBtn+meter+stopBtn
        sheet.querySelector('.title')!.after(strip)
      }
      if(strip){
        strip.hidden=!visible
        strip.querySelector<HTMLElement>('.meter')!.hidden=!active
        strip.querySelector<HTMLElement>('[data-media=stop]')!.hidden=!recording
      }
    }
    const micLabel=pending?'Cancel mic request':active?'Mute microphone':'Turn on microphone'
    for(const b of document.querySelectorAll<HTMLElement>('#mic,[data-media=mic]')){
      b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',micLabel)
      b.toggleAttribute('disabled',this.paused&&!active&&!pending)
      b.title=micLabel+' (M)'
      b.querySelector('i')!.innerHTML=svg(active?'mic':'micOff')
      b.querySelector('span')!.textContent=active?'':pending?'Waiting…':'Mic off'
    }
    get('mic-meter').hidden=!active
    for(const b of document.querySelectorAll<HTMLButtonElement>('#record,[data-media=stop]')){
      b.setAttribute('aria-pressed',String(recording))
      b.disabled=recorder.saving||pending&&!recording
      b.title=recording?'Stop recording (R)':'Record class and microphone (R)'
      b.setAttribute('aria-label',recording?'Stop recording':'Record session')
      b.querySelector('span')!.textContent=recording?'REC':recorder.saving?'Saving…':'Record'
    }
    if(mic.error&&!this.test&&!this.waiting&&this.lastError!==mic.error)this.notice(mic.error)
    this.lastError=mic.error
    if(!visible&&this.activityTimer){clearInterval(this.activityTimer);this.activityTimer=0}
    if(visible&&!this.activityTimer)this.activityTimer=window.setInterval(()=>this.tick(),60)
    this.tick()
    this.onMediaChange()
  }
  private tick(){
    const {mic,recorder}=this
    mic.sample()
    const {current,history}=mic.signal
    const label=mic.paused?'Paused':mic.pending?'Waiting…':mic.error?'Mic unavailable':current.level
    for(const meter of document.querySelectorAll<HTMLElement>('.meter:not([hidden])')){
      drawGraph(meter.querySelector('canvas')!.getContext('2d')!,history,!meter.closest('.sheet'))
      meter.dataset.level=label
      const status=meter.querySelector('span')!,value=meter.querySelector('small')!
      const db=mic.audible&&current.level!=='No signal'?Math.round(current.db)+' dBFS':''
      if(status.textContent!==label)status.textContent=label
      if(value.textContent!==db)value.textContent=db
    }
    if(this.test&&this.open){
      const hints={'No signal':'No signal yet. Speak or check whether your microphone is muted.',
        'Too quiet':'Your input is quiet. Move closer or turn up the input level.',
        'Good level':'Good input level. Keep this distance from the microphone.',
        'Too loud':'Your input may distort. Move back or turn down the input level.'}
      const tip=mic.error||(mic.pending?'Allow microphone access to check your level.':hints[current.level])
      if(get('test-tip').textContent!==tip)get('test-tip').textContent=tip
      get('mic-retry').hidden=!mic.error
    }
    if(recorder.recording){
      const label=(recorder.paused?'Paused ':'REC ')+clock(recorder.seconds)
      for(const text of document.querySelectorAll<HTMLElement>('#record span,[data-media=stop] span'))if(text.textContent!==label)text.textContent=label
      if(this.modal.open)recorder.overlay()
    }
  }
  private async library(playId?:string){
    this.show('Recordings','<p>Opening local recordings…</p>')
    const generation=this.generation
    const clips=await this.recorder.archive.list()
    if(generation!==this.generation)return
    const selected=clips.find(clip=>clip.id===playId)
    if(selected){void this.replay(selected);return}
    if(!clips.length){
      this.show('Recordings','<p>No recordings yet. Switch on <strong>Record session</strong> before class to capture the lesson from the beginning, or press R in class.</p>')
      return
    }
    this.show('Recordings','<p>Stored in this browser. Download a copy to keep it outside the app.</p><div class="action-list">'+clips.map((clip,i)=>
      '<button class="choice clip" data-clip="'+i+'">'+icon('play')+'<span>'+escapeText(clip.title)+'<small>'+stamp(clip)+' · '+clock(clip.seconds)+' · '+sizeLabel(clip.size)+'</small><small>'+(clip.withMic?'With mic':'Video only')+(clip.temporary?' · Download before closing':'')+(clip.complete?'':' · Interrupted')+'</small></span></button>').join('')+'</div>')
    for(const b of this.panel.querySelectorAll<HTMLButtonElement>('[data-clip]'))b.onclick=()=>this.replay(clips[Number(b.dataset.clip)])
  }
  private async replay(clip:Clip){
    this.show('Session replay','<p>Opening video…</p>')
    const generation=this.generation
    try{
      const video=await this.recorder.archive.video(clip)
      if(generation!==this.generation)return
      this.show('Session replay','<video controls playsinline preload="metadata" aria-label="Recorded classroom"></video>'+
        '<div><strong>'+escapeText(clip.title)+'</strong><p class="muted">'+stamp(clip)+' · '+clock(clip.seconds)+' · '+sizeLabel(clip.size)+' · '+(clip.withMic?'With mic':'Video only')+'</p></div>'+
        (clip.temporary?'<p class="quote">Storage unavailable. Download before closing this tab.</p>':'')+
        '<a class="primary download" id="download">'+icon('download')+'Download video</a><div class="row"><button id="all-clips" class="quiet">All recordings</button><button class="quiet" id="delete-clip">'+icon('trash')+'Delete</button></div>')
      this.url=URL.createObjectURL(video)
      this.panel.querySelector('video')!.src=this.url
      const download=get<HTMLAnchorElement>('download')
      download.href=this.url
      download.download='Classroom-'+new Date(clip.started).toISOString().replace(/[:.]/g,'-')+(clip.type.includes('mp4')?'.mp4':'.webm')
      get('all-clips').onclick=()=>this.library()
      get('delete-clip').onclick=()=>{
        this.show('Delete this recording?','<p>This will remove the local video for '+escapeText(clip.title)+' from this browser.</p><button class="primary" id="keep">Keep recording</button><button class="quiet" id="confirm-delete">Delete recording</button>')
        get('keep').onclick=()=>this.replay(clip)
        get('confirm-delete').onclick=async()=>{
          try{await this.recorder.archive.remove(clip.id);await this.library()}
          catch{this.show('Could not delete','<p>Browser storage is unavailable. Try again later.</p>')}
        }
      }
    }catch{
      if(generation===this.generation)this.show('Recording unavailable','<p>The video could not be read from this browser.</p>')
    }
  }
}
