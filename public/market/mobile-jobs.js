// Loaded by the small-screen public homepage only. The feed contains no account or job IDs.
const delay=3000,refreshAfter=60000
const motion=matchMedia('(prefers-reduced-motion: reduce)')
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

// Choose label positions together, so neither label obscures a pin or the other town.
function positions(points,names,large){
 const size=large?5:9
 const candidates=points.map(([x,y],index)=>{
  const width=Math.min(large?68:70,Math.max(14,names[index].length*size*.53+2))
  const list=[]
  for(let py=10;py<=90;py+=2){
   const edge=large?48:Math.sqrt(48**2-(Math.abs(py-50)+size*.55)**2)
   const room=edge-width/2
   if(room<0)continue
   for(const ideal of [x,x-width/2-size,x+width/2+size,50]){
    const px=clamp(ideal,50-room,50+room)
    if(points.some(([a,b])=>Math.abs(px-a)<width/2+size*.8&&Math.abs(py-b)<size*1.5))continue
    const dist=Math.hypot(Math.max(0,Math.abs(px-x)-width*.42),py-y)
    list.push({x:round(px),y:py,width,dist:dist+Math.abs(px-x)*.1})
   }
  }
  return list.sort((a,b)=>a.dist-b.dist)
 })
 let best=Infinity,pair
 for(const a of candidates[0]){
  if(a.dist>=best)break
  for(const b of candidates[1]){
   if(a.dist+b.dist>=best)break
   if(Math.abs(a.y-b.y)<size*1.3&&Math.abs(a.x-b.x)<(a.width+b.width)/2+1)continue
   pair=[a,b];best=a.dist+b.dist;break
  }
 }
 return pair||[{x:50,y:19,width:64},{x:50,y:81,width:64}]
}

function areaMap(job,esc,large=false,compact=false){
 const areas=[job.from,job.to],names=areas.map(a=>a[0])
 const [[ax,ay],[bx,by]]=areas.map(project)
 const distance=Math.hypot(bx-ax,by-ay)
 const scale=Math.min(large?2:1.7,(compact?46:large?69:56)/(distance||1))
 const left=(ax+bx)/2*scale-50,top=(ay+by)/2*scale-50
 const near=distance*scale<(large?9:15)
 const p=near?[[50,50],[50,50]]:[[ax,ay],[bx,by]].map(([x,y])=>[round(x*scale-left),round(y*scale-top)])
 const pos=positions(p,names,large)
 const path='M'+p[0].join(' ')+'L'+p[1].join(' ')
 const pins=p.map(([x,y],i)=>near&&i?'':`<g transform="translate(${x} ${y}) scale(${large ? 0.52 : 1})">
  <path fill="${i?'#f97316':'#105292'}" stroke="white" stroke-width="1.2" d="M0 8 Q-6 2 -6 -1 A6 6 0 1 1 6 -1 Q6 2 0 8Z"/>
  <text y="1" font-size="${near?4.8:7}" fill="white">${near?'A/B':i?'B':'A'}</text></g>`).join('')
 const labels=pos.map(({x,y,width},i)=>{
  if(near&&i&&names[0]===names[1])return ''
  const label=names[i]
  const font=large?5:9
  const fit=label.length*font*.56>width?' textLength="'+width+'" lengthAdjust="spacingAndGlyphs"':''
  return `<text x="${x}" y="${y+font*.32}" font-size="${font}"${fit} fill="#102d4c" stroke="white"
   stroke-width="${large?1:2.3}" paint-order="stroke" stroke-linejoin="round">${esc(label)}</text>`
 }).join('')
 return `<span class="ljMap" aria-hidden="true">
  <img draggable="false" alt="" src="/market/job-areas.svg" style="width:${round(1121*scale)}%;left:${round(-left)}%;top:${round(-top)}%">
  <svg viewBox="0 0 100 100" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700">
   <path d="${path}" stroke="#fff" stroke-width="3"/><path d="${path}" stroke="#164981" stroke-width="1.55" stroke-dasharray="2 3" stroke-linecap="round"/>${pins}${labels}
  </svg></span>`
}

