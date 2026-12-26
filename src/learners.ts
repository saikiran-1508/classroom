import type {Lesson} from './lessons'
import type {Activity} from './students'
import {names} from './world.ts'

// Role, preferred way of learning, usual attention span, response style.
const traits:[string,string,number,string][]=[
  ['Curious','Asks why and tests a prediction',33,'My guess is'],
  ['Easily distracted','Checks a phone and likes quick challenges',15,'I think I got this part.'],
  ['Careful note-taker','Writes down steps and asks for time',39,'In my notes I have this.'],
  ['Daydreamer','Drifts away and reconnects through stories',18,'Wait, was it this?'],
  ['Skeptic','Looks for an exception or counterexample',30,'I want to check something.'],
  ['Restless','Likes movement and short demonstrations',17,'Can I show it?'],
  ['Visual thinker','Wants a sketch or diagram',29,'I picture it like this.'],
  ['Storyteller','Relates ideas to daily life',23,'This reminds me of something.'],
  ['Quiet observer','Listens first and answers cautiously',37,'I might be wrong.'],
  ['Enthusiastic','Volunteers often and can rush an answer',26,'Oh, I know this one!'],
  ['Pattern finder','Compares cases and looks for rules',35,'Here’s the pattern I noticed.'],
  ['Hands-on learner','Wants to try a small experiment',24,'I’d try it like this.'],
  ['Quick guesser','Answers fast and revises after a hint',16,'My first thought was this.'],
  ['Organizer','Makes a list of main points',40,'The main point I wrote down is this.'],
  ['Competitive','Likes a harder problem and drifts during repetition',20,'Let me try it first.'],
  ['Reflective','Needs time and checks details before answering',38,'After thinking about it,'],
  ['Practical thinker','Asks when a concept is useful',27,'I’d use it this way.'],
  ['Imaginative','Builds analogies and sometimes loses focus',19,'I imagined this.'],
  ['Peer helper','Explains the idea in simpler words',36,'I’d tell a friend this.'],
  ['Persistent','Asks for a smaller step and tries again',28,'Let me try one step.']
]
export type Turn={teacher:string,student:string,source:string}
export class Learner {
  name:string
  role:string
  style:string
  span:number
  opener:string
  standing=false
  turns:Turn[]=[]
  attention=0
  holdUntil=0
  constructor(id:number){
    this.name=names[id]
    ;[this.role,this.style,this.span,this.opener]=traits[id]
  }
  focus(now:number,amount=1){
    this.holdUntil=Math.max(this.holdUntil,now+this.span*amount)
  }
}

export function teachingCues(text:string,topic:Lesson){
  const words=(topic.title+' '+(topic.focus?.idea||topic.goal)).toLowerCase().match(/[\p{L}\d]{4,}/gu)||[]
  const useful=words.filter(w=>!['with','this','that','what','from','into','when','about','explain','your','have','example','does','would','their'].includes(w))
  const related=useful.some(w=>text.toLowerCase().includes(w.slice(0,Math.min(6,w.length))))
  const example=/example|imagine|such as|like |suppose|picture|consider|think of/i.test(text)
  const reasoning=/because|so that|therefore|which means|this means|as a result|that.s why/i.test(text)
  return {related,example,reasoning}
}

const facts:Record<string,[string,string,string]>={
  pie:['With the same whole, one third is bigger than one quarter because there are fewer equal parts.',
    'If we cut the same pizza into four equal slices rather than three, each slice gets smaller.',
    'One fifth is bigger than one sixth of the same whole.'],
  sun:['Earth spins on its axis. The side facing the Sun has day and the other side has night.',
    'When I turn away from a lamp my face is in shadow, just like a place turning away from the Sun.',
    'A half turn takes about twelve hours. A place that had noon then has midnight.'],
  rain:['Heat lets liquid water evaporate. The vapor can cool into droplets, which can fall as rain.',
    'A puddle dries up because water evaporates and becomes invisible vapor in the air.',
    'Clouds contain tiny droplets of water or ice crystals that scatter light.']
}

export function localReply(person:Learner,topic:Lesson,question:string,state:Activity,explanation:string){
  const q=question.toLowerCase(),last=person.turns.at(-1)
  const f=topic.focus
  const [idea,example,extra]=f?[f.idea,f.example,f.answer]:facts[topic.symbol]
  if(/your name|who are you/.test(q))return 'I’m '+person.name+'.'
  if(/^(hello|hey|hi)\b/.test(q))return 'Hi! I’m '+person.name+'. What should I try first?'
  if(/phone|pay attention|listening|distract/.test(q))return state==='On phone'?'Sorry, I was checking my phone. I’ll put it away. Could you repeat the last part?':'I’m listening now. Can I try answering?'
  if(/any questions|any doubt|ask me|confused/.test(q))return topic.question.replace(/[“”]/g,'')
  if(/what did (you|i) (ask|say)|last question|previous question/.test(q)&&last)return 'You asked me, “'+last.teacher+'”'
  if(/^(yes|correct|good|great|well done|right|thank)/.test(q))return 'Thanks! Can I try another example?'
  if(/^(no\b|try again|incorrect|wrong)/.test(q))return 'Let me rethink it. '+(example&&last&&!last.student.includes(example)?example:'Which part should I change?')
  if(/^(what is |what.s |calculate )?\d+\s*[-+*×/]\s*\d+[ ?]*$/.test(q)){
    const parts=q.match(/(\d+)\s*([-+*×/])\s*(\d+)/)!
    const a=+parts[1],b=+parts[3],op=parts[2]
    if(op==='/'&&!b)return 'We can’t divide by zero.'
    if(a<1e6&&b<1e6)return 'I got '+(op==='+'?a+b:op==='-'?a-b:op==='/'?a/b:a*b)+'.'
  }
  if(['Looking away','On phone'].includes(state)&&!last)return 'I missed the last bit. Could you give me a hint about '+(f?.title||topic.short)+'?'
  if(/what did (we|i)|repeat|remember|recap|taught/.test(q)&&explanation)return 'I remember you said, “'+explanation.slice(0,230)+'”'
  const specific=topic.symbol==='pie'?/fifth|sixth|1\/5|1\/6/:topic.symbol==='sun'?/half|midnight|hour/:/cloud|droplet/
  const opening=last?'Let me try again. ':person.opener+' '
  if(f&&q.trim()===f.question.toLowerCase()&&f.answer)return opening+f.answer
  if(!f&&specific.test(q))return opening+extra
  if(/example|real life|show me|illustrate|imagine/.test(q)&&example)return opening+example
  if(last&&/why|explain|again|how|more|another|reason/.test(q)){
    const detail=[example,extra,idea].find(item=>item&&!last.student.includes(item))
    if(detail)return 'I can add this. '+detail
    return 'I’m stuck on that part. Can we work through another example?'
  }
  if(!idea&&!extra)return explanation?'The part I caught was “'+explanation.slice(0,210)+'”. Is that the right idea?':'I’m not sure yet. Could you show how '+f?.title+' relates to '+topic.subject+'?'
  const familiar=teachingCues(q,topic).related||/this|that|it\b|lesson|learn|explain|understand|main|topic|tell me|what is|what are/.test(q)
    ||(!f&&/quarter|third|bigger|smaller|sun|earth|rain|evapora|puddle|vapor/.test(q))
  if(!familiar)return 'I’m not sure about that. How does it connect to '+(f?.title||topic.short)+'?'
  const concrete=/show|picture|experiment|daily|practical|imagined/i.test(person.style+' '+person.opener)
  return opening+((concrete&&example)||idea||extra)
}
