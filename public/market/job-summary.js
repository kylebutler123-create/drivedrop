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
 let data,busy=false,sms=false
 if(root.id==='jobTextReach'){
  async function loadReach(){
   try{
    const report=await request(api+'?recipients=1')
    if(root.isConnected)showRecipients(root,report,esc,loadReach)
   }catch{
    if(!root.isConnected)return
    root.innerHTML='<p role="alert">Could not load job text recipients.</p><button type="button" class="jsLink">Retry</button>'
    root.querySelector('button').onclick=loadReach
   }
  }
  return loadReach()
 }
 const money=n=>'£'+Number(n).toFixed(2)
 const cost=n=>money(n*data.sms.smsPence/100)
 const pending=()=>sms?null:data.pending
 function group(scrap){
  const list=data.listings.filter(x=>x.scrap===scrap)
  const label=scrap?'Scrap vehicles':'Transport jobs'
  return `<section class="jsGroup" data-kind="${scrap?'scrap':'jobs'}">
   <div class="jsLine"><h3>${label} <span>${list.length}</span></h3>
    ${list.length&&!pending()?`<button type="button" class="jsLink" data-all aria-label="Select all ${label.toLowerCase()}">Select all</button>`:''}</div>
   ${list.map(x=>`<label class="jsItem">
    <input type="checkbox" value="${esc(x.id)}" data-listing ${pending()?'disabled':''} ${pending()?.ids.includes(x.id)?'checked':''}>
    <span><strong>${esc(x.vehicle)}</strong><span>${esc(x.route)}</span>
    <small>${esc(x.dates)}${x.info?' · '+esc(x.info):''}</small>
    <small>Posted ${date(x.posted)}${x.lastSent?' · Emailed '+date(x.lastSent):''}</small></span>
   </label>`).join('')||`<p>No available ${label.toLowerCase()}.</p>`}
  </section>`
 }
 function history(){
  if(sms)return `<section class="block26 jsCard"><div class="jsLine"><h2>Recent job texts</h2><button type="button" class="jsLink" id="jsRefresh">Refresh</button></div>
    ${data.sms.history.map(x=>`<div class="jsLine jsLog">
     <div><strong>${x.complete?'Submitted':'Check delivery'}</strong><small>${format(x.sentAt)} UK</small></div>
     <div>${x.accepted} of ${x.quantity} accepted<small>${x.rejected} rejected · ${x.quantity-x.accepted-x.rejected} unconfirmed</small></div>
    </div>`).join('')||'<p>One-off job and scrap texts will appear here.</p>'}</section>`
  return `<section class="block26 jsCard"><div class="jsLine"><h2>Recent summaries</h2><button type="button" class="jsLink" id="jsRefresh">Refresh</button></div>
  ${data.history.length?data.history.map(x=>`<div class="jsLine jsLog">
    <div><strong>${labels[x.status]}</strong><small>${format(x.startedAt||x.scheduledAt||x.createdAt)} UK</small></div>
    <div>${description(x)}${x.removed?` · ${x.removed} removed`:''}<small>${['scheduled','cancelled'].includes(x.status)?x.recipients+' eligible at review':x.accepted+' of '+x.recipients+' accepted for delivery'}</small></div>
   </div>`).join(''):'<p>One-off emails will appear here.</p>'}</section>`
 }
 function compose(){
  if(sms){
   const s=data.sms
   return `<div class="jsLine"><h2>Your text</h2><button class="jsLink" type="button" id="jsClear">Clear</button></div>
    <div class="jsTotal" aria-live="polite"><strong id="jsCount"></strong><span id="jsDetails"></span></div>
    <p><b>${s.recipients} eligible transporter${s.recipients===1?'':'s'}</b> with service texts on.
    ${s.unverified?`Includes ${s.unverified} unverified mobile${s.unverified===1?'':'s'} for general updates only.`:''}</p>
    <div class="jsLine"><strong>Estimated cost</strong><strong>${cost(s.recipients)}</strong></div>
    <small>One text each, with a link to the selected listings. ${s.available} texts available for announcements within the shared ${money(s.maxCost)} monthly limit.</small>
    <button type="button" class="btn primary" id="jsReview" disabled>Preview text ${ic('right')}</button>
    <small>${!s.enabled?'Text sending is unavailable.':!s.recipients?'No eligible numbers.':s.recipients>s.available?'This group exceeds the remaining allowance.':'You’ll confirm before sending. Texts are sent once, immediately.'}</small>`
  }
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
  root.innerHTML=`<div class="jsChannels" role="group" aria-label="Send by">
   <button type="button" data-summary-channel="email" aria-pressed="${!sms}">${ic('mail')} Email${data.pending?' · '+labels[data.pending.status]:''}</button>
   <button type="button" data-summary-channel="sms" aria-pressed="${sms}">${ic('chat')} Text message</button>
   </div>${sms&&data.sms.accounts?'<section class="block26 jobReach" aria-label="Job text recipients"></section>':''}<div class="jsLayout">
   <section class="block26 jsCard"><div class="jsLine"><h2>Choose listings</h2><span class="jsTag">${data.listings.length} available</span></div>
    ${group(false)}${group(true)}</section>
   <div class="jsSide"><section class="block26 jsCard">
    <p class="jsResult" role="status" id="jsStatus">${esc(message)}</p>${compose()}</section></div>
  </div>${history()}`
  if(q('.jobReach'))showRecipients(q('.jobReach'),data.sms,esc)
  q('#jsRefresh').onclick=()=>{if(!busy)load('',selected())}
  all('[data-summary-channel]').forEach(b=>b.onclick=()=>{
   if(busy||sms===(b.dataset.summaryChannel==='sms'))return
   const saved=pending()?[]:selected()
   sms=!sms
   draw('',saved)
   q('[data-summary-channel][aria-pressed=true]').focus({preventScroll:true})
  })
  if(pending()){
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
  if(!sms)q('#jsTime').oninput=update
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
  q('#jsClear').disabled=!count
  if(sms){
   const s=data.sms
   q('#jsReview').disabled=busy||!count||!s.enabled||!s.recipients||s.recipients>s.available
   return
  }
  q('#jsWhen').hidden=!later()
  q('#jsReview').disabled=busy||!count||(later()&&!q('#jsTime').value)
 }
 function notice(message){
  const p=q('#jsStatus')
  if(p){p.textContent=message;p.scrollIntoView({block:'nearest'})}
 }
 async function reviewText(){
  const ids=selected()
  const p=await request(api,{action:'previewText',ids})
  if(!root.isConnected)return
  modal('Text preview',`<div class="jsReviewBox">
   <strong>${description(p)} · ${p.quantity} transporter${p.quantity===1?'':'s'} · ${money(p.cost)}</strong>
   <div class="jsTextBubble">${esc(p.body)}</div>
   <small>One text per number. The link shows selected listings that are still open after sign-in.
   ${p.unverified?`Includes ${p.unverified} unverified mobile${p.unverified===1?'':'s'}.`:''}</small>
   <label class="jsCheck"><input id="jsPermission" type="checkbox">I’ve checked permission to send this listing update to this group. Service settings alone don’t give marketing consent.</label>
   <button type="button" class="btn primary" id="jsConfirm" disabled>Send ${p.quantity} text${p.quantity===1?'':'s'} now</button>
   <button type="button" class="btn" data-a="close">Back to selection</button>
  </div>`)
  const check=document.querySelector('#jsPermission'),confirm=document.querySelector('#jsConfirm')
  check.onchange=()=>{confirm.disabled=!check.checked}
  confirm.onclick=()=>check.checked&&submit({action:'sendText',ids,id:p.id,quantity:p.quantity,confirmed:true})
 }
 async function review(){
  if(busy)return
  busy=true
  update()
  try{
   if(sms)return await reviewText()
   const draft={ids:selected(),when:later()?q('#jsTime').value:null}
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
   const message=body.action==='sendText'?
    `${r.accepted} accepted for delivery. ${r.rejected} rejected. ${r.unconfirmed} unconfirmed.${r.unconfirmed?' Check delivery before sending again.':''}`:r.status==='cancelled'?'Schedule cancelled.':r.status==='scheduled'?`Scheduled once for ${format(r.scheduledAt)} UK.`:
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

function showRecipients(panel,report,esc,refresh){
 const rows=report.accounts
 const n=report.recipients, total=rows.length, out=total-n
 const general=report.unverified, confirmed=n-general
 const badges={verified:'Verified mobile',general:'General updates only',jobs:'Job and scrap alerts only'}
 const sizes=[confirmed,general,out]
 const parts=['Verified','General updates only','Excluded']
 const groupCounts=new Map()
 for(const r of rows)if(r.category==='excluded'){
  const primary=r.reasons[0]||'Not eligible'
  groupCounts.set(primary,(groupCounts.get(primary)||0)+1)
 }
 const summary=Array.from(groupCounts,([key,num])=>`${esc(key)} (${num})`).join(' · ')
 panel.innerHTML=`<div class="jrHeading"><div><h2>Job text recipients</h2>
  <p><strong>${n} of ${total}</strong> active transporters eligible</p></div>
  <div class="jrActions">${refresh?'<button type="button" class="jsLink" data-jr-refresh>Refresh</button>':''}
  <button type="button" data-jr-toggle aria-expanded="false" aria-controls="jrAccounts">View breakdown</button></div></div>
  <div class="jrMeter" aria-hidden="true">${sizes.map((v,i)=>`<i class="jrTone${i}" style="width:${total?100*v/total:0}%"></i>`).join('')}</div>
  <div class="jrKey">${sizes.map((v,i)=>`<span><i class="jrTone${i}"></i><b>${v}</b> ${parts[i]}</span>`).join('')}</div>
  ${out?`<p class="jrNote">${summary}</p>`:''}
  <div id="jrAccounts" hidden>
    <div class="jrFilters"><label>Find a transporter<input type="search" maxlength="100" placeholder="Name or last 4 digits" autocomplete="off"></label>
    <label>Show<select><option value="all">All (${total})</option><option value="included">Included (${n})</option><option value="excluded">Excluded (${out})</option><option value="verified">Verified (${confirmed})</option><option value="limited">General updates only (${general})</option></select></label></div>
    <small>Unverified numbers can receive limited updates only. This does not verify ownership or grant marketing permission.</small>
    <p role="status" class="jrMatches"></p>
    <ul class="jrRows" aria-label="Transporter eligibility"></ul>
  </div>`
 const get=q=>panel.querySelector(q)
 const drawer=get('#jrAccounts'),search=get('input'),filter=get('select'),toggle=get('[data-jr-toggle]')
 function render(){
  const query=search.value.trim().toLocaleLowerCase('en-GB')
  const results=rows.filter(r=>{
   const key=r.category
   const matches=filter.value==='all'||filter.value===key||
    (filter.value==='included'&&key!=='excluded')||
    (filter.value==='limited'&&(key==='jobs'||key==='general'))
   return matches&&(!query||r.name.toLocaleLowerCase('en-GB').includes(query)||r.ending?.includes(query))
  })
  get('.jrMatches').textContent=results.length?`${results.length} transporter${results.length===1?'':'s'}`:'No matching transporters'
  get('.jrRows').innerHTML=results.map(r=>{
   const excluded=r.category==='excluded'
   return `<li><div><b>${esc(r.name)}</b>${r.ending?`<small>Mobile ending ${esc(r.ending)}</small>`:''}</div>
    <div><span class="jrPill ${excluded?'jrOut':''}">${excluded?'Excluded':'Included'}</span>
    <small>${esc(excluded?r.reasons.join(' · '):badges[r.category])}</small></div></li>`
  }).join('')
 }
 search.oninput=filter.onchange=render
 toggle.onclick=()=>{
  drawer.hidden=!drawer.hidden
  toggle.setAttribute('aria-expanded',String(!drawer.hidden))
  toggle.textContent=drawer.hidden?'View breakdown':'Hide breakdown'
  if(drawer.hidden)get('.jrRows').replaceChildren()
  else render()
 }
 if(refresh)get('[data-jr-refresh]').onclick=()=>{
  get('[data-jr-refresh]').disabled=true
  get('[data-jr-refresh]').textContent='Refreshing…'
  refresh()
 }
}
