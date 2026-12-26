export type Level='No signal'|'Too quiet'|'Good level'|'Too loud'
export type Reading={db:number,level:Level}
export const silent:Reading={db:-70,level:'No signal'}

// dBFS describes input amplitude relative to digital full scale, not room loudness.
export function readLevel(samples:Float32Array):Reading{
  let energy=0,peak=0
  for(const s of samples){
    energy+=s*s
    peak=Math.max(peak,Math.abs(s))
  }
  const db=Math.min(0,Math.max(-70,10*Math.log10(energy/Math.max(1,samples.length))))
  const level=peak>=.98||db>=-6?'Too loud':db< -55?'No signal':db< -38?'Too quiet':'Good level'
  return {db,level}
}

export class Signal {
  current=silent
  history=Array<Reading>(48).fill(silent)
  private hold=0
  clear(){this.current=silent;this.history.fill(silent);this.hold=0}
  add(samples:Float32Array,now:number){
    const reading=readLevel(samples)
    this.history.shift()
    this.history.push(reading)
    // Keep brief peaks legible between syllables without holding a stale reading.
    if(now>=this.hold||reading.level==='Too loud'||(this.current.level!=='Too loud'&&reading.db>=this.current.db)){
      this.current=reading
      this.hold=now+(reading.level==='Too loud'?850:380)
    }
  }
}
