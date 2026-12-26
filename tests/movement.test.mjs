import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,colliders,canStand,walk,seating} from '../src/world.ts'
import {Practice} from '../src/practice.ts'

const close=(a,b)=>assert.ok(Math.abs(a-b)<.00001,a+' should equal '+b)
test('movement is relative to the viewed direction and diagonal speed stays constant',()=>{
  const p=spawn()
  close(walk(p,1,1,2,[]),2)
  walk(p,-1,-1,2,[])
  close(p.x,0);close(p.z,5.24)
  p.yaw=-Math.PI/2
  walk(p,1,0,2,[]);close(p.x,2)
  walk(p,0,-1,3,[]);close(p.z,2.24)
})
for(const size of [10,20]){
  const seats=seating(size),blocks=colliders(seats)
  test(size+' seats, clear central and rear aisles and usable doorway',()=>{
    const p=spawn()
    assert.equal(seats.length,size);assert.ok(canStand(p.x,p.z,blocks))
    close(walk(p,1,0,10.08,blocks),10.08)
    close(walk(p,0,1,2.6,blocks),2.6)
    close(walk(p,-1,0,8.84,blocks),8.84)
    close(walk(p,0,1,5.2,blocks),5.2)
    close(p.x,7.8);close(p.z,4)
    walk(p,0,1,30,blocks);assert.ok(p.x<9)
    walk(p,0,-1,9,blocks);assert.ok(p.x<0)
    walk(p,-1,0,20,blocks);assert.ok(p.z<6)
  })
  test(size+' seats, furniture blocks even large steps and sliding works',()=>{
    const p=spawn()
    p.x=seats[1].x
    walk(p,1,0,20,blocks)
    assert.ok(p.z>seats[1].z+.89)
    const x=p.x;walk(p,1,1,.4,blocks)
    assert.ok(p.x>x);assert.ok(canStand(p.x,p.z,blocks))
    assert.ok(blocks.every(b=>!canStand(b.x,b.z,blocks)))
  })
  test(size+' students react independently and a student can leave and return',()=>{
    const p=spawn(),lesson=new Practice(),rahul=seats[1],walker=seats[size===10?5:3]
    assert.equal(lesson.activity(rahul,p,size),'On phone')
    assert.equal(lesson.activity(seats[0],p,size),'Hand raised')
    p.x=rahul.x;p.z=rahul.z+1
    assert.equal(lesson.activity(rahul,p,size),'Listening')
    assert.equal(lesson.history.size,0)
    for(const [time,status] of [[61,'Leaving'],[72,'Outside'],[83,'Returning'],[211,'Leaving']]){
      lesson.elapsed=time;assert.equal(lesson.activity(walker,p,size),status)
    }
  })
}
test('a follow-up needs a demonstration and explanation before it counts',()=>{
  const lesson=new Practice()
  lesson.action(3);assert.equal(lesson.checked,false)
  assert.deepEqual(lesson.completed,[false,false,false,false])
  lesson.action(1);lesson.action(2);assert.equal(lesson.checked,false)
  lesson.action(3);assert.equal(lesson.checked,true)
  assert.deepEqual(lesson.completed,[false,true,true,true])
})
