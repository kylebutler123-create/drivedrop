'use strict'
// Both desktop account views use the existing details and desktopBusiness actions.
// Drafts belong to the open form. Carry only that form's values across a sibling
// save or photo refresh, never across navigation or a change of signed-in user.
window.createOverviewEditor = function (app,{action,btn,ic,head,rows,owner,date,verified,quoteAccess}) {
 const e=app.esc
 const find=id=>document.querySelector('#main [data-overview="'+id+'"]')
 const input=(key,label,value,attrs='')=>
  `<label class="inlineField"><span>${label}</span><input name="${key}" value="${e(String(value??''))}" ${attrs} autocomplete="off"></label>`
 const info=(label,value)=>`<div class="infoLine"><span>${label}</span><b>${value}</b></div>`
 function card(id,icon,title,summary,fields){
  const current=find(id),attributes=`data-overview="${id}" data-owner="${e(app.state.me.id)}"`
  if(!current?.hasAttribute('data-editing')||current.dataset.owner!==app.state.me.id){
   const edit=btn('editCard:'+id,'Edit','btn slim','edit','Edit '+title.toLowerCase())
   return `<section class="card tile" ${attributes}>${head(icon,title,edit)}${rows(summary)}</section>`
  }
  const draft=current.matches('form')?Object.fromEntries(new FormData(current)):{}
  const controls=`<div class="inlineActions">${btn('cancelEdit:'+id,'Cancel','discard')}<button type="submit" class="btn slim navy" aria-label="Save ${title.toLowerCase()}">${ic('check')}Save</button></div>`
  return `<form id="${id}" class="card tile inlineCard" ${attributes} data-editing>
   ${head(icon,title,controls)}<div class="inlineBody">${fields(draft,!!current.querySelector('details[open]'))}</div></form>`
 }
 function toggle(id,open){
  if(id!=='details'&&id!=='desktopBusiness')return
  const current=find(id)
  if(!current)return
  current.toggleAttribute('data-editing',open)
  app.render(true)
  find(id)?.querySelector(open?'input':'button')?.focus({preventScroll:true})
 }
 function personal(){
  const {me,member}=app.state
  const flag=member.verified?`<span class="verified" title="Email verified" aria-label="Email verified">${ic('ok')}</span>`:verified()
  const email=`<span class="email">${e(me.email)}${flag}</span>`
  const extra=quoteAccess?[['Quoting access',quoteAccess()]]:[]
  return card('details','user','Personal details',[
   ['Full name',e(me.name)],['Email address',email],['Mobile number',e(me.phone||'Not provided')],['Member since',date(me.joined)],...extra
  ],d=>
   input('name','Full name',d.name??me.name,'required minlength="2" maxlength="56"')+
   info('Email address',`<span class="mailchunk"><span class="break">${e(me.email)}</span>${btn('email','Change','link','','Change login email')}</span>`)+
   input('phone','Mobile number',d.phone??me.phone,'type="tel" required maxlength="30"')+
   info('Member since',date(me.joined))+extra.map(([k,v])=>info(k,v)).join('')
  )
 }
 function portrait(key){
  return `<button type="button" class="portrait editPhoto" data-a="${action(key)}" aria-label="Change your photo" title="Change your photo" aria-haspopup="dialog">${owner()}<span class="camera" aria-hidden="true">${ic('camera')}</span></button>`
 }
 function photoPicker({preview,existing,remove,pending,customer=false}){
  const selector=customer?'id="cdPortrait"':'id="tdPhoto" data-key="driver"'
  const confirm=customer?'removePortrait':'remove:driver'
  const ask=customer?'askRemovePortrait':'askremove:driver'
  const save=customer?'id="cdSavePortrait"':'data-a="td:save:driver"'
  const cancel=btn('close','Cancel')
  return `<div class="${customer?'cdRoot':'tdRoot'}"><div class="stack profilePicker">
   <div class="photoStage">${preview}</div>
   ${remove?`<p>Remove this photo from your profile?</p><div class="actions">${cancel+btn(confirm,'Remove photo','btn danger')}</div>`:
    `<p class="small" id="photoHelp">Choose a JPG, PNG or WebP file up to 16 MB.${customer?' When you reply to a quote or offer, that transporter can see your current photo in Messages.':''}</p>
    <label class="btn pickImage">${ic('upload')}Choose photo<input ${selector} type="file" aria-describedby="photoHelp" accept="image/jpeg,image/webp,image/png,image/avif,image/heic,image/heif"></label>
    <div class="spread wrap">${existing?btn(ask,'Remove','link danger','trash'):'<span></span>'}
     <div class="actions">${cancel}<button type="button" ${save} class="btn main" ${pending?'':'disabled'}>Save photo</button></div>
    </div>`}
   </div></div>`
 }
 return {card,input,toggle,personal,portrait,photoPicker}
}
