// Public desktop homepage only. Routes use approximate towns from the public feed.
const motion=matchMedia('(prefers-reduced-motion: reduce)')
const refreshAfter=60000,delay=3000,limit=5
const shortDate=(value,options)=>new Date(value+'T12:00:00Z').toLocaleDateString('en-GB',{...options,timeZone:'UTC'})
function dates({start,end}){
 const fmt={day:'numeric',month:'short'}
 if(start===end)return shortDate(start,{weekday:'short',...fmt})
 return (start.slice(0,7)===end.slice(0,7)?Number(start.slice(-2)):shortDate(start,fmt))+'–'+shortDate(end,fmt)
}
function methodLabel(methods){
 if(methods.length===1)return methods[0]
 return methods.map(m=>m.split(' ')[0]).join(' / ')
}
const symbols={'Driven':'steering','Any transport':'any','Open transport':'open','Enclosed transport':'enclosed'}
const artwork=file=>`<img alt="" draggable="false" src="/market/vehicles/${file}.svg">`
const project=([,lat,lon])=>[(lon+13)*59,(63-lat)*100]
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max))
const round=n=>Math.round(n*100)/100


const svg=(path)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
const right=svg('m9 5 7 7-7 7'),left=svg('m15 5-7 7 7 7')

function valid(j){
 const area=p=>Array.isArray(p)&&typeof p[0]==='string'&&Number.isFinite(p[1])&&Number.isFinite(p[2])
 return j&&area(j.from)&&area(j.to)&&typeof j.car==='string'&&typeof j.type==='string'&&
  Array.isArray(j.methods)&&j.methods.length>0&&j.methods.every(m=>typeof m==='string')&&
  [j.start,j.end].every(d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d))
}