export function registerJobs({esc,vehicleMarks,ic,arrow35}){
 if(customElements.get('mobile-live-jobs'))return
 class MobileJobs extends HTMLElement{
  connectedCallback(){
   const events=new AbortController()
   this.events=events
   const on=(node,type,handler)=>node.addEventListener(type,handler,{signal:events.signal})
   this.visible=true
   this.held=false
   this.loading=false
   this.paused=false
   this.index=0
   this.jobs=[]
   this.hidden=true
   this.innerHTML=`<h2 id="liveJobsTitle"><i aria-hidden="true"></i>Live jobs</h2>
    <div class="ljFeed"><div class="ljWindow" role="region" aria-labelledby="liveJobsTitle"><div class="ljRows"></div></div></div>
    <button type="button" class="ljMore" aria-haspopup="dialog"><span>View more</span>${arrow35}</button>`
   this.window=this.querySelector('.ljWindow')
   this.rows=this.querySelector('.ljRows')
   this.more=this.querySelector('.ljMore')
   this.resize=new ResizeObserver(()=>this.size())
   this.resize.observe(this)
   this.resize.observe(this.more)
   on(motion,'change',()=>this.render())
   this.observer=new IntersectionObserver(([entry])=>{
    this.visible=entry.isIntersecting
    this.plan()
   })
   this.observer.observe(this)
   on(this,'click',e=>{
    if(e.target.closest('.ljMore'))return this.details(null,false)
    const item=e.target.closest('[data-live-row]')
    if(item)this.details(this.jobs[Number(item.dataset.liveRow)],!!e.target.closest('.ljRoute'))
   })
   on(this.window,'keydown',e=>{
    if(e.key===' '&&e.target===this.window&&this.rolling){
     e.preventDefault();this.paused=!this.paused;this.plan()
    }else if(['ArrowUp','ArrowDown'].includes(e.key)&&this.rolling){
     e.preventDefault();this.window.focus({preventScroll:true})
     this.advance(e.key==='ArrowUp'?1:-1)
    }
   })
   on(this.window,'focusin',()=>this.plan())
   on(this.window,'focusout',()=>queueMicrotask(()=>this.plan()))
   on(this.window,'pointerdown',()=>{this.held=true;this.plan()})
   const release=()=>{if(this.held){this.held=false;this.plan()}}
   for(const event of ['pointerup','pointercancel','blur'])on(window,event,release)
   on(document,'visibilitychange',()=>{
    if(!document.hidden&&Date.now()-this.lastFetch>=refreshAfter)this.refresh()
    this.plan()
   })
   this.refresh()
  }
  disconnectedCallback(){
   this.events.abort()
   this.observer.disconnect()
   this.resize.disconnect()
   clearTimeout(this.timer);clearTimeout(this.poll)
   this.finish()
  }
  async refresh(){
   if(this.loading)return
   this.loading=true
   clearTimeout(this.poll)
   const signal=this.events.signal
   try{
    if(document.hidden)return
    const res=await fetch('/api/market?liveJobs=1',{signal,credentials:'omit',cache:'no-store'})
    if(!res.ok)throw Error('Feed unavailable')
    const {jobs}=await res.json()
    if(signal.aborted||!Array.isArray(jobs))return
    this.lastFetch=Date.now()
    const next=jobs.slice(0,10)
    if(this.querySelector('dialog')||this.held||this.window.querySelector('button:focus-visible'))return
    if(JSON.stringify(next)===JSON.stringify(this.jobs))return
    this.jobs=next
    this.hidden=!next.length
    this.render()
   }catch{
    if(!signal.aborted&&!this.querySelector('dialog')&&Date.now()-this.lastFetch>2*refreshAfter){
     this.hidden=true;this.jobs=[];this.render()
    }
   }finally{
    if(!signal.aborted){this.loading=false;this.poll=setTimeout(()=>this.refresh(),refreshAfter)}
   }
  }
  row(i){
   const job=this.jobs[i],{car,type,from,to,methods}=job
   const mark=type==='Car'&&/\b(suv|4x4|land rover|range rover|evoque)\b/i.test(car)?'🚙':vehicleMarks[type]||'🚛'
   const vehicle=mark.endsWith('.svg')?artwork(mark.slice(0,-4)):mark
   const route=esc(from[0]+' to '+to[0])
   const method=methodLabel(methods)
   return `<article class="ljRow" data-live-row="${i}">
    <button type="button" class="ljRoute" aria-label="Enlarge ${route} map" aria-haspopup="dialog">${areaMap(job,esc)}</button>
    <button type="button" class="ljInfo" aria-label="View job for ${esc(car)} from ${route}, ${dates(job)}, ${esc(method)}" aria-haspopup="dialog">
     <span class="ljModel${car.length>13?' ljLong':''}"><i aria-hidden="true">${vehicle}</i><strong>${esc(car)}</strong></span>
     <span class="ljDate"><i aria-hidden="true">${artwork('calendar')}</i>${dates(job)}</span>
     <span class="ljMethod"><i aria-hidden="true">${artwork(methods.length===1?symbols[method]:'any')}</i><b>${esc(method)}</b></span>
    </button><span class="ljRule" aria-hidden="true"></span></article>`
  }
  render(){
   this.finish()
   const count=this.jobs.length
   this.rolling=count>3&&!motion.matches&&typeof this.rows.animate==='function'
   this.classList.toggle('ljRolling',this.rolling)
   this.classList.toggle('ljManual',count>3&&!this.rolling)
   this.window.tabIndex=count>3?0:-1
   if(this.rolling)this.window.setAttribute('aria-description','Space pauses or resumes rotation. Use the up and down arrows to browse.')
   else this.window.removeAttribute('aria-description')
   this.index=0
   this.rows.innerHTML=this.jobs.slice(0,this.rolling?4:count).map((_,i)=>this.row(i)).join('')
   this.window.scrollTop=0
   this.size()
   this.plan()
  }
  size(){
   if(!this.jobs.length||!this.clientWidth)return
   const pitch=clamp(Math.round((this.clientWidth-2)*.285/2)*2,92,150)
   if(this.pitch!==pitch)this.finish()
   this.pitch=pitch
   this.style.setProperty('--lj-row',pitch+'px')
   this.style.setProperty('--lj-peek',Math.round(pitch*.64)+'px')
   this.style.setProperty('--lj-link',(this.more.offsetWidth+3)+'px')
  }
  plan(){
   clearTimeout(this.timer)
   if(!this.isConnected||!this.visible||!this.rolling||this.paused||this.held||document.hidden||
    this.querySelector('dialog')||this.window.querySelector('button:focus-visible'))return
   this.timer=setTimeout(()=>this.advance(1),delay)
  }
  finish(){
   for(const a of this.animations||[])a.cancel()
   this.animations=[]
   this.rows.querySelector('.ljLeaving')?.remove()
  }
  advance(direction){
   if(!this.rolling)return
   this.finish()
   const count=this.jobs.length,up=direction===1
   this.index=(this.index+direction+count)%count
   const old=up?this.rows.firstElementChild:this.rows.lastElementChild
   old.inert=true;old.classList.add('ljLeaving',up?'ljAbove':'ljBelow')
   this.rows.insertAdjacentHTML(up?'beforeend':'afterbegin',this.row((this.index+(up?3:0))%count))
   // All rows accelerate together. Only the row crossing the heading keeps
   // travelling after the others settle, at the same speed, until fully hidden.
   const pitch=this.pitch,slide=1120,ramp=280,speed=pitch/(slide-ramp)
   const extra=this.rows.getBoundingClientRect().top-this.getBoundingClientRect().top-
    parseFloat(getComputedStyle(this).getPropertyValue('--lj-overlap'))+1
   const travel=slide+extra/speed,run=speed*ramp/2
   const point=(y,t,easing='linear')=>({transform:'translate3d(0,'+y+'px,0)',offset:t/travel,easing})
   const play=(node,frames)=>{
    const animation=node.animate(frames,{duration:travel,direction:up?'normal':'reverse',fill:'both'})
    this.animations.push(animation)
   }
   const crossing=up?old:this.rows.firstElementChild
   for(const row of this.rows.children){
    const end=row===crossing?travel:slide
    const top=row===crossing?-extra:0
    const base=up?0:-pitch
    play(row,[
     point(base+pitch,0,'cubic-bezier(.33333333,0,.66666667,.33333333)'),
     point(base+pitch-run,ramp),
     point(base+top+run,end-ramp,'cubic-bezier(.33333333,.66666667,.66666667,1)'),
     point(base+top,end),point(base+top,travel)
    ])
   }
   play(crossing.querySelector('.ljRule'),[
    {offset:0,opacity:1},{offset:slide*.72/travel,opacity:1},
    {offset:slide/travel,opacity:0},{offset:1,opacity:0}
   ])
   const first=this.animations[0]
   first.onfinish=()=>{if(this.animations[0]===first)this.finish()}
   this.plan()
  }
  details(job,mapOnly){
   const dialog=document.createElement('dialog')
   dialog.className='ljDialog'
   dialog.setAttribute('aria-labelledby','ljTitle')
   const draw=large=>{
    if(!job){
     dialog.innerHTML=`<div class="ljPanel ljPrompt">
      <button class="ljClose" type="button" aria-label="Close">${ic('close')}</button>
      <span class="ljCarrier" aria-hidden="true">${ic('carCarrier')}</span>
      <h2 id="ljTitle">Sign in to quote</h2>
      <p>Sign in as a transporter to see all available jobs and send quotes.</p>
      <button type="button" class="ljSign" data-a="m29:driver">Sign in${arrow35}</button>
      <button type="button" class="ljJoin" data-a="z:signup">Join as a transporter for free</button>
     </div>`
     dialog.querySelector('.ljClose').onclick=()=>dialog.close()
     return
    }
    dialog.innerHTML=`<div class="ljPanel">
     <button class="ljClose" type="button" aria-label="Close">${ic('close')}</button>
     <span class="ljCap">Live job</span>
     <h2 id="ljTitle">${large?'Approximate route':esc(job.car)}</h2>
     ${large?areaMap(job,esc,true):'<button class="ljZoom" type="button" aria-label="Enlarge route map">'+areaMap(job,esc,true,true)+ic('expand')+'</button>'}
     <div class="ljAreas"><div>Collection area<strong>${esc(job.from[0])}</strong></div><div>Delivery area<strong>${esc(job.to[0])}</strong></div></div>
     ${large?'<p>Town areas only. The line shows the direction of travel, not the road route.</p><button class="ljBack" type="button">View job</button>':
      `<dl><div><dt>Collection dates</dt><dd>${dates(job)}</dd></div>
       ${job.condition?'<div><dt>Drive condition</dt><dd>'+esc(job.condition)+'</dd></div>':''}
       <div><dt>Transport type</dt><dd>${esc(job.methods.join(' or '))}</dd></div></dl>
       <button type="button" class="ljSign" data-a="m29:driver">Sign in to quote</button>
       <button type="button" class="ljJoin" data-a="z:signup">Join as a transporter for free</button>`}
     </div>`
    dialog.querySelector('.ljClose').onclick=()=>dialog.close()
    dialog.querySelector(large?'.ljBack':'.ljZoom').onclick=()=>draw(!large)
    dialog.scrollTop=0
    dialog.querySelector('.ljClose').focus({preventScroll:true})
   }
   dialog.onclick=e=>{if(e.target===dialog||e.target.closest('[data-a]'))dialog.close()}
   dialog.onclose=()=>{dialog.remove();this.plan()}
   draw(mapOnly)
   this.append(dialog);dialog.showModal();this.plan()
  }
 }
 customElements.define('mobile-live-jobs',MobileJobs)
}
