import test from 'node:test'
import assert from 'node:assert/strict'
import {Signal,readLevel} from '../src/levels.ts'
import {Microphone,micError} from '../src/microphone.ts'
import {Archive} from '../src/archive.ts'
import {clock} from '../src/film.ts'

test('meter reports silence, low input, usable level and overload',()=>{
  const sample=value=>readLevel(new Float32Array([value,-value]))
  assert.equal(sample(0).level,'No signal')
  assert.equal(sample(.005).level,'Too quiet')
  assert.equal(sample(.1).level,'Good level')
  assert.equal(Math.round(sample(.1).db),-20)
  assert.equal(sample(.6).level,'Too loud')
  const transient=new Float32Array(2048)
  transient[42]=-.999
  assert.equal(readLevel(transient).level,'Too loud')
})

test('meter holds short peaks, recovers from clipping and clears on mute',()=>{
  const signal=new Signal()
  const sample=(value,ms)=>signal.add(new Float32Array([value]),ms)
  sample(.1,0)
  sample(0,200)
  assert.equal(signal.current.level,'Good level')
  assert.equal(signal.history.at(-1).level,'No signal')
  sample(0,500)
  assert.equal(signal.current.level,'No signal')
  sample(1,550)
  sample(.1,1000)
  assert.equal(signal.current.level,'Too loud')
  sample(.1,1500)
  assert.equal(signal.current.level,'Good level')
  signal.clear()
  assert.ok(signal.history.every(value=>value.level==='No signal'))
  assert.equal(signal.current.level,'No signal')
})

test('microphone errors distinguish permission, device and hardware issues',()=>{
  assert.match(micError({name:'NotAllowedError'}),/blocked/)
  assert.match(micError({name:'NotFoundError'}),/No microphone/)
  assert.match(micError({name:'NotReadableError'}),/busy/)
  assert.match(micError(null),/unavailable/)
})

test('cancelling a pending permission request releases late microphone tracks',async t=>{
  const mic=new Microphone()
  let resolve,stopped=false
  const pending=new Promise(r=>resolve=r)
  const orig=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:()=>pending}}})
  t.after(()=>{
    if(orig)Object.defineProperty(globalThis,'navigator',orig)
    else delete globalThis.navigator
  })
  mic.prepare=()=>({})
  const permission=mic.enable()
  assert.ok(mic.pending)
  mic.stop()
  resolve({getTracks:()=>[{stop(){stopped=true}}]})
  await permission
  assert.ok(stopped)
  assert.ok(!mic.pending&&!mic.active)
})

test('without IndexedDB, recordings remain downloadable in order for this tab',async()=>{
  const archive=new Archive()
  const clip={id:'1',title:'Day and night',type:'video/webm',started:10,seconds:2,size:3,complete:false,withMic:true}
  assert.equal(await archive.append(clip,0,new Blob(['one'])),false)
  await archive.append({...clip,size:6},1,new Blob(['two']))
  await archive.append({...clip,size:6,complete:true},2)
  const [saved]=await archive.list()
  assert.ok(saved.complete&&saved.temporary)
  const video=await archive.video(saved)
  assert.equal(video.type,clip.type)
  assert.equal(await video.text(),'onetwo')
  await assert.rejects(archive.video({...saved,size:99}))
  await archive.remove(clip.id)
  assert.deepEqual(await archive.list(),[])
})

test('recording clock handles long sessions',()=>{
  assert.equal(clock(0.3),'00:00')
  assert.equal(clock(63.9),'01:03')
  assert.equal(clock(3620),'60:20')
})
