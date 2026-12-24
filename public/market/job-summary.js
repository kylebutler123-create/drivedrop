'use strict'
window.openJobSummary=function(root,{request,esc,ic,modal,closeModal}){
 const api='/api/admin/job-summary'
 const q=s=>root.querySelector(s)
 const all=s=>[...root.querySelectorAll(s)]
 const stamp=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
 const format=d=>stamp.format(new Date(d))
 const date=d=>format(d).split(',')[0]
 const description=x=>`${x.jobs} transport · ${x.scrap} scrap`
 const labels={scheduled:'Scheduled',cancelled:'Cancelled',sending:'Sending',sent:'Sent',unconfirmed:'Delivery unconfirmed',partial:'Partly sent',skipped:'Skipped'}
 let data,busy=false
 function group(scrap){
  const list=data.listings.filter(x=>x.scrap===scrap)
  const label=scrap?'Scrap vehicles':'Transport jobs'
  return `<section class="jsGroup" data-kind="${scrap?'scrap':'jobs'}">
   <div class="jsLine"><h3>${label} <span>${list.length}</span></h3>
    ${list.length&&!data.pending?`<button type="button" class="jsLink" data-all aria-label="Select all ${label.toLowerCase()}">Select all</button>`:''}</div>
   ${list.map(x=>`<label class="jsItem">
    <input type="checkbox" value="${esc(x.id)}" data-listing ${data.pending?'disabled':''} ${data.pending?.ids.includes(x.id)?'checked':''}>
    <span><strong>${esc(x.vehicle)}</strong><span>${esc(x.route)}</span>
    <small>${esc(x.dates)}${x.info?' · '+esc(x.info):''}</small>
    <small>Posted ${date(x.posted)}${x.lastSent?' · Emailed '+date(x.lastSent):''}</small></span>
   </label>`).join('')||`<p>No available ${label.toLowerCase()}.</p>`}
  </section>`
 }
 function history(){
  return `<section class="block26 jsCard"><div class="jsLine"><h2>Recent summaries</h2><button type="button" class="jsLink" id="jsRefresh">Refresh</button></div>
  ${data.history.length?data.history.map(x=>`<div class="jsLine jsLog">
    <div><strong>${labels[x.status]}</strong><small>${format(x.startedAt||x.scheduledAt||x.createdAt)} UK</small></div>
    <div>${description(x)}${x.removed?` · ${x.removed} removed`:''}<small>${['scheduled','cancelled'].includes(x.status)?x.recipients+' eligible at review':x.accepted+' of '+x.recipients+' accepted for delivery'}</small></div>
   </div>`).join(''):'<p>One-off emails will appear here.</p>'}</section>`
 }
 function compose(){
  const p=data.pending
  if(p){
   const missing=p.ids.filter(id=>!data.listings.some(j=>j.id===id)).length
   return `<h2>${p.status==='scheduled'?'Scheduled once':'Sending now'}</h2>
    <strong>${format(p.startedAt||p.scheduledAt)} UK</strong><p>${description(p)} selected</p>
    ${missing?`<p>${missing} no longer available and will be skipped.</p>`:''}
    ${p.status==='scheduled'?'<p>To change the listings or time, cancel this email first. Your available choices will stay selected.</p><button class="btn" type="button" id="jsCancel">Cancel schedule</button>':'<p>Refresh the history to check progress.</p>'}`
  }
  return `<div class="jsLine"><h2>Your email</h2><button class="jsLink" type="button" id="jsClear">Clear</button></div>
   <div class="jsTotal" aria-live="polite"><strong id="jsCount"></strong><span id="jsDetails"></span></div>
   <p><b>${data.recipients} eligible transporter${data.recipients===1?'':'s'}</b> with job emails switched on.</p>
   <h3>When to send</h3>
   <div class="jsTiming"><label><input type="radio" name="summaryWhen" value="now" checked>Send now</label>
    <label><input type="radio" name="summaryWhen" value="later">Schedule once</label></div>
   <div id="jsWhen" hidden><label>UK date and time<input id="jsTime" type="datetime-local"></label>
   <small>Checked every minute. We’ll recheck availability and email preferences before sending.</small></div>
   <button type="button" class="btn primary" id="jsReview" disabled>Preview email ${ic('right')}</button>
   <small>${data.enabled?'You’ll confirm before anything is sent or scheduled.':'Sending is unavailable. You can still preview the email.'}</small>`
 }
 function draw(message='',ids=[]){
  root.innerHTML=`<div class="jsLayout">
   <section class="block26 jsCard"><div class="jsLine"><h2>Choose listings</h2><span class="jsTag">${data.listings.length} available</span></div>
    ${group(false)}${group(true)}</section>
   <div class="jsSide"><section class="block26 jsCard">
    <p class="jsResult" role="status" id="jsStatus">${esc(message)}</p>${compose()}</section></div>
  </div>${history()}`
  q('#jsRefresh').onclick=()=>load('',selected())
  if(data.pending){
   if(q('#jsCancel'))q('#jsCancel').onclick=()=>{
    const pending=data.pending
    modal('Cancel scheduled email?',`<div class="jsReviewBox"><p>The summary for ${format(pending.scheduledAt)} UK will be cancelled.</p>
      <button type="button" class="btn primary" id="jsStop">Cancel schedule</button><button type="button" class="btn" data-a="close">Keep scheduled</button></div>`)
    document.querySelector('#jsStop').onclick=()=>submit({action:'cancel',id:pending.id},pending.ids)
   }
   return
  }
  all('[data-listing]').forEach(box=>{box.checked=ids.includes(box.value);box.onchange=update})
  all('[data-all]').forEach(b=>b.onclick=()=>{
   const items=[...b.closest('.jsGroup').querySelectorAll('input')],next=items.some(x=>!x.checked)
   items.forEach(x=>x.checked=next)
   update()
  })
  q('#jsClear').onclick=()=>{all('[data-listing]').forEach(x=>x.checked=false);update()}
  all('[name=summaryWhen]').forEach(r=>r.onchange=update)
  q('#jsTime').oninput=update
  q('#jsReview').onclick=review
  update()
 }
 function selected(){return all('[data-listing]:checked').map(x=>x.value)}
 function later(){return q('[name=summaryWhen]:checked').value==='later'}
 function update(){
  if(!q('#jsReview'))return
  const count=selected().length,scrap=all('[data-kind=scrap] input:checked').length
  q('#jsCount').textContent=`${count} listing${count===1?'':'s'} selected`
  q('#jsDetails').textContent=description({jobs:count-scrap,scrap})
  all('[data-all]').forEach(b=>{
   const g=b.closest('.jsGroup'),action=g.querySelector('input:not(:checked)')?'Select all':'Clear'
   b.textContent=action
   b.setAttribute('aria-label',action+' '+(g.dataset.kind==='jobs'?'transport jobs':'scrap vehicles'))
  })
  q('#jsWhen').hidden=!later()
  q('#jsReview').disabled=busy||!count||(later()&&!q('#jsTime').value)
  q('#jsClear').disabled=!count
 }
 function notice(message){
  const p=q('#jsStatus')
  if(p){p.textContent=message;p.scrollIntoView({block:'nearest'})}
 }
 async function review(){
  if(busy)return
  busy=true
  const draft={ids:selected(),when:later()?q('#jsTime').value:null}
  update()
  try{
   const p=await request(api,{action:'preview',...draft})
   if(!root.isConnected)return
   const scheduled=!!p.scheduledAt
   const title=scheduled?`Schedule for ${format(p.scheduledAt)} UK`:`Send now to ${p.recipients}`
   modal('Email preview',`<div class="jsReviewBox">
    <strong>${esc(p.subject)}</strong>
    <iframe sandbox="" title="Summary email" id="jsEmail" referrerpolicy="no-referrer"></iframe>
    <p>${description(p)} · ${p.recipients} eligible transporter${p.recipients===1?'':'s'}</p>
    ${scheduled?'<small>Only these listings can be included. Changed or unavailable listings are skipped. The recipient count may change before sending.</small>':''}
    ${data.enabled&&p.recipients?`<button type="button" class="btn primary" id="jsConfirm">${title}</button>`:'<p>Sending is unavailable.</p>'}
    <button type="button" class="btn" data-a="close" id="jsBack">Back to selection</button>
   </div>`)
   document.querySelector('#jsEmail').srcdoc=p.html.replace(/<a href=/g,'<a tabindex="-1" data-link=')
   const confirm=document.querySelector('#jsConfirm')
   if(confirm)confirm.onclick=()=>submit({action:'confirm',...draft,id:p.id,snapshot:p.snapshot,confirmed:true})
  }catch(e){notice(e.message)}
  finally{busy=false;update()}
 }
 async function submit(body,ids=[]){
  if(busy)return
  busy=true
  closeModal()
  root.inert=true
  notice(body.action==='cancel'?'Cancelling…':body.when?'Scheduling…':'Sending…')
  try{
   const r=await request(api,body)
   const message=r.status==='cancelled'?'Schedule cancelled.':r.status==='scheduled'?`Scheduled once for ${format(r.scheduledAt)} UK.`:
    `${labels[r.status]}. ${r.accepted} accepted for delivery.${r.status==='unconfirmed'?' Check delivery before sending again.':''}`
   await load(message,ids)
  }catch(e){
   await load(e.message,body.ids||ids)
   if(body.when&&q('#jsTime')){
    q('[value=later]').checked=true
    q('#jsTime').value=body.when
   }
  }
  finally{busy=false;root.inert=false;update()}
 }
 async function load(message='',ids=[]){
  try{data=await request(api);if(root.isConnected)draw(message,ids)}
  catch(e){root.innerHTML=`<p role="alert">${esc(message)} ${esc(e.message)}</p><button type="button" class="btn">Refresh</button>`;q('button').onclick=()=>load('',ids)}
 }
 load()
}
