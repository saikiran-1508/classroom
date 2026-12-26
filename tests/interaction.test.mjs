import test from 'node:test'
import assert from 'node:assert/strict'
import {Practice} from '../src/practice.ts'
import {seating,spawn} from '../src/world.ts'
import {localTopics,makeLesson} from '../src/topics.ts'
import {localReply} from '../src/learners.ts'
import {classroom,generate} from '../server/classroom.mjs'
import {Readable} from 'node:stream'

test('custom topics make editable lessons, four steps and a scorable quiz',()=>{
  for(const subject of ['Photosynthesis','Python','Quantum spin']){
    const choices=localTopics(subject)
    assert.equal(new Set(choices.map(c=>c.title)).size,4)
    const selected={...choices[1],answer:'Try a small example.'}
    const lesson=new Practice(makeLesson(subject,selected))
    assert.equal(lesson.topic.subject,subject)
    assert.equal(lesson.interview.current.prompt,selected.question)
    for(let i=0;i<4;i++)lesson.action(i)
    assert.ok(lesson.completed.every(Boolean))
    for(const q of lesson.interview.questions)lesson.interview.answer(q.correct)
    assert.equal(lesson.interview.score,100)
  }
})

test('twenty unique students can be called on independently from the back of the room',()=>{
  const p=new Practice(),seats=seating(20),teacher=spawn()
  assert.equal(new Set(p.learners.map(person=>person.role)).size,20)
  const state=i=>p.activity(seats[i],teacher,20)
  p.stand(17,true);p.stand(8,true)
  assert.equal(state(17),'Standing');assert.equal(state(8),'Standing')
  assert.equal(state(1),'On phone')
  p.speak(17)
  assert.equal(state(17),'Talking')
  p.elapsed=6
  assert.equal(state(17),'Standing')
  p.stand(17,false)
  assert.equal(state(17),'Listening')
  assert.equal(state(8),'Standing')
  assert.equal(p.nearbyUntil[17],undefined)
})

test('turns, distraction, prior questions and relevant explanations affect responses',()=>{
  const p=new Practice()
  const reply=(id,q,a='Listening')=>localReply(p.learners[id],p.topic,q,a,p.explanation)
  assert.notEqual(reply(0,'What is a third?'),reply(2,'What is a third?'))
  assert.match(reply(1,'What is a third?','On phone'),/missed/)
  p.learners[0].turns.push({teacher:'Tell me about quarters',student:'A quarter',source:'local'})
  assert.match(reply(0,'What was my last question?'),/quarters/)
  assert.doesNotMatch(reply(2,'What was my last question?'),/quarters/)
  p.explain('Look over there.')
  assert.equal(p.learners[1].holdUntil,0)
  p.explain('Imagine fractions of a cake. Thirds are larger because the cake is cut into fewer parts.')
  assert.ok(p.learners[1].holdUntil>0)
  assert.ok(p.learners[1].holdUntil<p.learners[2].holdUntil)
  assert.match(reply(1,'What did I say?'),/cake/)
  assert.equal(new Practice().learners[0].turns.length,0)
})

test('Groq bridge keeps authorization server-side and sends only the selected student’s recent text',async()=>{
  const data={action:'answer',name:'Meera',personality:'Curious',question:'Why?',topic:'Water cycle',
    history:Array.from({length:8},(_,i)=>({teacher:'Question '+i,student:'Answer '+i})),recording:'private'}
  const response=await generate(data,'test-token',async(url,options)=>{
    assert.equal(url,'https://api.groq.com/openai/v1/chat/completions')
    assert.equal(options.headers.Authorization,'Bearer test-token')
    const body=JSON.parse(options.body)
    assert.equal(body.response_format.type,'json_object')
    const context=JSON.parse(body.messages[1].content)
    assert.equal(context.history.length,4)
    assert.equal(context.history[0].teacher,'Question 4')
    assert.equal(context.recording,undefined)
    assert.doesNotMatch(options.body,/test-token/)
    return Response.json({choices:[{message:{content:JSON.stringify({reply:'Does it evaporate?'})}}]})
  })
  assert.deepEqual(response,{reply:'Does it evaporate?'})
})

test('local Groq connection validates model access, isolates origins, rejects malformed output and disconnects',async()=>{
  const mock=async url=>url.endsWith('/models')?Response.json({data:[{id:'openai/gpt-oss-20b'}]}):
    Response.json({choices:[{message:{content:JSON.stringify({choices:localTopics('Python')})}}]})
  const handler=classroom('',mock)
  const post=async(data,origin='http://localhost:5173')=>{
    const req=Readable.from([JSON.stringify(data)])
    Object.assign(req,{url:'/api/classroom',method:'POST',socket:{remoteAddress:'127.0.0.1'},headers:{origin,host:'localhost:5173','content-type':'application/json'}})
    const out={}
    await handler(req,{writeHead(code){out.code=code},end(body){out.data=JSON.parse(body)}})
    return out
  }
  assert.equal((await post({action:'status'},'https://other.example')).code,403)
  assert.equal((await post({action:'topics',topic:'Python'})).code,409)
  assert.equal((await post({action:'connect',key:'not-a-key'})).code,400)
  const key='gsk_'+'dummy'.repeat(5)
  assert.deepEqual((await post({action:'connect',key})).data,{connected:true})
  assert.equal((await post({action:'topics',topic:'Python'})).data.choices.length,4)
  assert.deepEqual((await post({action:'disconnect'})).data,{connected:false})
  assert.deepEqual((await post({action:'status'})).data,{connected:false})
  await assert.rejects(generate({action:'topics',topic:'lesson'},key,async()=>Response.json({choices:[{message:{content:'{"choices":[]}'}}]})),/subtopics/)
})
