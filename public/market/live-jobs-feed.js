// Shared by the two public homepage layouts. Never read the signed-in marketplace
// snapshot here. Only the anonymous, town-level feed can populate this cache.
const key='moveamotor:public-jobs:v1'
const interval=60000, maxAge=2*interval, retry=15000
const ukDate=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Europe/London'})
const day=time=>ukDate.format(time)
const date=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)
const area=p=>Array.isArray(p)&&typeof p[0]==='string'&&Number.isFinite(p[1])&&Number.isFinite(p[2])
function publicRows(rows){
 if(!Array.isArray(rows))throw Error('Invalid jobs response')
 const jobs=[]
 for(const row of rows){
  if(!row)continue
  const {from,to,car,type,methods,condition,start,end}=row
  if(!area(from)||!area(to)||typeof car!=='string'||typeof type!=='string'||type in Object.prototype||
   !Array.isArray(methods)||!methods.length||!methods.every(m=>typeof m==='string')||!date(start)||!date(end))continue
  jobs.push({from:from.slice(0,3),to:to.slice(0,3),car,type,methods,start,end,
   condition:typeof condition==='string'?condition:undefined})
  if(jobs.length===10)break
 }
 return jobs
}
function usable(entry,now){
 return entry&&Number.isFinite(entry.time)&&entry.time<=now&&now-entry.time<maxAge&&day(entry.time)===day(now)
}
function restore(){
 try{
  const entry=JSON.parse(sessionStorage.getItem(key))
  if(usable(entry,Date.now()))return {time:entry.time,jobs:publicRows(entry.jobs)}
  if(entry)sessionStorage.removeItem(key)
 }catch{/* Storage is optional in private browsing. */}
}
let recent=restore(),pending
async function request(){
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),10000)
 try{
  const res=await fetch('/api/market?liveJobs=1',{signal:controller.signal,credentials:'omit',cache:'no-store'})
  if(!res.ok)throw Error('Jobs unavailable')
  const jobs=publicRows((await res.json()).jobs)
  recent={time:Date.now(),jobs}
  try{sessionStorage.setItem(key,JSON.stringify(recent))}catch{/* Keep the in-memory copy. */}
  return recent
 }catch{return null}
 finally{clearTimeout(timeout)}
}
function refresh(){
 // The page, a quick return and a change of viewport can all share one request.
 if(!pending)pending=request().finally(()=>{pending=null})
 return pending
}
function fresh(){
 const now=Date.now()
 return usable(recent,now)&&now-recent.time<interval
}

// The public homepage starts this module early, alongside the hero and app files.
if(!document.hidden&&!fresh())refresh()

export function watchLiveJobs(element,signal,show){
 let timer,busy=false,last
 function display(rows){
  const data=JSON.stringify(rows)
  if(last===data)return
  // A dialog, held touch or keyboard selection must not be interrupted.
  if(show(rows)===false)return
  last=data
  element.removeAttribute('aria-busy')
  element.hidden=!rows.length
 }
 async function check(){
  if(signal.aborted||busy)return
  clearTimeout(timer)
  if(document.hidden)return
  if(usable(recent,Date.now()))display(recent.jobs)
  if(!fresh()){
   busy=true
   const result=await refresh()
   busy=false
   if(signal.aborted||document.hidden)return
   if(result)display(result.jobs)
   else if(!usable(recent,Date.now()))display([])
  }
  timer=setTimeout(check,fresh()?Math.max(1,recent.time+interval-Date.now()):retry)
 }
 document.addEventListener('visibilitychange',check,{signal})
 signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
 check()
}
