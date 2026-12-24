// Transporter desktop presentation. The marketplace owns auth, network calls,
// current user, permissions, date rules, reviews, routes and all shared dialogs.
window.createTransporterDesktop = function (app) {
'use strict'
const { el, esc:e, act, modal, toast, refresh, send, photoData, render } = app
const desktopWidth=matchMedia('(min-width: 1024px)')
const canUseDesktop=()=>desktopWidth.matches && !window.ReactNativeWebView &&
  !navigator.userAgentData?.mobile && !/Android|Mobile|iPhone|iPad|iPod|WebView/i.test(navigator.userAgent) &&
  !(navigator.maxTouchPoints>1 && (/Macintosh/i.test(navigator.userAgent)||matchMedia('(pointer: coarse)').matches))
const enabled=()=>canUseDesktop() && app.active
const $=s=>document.querySelector(s)
const icons={
 grid:'M5 3h4q1 0 1 1v5q0 1-1 1H4q-1 0-1-1V4q0-1 1-1zM15 3h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1V4q0-1 1-1zM4 14h5q1 0 1 1v5q0 1-1 1H4q-1 0-1-1v-5q0-1 1-1zM15 14h5q1 0 1 1v5q0 1-1 1h-5q-1 0-1-1v-5q0-1 1-1z',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4.5 21v-2a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v2',
 business:'M3 21h18M5 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17m0-13h3a1 1 0 0 1 1 1v12M8.5 7h.2m2.6 0h.2m-3 4h.2m2.6 0h.2m-3 4h.2m2.6 0h.2M9 21v-2h2v2',
 image:'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm4 5a1.7 1.7 0 1 1-3.4 0A1.7 1.7 0 1 1 10 8ZM4 19l5-5q1-1 2 0l2 2 4-5q1-1 2 0l2 2',
 shield:'M12 2.5c3 2.1 6.3 2.8 8.5 3.1v6.1c0 4.8-3.8 8.1-8.5 10.1-4.7-2-8.5-5.3-8.5-10.1V5.6C5.7 5.3 9 4.6 12 2.5Zm-3.6 9.3 2.5 2.5 4.7-5',
 star:'M12 2.3l3 6.2 7 1-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-1Z',
 bell:'M18.5 9a6.5 6.5 0 0 0-13 0c0 3-1 5.4-2.3 7q-.8 1.2 1 1.2h15.6q1.8 0 1-1.2c-1.3-1.6-2.3-4-2.3-7ZM10 20q2 3 4 0',
 lock:'M5 12a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v2.5',
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM9.1 9a3 3 0 1 1 4.5 2.6q-1.6.8-1.6 2.2M12 17h.01',
 exit:'M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5M9 12h12m-5-5 5 5-5 5',
 down:'M6 9l6 6 6-6',next:'m9 6 6 6-6 6',x:'M6 6l12 12M18 6 6 18',check:'m5 12 4 4L19 6',ok:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0Zm-14 0 3 3 5-6',
 pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 edit:'M15.5 4.5l4 4m-16 12 4.7-1L20.5 7.2a2.8 2.8 0 0 0-4-4L4.5 15.6Z',
 camera:'M8 6l1.5-3h5L16 6h4a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 eye:'M1.5 12Q12-5 22.5 12 12 29 1.5 12Zm14 0a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 mail:'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 7l9 6 9-6',
 calendar:'M3 7q0-2 2-2h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2ZM7 3v4M17 3v4M3 10h18M7 14h2m3 0h2m-7 3h2',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
 upload:'M4 15v4q0 2 2 2h12q2 0 2-2v-4M12 16V3M7 8l5-5 5 5',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
 chat:'M4 20.5 5 17a9 9 0 0 1-2-5.5A9.2 9.2 0 0 1 12 3a9.2 9.2 0 0 1 9 8.5A9.2 9.2 0 0 1 12 20a10 10 0 0 1-4-.9L4 20.5ZM8 12h.1m3.9 0h.1m3.9 0h.1',
 file:'M5 4q0-2 2-2h7l5 5v13q0 2-2 2H7q-2 0-2-2ZM14 3v5h5M9 12h6m-6 4h6',
 menu:'M5 12h.01M12 12h.01M19 12h.01',expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',undo:'M4 4v6h6m-6 0a8.6 8.6 0 1 1 1 7',send:'M21.5 2.5 15 21l-4-8-8-4Z M11 13 21 3',
 van:'M2 17V6h12v11m0-8h4l4 5v3h-2m-4 0H8m-6 0h2m4 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 note:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9h.01'
}
const ic=(n,c='')=>n?`<svg class="i ${c}" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[n]}"/></svg>`:''
const direct={clear:'clear',notifications:'alerts',jobs:'jobs',quotes:'quotes',messages:'inbox',scrap:'scrap',overview:'account',signout:'profilepane:signout',delete:'profilepane:delete',email:'profilepane:email',password:'profilepane:password',close:'close'}
const action=k=>direct[k]||'td:'+k
function btn(a,t,c='btn',i='',label=''){return `<button type="button" data-a="${action(a)}" class="${c}" ${label?`aria-label="${e(label)}" title="${e(label)}"`:''}>${ic(i)}${t}</button>`}
const icon=(a,i,l,c='square')=>btn(a,'',c,i,l), tag=(t,i='',cl='')=>`<span class="tag ${cl}">${ic(i)}${t}</span>`,status=(t,a='')=>a?btn(a,t,'status','ok'):`<span class="status">${ic('ok')}${t}</span>`,
sym=(i,cl='')=>`<span class="symbol ${cl}">${ic(i)}</span>`,head=(i,s,b='')=>`<div class="cardhead">${sym(i)}<h2>${s}</h2>${b}</div>`,
rows=r=>`<dl class="fields">${r.map(([l,t])=>`<div><dt>${l}</dt><dd>${t}</dd></div>`).join('')}</dl>`,
note=(t,i='note')=>`<div class="note">${ic(i)}<div>${t}</div></div>`,
stars=n=>`<span class="stars" aria-label="${n} out of 5">${[1,2,3,4,5].map(x=>ic('star',x<=n?'star':'dim')).join('')}</span>`,
initials=s=>e(s.split(' ').slice(0,2).map(x=>x[0]).join(''))
const side=[['overview','grid','Overview'],['personal','user','Personal details'],['business','business','Business profile'],['photos','image','Profile photos'],['insurance','shield','Insurance declaration'],['reviews','star','Customer reviews'],[],['alerts','bell','Job email alerts'],['security','lock','Login & security'],['support','help','Help & support'],[],['signout','exit','Sign out']]
const topNav={jobs:'Available jobs',quotes:'My quotes',scrap:'Scrap vehicles',messages:'Messages',overview:'Account'}
const titles={...topNav,...Object.fromEntries(side.filter(x=>x.length).map(([k,i,t])=>[k,t])),public:'Public profile',tickets:'My enquiries',terms:'Terms & Conditions',privacy:'Privacy Policy'}
let page='overview',reviewFilter=0,supportTab='faq',draftImage=null
const photosFor=()=>{const {me,member}=app.state;return {driver:member.photo,logo:me.business?.logo,truck:me.business?.truck}}
const photoLabels={logo:'Business logo',driver:'Your photo',truck:'Transport vehicle'}
const val=t=>e(String(t??'').trim()||'Not provided')
const date=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/London'}):'—'
const company=()=>app.state.member.name||app.state.me.name
const rating=()=>{const {reviews:r}=app.state;return r.length?(r.reduce((sum,a)=>sum+a[3],0)/r.length).toFixed(1):''}
const countLabel=()=>{const n=app.state.reviews.length;return n+' review'+(n===1?'':'s')}
const locationLabel=()=>app.state.member.town||'United Kingdom'
const quoteAccess=()=>app.state.restricted?tag('Restricted','','warm'):app.state.me.declared?status('Can quote'):btn('insurance','Declaration required','link')
const declaration=()=>app.state.me.declared?status('Declared','insurance'):btn('insurance','Declare cover','link')
const activeStatus=()=>app.state.restricted?tag('Restricted','','warm'):tag('<span class="dot"></span>Active account')
const verified=()=>app.state.member.verified?status('Verified'):tag('Unverified','','warm')
function owner(){
 const {member,me}=app.state
 return `<span class="avatar">${member.photo?`<img src="${e(member.photo)}" alt="">`:initials(me.name)}</span>`
}
function photo(k,url=photosFor()[k]){
 return url?`<span class="pic"><img alt="${photoLabels[k]}" src="${e(url)}"></span>`:`<span class="pic photoempty">${ic(k==='driver'?'user':k==='truck'?'van':'business')}</span>`
}
function top(){
 const {mode,unread}=app.state
 return `<div class="tdRoot"><div class="top"><div class="bound">
 ${icon('jobs','','MoveAMotor · Available jobs','logo')}
 <nav class="nav links" aria-label="Transporter navigation">${Object.entries(topNav).map(([k,t])=>{
   const on=action(k)===mode||(k==='messages'&&mode==='profile')
   const badge=k==='messages'&&unread?`<span class="badge">${unread}</span>`:''
   return `<button type="button" data-a="${action(k)}"${on?' class="selected on" aria-current="page"':''}>${t}${badge}</button>`
 }).join('')}</nav>
 <div class="who"><button class="identity" type="button" data-a="td:menu" aria-expanded="false" aria-controls="accountmenu">${owner()}<span><b class="truncate">${e(company())}</b><small>Transporter</small></span>${ic('down')}</button>
 <div id="accountmenu" class="menu" hidden>${btn('overview','My account','','user')+btn('public','View public profile','','eye')+btn('notifications','Notifications','','bell')+btn('support','Help & support','','help')+btn('signout','Sign out','danger','exit')}</div></div>
 </div></div></div>`
}
function sidebar(){return `<aside class="sidebar card"><h2>My account</h2><nav class="side" aria-label="Account settings">${side.map(([k,i,t])=>k?btn(k,t,k==='signout'?'exit':k===({tickets:'support',public:'business'}[page]||page)?'selected':'',i):'<hr>').join('')}</nav></aside>`}
function hero(){
 const ratingLink=rating()?btn('reviews',ic('star','star')+`<b>${rating()}</b> (${countLabel()})`,''):btn('reviews','New transporter','')
 return `<div class="cover">${editor.portrait('photo:driver')}
 <div class="headcopy"><div class="row wrap"><h1>${e(company())}</h1>${activeStatus()}</div>
 <div class="sub wrap"><span class="break">${ic('pin')}${e(locationLabel())}</span><i></i>${ratingLink}</div>
 ${btn('public','View public profile','public','eye')}</div></div>`
}
function gallery(manage=false){
 return `<section class="card gallery">${head('image','Profile photos',manage?btn('public','View public profile','btn slim','eye'):btn('photos','Manage photos','btn slim'))}<div class="trio">${Object.entries(photoLabels).map(([k,l])=>`<div><button class="frame" data-a="td:photo:${k}" aria-label="Change ${l.toLowerCase()}">${photo(k)}<span class="caption">${l}</span><span class="picedit">${ic(!photosFor()[k]?'upload':'edit')}</span></button>${manage?`<div class="mt">${btn('photo:'+k,!photosFor()[k]?'Add photo':'Change photo','btn full','camera')}</div>`:''}</div>`).join('')}</div></section>`
}
const editor=window.createOverviewEditor(app,{action,btn,ic,head,rows,owner,date,verified,quoteAccess})
function businessCard(){
 const {me,member}=app.state,b=me.business||{}
 const years=String(b.years??''),input=editor.input
 return editor.card('desktopBusiness','business','Business profile',[
  ['Business name',val(b.company)],['Company number',val(b.number)],['Business address',val(b.address)],
  ['Years operating',years?e(years)+(years==='1'?' year':' years'):'Not provided'],['Insurance & licences',declaration()]
 ],(d,expanded)=>
  input('business','Business name',d.business??b.company,'maxlength="80"')+
  input('companyNumber','Company number',d.companyNumber??b.number,'maxlength="40"')+
  input('businessAddress','Business address',d.businessAddress??b.address,'maxlength="280"')+
  input('yearsOperating','Years operating',d.yearsOperating??b.years,'type="number" min="0" max="999"')+
  `<details class="extraInfo" ${expanded?'open':''}><summary>Service area, website &amp; bio${ic('down')}</summary>
  <div class="extraFields">${field('town','Town or service area',d.town??member.town,'maxlength="75"')+
    field('website','Website',d.website??b.web,'maxlength="200"')+
    area('bio','About your business',d.bio??member.bio,'maxlength="600" rows="4"')}</div></details>`
 )
}
function overview(){
 return hero()+app.contactChecks()+app.banner('business')+app.offersFor(true)+`<div class="pairs profilePair">${editor.personal()}${businessCard()}</div>`+gallery()
}
const pageTitle=(sub='',act='',title=titles[page])=>`<div class="spread pagetitle"><div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${act}</div>`
const field=(key,label,value='',props='',cl='')=>`<label class="field ${cl}">${label}<input name="${key}" value="${e(value)}" ${props} autocomplete="off"></label>`,
area=(key,label,v='',props='')=>`<label class="field fullrow">${label}<textarea name="${key}" ${props}>${e(v)}</textarea></label>`,
submit=(t='Save changes',cancel='overview')=>`<div class="actions fullrow">${btn(cancel,'Cancel')}<button class="btn main" type="submit">${t}</button></div>`,
select=(name,label,arr,v)=>`<label class="field">${label}<span class="select"><select aria-label="${e(label||(name==='order'?'Sort by':'Filter by star rating'))}" name="${name}">${arr.map(t=>`<option ${t===v?'selected':''}>${e(t)}</option>`).join('')}</select>${ic('down')}</span></label>`,
setting=(i,title,copy,act)=>`<div class="setting">${sym(i)}<div class="grow"><h3>${title}</h3><p class="small break">${copy}</p></div>${act}</div>`;
function personal(){
 const {me}=app.state
 return pageTitle('Your login email and phone number are private.')+`<section class="card pad stack personal">
 <div class="row">${owner()}<div class="grow"><h2 class="break">${e(me.name)}</h2><p class="small">Transporter since ${date(me.joined)}</p></div>${btn('photo:driver','Change photo','btn','camera')}</div><hr>
 <form id="details" class="pairs">${field('name','Full name',me.name,'required minlength="2" maxlength="56"')+field('phone','Mobile number',me.phone||'','required type="tel" maxlength="30"')}
 <div class="fullrow well spread"><div><strong>Login email</strong><p class="small break">${e(me.email)} &nbsp; ${verified()}</p></div>${btn('email','Change email','btn slim')}</div>${submit()}</form></section>
 <section class="card pad">${head('shield','Account status')}${rows([['Account',activeStatus()],['Quoting access',quoteAccess()],['Insurance and licences',btn('insurance','View declaration','link')]])}</section>`
}
function business(){
 const {me,member}=app.state,b=me.business||{}
 return pageTitle('Update your business information and how you appear to customers.',btn('public','View public profile','btn','eye'))+`<form id="desktopBusiness" class="card pad stack">
 ${head('business','Business details')}<div class="pairs formgrid">
 ${field('business','Business name',b.company,'maxlength="80"')+field('companyNumber','Company number',b.number,'maxlength="40"')+field('businessAddress','Business address',b.address,'maxlength="280"')+field('yearsOperating','Years operating',b.years,'type="number" min="0" max="999"')+field('town','Town or service area',member.town,'maxlength="75"')+field('website','Website',b.web,'maxlength="200"')+area('bio','About your business',member.bio,'maxlength="600" rows="4"')}</div>
 ${note('Customers see your business name, service area, description, photos and reviews. If you leave the business name blank, your account name may be shown.','eye')+submit()}</form>`
}
function photos(){
 return pageTitle('Choose the images customers see when they open your profile.','','Manage photos')+gallery(true)+`<section class="card pad stack">${head('camera','Photo preview')}
 <div class="publicbanner">${photo('truck')}<div class="row">${owner()}<div class="grow"><h2 class="break">${e(company())}</h2><div class="row break">${ic('pin')}${e(locationLabel())}</div></div></div></div>
 <p class="small">Use a square logo, a clear headshot and a landscape photo of your vehicle.</p></section>`
}
function insurance(){
 const {me}=app.state
 const statement='I confirm I hold and will maintain the licences and insurance needed for each job I accept, including cover for the customer’s vehicle while I drive or carry it.'
 const record=me.declared?`<div class="well"><p class="statement">“${statement}”</p></div>${rows([['Account holder',e(me.name)],['Business',val(me.business?.company)],['Date recorded',date(me.declaredAt)],['Quoting access',quoteAccess()]])}`:
 `<form class="stack" id="declare"><label class="start well"><input type="checkbox" required name="agree"> ${statement}</label><div class="actions"><button class="btn main" type="submit">Confirm declaration</button></div></form>`
 return pageTitle('Your insurance and licences declaration.')+`<section class="card pad stack"><div class="row">${sym('shield',me.declared?'green':'peach')}<h2 class="grow">Insurance & licences</h2>${me.declared?tag('Declared','check'):tag('Declaration required','','warm')}</div>
 ${record}${note('This is your own declaration. MoveAMotor has not checked your insurance policy or licences.','shield')}</section>
 <section class="card pad stack"><h2>Before taking a job</h2><p>Check your cover for each vehicle, its value, the route and the way you plan to move it.</p>
 <div class="row wrap">${btn('terms','View terms','btn','file')+btn('contact','Contact support','btn','chat')}</div></section>`
}
function reviewRows(n=0){
 // hydrate() already escapes the three metadata fields. Never render review text as HTML.
 const reviews=app.state.reviews
 return reviews.filter(r=>!n||r[3]===n).map(([name,car,when,score,copy])=>`<article class="review">
 <div class="row"><span class="avatar">${e(name.charAt(0))}</span><div class="grow break"><b>${name}</b><div class="meta">${car} · ${date(when)}</div></div>${stars(score)}</div>
 <p class="break">${e(copy)}</p></article>`).join('')||`<p class="mt">${n?'There are no '+n+'-star reviews yet.':'No customer reviews yet.'}</p>`
}
function ratings(){
 const {reviews}=app.state
 const distribution=[5,4,3,2,1].map(n=>{
  const count=reviews.filter(r=>r[3]===n).length
  return `<button type="button" class="bar" data-a="td:rating:${n}" aria-label="Filter by ${n} stars">${n}${ic('star','star')}<span><i style="width:${count*100/Math.max(reviews.length,1)}%"></i></span><b>${count}</b></button>`
 }).join('')
 return pageTitle('Feedback customers can read on your public profile.',btn('public','View public profile','btn','eye'))+
 `<div class="card pad rating"><div><h2>${rating()||'—'}</h2>${stars(Math.round(+rating()))}<div class="small">${countLabel()}</div></div><div>${distribution}</div></div>
 <section class="card pad"><div class="spread"><h2>Customer reviews</h2>${select('rating','',['All ratings','5 stars','4 stars','3 stars','2 stars','1 star'],reviewFilter?reviewFilter+(reviewFilter===1?' star':' stars'):'All ratings')}</div>${reviewRows(reviewFilter)}</section>`
}
function publicProfile(){
 return pageTitle('The public information customers see from a conversation.',btn('overview','Back to account'),'Public profile')+
 `<div class="publicgrid"><section class="card intro"><div class="publicbanner">${photo('truck')}</div><div class="pad stack"><div class="row">${owner()}<div class="grow"></div>${btn('messages','Messages','btn main','chat')}</div>
 <div class="row">${photosFor().logo?`<div class="bizlogo">${photo('logo')}</div>`:''}<h2 class="break">${e(company())}</h2></div>
 <div class="row">${rating()?ic('star','star')+'<b>'+rating()+'</b>'+btn('scrollreviews',countLabel(),'link'):'New transporter'}</div>
 <div class="row small break">${ic('pin')}${e(locationLabel())}</div><p class="break">${e(app.state.member.bio)}</p></div></section>
 <section class="card pad" id="allreviews"><h2>Customer reviews</h2>${reviewRows()}</section></div>`
}
function alerts(){const daily=app.state.me.daily;return pageTitle('Choose whether to receive emails about available transport jobs and scrap vehicles.')+`<section class="card pad stack"><div class="row">${sym('mail')}<h2 class="grow">Job summaries</h2><button type="button" class="switch" data-a="td:daily" role="switch" aria-label="Job summaries" aria-checked="${daily}"></button></div><p>Each summary features selected listings with collection dates and locations. You can still browse jobs whenever you like.</p>${rows([['Delivery',daily?status('On'):tag('Off','','neutral')],['Email address',e(app.state.me.email)]])}<div class="row">${btn('sampleMail','Preview email','btn','eye')+btn('jobs','Browse jobs','btn navy')}</div></section>${note('Changing this setting only affects the job summary. Account and security emails stay on.','lock')}`}
function security(){return pageTitle('Manage your sign-in details and account access.')+`<section class="card pad"><h2>Sign-in details</h2>${setting('mail','Email address',e(app.state.me.email)+' &nbsp; '+verified(),btn('email','Change email','btn'))+setting('lock','Password','••••••••••••',btn('password','Change password','btn'))}</section><section class="card pad"><h2>Account access</h2>${setting('exit','Sign out','End your session on this device.',btn('signout','Sign out','btn'))+setting('trash','Delete account','Review what happens if you permanently close your account.',btn('delete','Delete account','btn danger'))}</section>`}
const qa=(title,body)=>`<details><summary>${e(title)}${ic('down')}</summary>${body.map(p=>`<p>${e(p)}</p>`).join('')}</details>`
function support(){
 const ask=supportTab==='faq', enquiries=app.state.tickets
 const tickets=enquiries.map(t=>`<details><summary><span class="grow break">${e(t.head)}<small>${date(t.when)}</small></span>
 ${t.response?tag('Answered'):t.done?tag('Closed','','neutral'):tag('Awaiting reply','','warm')}${ic('down')}</summary>
 <p class="break">${e(t.text)}</p>${t.response?`<p class="well break"><b>MoveAMotor support</b><br>${e(t.response)}</p>`:''}</details>`).join('')
 return pageTitle('Find an answer or check your support enquiries.',btn('contact','Contact support','btn main','chat'))+
 `<div class="card pad stack"><div class="tools">${btn('faq','Help centre',ask?'active':'')+btn('tickets','My enquiries ('+enquiries.length+')',!ask?'active':'')}</div>
 ${ask?`<div class="find">${ic('search')}<input name="helpsearch" aria-label="Search help" placeholder="Search help articles"></div>
 <div class="faqs">${app.faq.map(([title,...body])=>qa(title,body)).join('')}<p hidden id="nohits">No matches. Try “quote” or “insurance”.</p></div>`:
 `<div>${tickets||'<p>No support enquiries yet.</p>'}</div>`}</div>
 <div class="row">${btn('terms','Terms & Conditions','btn','file')+btn('privacy','Privacy Policy','btn','shield')}</div>`
}
function policy(){
 const [title,sub,parts]=app.policy[page]
 return pageTitle(e(sub),btn('overview','Back to account'),e(title))+`<section class="card pad">${page==='privacy'&&window.MoveAMotorAds?'<button type="button" class="btn" data-ad-preferences>Ad cookie settings</button>':''}${parts.map(([title,...body])=>qa(title,body)).join('')}</section>`
}
const views={overview,personal,business,photos,insurance,reviews:ratings,alerts,security,support,public:publicProfile,terms:policy,privacy:policy}
function reset(k='overview'){
 page=Object.hasOwn(views,k)?k:'overview'
 supportTab='faq';reviewFilter=0;draftImage=null
}
function account(){
 return `<div class="tdRoot"><div class="layout">${sidebar()}<div class="stack content">${views[page]()}</div></div>
 <footer class="footer"><span class="brandnote">© MoveAMotor</span>${btn('terms','Terms & Conditions','')+btn('privacy','Privacy Policy','')+btn('support','Help & support','','help')}</footer></div>`
}
function accountPage(key){
 reset(key)
 if(app.state.mode==='account'){
  if(history.state?.section!==page)history.pushState({section:page},'',location.pathname)
  render()
 }else app.jump('account')
}
function rememberPage(){
 if(enabled()&&app.state.mode==='account'&&history.state?.section!==page)history.replaceState({section:page},'')
}
function editPhoto(key,remove=false){
 const existing=photosFor()[key]
 const preview=draftImage||existing
 if(key==='driver')return modal(photoLabels[key],editor.photoPicker({
  preview:photo(key,preview),existing,remove,pending:!!draftImage
 }))
 const picker=`<label class="field">Choose a photo<input type="file" id="tdPhoto" data-key="${key}" accept="image/jpeg,image/webp,image/png,image/avif,image/heic,image/heif"></label><p class="small">JPEG, PNG or WebP up to 16 MB.</p>`
 const buttons=remove?btn('close','Cancel')+btn('remove:'+key,'Remove photo','btn danger'):
  (existing?btn('askremove:'+key,'Remove','btn danger','trash'):'')+btn('close','Cancel')+btn('save:'+key,'Save photo','btn main')
 modal(photoLabels[key],`<div class="tdRoot"><div class="stack"><div class="photoStage">${photo(key,preview)}</div>
 ${remove?'<p>Remove this photo from your profile?</p>':picker}<div class="actions">${buttons}</div></div></div>`)
 if(!remove)$('#dialog [data-a^="td:save:"]').disabled=!draftImage
}
const quoteTabs=['All','Transport quotes','Scrap offers']
let tab=0
function quotesHeading(){
 return `<div class="tdRoot"><div class="stack sectionHead">${pageTitle('When a customer replies, the conversation moves to Messages.',btn('jobs','Browse jobs','btn navy','search'),'My quotes')}
 <div class="tools">${quoteTabs.map((t,i)=>btn('tab:'+i,t,tab===i?'active':'')).join('')}</div></div></div>`
}
function listingHeading(n,scrap,filters){
 const {filter:f,radii,towns,sortTypes,usingGPS}=filters
 const title=scrap?'Scrap vehicles':'Available jobs'
 const intro=scrap?'Make an offer to buy a vehicle and arrange collection with the seller.':'Find a vehicle to transport and send the customer your price.'
 const selects=filters.types
  .replaceAll('<label>','<label class="field">').replaceAll('<select ','<span class="select"><select ').replaceAll('</select>','</select>'+ic('down')+'</span>')
 const count=n+' '+(scrap?'vehicle':'job')+(n===1?'':'s')+(f.near?' near '+e(f.near)+' · '+e(f.within)+(usingGPS?' · Current location':''):' available')
 return `<div class="tdRoot"><div class="stack sectionHead">${pageTitle(intro,btn('alerts','Job email alerts','btn','bell'),title)}
 <form id="nearby" class="card pad filter ${scrap?'scrap':''}">
 ${field('near','Collection near',f.near,'id="origin" placeholder="Town or postcode" list="places" maxlength="60"')}
 <datalist id="places">${towns.map(([s,p])=>'<option value="'+e(s)+'">'+e(p)+'</option>').join('')}</datalist>
 ${select('within','Within',radii,f.within)+selects}<button type="submit" class="btn navy">${ic('search')}Find ${scrap?'vehicles':'jobs'}</button>
 <div class="row fullrow locationLinks"><button type="button" class="link" data-a="locate">${ic('pin')}Use my location</button>
 <button type="button" class="link" data-a="removeOrigin" id="clearNear" ${f.near?'':'hidden'}>Clear location</button></div></form>
 <div class="spread"><div class="row wrap"><h2 class="break">${count}</h2>${filters.active?btn('clear','Clear filters','link'):''}</div>
 <div class="row small sortBy">Sort by ${select('order','',sortTypes,f.sort).replace('<select ','<select id="msort" ')}</div></div></div></div>`
}
function showMenu(open){
 const menu=el('accountmenu')
 if(!menu)return
 menu.hidden=!open
 $('.tdRoot .identity').setAttribute('aria-expanded',String(open))
}
function click(a){
 if(!enabled())return
 const [key,id]=a.split(':')
 if(key==='menu')return showMenu(el('accountmenu').hidden)
 showMenu(false)
 if(key==='editCard'||key==='cancelEdit')return editor.toggle(id,key==='editCard')
 if(Object.hasOwn(views,key))return accountPage(key)
 if(key==='daily')return act(async()=>{
  const daily=!app.state.me.daily
  await send('alerts',{daily});await refresh();render(true)
  $('.tdRoot .switch')?.focus({preventScroll:true});toast('Job summaries turned '+(daily?'on.':'off.'))
 })
 if(key==='sampleMail'){
  const all=app.jobs(),items=[...all.filter(j=>!j.scrap).slice(0,2),...all.filter(j=>j.scrap).slice(0,2)]
  return modal('Job summary preview',`<div class="tdRoot"><div class="stack"><div class="logo"></div>
  <div class="well"><h2>Available listings</h2><p>Your email may include transport jobs, scrap vehicles or both.</p></div>
  ${items.map(j=>`<div class="row">${sym('van')}<div class="grow break"><h3>${e(j.car)}</h3><p>${j.scrap?`Scrap · ${e(j.from)}`:`${e(j.from)} → ${e(j.to)}`}</p><small>Collection from ${date(j.date)}</small></div></div>`).join('')||'<p>No jobs available at the moment.</p>'}
  ${btn('jobs','Browse jobs','btn main')}</div></div>`)
 }
 if(key==='contact')return modal('Contact support',app.contactForm())
 if(key==='tickets'||key==='faq'){supportTab=key;return render(true)}
 if(key==='scrollreviews')return el('allreviews')?.scrollIntoView({block:'start'})
 if(key==='rating'){reviewFilter=+id;render(true);return $('.tdRoot [name=rating]')?.focus({preventScroll:true})}
 if(key==='tab'){tab=+id;return render(true)}
 if(!Object.hasOwn(photoLabels,id))return
 if(key==='photo'||key==='askremove'){draftImage=null;return editPhoto(id,key==='askremove')}
 if(key==='remove'||key==='save'&&draftImage)return act(async()=>{
  const slot=id==='driver'?'avatar':id
  if(key==='remove')await send('removeProfilePhoto',{slot})
  else await send('profile',{slot,image:draftImage})
  draftImage=null;await refresh();render(true);toast(key==='remove'?'Photo removed.':'Photo saved.')
 })
}
document.addEventListener('input',({target:t})=>{
 if(t.name!=='helpsearch'||!t.closest('.tdRoot'))return
 const needle=t.value.trim().toLowerCase()
 for(const row of document.querySelectorAll('.tdRoot .faqs details'))row.hidden=!row.textContent.toLowerCase().includes(needle)
 el('nohits').hidden=!!$('.tdRoot .faqs details:not([hidden])')
})
document.addEventListener('change',({target:t})=>{
 if(!t.closest('.tdRoot'))return
 if(t.name==='rating'){reviewFilter=parseInt(t.value)||0;render(true);$('.tdRoot [name=rating]')?.focus({preventScroll:true})}
 if(t.id==='tdPhoto'&&t.files.length)act(async()=>{
  const file=t.files[0]
  const img=await photoData(file)
  if(!t.isConnected||file!==t.files[0])return
  draftImage=img;editPhoto(t.dataset.key);$('#dialog [data-a^="td:save:"]')?.focus()
 })
})
document.addEventListener('click',event=>{
 if(!event.target.closest('.tdRoot .identity'))showMenu(false)
})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&el('accountmenu')&&!el('accountmenu').hidden){event.stopImmediatePropagation();showMenu(false);$('.tdRoot .identity')?.focus()}
})
return {enabled,top,account,click,reset,rememberPage,listingHeading,quotesHeading,
 matchQuote:scrap=>!tab||tab===(scrap?2:1),clearTab:()=>{tab=0},clearPhoto:()=>{draftImage=null}}
}
