export type Clip={
  id:string, title:string, started:number, seconds:number, size:number, type:string,
  withMic:boolean, complete:boolean, temporary?:boolean
}

const range=(id:string)=>IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER])
function request<T>(req:IDBRequest<T>){
  return new Promise<T>((resolve,reject)=>{
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
}
function commit(tx:IDBTransaction){
  return new Promise<void>((resolve,reject)=>{
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(tx.error)
  })
}

// Commit small segments as they arrive, so a long rehearsal doesn't have to fit in RAM.
export class Archive {
  private database?:Promise<IDBDatabase>
  private fallback=new Map<string,{clip:Clip,tail:Blob[]}>()
  private open(){
    return this.database??=new Promise<IDBDatabase>((resolve,reject)=>{
      const open=indexedDB.open('classroom-recordings',1)
      open.onupgradeneeded=()=>{
        open.result.createObjectStore('clips',{keyPath:'id'})
        open.result.createObjectStore('parts')
      }
      open.onsuccess=()=>resolve(open.result)
      open.onerror=()=>reject(open.error)
    })
  }
  async append(clip:Clip,seq:number,part?:Blob){
    if(!this.fallback.has(clip.id)){
      try{
        const db=await this.open()
        const tx=db.transaction(['clips','parts'],'readwrite')
        if(part)tx.objectStore('parts').put(part,[clip.id,seq])
        tx.objectStore('clips').put(clip)
        await commit(tx)
        return true
      }catch{
        this.fallback.set(clip.id,{clip,tail:[]})
      }
    }
    const local=this.fallback.get(clip.id)!
    local.clip={...clip,temporary:true}
    if(part)local.tail.push(part)
    return false
  }
  async list():Promise<Clip[]>{
    const all=new Map<string,Clip>()
    try{
      const db=await this.open()
      const entries=await request<Clip[]>(db.transaction('clips').objectStore('clips').getAll())
      for(const clip of entries)all.set(clip.id,clip)
    }catch{/* Private browsing can restrict storage. Completed clips remain in memory. */}
    for(const [id,{clip}] of this.fallback)all.set(id,clip)
    return Array.from(all.values()).sort((a,b)=>b.started-a.started)
  }
  async video(clip:Clip){
    let parts:Blob[]=[]
    try{
      const db=await this.open()
      parts=await request<Blob[]>(db.transaction('parts').objectStore('parts').getAll(range(clip.id)))
    }catch{/* The entire recording may be in memory. */}
    const file=new Blob([...parts,...this.fallback.get(clip.id)?.tail??[]],{type:clip.type})
    if(!file.size||file.size!==clip.size)throw new Error('Recording unavailable')
    return file
  }
  async remove(id:string){
    try{
      const db=await this.open()
      const tx=db.transaction(['clips','parts'],'readwrite')
      tx.objectStore('clips').delete(id)
      tx.objectStore('parts').delete(range(id))
      await commit(tx)
    }catch(error){if(!this.fallback.has(id))throw error}
    this.fallback.delete(id)
  }
}
