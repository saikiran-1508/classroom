import type {Activity} from './students'
import type {Seat,Pose} from './world'
import {lessons} from './lessons.ts'
import {Interview} from './questions.ts'
import {Learner,teachingCues} from './learners.ts'
import {names} from './world.ts'
export class Practice {
  topic=lessons[0]
  interview:Interview
  constructor(topic=lessons[0]){this.topic=topic;this.interview=new Interview(topic)}
  elapsed=0
  markedComplete=false
  coaching={drifts:0,tip:''}
  private focusedTime=0
  private observedTime=0
  observe(focused:number,present:number,dt:number){
    if(present<=0||dt<=0)return
    this.focusedTime+=dt*focused/present
    this.observedTime+=dt
  }
  get averageFocus(){return this.observedTime?Math.round(this.focusedTime*100/this.observedTime):null}
  learners=names.map((_,id)=>new Learner(id))
  private stayedForLesson=-1
  explanation=''
  explain(text:string){
    this.explanation=text
    const cues=teachingCues(text,this.topic)
    if(cues.related){
      for(const student of this.learners){
        const amount=.18+(cues.example?.34:0)+(cues.reasoning?.26:0)
        student.focus(this.elapsed,amount)
      }
    }
    return !cues.related?'Try naming the concept or a key term so the class can follow.':
      !cues.example?'Give the class a concrete example next.':!cues.reasoning?'Explain why your example works.':'Now ask a student to explain it in their own words.'
  }
  stand(id:number,up:boolean){
    const learner=this.learners[id]
    learner.standing=up
    learner.focus(this.elapsed,.6)
    if(id===0)this.offeredHelp=true
  }
  history=new Map<number,number>()
  nearbyUntil:number[]=[]
  calledUntil:number[]=[]
  speaker=-1
  speakingUntil=0
  engagedUntil=0
  board=0
  offeredHelp=false
  demonstrated=false
  checked=false
  get completed(){
    return [this.history.has(0),this.history.has(1),this.demonstrated,this.checked]
  }
  action(index:number){
    if(!this.history.has(index))this.history.set(index,this.elapsed)
    this.engagedUntil=this.elapsed+12
    if(index===0)this.speak(0)
    if(index===1)this.board=1
    if(index===2)this.demonstrated=this.history.has(1)
    if(index===3){
      this.speak(1);this.board=2
      this.checked=this.demonstrated
      if(!this.checked)return this.topic.retry
    }
    return this.topic.steps[index].line
  }
  speak(id:number){
    this.learners[id].focus(this.elapsed,.9)
    if(id===0)this.offeredHelp=true
    this.speaker=id;this.speakingUntil=this.elapsed+4
    this.calledUntil[id]=this.elapsed+17
  }
  activity(seat:Seat,p:Pose,size:number):Activity{
    const learner=this.learners[seat.id]
    const action=this.behavior(seat,p,size,learner)
    const base={Listening:84,'Hand raised':96,'On phone':18,'Taking notes':88,'Looking away':37,
      Talking:98,Leaving:12,Outside:0,Returning:38,Standing:95}[action]
    const remaining=Math.max(0,learner.holdUntil-this.elapsed)
    const boost=action==='Listening'?Math.min(14,remaining/learner.span*18):0
    const drift=action==='Listening'&&!remaining?12*((this.elapsed+seat.id*7.4)%(learner.span+6))/learner.span:0
    learner.attention=action==='Outside'?0:Math.min(100,Math.round(base+boost-drift+2*Math.sin(this.elapsed/3+seat.id*3.6)))
    return action
  }
  private behavior(seat:Seat,p:Pose,size:number,learner:Learner):Activity{
    const {id,x,z}=seat,t=this.elapsed
    const phase=t%150
    if(id===(size===20?3:5)&&phase>=59&&phase<87){
      const cycle=Math.floor(t/150)
      if(learner.standing||learner.holdUntil>t&&phase<59.5)this.stayedForLesson=cycle
      if(this.stayedForLesson!==cycle)return phase<69?'Leaving':phase<77?'Outside':'Returning'
    }
    if(learner.standing)return this.speaker===id&&this.speakingUntil>t?'Talking':'Standing'
    const close=Math.hypot(p.x-x,p.z-z+.307)<1.82
    if(close)this.nearbyUntil[id]=t+6
    if(this.speaker===id&&this.speakingUntil>t)return 'Talking'
    if(id===0&&!this.history.has(0)&&!this.offeredHelp)return 'Hand raised'
    if(this.calledUntil[id]>t||this.nearbyUntil[id]>t||learner.holdUntil>t)return 'Listening'
    if(t<this.engagedUntil)return id%3===1?'Taking notes':'Listening'
    if(id===1&&t<34)return 'On phone'
    const cycle=(t+id*7.4)%(learner.span+6)
    if(id>1&&t<8)return id%6===2?'Taking notes':id%7===3?'Looking away':'Listening'
    if((id===4||id===9||id===14||id===19)&&cycle>=13&&cycle<=16)return 'Hand raised'
    if(cycle>learner.span)return [1,7,10,12,14,16].includes(id)?'On phone':'Looking away'
    if(cycle>7&&cycle<(id===2||id===13?23:13))return 'Taking notes'
    return 'Listening'
  }
}
