import './studio.css'
import {icon,illustration,logo} from './art'

type Item={id:number,name:string}
type Project=Item & {description:string,color:string,starter:number}
type Agent=Item & {project:number,role:string,personality:string,instructions:string,model:string,tools:number[]}
type Tool=Item & {project:number,description:string,type:string,config:string}
type Prompt=Item & {project:number,kind:string,brief:string,body:string}
type Data={projects:Project[],agents:Agent[],tools:Tool[],prompts:Prompt[]}
type Turn={id:number,agent:number,question:string,reply:string,source:string}
type Table=keyof Data
const labels={dashboard:'Dashboard',project:'Project',agents:'Agents',tools:'Tools',builder:'Prompt builder',prompts:'Saved prompts',chat:'Chat',settings:'Settings'}
type Page=keyof typeof labels
const items:Record<Table,string>={projects:'project',agents:'agent',tools:'tool',prompts:'prompt'}
const glyphs:Record<string,string>={dashboard:'dashboard',project:'folder',agents:'agent',tools:'tool',builder:'spark',prompts:'save',chat:'chat',settings:'settings',Project:'folder',Agent:'agent',Tool:'tool',Custom:'custom'}
const types=['Project','Agent','Tool','Custom']
const colors=['violet','blue','orange','pink','green']
const models=['openai/gpt-oss-20b','openai/gpt-oss-120b']
const helpers:Record<string,string>={Project:'Describe your project, who it serves and what you want to deliver…',Agent:'Describe the role, tone and tasks you want the agent to handle…',Tool:'Describe the inputs, processing steps and expected results…',Custom:'Describe your goal, audience, context and desired format…'}
const qs=<E extends HTMLElement=HTMLElement>(s:string)=>document.querySelector(s) as E
const app=qs('#app'),modal=qs<HTMLDialogElement>('#popup')
const esc=(v:unknown)=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const val=(s:string)=>qs<HTMLInputElement>(s)?.value||''
let data:Data={projects:[],agents:[],tools:[],prompts:[]}
let connected=false,active=Number(localStorage.getItem('forma.project')),agentId=Number(localStorage.getItem('forma.agent'))
let compact=localStorage.getItem('forma.compact')==='1',list=localStorage.getItem('forma.list')==='1'
let dark=localStorage.getItem('forma.theme')==='dark'
let page:Page='dashboard',generation=0,noticeId=0,run:AbortController|undefined
let draft={id:0,kind:'',brief:'',body:'',name:'',source:''}
let variant=0
let turns:Turn[]=[],chatInput='',selectedTool=0
const project=()=>data.projects.find(x=>x.id===active)
const agents=()=>data.agents.filter(x=>x.project===active)
const tools=()=>data.tools.filter(x=>x.project===active)
const prompts=()=>data.prompts.filter(x=>x.project===active)
const agent=()=>agents().find(a=>a.id===agentId)
function choose(id:number,member?:number){
  if(active!==id){draft={id:0,kind:'',brief:'',body:'',name:'',source:''};chatInput=''}
  active=id
  agentId=member??(agent()?agentId:agents()[0]?.id||0)
  selectedTool=0
  localStorage.setItem('forma.project',String(active));localStorage.setItem('forma.agent',String(agentId))
}
function update(result:Data){
  data={projects:result.projects,agents:result.agents,tools:result.tools,prompts:result.prompts}
  choose(project()?.id??data.projects[0]?.id??0)
}
function notify(text:string){
  clearTimeout(noticeId)
  const node=qs('#notice');node.textContent=text;node.hidden=false
  noticeId=window.setTimeout(()=>node.hidden=true,3900)
}
function failure(error:unknown){
  const message=error instanceof Error?error.message:'Something went wrong.'
  const area=modal.open?qs('#problem'):qs('#page-error')
  if(area){area.textContent=message;area.hidden=false}
  else notify(message)
}
async function api(body:object,provider=false,signal?:AbortSignal,token?:(value:string)=>void){
  const res=await fetch(provider?'/api/classroom':'/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal})
  if(res.headers.get('content-type')?.includes('ndjson')){
    const stream=res.body!.pipeThrough(new TextDecoderStream()).getReader()
    let pending=''
    for(;;){
      const chunk=await stream.read()
      if(chunk.done)throw Error('Connection closed before the reply was saved.')
      pending+=chunk.value
      const lines=pending.split('\n');pending=lines.pop()!
      for(const line of lines){
        const event=JSON.parse(line)
        if(event.error)throw Error(event.error)
        if(event.turn)return event
        if(event.token)token?.(event.token)
      }
    }
  }
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Start the local Forma server and reload.')
  const result=await res.json()
  if(!res.ok||result.error)throw Error(result.error||'Request failed.')
  return result
}
const btn=(action:string,label:string,glyph='',style='secondary')=>`<button type="button" data-act="${action}" class="${style}">${glyph?icon(glyph,17):''}${label}</button>`
const ib=(action:string,title:string,glyph:string)=>`<button type="button" class="icon-btn" title="${esc(title)}" aria-label="${esc(title)}" data-act="${action}">${icon(glyph)}</button>`
const add=(table:Table)=>btn('new:'+table,'New '+items[table],'plus','primary')
const link=(target:string,text:string)=>btn(target,text+' '+icon('arrow',15),'','link')
const mark=(p:Project,size='')=>`<span class="mark ${p.color} ${size}">${icon(({violet:'cap',blue:'globe',orange:'custom',green:'layers',pink:'spark'} as Record<string,string>)[p.color],size?16:24)}</span>`
const promptIcon=(p:Prompt)=>`<span class="mark mini ${colors[types.indexOf(p.kind)]}">${icon(glyphs[p.kind],17)}</span>`
const options=(rows:Item[],selected:number)=>rows.map(row=>`<option value="${row.id}" ${row.id===selected?'selected':''}>${esc(row.name)}</option>`).join('')
const selectProject=()=>`<label class="select-project">${icon('folder',17)}<select id="project" aria-label="Current project">${options(data.projects,active)}</select>${icon('down',15)}</label>`
const hint=(text:string)=>`<p class="sub">${esc(text)}</p>`
const flag=()=>`<span class="signal ${connected?'on':''}"></span>${connected?'Groq connected':'Local mode'}`
const panel=(name:string,content:string,action='')=>`<section><div class="section-head"><h2>${name}</h2>${action}</div>${content}</section>`
function sidebar(){
  const nav=(target:Page)=>btn('go:'+target,labels[target],glyphs[target],'nav'+(page===target?' current':''))
  return `<div id="shade" data-act="toggle"></div><aside>
    <div class="brand"><button data-act="go:dashboard" aria-label="Forma home">${logo}<span>Forma</span></button>${ib('toggle','Collapse sidebar','panel')}</div>
    <nav>${nav('dashboard')}${nav('agents')}${nav('tools')}${nav('builder')}${nav('prompts')}${nav('chat')}</nav>
    <div class="side-label"><span>Projects</span>${ib('new:projects','New project','plus')}</div>
    <div class="side-projects">${data.projects.map(p=>`<button class="nav ${page==='project'&&p.id===active?'current':''}" data-act="open:${p.id}">${mark(p,'tiny')}<span>${esc(p.name)}</span></button>`).join('')||btn('new:projects','Create a project','plus','nav')}</div>
    <div class="side-base"><a class="nav" href="/">${icon('book',17)}Classroom AI ${icon('external',14)}</a>${nav('settings')}
    <button class="profile" data-act="go:settings"><b>SK</b><span>Sai Kiran<small>${flag()}</small></span>${icon('right',16)}</button></div>
    </aside>`
}
function toolbar(){
  return `<header>${ib('toggle','Toggle sidebar','panel')}<span class="crumb">Workspace ${icon('right',14)}</span><strong>${page==='project'?esc(project()?.name):labels[page]}</strong>
  <div class="spacer"></div><button data-act="search" class="search">${icon('search',17)}<span>Search workspace</span><kbd>Ctrl K</kbd></button>
  ${ib('theme',dark?'Light mode':'Dark mode',dark?'sun':'moon')}</header>`
}
function title(text:string,desc:string,action=''){
  return `<div class="page-head"><div><h1>${text}</h1>${desc?hint(desc):''}</div>${action}</div>`
}
function chips(hero=false){
  return '<div class="chips">'+types.map(t=>`<button type="button" data-act="kind:${t}" aria-pressed="${!hero&&draft.kind===t}">${icon(glyphs[t],18)}${t}${hero?icon('arrow',15):''}</button>`).join('')+'</div>'
}
const hero=()=>`<div class="hero">${illustration}<div class="hero-inner">
  <div class="eyebrow">${icon('spark',17)} Prompt builder</div>
  <h2>What do you want to build?</h2>
  <p>Pick a type to turn your idea into a ready-to-use prompt.</p>${chips(true)}</div></div>`
function projectCard(p:Project){
  const stats=(table:'agents'|'tools')=>{
    const n=data[table].filter(x=>x.project===p.id).length
    return `<span>${icon(glyphs[table],16)}${n} ${items[table]}${n===1?'':'s'}</span>`
  }
  return `<article class="project-card box"><button class="cover" data-act="open:${p.id}" aria-label="Open ${esc(p.name)}"></button>
    <div class="card-line">${mark(p)}${ib('manage:projects:'+p.id,'Manage '+p.name,'dots')}</div>
    <h3>${esc(p.name)}</h3>${hint(p.description||'Open this workspace to configure your agents.')}
    <div class="stats">${stats('agents')}${stats('tools')}${p.starter?'<small>Starter</small>':''}</div></article>`
}
const empty=(text:string,action:string)=>`<div class="empty box">${icon('layers',27)}<p>${text}</p>${action}</div>`
function promptRows(rows:Prompt[]){
  if(!rows.length)return empty('Save your first prompt in the builder.',btn('go:builder','Open prompt builder','spark'))
  return '<div class="box rows">'+rows.map(p=>`<div class="row"><button data-act="prompt:${p.id}">${promptIcon(p)}
    <span class="row-title">${esc(p.name)}</span><span class="kind">${p.kind}</span>
    <small>${esc(data.projects.find(x=>x.id===p.project)?.name)}</small></button>${ib('copy:'+p.id,'Copy prompt','copy')}${ib('manage:prompts:'+p.id,'Manage prompt','dots')}</div>`).join('')+'</div>'
}
function dashboard(){
  const h=new Date().getHours()
  return title('<span class="full-greeting">Good '+(h<12?'morning':h<17?'afternoon':'evening')+', Sai</span><span class="short-greeting">Hello, Sai</span>','',add('projects'))+hero()+
    panel('Projects <span class="count">'+data.projects.length+'</span>',data.projects.length?
      '<div class="projects '+(list?'list':'')+'">'+data.projects.map(projectCard).join('')+'</div>':
      empty('Create a project to organize your agents, tools and prompts.',add('projects')),
      '<div class="switcher" data-list="'+list+'">'+ib('grid','Grid view','dashboard')+ib('list','List view','list')+'</div>')+
    panel('Saved prompts',promptRows(data.prompts.slice(0,4)),link('go:prompts','View all'))
}
function members(table:'agents'|'tools'){
  const rows=table==='agents'?agents():tools()
  if(!rows.length)return empty(table==='agents'?'Create an agent to start a conversation.':'Add a tool to give your agents a new ability.',add(table))
  return '<div class="member-grid">'+rows.map(item=>{
    const isAgent='tools'in item
    const text=isAgent?item.instructions||item.personality:item.description||item.type
    const count=isAgent?item.tools.length:agents().filter(a=>a.tools.includes(item.id)).length
    return `<article class="box member"><div class="card-line"><span class="mark ${isAgent?'violet':'blue'}">${icon(glyphs[table],22)}</span>
      <div class="spacer"><h3>${esc(item.name)}</h3><small>${esc(isAgent?item.role||'Assistant':item.type)}</small></div>
      ${ib('manage:'+table+':'+item.id,'Manage '+item.name,'dots')}</div>${hint(text||'Add instructions to guide this agent.')}
      <div class="stats"><span>${count} ${isAgent?'tool':'agent'}${count===1?'':'s'}</span>
      ${isAgent?'<small>'+esc(item.model.split('/').pop())+'</small>':''}
      <div class="spacer"></div>${isAgent?btn('talk:'+item.id,'Chat','chat','link'):btn('edit:tools:'+item.id,'Configure','settings','link')}</div></article>`
  }).join('')+'</div>'
}
function detail(){
  const p=project()!
  return title(mark(p)+' '+esc(p.name),p.description,ib('manage:projects:'+p.id,'Manage project','dots'))+
    '<div class="actions">'+add('agents')+btn('new:tools','New tool','plus')+btn('go:builder','Prompt builder','spark')+'</div>'+
    (agents().length?panel('Agents',members('agents'),link('go:agents','All agents')):panel('Agents',hint('Use New agent to give your first assistant a role and instructions.')))+
    (tools().length?panel('Tools',members('tools'),link('go:tools','All tools')):panel('Tools',hint('Use New tool to add a calculator, reference notes or a text analyzer.')))+
    panel('Saved prompts',promptRows(prompts()))
}
function builder(){
  const result=draft.body?'<label class="label">Prompt name<input id="draft-name" maxlength="80" value="'+esc(draft.name)+'"></label>':''
  return title('Prompt builder','Create a prompt, refine it, then run it with an agent.',selectProject())+
    `<div class="box build"><h3>Choose a prompt type</h3>${chips()}
    <form id="build-form"><label class="label">Requirements<textarea id="brief" rows="5" maxlength="4000" ${draft.kind?'required':'disabled'} placeholder="${draft.kind?helpers[draft.kind]:'Choose a type above to start writing.'}">${esc(draft.brief)}</textarea></label>
    <div class="actions"><button class="primary" id="generate" ${draft.kind?'':'disabled'}>${icon(draft.body?'retry':'spark',17)}${draft.body?'Regenerate':'Generate prompt'}</button>
    ${connected?'<small>Using Groq</small>':btn('go:settings','Local templates · Connect Groq','','link')}</div></form></div>
    ${draft.body?`<div class="box build result"><div class="card-line"><h3>Generated prompt</h3><small>${esc(draft.source)}</small>${btn('copy','Copy','copy')}</div>
    ${result}<label class="label">Edit prompt<textarea id="output" rows="9" maxlength="12000">${esc(draft.body)}</textarea></label>
    <div class="actions">${btn('save-draft',draft.id?'Save changes':'Save prompt','save')}${draft.id?btn('save-as','Save as new'):''}<div class="spacer"></div>
    ${agents().length?`<select id="agent" aria-label="Agent to execute prompt">${options(agents(),agentId)}</select>${btn('execute','Execute','play','primary')}`:btn('new:agents','Create agent to execute','plus','primary')}</div></div>`:''}`
}
function bubble(turn:Turn){
  return `<div class="message question"><div>${esc(turn.question)}</div></div>
    <div class="message answer">${icon('agent',20)}<div><b>${esc(agent()?.name)}</b><div>${esc(turn.reply)}</div><small>${esc(turn.source)}</small></div></div>`
}
function chat(){
  const person=agent()
  if(!person)return title('Chat','Select a project and an agent.',selectProject())+empty('Create an agent in this project to start chatting.',add('agents'))
  const assigned=tools().filter(t=>person.tools.includes(t.id))
  const lead=title('Chat','',selectProject())
  return lead+`<div class="box thread"><div class="chat-toolbar">${icon('agent',21)}
    <select id="agent" aria-label="Select agent">${options(agents(),agentId)}</select><span class="spacer"></span>
    <small>${connected?esc(person.model):'Local preview'}</small>${ib('edit:agents:'+person.id,'Agent settings','settings')}</div>
    <div id="messages" role="log"><p>Loading conversation…</p></div>
    <form id="send-form"><div class="composer">
    <textarea placeholder="Message ${esc(person.name)}…" aria-label="Message" rows="3" maxlength="12000" id="message" required>${esc(chatInput)}</textarea>
    <div class="actions">${icon('tool',16)}<select id="tool" aria-label="Run a tool directly"><option value="0">${assigned.length?'Agent · '+assigned.length+' tool'+(assigned.length===1?'':'s'):'No tools assigned'}</option>${options(assigned,selectedTool)}</select>
    <div class="spacer"></div><button class="primary" id="send" title="Send message" aria-label="Send message">${icon('up')}</button></div></div>
    <small id="tool-tip">${connected?'Assigned tools are available to this agent.':'Connect Groq in Settings for AI responses. Assigned tools work locally.'}</small></form></div>`
}
function settings(){
  return title('Settings','Manage this local workspace.')+`<div class="box build"><div class="card-line"><h3>Groq connection</h3><small>${flag()}</small></div>
    ${hint('The local server shares this connection with Classroom AI. When connected, prompts, project context, recent conversation and relevant tool results can be sent to Groq.')}
    ${connected?btn('disconnect','Disconnect Groq'): `<form id="connect-form"><label class="label">New Groq key<input id="key" type="password" placeholder="gsk_…" autocomplete="off" required maxlength="180"></label><div class="actions"><button class="primary">Connect Groq</button><a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Get a key ${icon('external',14)}</a></div></form>`}
    <small>Keys entered here stay in server memory until disconnect or restart.</small></div>
    <div class="box build"><h3>Appearance</h3><div class="actions">${btn('theme','Switch to '+(dark?'light':'dark')+' mode',dark?'sun':'moon')}</div></div>`
}

function content(){
  if(page==='dashboard')return dashboard()
  if(page==='settings')return settings()
  if(!project())return title(labels[page],'')+empty('Create a project first.',add('projects'))
  if(page==='project')return detail()
  if(page==='builder')return builder()
  if(page==='chat')return chat()
  if(page==='prompts')return title('Saved prompts','View, edit or execute a saved prompt.',selectProject())+
    panel('Prompts',promptRows(prompts()),btn('go:builder','New prompt','plus','primary'))
  return title(labels[page],page==='agents'?'Define how each agent works and which tools it can use.':'Configure local tools and assign them to agents.',selectProject())+
    panel('In this project',members(page),add(page))
}
function layout(){
  document.documentElement.dataset.theme=dark?'dark':'light'
  app.classList.toggle('compact',compact)
  app.classList.remove('expanded')
}
function render(){
  generation++
  if(run){run.abort();run=undefined}
  layout()
  document.title=labels[page]+' · Forma'
  app.innerHTML=sidebar()+'<div class="main">'+toolbar()+'<main class="'+page+'"><div id="page-error" role="alert" hidden></div>'+content()+'</main></div>'
}
async function go(next:Page,execute=false){
  page=next
  history.replaceState(null,'','#'+page)
  if(modal.open)modal.close()
  render()
  window.scrollTo(0,0)
  if(page==='chat'&&agent()){
    const ticket=generation
    turns=[]
    await loadTurns()
    if(ticket===generation&&execute)await send()
  }
}
async function loadTurns(before?:number){
  const ticket=generation
  const result=await api({action:'history',project:active,agent:agentId,before})
  if(generation!==ticket)return
  const box=qs('#messages')
  const previousHeight=box.scrollHeight
  turns=before?[...result.turns,...turns]:result.turns
  box.innerHTML=(result.more?btn('earlier','Load earlier messages','','link'):'')+
    (turns.length?turns.map(bubble).join(''):`<div class="chat-blank">${icon('chat',35)}<h2>Chat with ${esc(agent()?.name)}</h2>
      ${hint(agent()?.role||'Send a message to begin.')}
      <div class="actions">${tools().filter(t=>agent()?.tools.includes(t.id)).map(t=>btn('direct:'+t.id,esc(t.name),'tool')).join('')}</div></div>`)
  box.scrollTop=before?box.scrollHeight-previousHeight:box.scrollHeight
}
async function send(){
  if(run){run.abort();return}
  const field=qs<HTMLTextAreaElement>('#message'),question=field.value.trim()
  if(!question||!agent())return
  const ticket=generation,control=run=new AbortController()
  const box=qs('#messages'),button=qs<HTMLButtonElement>('#send')
  const pending=document.createElement('div')
  pending.innerHTML=bubble({id:0,agent:agentId,question,reply:'',source:'Working…'})
  box.querySelector('.chat-blank')?.remove()
  box.append(pending);box.scrollTop=box.scrollHeight
  const output=pending.querySelector('.answer div div')!,source=pending.querySelector('small')!
  field.value=chatInput='';field.disabled=true
  button.innerHTML=icon('stop');button.title='Stop';button.setAttribute('aria-label','Stop')
  qs<HTMLSelectElement>('#tool').disabled=true
  const more=box.querySelector<HTMLButtonElement>('[data-act=earlier]')
  if(more)more.disabled=true
  try{
    const result=await api({action:'chat',agent:agentId,project:active,question,tool:selectedTool||null},false,control.signal,token=>{
      output.textContent+=token;box.scrollTop=box.scrollHeight
    })
    if(ticket!==generation)return
    turns.push(result.turn);source.textContent=result.turn.source
    output.textContent=result.turn.reply
    box.scrollTop=box.scrollHeight
  }catch(error){
    if(ticket!==generation)return
    field.value=chatInput=question;pending.remove()
    if(control.signal.aborted)notify('Stopped')
    else failure(error)
  }finally{
    if(ticket===generation){
      run=undefined
      button.innerHTML=icon('up');button.title='Send message';button.setAttribute('aria-label','Send message')
      if(more)more.disabled=false
      field.disabled=false;field.focus()
      qs<HTMLSelectElement>('#tool').disabled=false
    }
  }
}
function pop(title:string,body:string){
  modal.innerHTML=`<div class="modal-head"><h2 id="dialog-title">${esc(title)}</h2>${ib('close','Close','close')}</div><div id="problem" role="alert" hidden></div>${body}`
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  modal.querySelector<HTMLInputElement>('input:not([type=checkbox])')?.focus()
}
const input=(key:string,label:string,v='',max=80,placeholder='')=>`<label class="label">${label}<input name="${key}" value="${esc(v)}" ${key==='name'?'required':''} maxlength="${max}" placeholder="${esc(placeholder)}" autocomplete="off"></label>`
const area=(key:string,label:string,v='',max=350,placeholder='')=>`<label class="label">${label}<textarea rows="3" name="${key}" maxlength="${max}" placeholder="${esc(placeholder)}">${esc(v)}</textarea></label>`
const dropdown=(key:string,label:string,opts:string[],value='')=>`<label class="label">${label}<select name="${key}">${opts.map(o=>`<option ${o===value?'selected':''}>${esc(o)}</option>`).join('')}</select></label>`
function links(rows:Item[],selected:number[],label:string){
  return '<fieldset><legend>'+label+'</legend>'+(rows.map(row=>`<label class="check"><input name="links" type="checkbox" value="${row.id}" ${selected.includes(row.id)?'checked':''}>${esc(row.name)}</label>`).join('')||'<small>None in this project yet. You can assign these later.</small>')+'</fieldset>'
}
function configuration(type:string,value=''){
  if(type==='Calculator')return dropdown('config','Decimal places',['0','1','2','3','4','5','6','7','8'],value||'3')
  if(type==='Text analysis')return input('config','Reading speed in words per minute',value||'200',3)
  return area('config','Reference notes',value,5000,'Enter facts or instructions, one per line. The tool finds matching notes.')
}
function edit(table:Table,id?:number){
  if(table==='prompts'){openPrompt(id!);return}
  const row=data[table].find(x=>x.id===id)
  const kind=items[table]
  let fields=input('name',kind[0].toUpperCase()+kind.slice(1)+' name',row?.name)
  if(table==='projects'){
    const p=row as Project
    fields+=area('description','Description (optional)',p?.description)+
      '<fieldset><legend>Project color</legend><div class="actions">'+colors.map(c=>`<label class="swatch ${c}" title="${c}"><input type="radio" aria-label="${c}" name="color" value="${c}" ${(p?.color||'violet')===c?'checked':''}>${icon('check',16)}</label>`).join('')+'</div></fieldset>'
  }else if(table==='agents'){
    const a=row as Agent
    fields+=input('role','Role',a?.role,100,'e.g. Research assistant')+input('personality','Personality',a?.personality,320,'e.g. Curious, precise and friendly')+
      area('instructions','Instructions',a?.instructions,4000,'What should this agent do?')+dropdown('model','Groq model',models,a?.model)+links(tools(),a?.tools||[],'Assigned tools')
  }else{
    const t=row as Tool
    fields+=input('description','Description',t?.description,350,'When should agents use this tool?')+
      dropdown('type','Function',['Reference','Calculator','Text analysis'],t?.type)+'<div id="config">'+configuration(t?.type,t?.config)+'</div>'+
      links(agents(),agents().filter(a=>a.tools.includes(t?.id)).map(a=>a.id),'Assign to agents')
  }
  const payload={table,id,project:active}
  pop((id?'Edit ':'New ')+kind,`<form id="edit-form">${fields}
    <div class="footer">${btn('close','Cancel')}<button class="primary">${id?'Save changes':'Create '+kind}</button></div></form>`)
  const form=qs<HTMLFormElement>('#edit-form')
  form.onsubmit=e=>{
    e.preventDefault()
    const fd=new FormData(form)
    void busy(form,async()=>{
      const result=await api({action:'save',...payload,...Object.fromEntries(fd),links:fd.getAll('links').map(Number)})
      update(result)
      let next=page
      if(table==='projects'&&!id){choose(result.id);next='project'}
      if(table==='agents'&&!id)choose(active,result.id)
      await go(next)
      notify(id?'Changes saved':kind[0].toUpperCase()+kind.slice(1)+' created')
    })
  }
}
function manage(table:Table,id:number){
  const row=data[table].find(x=>x.id===id)!
  const ref=table+':'+id
  pop(row.name,'<div class="menu">'+btn('edit:'+ref,'Edit '+items[table],'custom','nav')+
    (table==='projects'?btn('open:'+id,'Open project','folder','nav'):'')+
    btn('confirm:'+ref,'Delete '+items[table],'trash','nav danger')+'</div>')
}
function openPrompt(id:number){
  const p=data.prompts.find(p=>p.id===id)!
  choose(p.project);draft={...p,source:'Saved prompt'}
  void go('builder')
}
function search(){
  pop('Search workspace','<input id="search" type="search" aria-label="Search" placeholder="Find projects, agents, tools and prompts"><div id="matches" class="menu"></div>')
  function show(){
    const text=val('#search').toLowerCase().trim()
    qs('#matches').innerHTML=(Object.keys(items) as Table[]).flatMap(table=>data[table].filter(r=>r.name.toLowerCase().includes(text)).map(row=>
      btn('found:'+table+':'+row.id,esc(row.name)+'<small>'+items[table]+'</small>',table==='projects'?'folder':glyphs[table],'nav')
    )).join('')||hint('No matching items.')
  }
  qs('#search').oninput=show
  show()
}
async function busy(form:HTMLElement,fn:()=>Promise<void>){
  if(form.getAttribute('aria-busy')==='true')return
  form.setAttribute('aria-busy','true')
  const buttons=[...form.querySelectorAll<HTMLButtonElement>('button:not([type=button])')]
  buttons.forEach(b=>b.disabled=true)
  try{await fn()}catch(error){failure(error)}
  finally{form.removeAttribute('aria-busy');buttons.forEach(b=>b.disabled=false)}
}
async function action(value:string){
  const [act,sub,arg]=value.split(':')
  const table=sub as Table,id=Number(arg)
  if(act==='go')return go(sub as Page)
  if(act==='open'){choose(+sub);return go('project')}
  if(act==='toggle'){
    if(innerWidth<=870)app.classList.toggle('expanded')
    else{compact=!compact;localStorage.setItem('forma.compact',compact?'1':'0');layout()}
  }
  if(act==='theme'){
    dark=!dark;localStorage.setItem('forma.theme',dark?'dark':'light');layout()
    qs('[data-act="theme"]').outerHTML=ib('theme',dark?'Light mode':'Dark mode',dark?'sun':'moon')
    if(page==='settings')qs('main [data-act=theme]').outerHTML=btn('theme','Switch to '+(dark?'light':'dark')+' mode',dark?'sun':'moon')
  }
  if(act==='search')search()
  if(act==='found'){
    const row=data[table].find(x=>x.id===id)!
    if('project'in row)choose(row.project)
    if(table==='projects'){choose(id);return go('project')}
    if(table==='prompts')return openPrompt(id)
    if(table==='agents'){choose(active,id);return go('chat')}
    await go('tools');edit(table,id)
  }
  if(act==='grid'||act==='list'){list=act==='list';localStorage.setItem('forma.list',list?'1':'0');render()}
  if(act==='close')modal.close()
  if(act==='new')edit(table)
  if(act==='edit')edit(table,id)
  if(act==='manage')manage(table,id)
  if(act==='confirm'){
    const row=data[table].find(x=>x.id===id)!
    const details={projects:'This also removes its agents, tools, saved prompts and conversations.',agents:'Its conversation will also be deleted.',tools:'It will be removed from assigned agents.',prompts:'This saved prompt will be removed.'}
    pop('Delete '+row.name+'?',hint(details[table]+' This cannot be undone.')+'<div class="footer">'+btn('close','Cancel')+btn('delete:'+table+':'+id,'Delete','trash','destructive')+'</div>')
  }
  if(act==='delete')return busy(modal,async()=>{
    update(await api({action:'delete',table,id,project:active}))
    if(table==='prompts'&&draft.id===id)draft.id=0
    await go(table==='projects'?'dashboard':page);notify('Deleted')
  })
  if(act==='talk'){choose(active,+sub);chatInput='';return go('chat')}
  if(act==='prompt')return openPrompt(+sub)
  if(act==='kind'){
    if(sub!==draft.kind)draft={id:0,kind:sub,name:'',brief:page==='builder'?draft.brief:'',body:'',source:''}
    await go('builder');qs('#brief')?.focus()
  }
  if(act==='copy'){
    const text=sub?data.prompts.find(p=>p.id===+sub)!.body:draft.body
    await navigator.clipboard.writeText(text);notify('Prompt copied')
  }
  if(act==='save-draft'||act==='save-as')return busy(qs('.result'),async()=>{
    if(!draft.name.trim()){qs('#draft-name').focus();throw Error('Give your prompt a name.')}
    const result=await api({...draft,id:act==='save-as'?undefined:draft.id||undefined,project:active,action:'save',table:'prompts'})
    update(result);draft.id=result.id;draft.source='Saved prompt'
    render();notify('Prompt saved')
  })
  if(act==='execute'){
    if(!draft.body.trim())throw Error('Enter a prompt before executing.')
    selectedTool=0;chatInput=draft.body;return go('chat',true)
  }
  if(act==='earlier')return loadTurns(turns[0].id)
  if(act==='direct'){
    const el=qs<HTMLSelectElement>('#tool')
    el.value=sub;el.dispatchEvent(new Event('change',{bubbles:true}));qs('#message').focus()
  }
  if(act==='disconnect'){
    await api({action:'disconnect'},true);connected=false;render();notify('Groq disconnected')
  }
  if(act==='reload')await start()
}
document.addEventListener('click',event=>{
  if(event.target===modal){modal.close();return}
  const target=(event.target as Element).closest<HTMLElement>('[data-act]')
  if(!target||target.closest('[aria-busy=true]'))return
  for(const node of document.querySelectorAll<HTMLElement>('#problem,#page-error'))node.hidden=true
  void action(target.dataset.act!).catch(failure)
})
document.addEventListener('input',event=>{
  const el=event.target as HTMLInputElement
  if(el.id==='brief')draft.brief=el.value
  if(el.id==='output')draft.body=el.value
  if(el.id==='draft-name')draft.name=el.value
  if(el.id==='message')chatInput=el.value
})
document.addEventListener('change',event=>{
  const el=event.target as HTMLSelectElement
  if(el.name==='type')qs('#config').innerHTML=configuration(el.value)
  if(el.id==='project'){choose(+el.value);void go(page).catch(failure)}
  if(el.id==='agent'){
    choose(active,+el.value)
    if(page==='chat'){chatInput='';void go('chat').catch(failure)}
  }
  if(el.id==='tool'){
    selectedTool=+el.value
    const t=tools().find(x=>x.id===selectedTool)
    qs('#tool-tip').textContent=t?'Run '+t.name+' locally. '+(t.type==='Calculator'?'Enter an arithmetic expression.':t.type==='Reference'?'Enter terms to find in your notes.':'Paste text to analyze.'):'Send a message to the selected agent.'
  }
})
document.addEventListener('keydown',event=>{
  if(modal.open)return
  if(event.key==='Escape')app.classList.remove('expanded')
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();search()}
  if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing&&(event.target as HTMLElement).id==='message'){
    event.preventDefault();qs<HTMLFormElement>('#send-form').requestSubmit()
  }
})
document.addEventListener('submit',event=>{
  const form=event.target as HTMLFormElement
  event.preventDefault()
  if(form.id==='edit-form')return
  qs('#page-error').hidden=true
  if(form.id==='send-form'){void send().catch(failure);return}
  const ticket=generation
  void busy(form,async()=>{
    if(form.id==='build-form'){
      if(!draft.kind||!draft.brief.trim())throw Error('Choose a type and describe your requirements.')
      const brief=draft.brief
      variant=draft.body?variant+1:0
      const response=await api({action:'draft',project:active,kind:draft.kind,brief,variant})
      if(ticket!==generation)return
      if(brief!==draft.brief){notify('Requirements changed. Generate again to use them.');return}
      draft.body=response.body;draft.source=response.source
      draft.name||=brief.replace(/\s+/g,' ').slice(0,58)
      render();qs('.result').scrollIntoView({behavior:'smooth',block:'start'})
    }
    if(form.id==='connect-form'){
      const key=val('#key');qs<HTMLInputElement>('#key').value=''
      await api({action:'connect',key},true);connected=true
      if(ticket===generation)render()
      notify('Groq connected')
    }
  })
})
async function start(){
  layout();app.innerHTML='<div class="loading">Opening workspace…</div>'
  try{
    const result=await api({action:'state'})
    connected=result.connected;update(result)
    const route=location.hash.slice(1)
    await go(Object.hasOwn(labels,route)?route as Page:'dashboard')
  }catch(error){
    app.innerHTML='<div class="loading">'+hint(error instanceof Error?error.message:'Could not open workspace.')+btn('reload','Retry','retry')+'</div>'
  }
}
void start()
