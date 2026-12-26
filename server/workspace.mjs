import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {streamChat,draftPrompt,execute,invalid,required,optional,oneOf} from './inference.mjs'

const models=['openai/gpt-oss-20b','openai/gpt-oss-120b']
const kinds=['Project','Agent','Tool','Custom']
const types=['Reference','Calculator','Text analysis']
const tables=['projects','agents','tools','prompts']

function seed(db){
  const templates=[
    ['Classroom AI','Practice teaching with a curious student and a lesson coach.','violet',
      [['Meera','Student','Curious and direct','Respond as a student with a short answer and one genuine question.'],['Lesson coach','Teaching coach','Patient and constructive','Find an unclear assumption and suggest a concrete demonstration.']],
      [['Lesson notes','Reference','Look up the teaching framework.','Begin with a prediction, show a concrete example, then ask the learner to explain it back.'],['Math helper','Calculator','Calculate arithmetic examples.','3']],
      ['Agent','Create a curious student','Play the role of a curious student learning about fractions. Explain your current thinking in two sentences and ask one question about comparing equal pieces.']],
    ['Research desk','Organize source notes and turn open questions into a research plan.','blue',
      [['Analyst','Research assistant','Precise and inquisitive','Separate evidence, inference and uncertainty. Do not invent sources.']],
      [['Research notes','Reference','Review the evidence checklist.','For each claim, identify who made it, the date, the supporting evidence and a limitation.']],
      ['Project','Plan a research sprint','Design a five-day research plan to learn how students prepare for public speaking. Include interview questions, milestones and a way to synthesize the findings.']],
    ['Writing studio','Draft, refine and check the clarity of your writing.','orange',
      [['Editor','Copy editor','Warm and concise','Preserve the meaning. Prefer active voice, specific examples and plain language.'],['Outline partner','Writer','Imaginative','Offer three different outlines, each with a clear takeaway.']],
      [['Word count','Text analysis','Measure the length of a draft.','200'],['Style guide','Reference','Check the writing style.','Lead with the main idea. Use short paragraphs. End with one clear action.']],
      ['Custom','Review a rough draft','Ask for my draft first. Then identify its central claim, flag three places to simplify, and propose a more readable version.']]
  ]
  for(const [name,description,color,agents,tools,prompt] of templates){
    const project=db.prepare('INSERT INTO projects(name,description,color,starter) VALUES(?,?,?,1)').run(name,description,color).lastInsertRowid
    const ids=tools.map(t=>db.prepare('INSERT INTO tools(project,name,type,description,config) VALUES(?,?,?,?,?)').run(project,...t).lastInsertRowid)
    for(const a of agents){
      const agent=db.prepare('INSERT INTO agents(project,name,role,personality,instructions,model) VALUES(?,?,?,?,?,?)').run(project,...a,models[0]).lastInsertRowid
      for(const tool of ids)db.prepare('INSERT INTO assignments VALUES(?,?)').run(agent,tool)
    }
    db.prepare('INSERT INTO prompts(project,kind,name,body,brief) VALUES(?,?,?,?,?)').run(project,...prompt,prompt[1])
  }
}

