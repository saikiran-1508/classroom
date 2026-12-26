import {Archive,type Clip} from './archive'
import {Film} from './film'
import type {Microphone} from './microphone'

export function canRecord(){
  return typeof MediaRecorder!=='undefined'&&typeof HTMLCanvasElement.prototype.captureStream==='function'
}
const formats=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/webm;codecs=vp8,opus','video/webm','video/mp4']

function createRecorder(stream:MediaStream){
  const mimeType=formats.find(f=>MediaRecorder.isTypeSupported(f))
  const options={videoBitsPerSecond:2400000,audioBitsPerSecond:96000}
  try{return new MediaRecorder(stream,{...options,mimeType})}
  catch{return new MediaRecorder(stream,options)}
}

// On a cold start some browsers drop the first seconds of motion while the
// encoders load. Prepare them once using blank frames and a silent track.
async function prepareEncoders(){
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=720
  const ctx=canvas.getContext('2d')!
  const stream=canvas.captureStream(12)
  let audio:AudioContext|undefined,rec:MediaRecorder|undefined
  let timer=0,timeout=0
  try{
    if(window.AudioContext){
      audio=new AudioContext()
      const dest=audio.createMediaStreamDestination()
      const source=audio.createConstantSource()
      source.offset.value=0;source.connect(dest);source.start()
      stream.addTrack(dest.stream.getAudioTracks()[0])
      void audio.resume().catch(()=>{})
    }
    const probe=rec=createRecorder(stream)
    await new Promise<void>(resolve=>{
      probe.onstart=probe.onerror=()=>resolve()
      timeout=window.setTimeout(resolve,9000)
      probe.start(100)
      let frames=0
      timer=window.setInterval(()=>{
        ctx.fillStyle=frames++%2?'#19342f':'#17342f'
        ctx.fillRect(0,0,canvas.width,canvas.height)
      },85)
    })
  }finally{
    clearInterval(timer);clearTimeout(timeout)
    if(rec&&rec.state!=='inactive')rec.stop()
    stream.getTracks().forEach(t=>t.stop())
    void audio?.close().catch(()=>{})
  }
}

export class Recorder {
  readonly archive=new Archive()
  private film?:Film
  private recorder?:MediaRecorder
  private started=0
  private accumulated=0
  private clip?:Clip
  private lastOverlay=0
  private mic:Microphone
  private view:HTMLCanvasElement
  private failure=''
  private preparation?:Promise<void>
  saving=false
  onNotice=(_message:string)=>{}
  onChange=()=>{}
  onReady=(_id:string,_temporary:boolean)=>{}
  constructor(view:HTMLCanvasElement,mic:Microphone){this.view=view;this.mic=mic}
  prepare(){return this.preparation??=prepareEncoders().catch(()=>{})}
  get recording(){return !!this.recorder}
  get paused(){return this.recorder?.state==='paused'}
  get seconds(){return (this.accumulated+(this.started?performance.now()-this.started:0))/1000}
  start(title:string){
    if(this.recording||this.saving)return
    let stream:MediaStream|undefined
    try{
      const film=new Film(this.view,title)
      stream=film.output.canvas.captureStream(24)
      const track=this.mic.recordingTrack()
      if(track)stream.addTrack(track)
      const rec=createRecorder(stream)
      const clip:Clip={id:Date.now()+'-'+Math.random().toString(36).slice(2),title,started:Date.now(),size:0,seconds:0,
        type:rec.mimeType.split(';')[0],withMic:false,complete:false}
      this.failure='';this.started=this.accumulated=0
      this.recorder=rec;this.clip=clip;this.film=film
      let writes=Promise.resolve(),seq=0,temporary=false
      const save=(part?:Blob)=>{
        const snapshot={...clip},index=seq++
        writes=writes.then(async()=>{
          const durable=await this.archive.append(snapshot,index,part)
          if(!durable&&!temporary)this.onNotice('Browser storage unavailable. Download this recording before closing the tab.')
          temporary=!durable
        })
      }
      rec.ondataavailable=e=>{
        if(!e.data.size)return
        clip.type=e.data.type.split(';')[0]||clip.type
        clip.size+=e.data.size;clip.seconds=this.seconds
        save(e.data)
      }
      rec.onerror=()=>{
        this.failure='The browser interrupted recording. Any playable portion was kept.'
        this.stop()
      }
      rec.onstop=async()=>{
        if(this.recording)this.detach()
        if(clip.size){
          clip.complete=!this.failure
          clip.seconds=this.seconds
          save()
        }
        await writes
        this.saving=false;this.onChange()
        if(clip.size)this.onReady(clip.id,temporary)
        if(this.failure||!clip.size)this.onNotice(this.failure||'The recording was too short to save.')
      }
      // Start on the first rendered classroom frame, never on the home screen.
      this.onChange()
    }catch{
      stream?.getTracks().forEach(t=>t.stop())
      this.mic.stop();this.onNotice('Could not start recording in this browser. Try Chrome or Edge.')
    }
  }
  private compose(){
    if(this.mic.audible&&this.clip)this.clip.withMic=true
    const signal=this.mic.audible?this.mic.signal:undefined
    this.film?.compose(this.seconds,signal?.current.level??'Mic off',signal?.history)
  }
  afterFrame(now:number){
    const rec=this.recorder
    if(!rec||this.mic.paused||this.paused||!this.film?.frame(now))return
    this.compose()
    if(rec.state==='inactive'&&!this.started){
      try{
        rec.start(1500)
        this.started=performance.now()
      }catch{
        this.detach();this.saving=false;this.onChange()
        this.onNotice('Recording could not start. Video capture may be unsupported.')
      }
    }
  }
  overlay(){
    const now=performance.now()
    if(this.recorder?.state==='recording'&&now-this.lastOverlay>=140){this.compose();this.lastOverlay=now}
  }
  private stopClock(){
    if(this.started)this.accumulated+=performance.now()-this.started
    this.started=0
  }
  suspend(paused:boolean){
    if(this.mic.paused===paused)return
    if(this.recorder?.state==='recording'&&paused){
      this.recorder.pause();this.stopClock()
    }else if(this.paused&&!paused){
      this.recorder!.resume();this.started=performance.now()
    }
    this.mic.suspend(paused)
  }
  private detach(){
    this.stopClock()
    this.saving=true
    this.recorder?.stream.getVideoTracks().forEach(t=>t.stop())
    this.recorder=undefined;this.film=undefined;this.clip=undefined
    this.mic.stop();this.onChange()
  }
  stop(){
    const rec=this.recorder
    if(!rec){this.mic.stop();return}
    const empty=rec.state==='inactive'&&this.started===0&&this.accumulated===0
    if(rec.state!=='inactive')rec.stop()
    this.detach()
    if(empty){this.saving=false;this.onChange();this.onNotice('No frames captured. Try recording for longer.')}
  }
}
