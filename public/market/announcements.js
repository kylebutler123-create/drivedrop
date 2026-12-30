'use strict'
// Admin only. Selecting a channel or reviewing a draft never contacts a provider.
window.openMoveAnnouncements=function(root,{request,esc,ic,modal,closeModal,updateUsage}){
 const api='/api/admin/announcements'
 const labels={jobAlerts:'Transporter job alerts',all:'All customers and transporters',customers:'Customers only',transporters:'Transporters only',transporterNotices:'Transporters · general service notices',self:'Test to myself'}
 const money=value=>'£'+Number(value).toFixed(2)
 const textPrice=n=>n*data.smsPence<100?(n*data.smsPence).toFixed(2)+'p':money(n*data.smsPence/100)
 const time=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'})
 const q=s=>root.querySelector(s)
 let data,busy=false,offset=0
 root.innerHTML=`<div class="annLayout">
  <section class="block26 annCard">
   <h2>New announcement</h2>
   <div class="annChannels" role="group" aria-label="Send by">
    <button type="button" data-channel="email" aria-pressed="true">${ic('mail')}Email</button>
    <button type="button" data-channel="sms" aria-pressed="false">${ic('chat')}Text message</button>
   </div>
   <label>Send to<select id="annTo">${['all','customers','transporters'].map(k=>`<option value="${k}">${labels[k]}</option>`).join('')}</select></label>
   <label id="annSubjectField">Subject<input id="annSubject" autocomplete="off" type="text" placeholder="What is changing?" maxlength="120"></label>
   <label>Message<textarea id="annBody" maxlength="4000" rows="6" placeholder="Explain the update and any action people need to take."></textarea></label>
   <small id="annCount"></small>
   <b id="annCompact"></b>
   <div class="annBtns">
    <button type="button" class="btn" id="annTest" disabled>Preview a test</button>
    <button type="button" class="btn primary" id="annReview" disabled>Review announcement ${ic('right')}</button>
   </div>
   <p id="annResult" role="status"></p>
  </section>
  <aside class="annSide">
   <section class="block26 annCard" id="annReach" aria-live="polite">Checking eligible accounts…</section>
   <section class="block26 annCard" id="annBalance"></section>
  </aside>
 </div>
 <section class="block26 annCard annHistory">
  <div class="annLine"><h2>Sending history</h2><button type="button" class="annLink" id="annReload">Refresh</button></div>
  <p>Accepted means the provider took the message for delivery. Arrival in the inbox or on the phone is unconfirmed.</p>
  <div id="annRows"></div>
 </section>`
 let channel='email'
 const subject=q('#annSubject'),body=q('#annBody'),to=q('#annTo'),review=q('#annReview'),test=q('#annTest'),status=q('#annResult')
 function refreshView(){
  const sms=channel==='sms'
  q('#annSubjectField').hidden=sms
  root.querySelectorAll('[data-channel]').forEach(b=>b.setAttribute('aria-pressed',String(channel===b.dataset.channel)))
  const length=body.value.trim().length
  const bad=sms&&/[^a-zA-Z0-9 £!"#$%&'()*+,./:;<=>?@_\n-]/.test(body.value.trim())
  const long=sms&&length>147
  const counter=q('#annCount')
  counter.classList.toggle('annWarn',!!(long||bad))
  counter.textContent=sms?(length+' / 147 · “MoveAMotor - ” is added automatically.'+(long?' Shorten the message to fit one text.':'')+(bad?' Use plain letters and punctuation. Remove emojis and special characters.':'')):length+' / 4,000 characters'
  if(!data)return
  const existing=to.querySelector('option[value="transporterNotices"]')
  const verified=to.querySelector('option[value="transporters"]')
  verified.textContent=sms?'Transporters ('+data.groups.transporters.sms+') · verified mobiles only':labels.transporters
  if(sms&&data.groups.transporterNotices?.unverified){
   const label='Transporters ('+data.groups.transporterNotices.sms+') · general service notices'
   if(existing)existing.textContent=label
   else to.add(new Option(label,'transporterNotices'))
  }else if(existing){
   if(to.value==='transporterNotices')to.value='transporters'
   existing.remove()
  }
  const notices=to.value==='transporterNotices'
  const group=data.groups[to.value],n=group[channel]
  q('#annCompact').textContent=n+' recipient'+(n===1?'':'s')+(sms?' · '+textPrice(n)+' incl. VAT':' · Email')
  const enabled=data.enabled[channel]
  const issue=!enabled?'Sending is unavailable for this channel.':!n?
   (sms?'No eligible mobile numbers yet. Choose email to reach verified addresses.':'No eligible email addresses for this group.'):
   sms&&n>data.available?'This group exceeds the available allowance. Choose email or a smaller group.':''
  const invalid=!length||long||bad||(!sms&&!subject.value.trim())||busy||!enabled
  review.disabled=!!issue||invalid
  test.disabled=invalid||!data.self[channel]||(sms&&!data.available)
  q('#annReach').innerHTML=`<h2>Recipients</h2>
    <div class="annLine"><strong class="annNumber">${n} <small>of ${group.total}</small></strong>
     <span class="annTag">${sms?'Text message':'Email'}</span></div>
    ${notices?`<p><b>${n-group.unverified} verified · ${group.unverified} unverified</b><br>Uses the current UK mobile on each eligible account. If a number changes after review, review the notice again. Accounts with texts switched off are excluded.</p>`:
      `<p>${sms?'Verified UK mobiles only. Accounts with the relevant texts switched off are excluded.':'Verified email addresses only. Each recipient gets a separate email.'}</p>`}
    ${sms&&!notices&&data.groups.transporterNotices?.unverified?`<p class="annInfo">For a general service update to all ${data.groups.transporterNotices.sms} eligible transporters, choose “Transporters (${data.groups.transporterNotices.sms}) · general service notices”.</p>`:''}
    <div class="annLine annRule"><b>${sms?'Estimated cost incl. VAT':'SMS allowance used'}</b><strong>${sms?textPrice(n):'None'}</strong></div>
    ${issue?`<p class="annWarn">${esc(issue)}</p>`:''}
    <p class="${notices?'annWarn':'annInfo'}">${notices?'General notices only. Leave out private details, security codes and promotions. Use Job summaries for job and scrap alerts.':'Use for essential service updates only. Exclude promotions, offers and advertising.'}</p>`
  const u=data.usage
  q('#annBalance').innerHTML=`<div class="annLine"><h2>SMS budget</h2><b>${money(u.estimated)} of ${money(u.maxCost)}</b></div>
   <progress aria-label="Monthly SMS usage" value="${u.used}" max="${u.cap}"></progress>
   <p>${u.cap-u.used} of ${u.cap} texts left this month</p>
   <b>${data.available} available for announcements now</b>
   <p>We keep the last 5 texts each day and 50 each month for verification, recovery and quote alerts. A test text uses one credit.</p>`
 }
 function history(){
  const list=q('#annRows')
  list.innerHTML=data.history.map(h=>{
   const sms=h.channel==='sms'
   const unknown=h.quantity-h.accepted-h.rejected
   return `<details><summary><span><b>${esc(labels[h.audience])} · ${sms?'Text':'Email'}</b><small>${time.format(new Date(h.sentAt))} · ${h.quantity} recipient${h.quantity===1?'':'s'}${sms?' · Est. '+textPrice(h.quantity):''}</small></span>
    <span class="annTag ${unknown||h.rejected?'annAttention':''}">${h.pending?'Sending':h.accepted+' / '+h.quantity+' accepted'}</span></summary>
    <p>${h.accepted} accepted · ${h.rejected} rejected · ${unknown} unconfirmed</p>
    <div class="annMessage">${h.subject?`<b>${esc(h.subject)}</b>`:''}${esc(h.body)}</div></details>`
  }).join('')||'<p class="annEmpty">No announcements or tests sent yet.</p>'
  if(offset||data.more){
   list.insertAdjacentHTML('beforeend',`<div class="annBtns">${offset?'<button type="button" class="btn" id="annPrev">Newer</button>':''}${data.more?'<button type="button" class="btn" id="annNext">Older</button>':''}</div>`)
   if(offset)q('#annPrev').onclick=()=>load(offset-10)
   if(data.more)q('#annNext').onclick=()=>load(offset+10)
  }
 }
 let sequence=0
 async function load(start=0){
  const seq=++sequence
  try{
   const snapshot=await request(api+'?offset='+start)
   if(seq!==sequence||!root.isConnected)return
   offset=start;data=snapshot;updateUsage(data.usage);refreshView();history()
  }catch{
   if(seq!==sequence)return
   data=null;review.disabled=test.disabled=true
   q('#annReach').textContent='Unable to load recipients. Select Refresh in Sending history to try again.'
   q('#annBalance').textContent=''
  }
 }
 function draft(self){
  return {channel,audience:self?'self':to.value,subject:channel==='sms'?'':subject.value.trim(),body:body.value.trim()}
 }
 async function preview(self){
  if(!data||busy)return
  const d=draft(self),sms=d.channel==='sms'
  busy=true;refreshView();status.textContent='Checking recipients…'
  let p
  try{p=await request(api,{action:'preview',...d})}
  catch(e){status.textContent=e.message;await load();return}
  finally{busy=false;refreshView()}
  status.textContent=''
  if(!root.isConnected||JSON.stringify(draft(self))!==JSON.stringify(d))return
  const target=self?(sms?'Admin mobile ending in '+data.self.sms:'Your admin email'):labels[p.audience]
  const notices=p.audience==='transporterNotices'
  const action=self?(sms?'Send test text':'Send test email'):'Send to '+p.quantity+' '+(p.quantity===1?'recipient':'recipients')
  modal(self?'Review your test':'Review announcement',`<section class="annConfirm">
   <div class="annLine"><b>${esc(target)}</b><span class="annTag">${sms?'Text':'Email'}</span></div>
   <p>${p.quantity} recipient${p.quantity===1?'':'s'} · ${sms?'One text each · '+textPrice(p.quantity)+' incl. VAT':'No SMS credits used'}</p>
   ${notices?`<p><strong>${p.unverified} of these mobile numbers are unverified.</strong> Only send information suitable for anyone to read.</p>`:''}
   <div class="annMessage ${sms?'annSms':'annMail'}">${sms?'':`<div>MoveAMotor</div><b>${esc(p.subject)}</b>`}${esc(p.body)}${sms?'':'<small>This is an automated MoveAMotor account notification.</small>'}</div>
   ${self&&sms?'<label>Last four digits of your saved admin mobile<input type="text" inputmode="numeric" maxlength="4" autocomplete="off" id="annDigits"></label>':''}
   <label class="annCheck"><input id="annConsent" type="checkbox">${self?'Send this test only to my saved admin contact.':notices?'I confirm this is a general service notice with no personal details, security codes, job alerts or marketing.':'I confirm this is a service update for this group with no marketing content.'}</label>
   <div class="annBtns"><button class="btn" type="button" id="annEdit">Back to edit</button><button type="button" class="btn primary" id="annConfirm" disabled>${action}</button></div>
   <p role="status" id="annFeedback"></p>
  </section>`)
  const dialog=document.querySelector('.annConfirm'),consent=dialog.querySelector('#annConsent'),send=dialog.querySelector('#annConfirm'),digits=dialog.querySelector('#annDigits')
  dialog.querySelector('#annEdit').onclick=closeModal
  dialog.oninput=()=>{send.disabled=busy||!consent.checked||!!(digits&&!/^\d{4}$/.test(digits.value))}
  send.onclick=async()=>{
   if(busy||send.disabled||!consent.checked||!root.isConnected)return
   busy=true;send.disabled=true;consent.disabled=true;refreshView()
   const feedback=dialog.querySelector('#annFeedback')
   feedback.textContent=status.textContent='Submitting once. Check sending history for the result.'
   dialog.querySelector('#annEdit').disabled=true
   try{
    const result=await request(api,{...d,action:'send',previewId:p.previewId,serviceOnly:true,generalNotice:notices||undefined,quantity:p.quantity,mobileEnding:digits?.value})
    status.textContent=(self?'Test':'Announcement')+' · '+result.accepted+' accepted · '+result.rejected+' rejected · '+result.unconfirmed+' unconfirmed.'
    if(!self&&result.accepted===p.quantity&&JSON.stringify(draft(false))===JSON.stringify(d)){body.value='';if(!sms)subject.value=''}
   }catch(e){
    status.textContent=e.message.includes('history')?e.message:'Check sending history before trying again. '+e.message
   }finally{
    if(dialog.isConnected)closeModal()
    busy=false;refreshView();await load()
   }
  }
 }
 root.querySelectorAll('[data-channel]').forEach(button=>button.onclick=()=>{channel=button.dataset.channel;refreshView()})
 for(const field of [body,subject,to])field.addEventListener('input',refreshView)
 to.onchange=refreshView
 review.onclick=()=>preview(false)
 test.onclick=()=>preview(true)
 q('#annReload').onclick=()=>load()
 refreshView();load()
}