export function workspace(filename,withStarters=true){
  if(!filename){
    const root=resolve('.workspace')
    mkdirSync(root,{recursive:true})
    filename=resolve(root,'studio.sqlite')
  }
  const db=new DatabaseSync(filename)
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000;')
  function atomic(fn){
    db.exec('BEGIN IMMEDIATE')
    try{const value=fn();db.exec('COMMIT');return value}
    catch(error){db.exec('ROLLBACK');throw error}
  }
  if(!db.prepare('PRAGMA user_version').get().user_version)atomic(()=>{
    db.exec(`
      CREATE TABLE projects(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,description TEXT,color TEXT,starter INTEGER DEFAULT 0);
      CREATE TABLE agents(id INTEGER PRIMARY KEY AUTOINCREMENT,project INTEGER REFERENCES projects ON DELETE CASCADE,name TEXT,role TEXT,personality TEXT,instructions TEXT,model TEXT);
      CREATE TABLE tools(id INTEGER PRIMARY KEY AUTOINCREMENT,project INTEGER REFERENCES projects ON DELETE CASCADE,name TEXT,type TEXT,description TEXT,config TEXT);
      CREATE TABLE assignments(agent INTEGER REFERENCES agents ON DELETE CASCADE,tool INTEGER REFERENCES tools ON DELETE CASCADE,PRIMARY KEY(agent,tool));
      CREATE TABLE prompts(id INTEGER PRIMARY KEY AUTOINCREMENT,project INTEGER REFERENCES projects ON DELETE CASCADE,name TEXT,kind TEXT,brief TEXT,body TEXT);
      CREATE TABLE turns(id INTEGER PRIMARY KEY AUTOINCREMENT,agent INTEGER REFERENCES agents ON DELETE CASCADE,question TEXT,reply TEXT,source TEXT);
      CREATE INDEX timeline ON turns(agent,id);
      PRAGMA user_version=1;
    `)
    if(withStarters)seed(db)
  })
  const all=(query,...args)=>db.prepare(query).all(...args)
  const run=(query,...args)=>db.prepare(query).run(...args)
  function find(table,id,project){
    if(!Number.isSafeInteger(id)||id<=0)invalid('Choose a valid item first.')
    const row=db.prepare('SELECT * FROM '+table+' WHERE id=?').get(id)
    if(!row||project!==undefined&&row.project!==project)invalid('This item is unavailable. Refresh your workspace.')
    return row
  }
  function state(){
    const links=all('SELECT * FROM assignments')
    const agents=all('SELECT * FROM agents ORDER BY id').map(a=>({...a,tools:links.filter(l=>l.agent===a.id).map(l=>l.tool)}))
    return {projects:all('SELECT * FROM projects ORDER BY starter, CASE WHEN starter=1 THEN id ELSE -id END'),agents,
      tools:all('SELECT * FROM tools ORDER BY id'),prompts:all('SELECT * FROM prompts ORDER BY id DESC')}
  }
  function save(data){
    const table=oneOf(data.table,tables),name=required(data.name,80,'Name')
    const project=table==='projects'?undefined:find('projects',data.project).id
    if(data.id!=null)find(table,data.id,project)
    const fields={name}
    if(table==='projects'||table==='tools')fields.description=optional(data.description,350)
    if(table==='projects'){
      fields.color=oneOf(data.color,['violet','blue','orange','pink','green'])
      fields.starter=0
    }
    if(table==='agents'){
      Object.assign(fields,{role:optional(data.role,100),personality:optional(data.personality,320),
        instructions:optional(data.instructions,4000),model:oneOf(data.model,models)})
    }
    if(table==='tools'){
      fields.type=oneOf(data.type,types)
      fields.config=optional(data.config,5000)
      if(fields.type==='Calculator'&&!/^[0-8]$/.test(fields.config))invalid('Choose a precision from 0 to 8.')
      if(fields.type==='Text analysis'&&(!/^\d{2,3}$/.test(fields.config)||+fields.config<50||+fields.config>600))invalid('Reading speed must be 50–600 words per minute.')
    }
    if(table==='prompts'){
      Object.assign(fields,{kind:oneOf(data.kind,kinds),brief:optional(data.brief,4000),body:required(data.body,12000,'Prompt')})
    }
    const assigned=table==='agents'||table==='tools'
    if(assigned){
      if(!Array.isArray(data.links))invalid('Check the selected assignments.')
      for(const id of data.links)find(table==='agents'?'tools':'agents',id,project)
    }
    if(project)fields.project=project
    const keys=Object.keys(fields),values=Object.values(fields)
    let id=data.id
    if(id)run('UPDATE '+table+' SET '+keys.map(k=>k+'=?').join(',')+' WHERE id=?',...values,id)
    else id=run('INSERT INTO '+table+' ('+keys.join(',')+') VALUES ('+keys.map(()=>'?').join(',')+')',...values).lastInsertRowid
    if(assigned){
      const column=table==='agents'?'agent':'tool'
      run('DELETE FROM assignments WHERE '+column+'=?',id)
      for(const other of new Set(data.links))run('INSERT INTO assignments VALUES (?,?)',...(column==='agent'?[id,other]:[other,id]))
    }
    return id
  }
  const busy=new Set()
  async function handle(data,options={}){
    const {key,request=fetch,emit=()=>{},signal}=options
    if(data.action==='state')return {...state(),connected:!!key}
    if(data.action==='save')return {id:atomic(()=>save(data)),...state()}
    if(data.action==='delete'){
      const table=oneOf(data.table,tables)
      find(table,data.id,table==='projects'?undefined:find('projects',data.project).id)
      run('DELETE FROM '+table+' WHERE id=?',data.id)
      return state()
    }
    if(data.action==='draft'){
      const project=data.project?find('projects',data.project):null
      return draftPrompt({kind:oneOf(data.kind,kinds),brief:required(data.brief,4000,'Requirements'),
        project,variant:Number.isSafeInteger(data.variant)?data.variant:0},key,request,signal)
    }
    const project=find('projects',data.project)
    const agent=find('agents',data.agent,project.id)
    if(data.action==='history'){
      const before=Number.isSafeInteger(data.before)?data.before:Number.MAX_SAFE_INTEGER
      const turns=all('SELECT * FROM turns WHERE agent=? AND id<? ORDER BY id DESC LIMIT 41',agent.id,before)
      return {turns:turns.slice(0,40).reverse(),more:turns.length>40}
    }
    if(data.action!=='chat')invalid('Unknown operation.')
    if(busy.has(agent.id))invalid('This agent is already responding.')
    const question=required(data.question,12000,'Message')
    const tools=all('SELECT tools.* FROM tools JOIN assignments ON tools.id=assignments.tool WHERE agent=? AND project=?',agent.id,project.id)
    const history=all('SELECT question,reply,source FROM turns WHERE agent=? ORDER BY id DESC LIMIT 8',agent.id).reverse()
    busy.add(agent.id)
    try{
      let reply='',source
      const write=token=>{reply+=token;emit({token})}
      if(data.tool!=null){
        const tool=tools.find(t=>t.id===data.tool)
        if(!tool)invalid('This tool is not assigned to the selected agent.')
        source=tool.name+' · Local tool'
        write(execute(tool,question))
      }else source=await streamChat({agent,project,tools,history,question},key,request,signal,write)
      if(signal?.aborted||!reply.trim())invalid('No reply received. Please try again.')
      find('agents',agent.id,project.id)
      const id=run('INSERT INTO turns(agent,question,reply,source) VALUES(?,?,?,?)',agent.id,question,reply,source).lastInsertRowid
      return {turn:{id,agent:agent.id,question,reply,source}}
    }finally{busy.delete(agent.id)}
  }
  return {handle,close:()=>db.close()}
}
