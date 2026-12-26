const paths:Record<string,string>={
  dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  agent:'<rect x="4" y="7" width="16" height="13" rx="4"/><path d="M12 7V3h-2m-2 10v2m8-2v2M2 12v3m20-3v3"/>',
  tool:'<path d="m14 6 4 4 3-3a6 6 0 0 1-7.9 7.1l-6.3 6.3a2.3 2.3 0 0 1-3.2-3.2l6.3-6.3A6 6 0 0 1 17 3Z"/>',
  chat:'<path d="M7 20 3 21l1.2-4.2A9 9 0 1 1 7 20Z"/><path d="M8 11h.01m4 0h.01m4 0h.01" stroke-width="2.8"/>',
  spark:'<path d="M10 4Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 4Z"/><path d="M19 2v6m-3-3h6"/>',
  file:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8m-8 4h6"/>',
  custom:'<path d="m3 21 5-1L21 7l-4-4L4 16l-1 5Zm11-15 4 4M4 16l4 4"/>',
  settings:'<path d="m9 4 .7-2h4.6l.7 2 2 1.2 2-.3 2.3 4-1.4 1.5v3.2l1.4 1.5-2.3 4-2-.3-2 1.2-.7 2H9.7L9 20l-2-1.2-2 .3-2.3-4 1.4-1.5v-3.2L2.7 8.9l2.3-4 2 .3Z"/><circle cx="12" cy="12" r="3.4"/>',
  plus:'<path d="M5 12h14M12 5v14"/>',panel:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  moon:'<path d="M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
  right:'<path d="m9 6 6 6-6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',
  arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',up:'<path d="M12 20V4m-7 7 7-7 7 7"/>',
  external:'<path d="M5 19 19 5M6 5h13v13"/>',
  dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.3"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16a2 2 0 0 1-1-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  play:'<path d="M6 4v16l14-8z"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  retry:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  layers:'<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  cap:'<path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v7"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
  save:'<path d="M5 3h14v18l-7-4-7 4z"/>',
  bolt:'<path d="m14 2-11 12h8l-1 8 11-12h-8z"/>'
}
export const icon=(key:string,size=19)=>'<svg class="ico" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.8" aria-hidden="true">'+paths[key]+'</svg>'
export const logo='<svg width="33" height="35" viewBox="0 0 36 36" aria-hidden="true"><path d="M2 11 18 2l16 9-16 9Z" fill="#805bf7"/><path d="m2 18 6-3.4 10 5.7 10-5.7 6 3.4-16 9Z" fill="#6241df"/><path d="m2 25 6-3.4 10 5.7 10-5.7 6 3.4-16 9Z" fill="#4427b7"/></svg>'
const plate=(y:number,color:string)=>`<g transform="translate(0 ${y})">
  <path d="M-112 0v12q0 5 10 11l89 48q13 7 26 0l89-48q10-6 10-11V0" fill="url(#rim)" stroke="#ac93ff"/>
  <path d="M-103-10-13-58q13-7 26 0l90 48q19 10 0 20L13 58q-13 7-26 0l-90-48q-19-10 0-20Z" fill="url(#${color})" stroke="#ded4ff" stroke-width="1.4"/>
  <path d="M-93 0-10-45q10-5 20 0L93 0 10 45q-10 5-20 0Z" stroke="#fff" stroke-opacity=".32" fill="none"/>
  <path d="m-91 24 17 9m-11-6 5 3" stroke="#f4edff" stroke-width="2" stroke-linecap="round"/></g>`
export const illustration=`<svg class="hero-art" viewBox="0 0 540 260" aria-hidden="true">
<defs>
 <linearGradient id="rim"><stop stop-color="#462294"/><stop offset=".49" stop-color="#8858ff"/><stop offset=".51" stop-color="#321090"/><stop offset="1" stop-color="#573bd6"/></linearGradient>
 <linearGradient id="plate" x2=".8" y2="1"><stop stop-color="#4932b8"/><stop offset=".6" stop-color="#8152ff"/><stop offset="1" stop-color="#b498ff"/></linearGradient>
 <linearGradient id="top" x2=".6" y2=".9"><stop stop-color="#f5ecff"/><stop offset=".42" stop-color="#c0a9ff"/><stop offset="1" stop-color="#7844ff"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="#7950ff"/><stop offset="1" stop-color="#7041f8" stop-opacity="0"/></radialGradient>
</defs>
<ellipse fill="url(#halo)" cx="291" cy="141" rx="245" ry="170"/>
<g transform="translate(290 93)">
<g fill="none" stroke="#b9a2ff" opacity=".68"><path d="m-65 4-76-41h-66l-61-33M-48 42l-119 64h-62l-52 29M-84 23l-76 40h-73m267-19 137 73h76M80 28l93-50h78M41-18l121-65h73" stroke-dasharray="4 5"/>
<path d="M-102 39-213-21h-80M42 37l130 69h100M70 72l77 41v36M42-27l117-63v-30m-201 191-120 63h-60M96 15l83-46h90"/></g>
${[[-207,-37],[-233,63],[-167,106],[171,117],[173,-22],[147,149],[-213,-21],[159,-90]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4" stroke="#c7b7ff" fill="#6e4ed2"/>`).join('')}
${plate(78,'plate')}${plate(39,'plate')}${plate(0,'top')}
<path d="M-7-34Q4-8 50-2Q7 5-7 30Q-18 5-62-2Q-17-8-7-34Z" fill="white"/>
<path d="M39-26Q42-17 58-15Q42-12 39-4Q35-12 20-15Q36-17 39-26Z" fill="#fff"/>
${[[-168,7,1],[133,54,.84],[182,2,.62],[-119,-64,.55],[-107,120,.56],[108,-43,.6],[-243,27,.45]].map(([x,y,s])=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0-12Q2-2 10 0Q2 2 0 12Q-1 2-10 0Q-1-2 0-12" fill="#f6efff"/>`).join('')}
</g></svg>`
