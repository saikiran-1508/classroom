import type {Lesson} from './lessons'

export type Feedback={status:'related'|'drift'|'unclear',tip:string}

const anchors:Record<string,string>={
  pie:'fraction equal whole halves half thirds quarters denominator numerator fourths fifths sixths slices shares pieces portion',
  sun:'rotation rotate spins sunlight sunset sunrise Earth orbit shadow noon midnight daylight night axis',
  rain:'water lake rain cloud evaporation evaporate cooling condensation droplets vapor puddle liquid precipitation moisture'
}
const common=new Set(('this that from have with those what about when into they some would should could there their them where then these each after before because which first second thirdly '+
  'that lesson subject name topic every explain question imagine thing other just think try tell using make know really like example today start want learn show give answer means your class here').split(' '))
const words=(text:string)=>text.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]
const stem=(word:string)=>word.length>5?word.replace(/(ing|ed|es|s)$/,'').slice(0,7):word
export function relevance(text:string,lesson:Lesson):Feedback{
  const spoken=words(text)
  const focus=lesson.focus?.title||lesson.title
  // A numeral in a sample question (e.g. “three”) is weak evidence of the topic.
  const terms=words(anchors[lesson.symbol]||[lesson.title,lesson.focus?.idea].join(' '))
  const important=new Set(terms.filter(w=>!common.has(w)&&(w.length>3||['sun','day','gas','dns','tcp','ip','ai'].includes(w))).map(stem))
  const hits=new Set(spoken.map(stem).filter(w=>important.has(w)))
  const next=lesson.focus?.question||lesson.question.replace(/[“”]/g,'')
  if(spoken.length>=4&&hits.size>0)return {status:'related',tip:/example|imagine|like |suppose/i.test(text)?
    'Ask a student to explain the example in their own words.':'Try one concrete example and explain why it works.'}
  if(spoken.length<12||/for example|imagine|suppose|analogy|just like|picture this/i.test(text)){
    return {status:'unclear',tip:'Connect your next sentence to '+focus+'.'}
  }
  return {status:'drift',tip:'Bring the class back to “'+focus+'”. Try asking “'+next+'”'}
}