// Keep a stable UK view while the selected route changes. Expand for northern
// Scotland or offshore towns. The detail dialog zooms in on the selected job.
function picture(jobs,job,overview,esc){
 const w=overview?510:400,h=overview?372:155
 const [x1,y1]=project(job.from),[x2,y2]=project(job.to)
 const mid=overview?project(['',53.28,-3.16]):[(x1+x2)/2,(y1+y2)/2]
 let scale=Math.min(2.25,87/Math.abs(y2-y1),152/Math.abs(x2-x1))
 if(overview){
  scale=.535
  for(const j of jobs)for(const place of [j.from,j.to]){
   const [x,y]=project(place)
   scale=Math.min(scale,(w/2-42)/Math.abs(x-mid[0]),(h/2-30)/Math.abs(y-mid[1]))
  }
 }
 const coords=p=>project(p).map((v,k)=>round((v-mid[k])*scale+(k?h:w)/2))
 const points=j=>[coords(j.from),coords(j.to)]
 const path=j=>'M'+points(j).map(p=>p.join(' ')).join('L')
 const pair=points(job)
 const near=Math.hypot(pair[0][0]-pair[1][0],pair[0][1]-pair[1][1])<27
 const city=([x,y],k)=>{
  const color=k?'#f76914':'#115198',name=(k?job.to:job.from)[0]
  const width=Math.min(w*.38,Array.from(name).length*(overview?8.25:7.6)+19)
  const leftSide=x===pair[1-k][0]?k===0:x<pair[1-k][0]
  const edge=near?22:16
  const tx=clamp(leftSide?x-edge-width:x+edge,7,w-width-7)
  const ty=clamp(y-6,18,h-18)
  const label=esc(name.length>21?name.slice(0,20)+'…':name)
  const fit=name.length*8>width-15?` textLength="${width-15}" lengthAdjust="spacingAndGlyphs"`:''
  const pin=near?(k?'':`<circle cy="-5" r="14" fill="#115198" stroke="white" stroke-width="2"/><text y="-1" fill="white" font-size="11">A/B</text>`):
   `<path fill="${color}" stroke="#fff" stroke-width="2" d="M0 10 Q-11-2-11-7A11 11 0 1 1 11-7Q11-2 0 10Z"/><text y="-3" fill="white" font-size="12">${k?'B':'A'}</text>`
  if(near&&k&&job.from[0]===name)return ''
  return `<g transform="translate(${x},${y})">${pin}</g><g transform="translate(${tx},${ty})"><rect y="-13" width="${width}" height="26" rx="6" fill="white" stroke="#173b5825"/><text x="${width/2}" y="5" fill="#092349" font-size="${overview?15:14}"${fit}>${label}</text></g>`
 }
 const other=overview?jobs.filter(r=>r!==job).map(r=>`<path d="${path(r)}" fill="none" stroke="#496886" stroke-width="1.7" stroke-dasharray="3 4" opacity=".48"/>${points(r).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="4.5" fill="#7492af" stroke="white" stroke-width="1.7"/>`).join('')}`).join(''):''
 const crop=coords(['',63,-13])
 return `<span class="djMapShot" aria-hidden="true" style="aspect-ratio:${w}/${h}">
  <img draggable="false" alt="" src="/market/job-areas.svg" style="width:${112100*scale/w}%;height:${160000*scale/h}%;left:${100*crop[0]/w}%;top:${100*crop[1]/h}%">
  <svg preserveAspectRatio="none" viewBox="0 0 ${w} ${h}" font-family="DD,Arial,sans-serif" font-weight="700" text-anchor="middle">
   ${other}<path d="${path(job)}" stroke="white" stroke-width="5"/>
   <path d="${path(job)}" stroke="#113f79" stroke-dasharray="4 5" stroke-linecap="round" stroke-width="2.7"/>${pair.map(city).join('')}
  </svg></span>`
}

export function registerDesktopJobs({esc,ic,vehicleMarks,arrow35}){
 if(customElements.get('desktop-live-jobs'))return
 const marker=`<h2 class="djLive"><i></i>Live jobs</h2>`
const more=`<button class="djMore" data-do="more">View more ${arrow35}</button>`
const arrows=`<span class="djSwitch"><button data-do="back" aria-label="Previous job">${left}</button><button data-do="next" aria-label="Next job">${right}</button></span>`
const stripHead=`<div class="djFeedHead">${marker}<span class="djRule"></span>${arrows}${more}</div>`

 const car=j=>esc(j.car.replace(/\bLand rover\b/g,'Land Rover').replace(/\bXc(?=\d)/g,'XC'))
 const vehicle=j=>{
  const mark=j.type==='Car'&&/\b(suv|4x4|land rover|range rover|evoque|xc\d+)\b/i.test(j.car)?'🚙':vehicleMarks[j.type]||'🚛'
  return mark.endsWith('.svg')?artwork(mark.slice(0,-4)):mark
 }
 const title=j=>`<span class="djModel"><i aria-hidden="true">${vehicle(j)}</i><strong>${car(j)}</strong></span>`
 const route=j=>`<span>${esc(j.from[0])}</span>${arrow35}<span>${esc(j.to[0])}</span>`
 const date=j=>`<span class="djWhen">${artwork('calendar')}<span>${dates(j)}</span></span>`
 const method=j=>`<span class="djWay">${artwork(j.methods.length===1&&symbols[j.methods[0]]||'any')}<span>${esc(methodLabel(j.methods))}</span></span>`
 const row=(j,i)=>`<button class="djPick" type="button" data-pick="${i}" aria-pressed="false"
  title="${car(j)} · ${esc(j.from[0])} to ${esc(j.to[0])} · ${dates(j)} · ${esc(j.methods.join(' or '))}">
  <span class="djExplorerName">${title(j)}<span class="djTowns">${route(j)}</span></span>${date(j)}${method(j)}${right}</button>`

 class DesktopJobs extends HTMLElement{
  connectedCallback(){
   this.hidden=true
   this.events=new AbortController()
   const on=(target,type,listener)=>target.addEventListener(type,listener,{signal:this.events.signal})
   this.jobs=[];this.index=0;this.visible=false;this.lastFetch=0;this.busy=false
   this.innerHTML=stripHead+`<div class="djExplorer">
    <button class="djMapView" type="button" data-do="view" aria-haspopup="dialog"></button>
    <div class="djTable"><div class="djColumns"><span>Vehicle</span><span>Collection dates</span><span>Transport</span></div></div>
   </div>`
   this.map=this.querySelector('.djMapView')
   this.table=this.querySelector('.djTable')
   this.querySelector('.djMore').setAttribute('aria-haspopup','dialog')
   on(this,'click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    const action=b.dataset.do
    if(action==='more'||action==='view')this.dialog(action==='view'?this.jobs[this.index]:null)
    else if(action==='back'||action==='next')this.select(this.index+(action==='next'?1:-1))
    else if(b.hasAttribute('data-pick'))this.select(Number(b.dataset.pick))
   })
   on(this,'pointerenter',e=>{if(e.pointerType==='mouse')clearTimeout(this.timer)})
   on(this,'pointerleave',()=>this.plan())
   on(this,'focusin',()=>this.plan())
   on(this,'focusout',()=>queueMicrotask(()=>this.plan()))
   on(motion,'change',()=>this.plan())
   on(document,'visibilitychange',()=>{
    if(!document.hidden&&Date.now()-this.lastFetch>=refreshAfter)this.refresh()
    this.plan()
   })
   this.observer=new IntersectionObserver(([entry])=>{
    this.visible=entry.isIntersecting
    this.plan()
   })
   this.observer.observe(this)
   this.refresh()
  }
  disconnectedCallback(){
   this.events.abort()
   this.observer.disconnect()
   clearTimeout(this.timer);clearTimeout(this.poll)
  }
  async refresh(){
   if(this.busy)return
   this.busy=true
   clearTimeout(this.poll)
   const signal=this.events.signal
   try{
    if(document.hidden)return
    const res=await fetch('/api/market?liveJobs=1',{signal,credentials:'omit',cache:'no-store'})
    if(!res.ok)throw Error('Jobs unavailable')
    const {jobs}=await res.json()
    if(signal.aborted)return
    if(!Array.isArray(jobs))throw Error('Invalid feed')
    const next=jobs.filter(valid).slice(0,10)
    this.lastFetch=Date.now()
    if(this.querySelector('dialog')||JSON.stringify(next)===JSON.stringify(this.jobs))return
    this.update(next)
   }catch{
    if(!signal.aborted&&!this.querySelector('dialog')&&Date.now()-this.lastFetch>2*refreshAfter)this.update([])
   }finally{
    if(!signal.aborted){this.busy=false;this.poll=setTimeout(()=>this.refresh(),refreshAfter)}
   }
  }
  update(next){
   const selected=JSON.stringify(this.jobs[this.index])
   this.jobs=next;this.hidden=!next.length
   clearTimeout(this.timer)
   if(!next.length)return
   this.querySelector('.djSwitch').hidden=next.length===1
   this.style.setProperty('--shown',Math.min(limit,next.length))
   this.start=-1
   this.select(Math.max(0,next.findIndex(j=>JSON.stringify(j)===selected)))
  }
  select(i){
   const count=this.jobs.length
   if(!count)return
   this.index=(i+count)%count
   const job=this.jobs[this.index]
   if(this.start<0||this.index<this.start||this.index>=this.start+limit){
    const focused=this.table.contains(document.activeElement)
    this.start=Math.max(0,Math.min(count-limit,Math.floor(this.index/limit)*limit))
    this.table.querySelectorAll('.djPick').forEach(el=>el.remove())
    this.table.insertAdjacentHTML('beforeend',this.jobs.slice(this.start,this.start+limit).map((j,k)=>row(j,k+this.start)).join(''))
    if(focused)this.table.querySelector('[data-pick="'+this.index+'"]').focus({preventScroll:true})
   }
   for(const item of this.table.querySelectorAll('.djPick'))item.setAttribute('aria-pressed',String(Number(item.dataset.pick)===this.index))
   this.map.innerHTML=picture(this.jobs,job,true,esc)+`<span class="djMapAction">View job ${arrow35}</span>`
   this.map.setAttribute('aria-label','View job for '+job.car+' from '+job.from[0]+' to '+job.to[0])
   if(!motion.matches)this.map.querySelector('svg').animate?.([{opacity:.35},{opacity:1}],{duration:450})
   this.plan()
  }
  plan(){
   clearTimeout(this.timer)
   if(!this.isConnected||this.jobs.length<2||motion.matches||!this.visible||document.hidden||
    this.matches(':hover')||this.querySelector(':focus-visible,dialog'))return
   this.timer=setTimeout(()=>this.select(this.index+1),delay)
  }
  dialog(job){
   const dialog=document.createElement('dialog')
   dialog.className='djPrompt'
   dialog.setAttribute('aria-labelledby','djTitle')
   const details=job?`<div class="djDialogMap">${picture(this.jobs,job,false,esc)}</div>
    <div class="djRouteText">${route(job)}</div>
    <div class="djModalRow">${title(job)}${date(job)}</div>
    <div class="djModalRow">${method(job)}<small>${esc(job.condition||'')}</small></div>`:
    `<span class="djBadge" aria-hidden="true">${ic('carCarrier')}</span>`
   dialog.innerHTML=`<button type="button" class="djClose" aria-label="Close" data-dismiss>${ic('close')}</button>
    ${details}<h2 id="djTitle">Sign in to quote</h2>
    <p>Sign in as a transporter to see all available jobs and send quotes.</p>
    <button class="cta29 djSign" type="button" data-a="m29:driver">Sign in ${arrow35}</button>
    <button class="djJoin" type="button" data-a="z:signup">Join as a transporter for free</button>
    <button class="djCloseText" type="button" data-dismiss>Back to jobs</button>`
   dialog.onclick=e=>{if(e.target===dialog||e.target.closest('[data-a],[data-dismiss]'))dialog.close()}
   dialog.onclose=()=>{dialog.remove();this.plan()}
   this.append(dialog);dialog.showModal();this.plan()
  }
 }
 customElements.define('desktop-live-jobs',DesktopJobs)
}
