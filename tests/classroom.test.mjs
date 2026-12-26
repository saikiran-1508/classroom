import test from 'node:test'
import assert from 'node:assert/strict'
import {mouseTurn,turnCamera,turnDirection} from '../src/controls.ts'
import {spawn,walk} from '../src/world.ts'
import {lessons} from '../src/lessons.ts'
import {Practice} from '../src/practice.ts'

test('Q turns left, E turns right, holding both cancels, and walking follows the rotation',()=>{
  const left=turnDirection(true,false),right=turnDirection(false,true)
  assert.equal(turnDirection(true,true),0)
  for(const [turn,dx] of [[left,-1],[right,1]]){
    const pose=spawn()
    turnCamera(pose,turn*Math.PI/2,0)
    walk(pose,1,0,1,[])
    assert.ok(Math.abs(pose.x-dx)<1e-6)
  }
})
test('mouse and keyboard share the same yaw, vertical limits and sensitivity',()=>{
  const p=spawn()
  mouseTurn(p,40,50,1)
  assert.ok(p.yaw<0&&p.pitch<spawn().pitch)
  mouseTurn(p,-20,-25,2)
  assert.equal(p.yaw,0)
  mouseTurn(p,0,10000,1)
  assert.equal(p.pitch,-1.28)
  turnCamera(p,Math.PI*6,200)
  assert.equal(p.yaw,Math.PI*6)
  assert.equal(p.pitch,1.11)
})
for(const topic of lessons){
  test(topic.title+' has a complete practice and three scorable questions',()=>{
    const p=new Practice(topic)
    const quiz=p.interview
    for(let i=0;i<4;i++)assert.ok(p.action(i))
    assert.ok(p.completed.every(Boolean))
    assert.equal(quiz.questions.length,3)
    assert.equal(quiz.score,null)
    assert.equal(quiz.answer(9),undefined)
    for(const question of quiz.questions){
      assert.ok(question.replies[question.correct])
      assert.equal(quiz.answer(question.correct).correct,true)
    }
    assert.equal(quiz.score,100)
    assert.equal(quiz.answer(1),undefined)
    quiz.answers=[]
    quiz.answer((quiz.current.correct+1)%3)
    quiz.answer(quiz.current.correct)
    assert.equal(quiz.score,null)
    quiz.answer(quiz.current.correct)
    assert.equal(quiz.score,67)
    assert.equal(new Practice(topic).interview.answers.length,0)
  })
}
