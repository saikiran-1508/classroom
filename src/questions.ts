import type {Lesson} from './lessons'

type Question={
  student:string
  prompt:string
  replies:[string,string,string]
  correct:number
  reason:string
}

const topics:Record<string,Question[]>={
  pie:[
    {
      student:'Meera',prompt:'“Four is bigger than three. Why isn’t a quarter bigger?”',
      replies:['A larger bottom number always means more food.','Cut the same bar into more equal pieces and each piece gets smaller.','It’s just a rule. Remember the order of the fractions.'],
      correct:1,reason:'Keeping the bar the same size shows exactly what changes when you make more pieces.'
    },
    {
      student:'Rahul',prompt:'“Could a quarter of my pizza be larger than a third of yours?”',
      replies:['Yes. A quarter of a 12-slice pizza is 3 slices. A third of a 6-slice pizza is 2, if the slices are equal in size.','No. A third is always larger than a quarter.','Yes. Four pieces are always more than three pieces.'],
      correct:0,reason:'Comparing the original wholes matters. Equal-sized slices make the two portions easy to check.'
    }
  ],
  sun:[
    {
      student:'Meera',prompt:'“The Sun seems to cross the sky. What makes that happen?”',
      replies:['Earth completes an orbit around the Sun every day.','The Sun travels around Earth every evening.','Earth spins. Imagine watching a lamp while slowly turning your chair.'],
      correct:2,reason:'The chair turns while the lamp stays in place. That separates the apparent motion from what is turning.'
    },
    {
      student:'Rahul',prompt:'“If it’s noon here, what happens on the opposite side of Earth?”',
      replies:['It’s noon there too.','That side faces away from the Sun, so it’s around midnight there.','The Moon covers the Sun for those people.'],
      correct:1,reason:'At any instant, sunlight reaches roughly half of Earth. Use opposite dots on the globe to show this.'
    }
  ],
  rain:[
    {
      student:'Meera',prompt:'“When a puddle dries, where does the water go?”',
      replies:['Some liquid water becomes invisible water vapor and mixes with the air.','The Sun absorbs the water into itself.','Sunlight destroys every water molecule.'],
      correct:0,reason:'Evaporation changes the state of water. The water is still present even when we cannot see it.'
    },
    {
      student:'Rahul',prompt:'“If water vapor is invisible, why can I see a cloud?”',
      replies:['The vapor turns white when it rises.','Sunlight makes the air itself visible.','Vapor cools and forms tiny droplets or ice crystals that scatter light.'],
      correct:2,reason:'Clouds contain tiny particles of liquid water or ice. Distinguish them from the invisible gas.'
    }
  ]
}
const teachBack:Question={
  student:'Asha',prompt:'“I’m still confused, but the others seem ready. Can we move on?”',
  replies:['Yes, most people are paying attention.','Let’s try one new example together. Tell me how you would start.','Read the board again and memorize the answer.'],
  correct:1,reason:'Inviting a first step lets you find where the confusion starts, without assuming everyone else understands.'
}

export class Interview {
  questions:Question[]
  answers:number[]=[]
  constructor(topic:Lesson){
    const f=topic.focus
    if(!f){this.questions=[...topics[topic.symbol],teachBack];return}
    const first:Question=f.answer?{
      student:'Meera',prompt:f.question,
      replies:['Look it up later. We have to move on.',f.answer,'Write down the heading and remember it.'],
      correct:1,reason:'A direct answer gives the class a point to build on. Now check it with an example.'
    }:{
      student:'Meera',prompt:'Can you help me understand '+f.title+' in '+topic.subject+'?',
      replies:['Repeat the title.','Start with a familiar situation and connect it to one key idea.','Skip the explanation and memorize the term.'],
      correct:1,reason:'A familiar situation gives the new idea a concrete meaning.'
    }
    const second:Question={
      student:'Rahul',prompt:'How would I recognize '+f.title+' in practice?',
      replies:['Copy the heading twice.','You will figure it out eventually.',f.example||'Let’s try a real situation together. Which part fits what we just learned?'],
      correct:2,reason:'An example lets students connect the concept to a situation they can imagine.'
    }
    if(topic.alternatives){
      const [a,b]=topic.alternatives
      first.replies=[a.idea,f.answer,b.idea]
      second.replies=[b.example,a.example,f.example]
      first.reason='Connect the definition to a specific example. '+f.example
      second.reason=f.idea
      for(const q of [first,second]){
        const index=Math.floor(Math.random()*q.replies.length)
        ;[q.replies[q.correct],q.replies[index]]=[q.replies[index],q.replies[q.correct]]
        q.correct=index
      }
    }
    this.questions=[first,second,teachBack]
  }
  get current(){return this.questions[this.answers.length]}
  get finished(){return this.answers.length===this.questions.length}
  get score(){
    if(!this.finished)return null
    const count=this.answers.filter((answer,i)=>this.questions[i].correct===answer).length
    return Math.round(100*count/this.questions.length)
  }
  answer(index:number){
    if(this.finished||!Number.isInteger(index)||!this.current.replies[index])return
    const q=this.current
    this.answers.push(index)
    return {q,correct:q.correct===index}
  }
}
