import {topicLibrary,type TopicEntry} from './topics.ts'
import type {Lesson} from './lessons.ts'
import {icon,svg} from './icons'
import {safe} from './coach'

type Progress={complete?:boolean,best?:number}
const get=(id:string)=>document.getElementById(id)!
const status=(p:Progress)=>[p.complete?'Completed':'',p.best!=null?'Best exam '+p.best+'%':''].filter(Boolean).join(' · ')

export class LessonLibrary{
  private entries=topicLibrary()
  private select=get('topic') as HTMLSelectElement
  private results=new Map<string,Progress>()
  private change:(topic:Lesson)=>void
  private close:()=>void
  get selected(){return this.entries[this.select.selectedIndex].lesson}
  constructor(change:(topic:Lesson)=>void,close:()=>void){
    this.change=change;this.close=close
    for(const entry of this.entries){
      this.addOption(entry)
      try{
        const value=JSON.parse(localStorage.getItem('classroom.result.'+entry.id)||'{}')
        const best=Number.isInteger(value.best)&&value.best>=0&&value.best<=100?value.best:undefined
        this.results.set(entry.id,{complete:value.complete===true,best})
      }catch{/* Browser storage is optional. */}
    }
    this.select.onchange=()=>this.choose(this.selected)
  }
  private addOption(entry:TopicEntry){
    let group=this.select.lastElementChild as HTMLOptGroupElement|null
    if(!group||group.label!==entry.group){
      group=document.createElement('optgroup')
      group.label=entry.group;this.select.append(group)
    }
    group.append(new Option(entry.label,entry.id))
  }
  add(lesson:Lesson){
    const entry:TopicEntry={id:'custom-'+this.entries.length,category:'Custom',group:'Custom',label:lesson.title,icon:'book',lesson}
    this.entries.push(entry);this.addOption(entry);this.choose(lesson)
    this.close()
  }
  choose(lesson:Lesson){
    const index=this.entries.findIndex(entry=>entry.lesson===lesson)
    const entry=this.entries[index]
    this.select.selectedIndex=index
    this.select.title=lesson.title
    get('lesson-icon').innerHTML=svg(entry.icon)
    get('lesson-icon').dataset.category=entry.category
    const label=get('topic-progress')
    label.textContent=status(this.results.get(entry.id)||{})
    label.hidden=!label.textContent
    this.change(lesson)
  }
  record(lesson:Lesson,complete:boolean,score:number|null){
    const entry=this.entries.find(e=>e.lesson===lesson)!
    const p=this.results.get(entry.id)||{}
    if(complete)p.complete=true
    if(score!=null)p.best=Math.max(p.best??0,score)
    this.results.set(entry.id,p)
    if(entry.category!=='Custom'){
      try{localStorage.setItem('classroom.result.'+entry.id,JSON.stringify(p))}catch{/* Keep progress in memory. */}
    }
  }
  browse(show:(title:string,body:string)=>void,custom:()=>void){
    const filters=['All',...new Set(this.entries.map(item=>item.category))]
    show('Browse topics',
      '<label class="topic-search">'+icon('search')+'<input id="topic-search" type="search" autocomplete="off" placeholder="Search '+this.entries.length+' topics or subjects" aria-label="Search topics"></label>'+
      '<div id="topic-filters">'+filters.map(name=>'<button aria-pressed="'+(name==='All')+'">'+name+'</button>').join('')+'</div>'+
      '<div id="topic-list"></div><div class="row"><span id="topic-count" role="status"></span><button id="topic-new">+ Custom topic</button></div>')
    const input=get('topic-search') as HTMLInputElement,list=get('topic-list')
    let category='All'
    const render=()=>{
      const query=input.value.trim().toLowerCase()
      const results=this.entries.filter(entry=>(category==='All'||entry.category===category)&&
        [entry.label,entry.group,entry.category,entry.lesson.focus?.idea].join(' ').toLowerCase().includes(query))
      get('topic-count').textContent=results.length+' of '+this.entries.length+' topics'
      list.innerHTML=results.map(e=>{
        const progress=status(this.results.get(e.id)||{})
        const current=e.lesson===this.selected
        return '<button aria-pressed="'+current+'" data-topic="'+e.id+'"><span class="topic-tile" data-category="'+e.category+'">'+icon(e.icon)+'</span>'+
          '<span><small>'+safe(e.group==='Featured'?e.category:e.group)+'</small><strong>'+safe(e.label)+'</strong>'+
          (progress?'<small class="topic-result">'+safe(progress)+'</small>':'')+'</span>'+(current?icon('check'):'')+'</button>'
      }).join('')||'<p>No matches. Try another search or create a custom topic.</p>'
      list.scrollTop=0
    }
    for(const button of get('topic-filters').querySelectorAll('button')){
      button.onclick=()=>{
        category=button.innerText
        for(const child of get('topic-filters').children)child.setAttribute('aria-pressed',String(child===button))
        render()
      }
    }
    list.onclick=e=>{
      const id=(e.target as Element).closest<HTMLElement>('[data-topic]')?.dataset.topic
      const item=this.entries.find(entry=>entry.id===id)
      if(item){this.choose(item.lesson);this.close()}
    }
    get('topic-new').onclick=custom
    input.oninput=render
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){
        e.preventDefault()
        list.querySelector('button')?.click()
      }
    }
    render()
    if(matchMedia('(pointer:fine)').matches)input.focus()
  }
}
