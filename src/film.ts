import type {Reading} from './levels'

type Ctx=CanvasRenderingContext2D
export const clock=(seconds:number)=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(n=>String(n).padStart(2,'0')).join(':')

export function drawGraph(ctx:Ctx,values:Reading[],dark=true){
  const {width:w,height:h}=ctx.canvas
  ctx.clearRect(0,0,w,h)
  bars(ctx,values,dark,w,h)
}
function bars(ctx:Ctx,values:Reading[],dark:boolean,w:number,h:number){
  const gap=w/values.length
  for(let i=0;i<values.length;i++){
    const {level,db}=values[i]
    const bar=Math.max(3,Math.pow(Math.max(0,1+db/60),1.45)*h)
    ctx.fillStyle=level==='No signal'?(dark?'#7c988d':'#9eafa5'):level==='Too quiet'?'#e8ae41':level==='Too loud'?'#ee6c60':(dark?'#a0f1bf':'#147a5a')
    ctx.beginPath();ctx.roundRect(i*gap,(h-bar)/2,gap*.65,bar,gap*.325);ctx.fill()
  }
}
function canvas(w:number,h:number){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d',{alpha:false})!
}
function panel(c:Ctx,x:number,y:number,w:number,h:number,color:string,r=16){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function lines(c:Ctx,text:string,maxWidth:number){
  const out:string[]=[]
  let row=''
  for(const word of text.split(/\s+/)){
    if(row&&c.measureText(row+' '+word).width>maxWidth){out.push(row);row=''}
    row+=(row?' ':'')+word
  }
  if(row)out.push(row)
  return out
}
function drawCard(c:Ctx,title:string,content:string[],w:number,h:number){
  const width=Math.min(630,w-48),x=(w-width)/2
  let font=22,rows:string[][]=[]
  let height=0
  do{
    c.font='540 '+font+'px DM, sans-serif'
    rows=content.map(t=>lines(c,t,width-60))
    height=86+rows.reduce((n,block)=>n+block.length*font*1.35+12,0)
    if(height<h-110||font<=13)break
    font--
  }while(true)
  const top=(h-height)/2+26
  panel(c,x,top,width,height,'#fffcf4',23)
  c.font='bold 28px DM, sans-serif';c.fillStyle='#153d35';c.fillText(title,x+30,top+44,width-60)
  let y=top+67
  c.font='540 '+font+'px DM, sans-serif'
  for(const block of rows){
    for(const row of block){y+=font*1.35;c.fillText(row,x+30,y,width-60)}
    y+=12
  }
}

// Only our classroom is captured. Recompose lesson panels and student labels here,
// since WebGL captures don't include DOM controls, dialogs, or text overlays.
export class Film {
  private base:Ctx
  readonly output:Ctx
  private captured=false
  private topic:string
  private last=0
  private view:HTMLCanvasElement
  constructor(view:HTMLCanvasElement,title:string){
    this.view=view;this.topic=title
    const portrait=view.clientHeight>view.clientWidth
    const [w,h]=portrait?[720,1280]:[1280,720]
    this.base=canvas(w,h);this.output=canvas(w,h)
  }
  // Copy immediately after rendering, before WebGL discards its drawing buffer.
  frame(ms:number){
    if(this.captured&&ms-this.last<1000/25)return false
    this.last=ms
    const c=this.base,view=this.view,{width:w,height:h}=c.canvas
    const scale=Math.min(w/view.clientWidth,h/view.clientHeight)
    const width=view.clientWidth*scale,height=view.clientHeight*scale
    const x=(w-width)/2,y=(h-height)/2
    c.fillStyle='#19332f';c.fillRect(0,0,w,h)
    c.drawImage(view,x,y,width,height)
    c.font='bold 15px DM, sans-serif'
    for(const tag of document.querySelectorAll<HTMLElement>('#labels .tag:not([hidden])')){
      const r=tag.getBoundingClientRect(),text=(tag.getAttribute('aria-label')||'')
      const tw=c.measureText(text).width+22
      const tx=Math.max(5,Math.min(w-tw-5,x+(r.x+r.width/2)*scale-tw/2))
      const ty=y+r.bottom*scale-32
      panel(c,tx,ty,tw,30,'#173634ee',10);c.fillStyle='#fff6d8';c.fillText(text,tx+11,ty+20)
    }
    this.captured=true
    return true
  }
  compose(seconds:number,level:string,history?:Reading[]){
    if(!this.captured)return
    const c=this.output,{width:w,height:h}=c.canvas
    c.drawImage(this.base.canvas,0,0)
    const modal=document.getElementById('modal') as HTMLDialogElement
    const toast=document.getElementById('toast')!
    const title=modal.querySelector('#title')?.textContent||''
    if(modal.open){
      c.fillStyle='#122d2990';c.fillRect(0,0,w,h)
      const content=Array.from(modal.querySelectorAll<HTMLElement>('.sheet>.row,.sheet>p:not(.muted),.sheet>.result,.sheet .action-list>button:is(.choice,.primary),.sheet .grid button'))
        .map(node=>node.innerText.trim().replace(/\n+/g,'  ·  ').replace(/\s+/g,' ')).filter(Boolean)
      drawCard(c,title,content,w,h)
    }else if(!document.getElementById('conversation')!.hidden){
      const name=document.getElementById('student-name')!.textContent
      const turn=document.querySelector('#dialogue .teacher-line:last-of-type')
      const latest=document.querySelector('#dialogue p:last-child')
      const question=turn||latest?.previousElementSibling
      const content=[question?.classList.contains('teacher-line')?'You · '+question.textContent:'',latest?.textContent||''].filter(Boolean)
      c.font='540 20px DM, sans-serif'
      const rows=content.flatMap(t=>lines(c,t,w-146))
      const y=h-94-rows.length*27
      panel(c,38,y,w-76,h-y-18,'#143630f5',18)
      c.fillStyle='#ffda87';c.fillText(name+' · '+document.getElementById('student-state')!.textContent,70,y+30)
      c.fillStyle='#fffdf7'
      rows.forEach((row,i)=>c.fillText(row,70,y+59+i*27,w-144))
    }else if(!toast.hidden){
      c.font='600 22px DM, sans-serif'
      const text=lines(c,toast.textContent||'',w-140)
      panel(c,44,h-57-text.length*30,w-88,32+text.length*30,'#15312ef7')
      c.fillStyle='#fffdf8';c.textAlign='center'
      text.forEach((line,i)=>c.fillText(line,w/2,h-22-(text.length-i)*30))
      c.textAlign='left'
    }else if(!document.getElementById('coach-bar')!.hidden&&document.getElementById('coach-bar')!.dataset.state!=='neutral'){
      c.font='600 20px DM, sans-serif'
      const state=document.getElementById('coach-status')!.textContent
      const tip=document.getElementById('coach-tip')!.textContent
      const rows=lines(c,state+' · '+tip,w-136)
      const top=h-56-rows.length*28
      panel(c,39,top,w-78,34+rows.length*28,'#122f2cf5')
      c.fillStyle='#fff1c7'
      rows.forEach((row,i)=>c.fillText(row,65,top+34+i*28,w-130))
    }
    c.font='bold 19px DM, sans-serif'
    const maxTitle=w-455
    panel(c,18,16,Math.min(maxTitle,c.measureText(this.topic).width)+47,44,'#19342ff2',14)
    c.fillStyle='#fffdf5';c.fillText(this.topic,41,45,maxTitle)
    const right=level+'   ·   '+clock(seconds)
    const tw=c.measureText(right).width+37,graph=history?148:0
    panel(c,w-tw-18-graph,16,tw+graph,44,'#19342ff2',14)
    if(history){
      c.save();c.translate(w-tw-graph,23)
      bars(c,history,true,134,30)
      c.restore()
    }
    c.fillStyle='#c8f5da';c.fillText(right,w-tw,45)
  }
}
