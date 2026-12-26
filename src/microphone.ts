import {Signal} from './levels.ts'

export function micError(error:unknown){
  switch((error as Error)?.name){
    case 'NotAllowedError':case 'SecurityError':return 'Mic blocked. Allow microphone access in your browser, then try again.'
    case 'NotFoundError':case 'OverconstrainedError':return 'No microphone found. Connect one and try again.'
    case 'NotReadableError':return 'The microphone is busy. Close other apps using it and try again.'
    default:return 'Microphone unavailable. Try the local play link in a browser with microphone support.'
  }
}

// The recording keeps one audio track. Mic changes never replace a MediaRecorder track.
export class Microphone {
  readonly signal=new Signal()
  private context?:AudioContext
  private analyser?:AnalyserNode
  private source?:MediaStreamAudioSourceNode
  private out?:MediaStreamAudioDestinationNode
  private silence?:ConstantSourceNode
  private buffer=new Float32Array(2048)
  private stream?:MediaStream
  private token=0
  pending=false
  paused=false
  error=''
  onChange=()=>{}
  get active(){return this.stream?.getAudioTracks()[0]?.readyState==='live'}
  get track(){return this.stream?.getAudioTracks()[0]}
  get audible(){return this.active&&!this.paused&&!this.stream?.getAudioTracks()[0]?.muted&&this.context?.state==='running'}
  prepare(){
    if(!window.AudioContext)return
    const ctx=this.context??=new AudioContext()
    if(ctx.state!=='running')void ctx.resume().catch(()=>{})
    return ctx
  }
  recordingTrack(){
    const ctx=this.prepare()
    if(!ctx)return
    this.out=ctx.createMediaStreamDestination()
    // Without a connected input Chrome can omit muted time from the audio track.
    // Keep the audio clock running even after releasing the physical microphone.
    this.silence=ctx.createConstantSource()
    this.silence.offset.value=0
    this.silence.connect(this.out)
    this.silence.start()
    this.source?.connect(this.out)
    return this.out.stream.getAudioTracks()[0]
  }
  private attach(stream:MediaStream){
    const ctx=this.context!
    const track=stream.getAudioTracks()[0]
    if(!track||track.readyState==='ended')throw new DOMException('No microphone','NotFoundError')
    this.stream=stream
    track.enabled=!this.paused
    this.source=ctx.createMediaStreamSource(stream)
    this.analyser=ctx.createAnalyser()
    this.analyser.fftSize=this.buffer.length
    this.source.connect(this.analyser)
    if(this.out)this.source.connect(this.out)
    // Never monitor through the speakers. That would feed the microphone back into itself.
    track.onended=()=>{
      if(this.stream!==stream)return
      this.disable()
      this.error='Microphone disconnected. Reconnect it and enable the mic again.'
      this.onChange()
    }
    track.onmute=track.onunmute=()=>{this.signal.clear();this.onChange()}
  }
  async enable(){
    if(this.active||this.pending)return
    const id=++this.token
    this.pending=true;this.error='';this.onChange()
    let stream:MediaStream|undefined
    try{
      if(!this.prepare()||!navigator.mediaDevices?.getUserMedia)throw new Error('Unsupported')
      stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})
      if(id!==this.token){stream.getTracks().forEach(t=>t.stop());return}
      this.attach(stream)
    }catch(error){
      stream?.getTracks().forEach(t=>t.stop())
      if(id===this.token){this.disconnect();this.error=micError(error)}
    }finally{
      if(id===this.token){this.pending=false;this.onChange()}
    }
  }
  sample(){
    if(!this.analyser||!this.audible){this.signal.clear();return}
    this.analyser.getFloatTimeDomainData(this.buffer)
    this.signal.add(this.buffer,performance.now())
  }
  suspend(paused:boolean){
    this.paused=paused
    this.stream?.getAudioTracks().forEach(t=>t.enabled=!paused)
    if(paused)this.signal.clear()
    else if(this.context?.state==='suspended')void this.context.resume().catch(()=>{})
    this.onChange()
  }
  private disconnect(){
    this.source?.disconnect()
    this.analyser?.disconnect()
    this.source=this.analyser=undefined
    this.stream?.getTracks().forEach(t=>t.stop())
    this.stream=undefined
    this.signal.clear()
  }
  disable(){
    this.token++;this.pending=false;this.error=''
    this.disconnect()
    if(!this.out)this.closeContext()
    this.onChange()
  }
  private closeContext(){
    void this.context?.close().catch(()=>{})
    this.context=undefined
  }
  stop(){
    this.silence?.stop();this.silence?.disconnect();this.silence=undefined
    this.out?.stream.getTracks().forEach(t=>t.stop());this.out=undefined
    this.paused=false
    this.disable()
  }
}
