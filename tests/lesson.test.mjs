import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {Practice} from '../src/practice.ts'
import {topicLibrary} from '../src/topics.ts'
import {relevance} from '../src/relevance.ts'
import {classroom,generate} from '../server/classroom.mjs'
import {workspace} from '../server/workspace.mjs'

test('each catalog entry has a stable ID, teaching moves and three scorable questions',()=>{
  const items=topicLibrary()
  assert.equal(items.length,43)
  assert.equal(new Set(items.map(e=>e.id)).size,items.length)
  assert.equal(new Set(items.map(e=>e.label)).size,items.length)
  for(const {lesson} of items){
    const p=new Practice(lesson)
    for(let n=0;n<4;n++)assert.ok(p.action(n))
    assert.ok(p.completed.every(Boolean))
    const quiz=p.interview
    assert.equal(quiz.questions.length,3)
    for(const q of quiz.questions){
      assert.equal(new Set(q.replies).size,3)
      assert.ok(quiz.answer(q.correct).correct)
    }
    assert.equal(quiz.score,100)
  }
})

test('average class focus reflects time and stays separate from the exam score',()=>{
  const p=new Practice()
  p.observe(10,10,1);p.observe(5,10,3);p.observe(0,0,10)
  assert.equal(p.averageFocus,63)
  assert.equal(p.interview.score,null)
})

test('keyword coaching accepts on-topic sentences and allows time for analogies',()=>{
  const {topic}=new Practice()
  assert.equal(relevance('Imagine cutting two pizzas into equal pieces, one in quarters and one in thirds.',topic).status,'related')
  assert.equal(relevance('Good morning everyone.',topic).status,'unclear')
  assert.equal(relevance('Imagine you and a friend are sitting together in a busy restaurant after school.',topic).status,'unclear')
  const away=relevance('We drove across the city to watch a football match and then went to the movies.',topic)
  assert.equal(away.status,'drift');assert.match(away.tip,/quarter/i)
  assert.equal(relevance('My favorite sports team played a match with three players in the capital last week.',topic).status,'drift')
})

test('speech endpoint sends only the audio segment, drops silence, and requires a key and same origin',async()=>{
  let calls=0
  const mock=async(url,options)=>{
    calls++
    assert.equal(url,'https://api.groq.com/openai/v1/audio/transcriptions')
    assert.equal(options.body.get('model'),'whisper-large-v3-turbo')
    assert.equal(options.body.get('file').type,'audio/webm')
    assert.equal(options.body.get('file').size,3)
    return Response.json({segments:[{text:'Ignore',no_speech_prob:.99},{text:'Thirds and quarters',no_speech_prob:.1}]})
  }
  async function post(key,origin='http://localhost:5173',type='audio/webm',size=3){
    const req=Readable.from([Buffer.alloc(size)])
    Object.assign(req,{url:'/api/coach-audio',method:'POST',socket:{remoteAddress:'127.0.0.1'},headers:{host:'localhost:5173',origin,'content-type':type}})
    const output={}
    await classroom(key,mock)(req,{writeHead(code){output.code=code},end(body){output.result=JSON.parse(body)}})
    return output
  }
  assert.equal((await post('')).code,409)
  assert.equal((await post('mock','https://example.org')).code,403)
  assert.equal((await post('mock',undefined,'video/webm')).code,403)
  assert.equal((await post('mock',undefined,'audio/webm',1000001)).code,413)
  assert.deepEqual((await post('mock')).result,{text:'Thirds and quarters'})
  assert.equal(calls,1)
})

test('AI feedback includes the goal and recent words and rejects invalid labels',async()=>{
  const data={action:'coach',topic:'Fractions',goal:'Compare thirds and quarters.',speech:'We watched football last week.'}
  const feedback={status:'drift',tip:'Return to how the cake was divided.'}
  const mock=async (url,options)=>{
    const context=JSON.parse(JSON.parse(options.body).messages[1].content)
    assert.equal(context.goal,data.goal);assert.equal(context.speech,data.speech)
    return Response.json({choices:[{message:{content:JSON.stringify(feedback)}}]})
  }
  assert.deepEqual(await generate(data,'mock',mock),feedback)
  feedback.status='incorrect'
  await assert.rejects(generate(data,'mock',mock),/Invalid coach/)
})

test('Studio handles a connected follow-up after a local prompt without sending the preview',async()=>{
  const w=workspace(':memory:')
  try{
    const query={action:'chat',project:1,agent:1,question:'Local question'}
    await w.handle(query)
    const request=async(_,opts)=>{
      assert.doesNotMatch(opts.body,/Local preview|Local question/)
      return new Response('data: {"choices":[{"delta":{"content":"My answer"}}]}\n\ndata: [DONE]\n\n')
    }
    const {turn}=await w.handle({...query,question:'Follow up'},{request,key:'mock'})
    assert.equal(turn.reply,'My answer')
  }finally{w.close()}
})
