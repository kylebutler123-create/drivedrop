// Signed-in desktop customer pages. All data, mutations, validation, messaging,
// media and navigation stay on the existing marketplace session.
window.createCustomerDesktop = function (app) {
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
Object.assign(icons,{arrow:'M4 12h16m-6-6 6 6-6 6',right:'m9 6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',plus:'M12 4v16M4 12h16',recycle:'M8 6l2-3a2.4 2.4 0 0 1 4 0l3 5m-5-1 5 1 1-5M20 12l2 4a2.4 2.4 0 0 1-2 3h-6m3-3-3 3 3 3M9 19H4a2.4 2.4 0 0 1-2-3l3-6m-4 1 4-1 1 4',swap:'M3 7h18m-4-4 4 4-4 4M21 17H3m4-4-4 4 4 4',price:'M16 6a4 4 0 0 0-8 1v7q0 4-3 5h14M5 12h10',car:'m4 10 2-5h12l2 5M3 18v2h3v-2m12 0v2h3v-2M2 12l2-2h16l2 2v6H2zM5 14h2m10 0h2',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1m-7 8v3',check:'m4 12 5 5L20 6'})
const {vehicleTypes,methods31,methodMarks31,vehicles31,runs31,why31,money:pounds,
 windowText:dates,unread,inbox:visible,openJobs:live,jobOf,paused,latest,historyFor}=app
const direct={home:'home',requests:'mine',messages:'inbox',post:'post',scrap:'scrap',overview:'account',
 signout:'profilepane:signout',delete:'profilepane:delete',email:'profilepane:email',password:'profilepane:password',close:'close'}
const action=k=>direct[k]||k.replace(/^thread:/,'open:').replace(/^ask:/,'askDelete:').replace(/^(?!open:|askDelete:|profile:|vehiclePhoto:)/,'cd:')
function btn(a,t,c='btn',i='',label=''){return `<button type="button" data-a="${e(action(a))}" class="${c}" ${label?`aria-label="${e(label)}" title="${e(label)}"`:''}>${ic(i)}${t}</button>`}
const icon=(a,i,l,c='square')=>btn(a,'',c,i,l), tag=(t,i='',cl='')=>`<span class="tag ${cl}">${ic(i)}${t}</span>`,status=(t,a='')=>a?btn(a,t,'status','ok'):`<span class="status">${ic('ok')}${t}</span>`,
sym=(i,cl='')=>`<span class="symbol ${cl}">${ic(i)}</span>`,head=(i,s,b='')=>`<div class="cardhead">${sym(i)}<h2>${s}</h2>${b}</div>`,
rows=r=>`<dl class="fields">${r.map(([l,t])=>`<div><dt>${l}</dt><dd>${t}</dd></div>`).join('')}</dl>`,
note=(t,i='note')=>`<div class="note">${ic(i)}<div>${t}</div></div>`,
stars=n=>`<span class="stars" aria-label="${n} out of 5">${[1,2,3,4,5].map(x=>ic('star',x<=n?'star':'dim')).join('')}</span>`,
initials=s=>e(s.split(' ').slice(0,2).map(x=>x[0]).join(''))
const topNav={home:'Dashboard',post:'Get a quote',requests:'My requests',scrap:'Scrap vehicle',messages:'Messages',overview:'Account'}
const side=[['overview','grid','Overview'],['personal','user','Personal details'],['security','lock','Login & security'],['notifications','bell','Notifications'],[],['support','help','Help & support'],['tickets','chat','My enquiries'],['terms','file','Terms & Conditions'],['privacy','shield','Privacy Policy'],[],['signout','exit','Sign out']]
const titles={...topNav,...Object.fromEntries(side.filter(r=>r.length).map(([k,i,t])=>[k,t])),compare:'Compare quotes',profile:'Transporter profile'}
let page='overview', supportTab='faq', requestTab='All', ordering='Price', selected='', fromCompare=false, restoring=false
const member=id=>app.state.members[id]||{name:'Transporter'}
const offers=j=>visible().filter(q=>q.job===j.id)
const price=j=>pounds(offers(j).reduce((n,q)=>j.scrap?Math.max(n,q.price):Math.min(n,q.price),j.scrap?0:Infinity))
const route=j=>e(j.from)+(j.to?' '+ic('arrow')+' '+e(j.to):' · Scrap collection')
const date=(t,short=false)=>t?new Date(t).toLocaleDateString('en-GB',{...(!short?{day:'numeric'}:{}),month:'long',year:'numeric',timeZone:'Europe/London'}):'—'
const avatar=(url,name)=>`<span class="avatar">${url?`<img alt="" src="${e(url)}">`:initials(name)}</span>`
const owner=()=>avatar(app.state.me.portrait,app.state.me.name)
const face=f=>avatar(f.photo,f.name)
const reviews=f=>f.id?app.profileReviews26(f.id):[]
const average=f=>{const r=reviews(f);return r.length?(r.reduce((n,x)=>n+x[3],0)/r.length).toFixed(1):0}
const rating=f=>reviews(f).length?ic('star','star')+' <b>'+average(f)+'</b> · '+reviews(f).length+(reviews(f).length===1?' review':' reviews'):'New transporter'
const verified=()=>app.state.member.verified?status('Verified'):tag('Unverified','','warm')
const activeStatus=()=>app.state.restricted?tag('Restricted','','warm'):tag('<span class="dot"></span>Active account')

function top(){
 const {mode,unread}=app.state
 return `<div class="cdRoot"><div class="top"><div class="bound">
 ${icon('home','','MoveAMotor · Dashboard','logo')}
 <nav class="nav links" aria-label="Customer navigation">${Object.entries(topNav).map(([k,t])=>{
   const on=action(k)===mode||(k==='messages'&&mode==='profile')
   const badge=k==='messages'&&unread?`<span class="badge">${unread}</span>`:''
   return `<button type="button" data-a="${action(k)}"${on?' class="selected on" aria-current="page"':''}>${t}${badge}</button>`
 }).join('')}</nav>
 <div class="who"><button class="identity" type="button" data-a="cd:menu" aria-expanded="false" aria-controls="cdMenu">${owner()}<span><b class="truncate">${e(app.state.me.name)}</b><small>Customer</small></span>${ic('down')}</button>
 <div id="cdMenu" class="menu" hidden>${btn('overview','My account','','user')+btn('notifications','Notifications','','bell')+btn('support','Help & support','','help')+btn('signout','Sign out','danger','exit')}</div></div>
 </div></div></div>`
}
function sidebar(){return `<aside class="sidebar card"><h2>My account</h2><nav class="side" aria-label="Account settings">${side.map(([k,i,t])=>k?btn(k,t,k==='signout'?'exit':k===page?'selected':'',i):'<hr>').join('')}</nav></aside>`}
const pageTitle=(sub='',act='',title=titles[page])=>`<div class="spread pagetitle"><div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div>${act}</div>`
const field=(key,label,value='',props='',cl='')=>`<label class="field ${cl}">${label}<input name="${key}" value="${e(value)}" ${props} autocomplete="off"></label>`,
area=(key,label,v='',props='')=>`<label class="field fullrow">${label}<textarea name="${key}" ${props}>${e(v)}</textarea></label>`,
submit=(t='Save changes',cancel='overview')=>`<div class="actions fullrow">${btn(cancel,'Cancel')}<button class="btn main" type="submit">${t}</button></div>`,
select=(name,label,arr,v)=>`<label class="field">${label}<span class="select"><select aria-label="${e(label||(name==='order'?'Sort by':'Filter by star rating'))}" name="${name}">${arr.map(t=>`<option ${t===v?'selected':''}>${e(t)}</option>`).join('')}</select>${ic('down')}</span></label>`,
setting=(i,title,copy,act)=>`<div class="setting">${sym(i)}<div class="grow"><h3>${title}</h3><p class="small break">${copy}</p></div>${act}</div>`;
function thumb(j,pair=true,showBadge=false){
 const img=j.image?btn('vehiclePhoto:'+j.id,`<img class="local" alt="" src="${e(j.image)}">`,'zoomCar','','View '+j.car+' photo'):app.vehiclePlaceholder(j)
 return `<div class="thumb ${pair?'':'single'}">${img}${pair?app.mapButton(j):''}${showBadge&&j.scrap?app.scrapBadge():''}</div>`
}
function requestCard(j,mini=false){
 const n=offers(j).length,word=j.scrap?'offer':'quote'
 const label=n?n+' '+word+(n>1?'s':''):'Awaiting '+word+'s'
 const title=btn('compare:'+j.id,e(j.car),'titlelink')
 const details=mini?`<h3>${title}${j.scrap?tag('Scrap','recycle','green'):''}</h3>
 <div class="row itinerary">${ic('pin')}<span class="break">${route(j)}</span></div>
 <div class="row meta">${ic('calendar')}${dates(j)}</div>`:
 `${app.listingDetails(j,title)}<div class="jobperiod">${app.spanLabel(j,true)}</div>`
 return `<article class="req ${mini?'mini':'requestListing'}">${thumb(j,!mini,!mini)}
 <div class="rinfo grow${mini?'':' quoteDetails'}">${details}</div>
 <div class="reckon">${n?`<small>${j.scrap?'Best offer':'From'}</small><b>${price(j)}</b>`:''}
 ${btn('compare:'+j.id,(n?label:'View request')+ic('right'),'countlink') }${!n?`<small>${label}</small>`:''}</div>
 ${mini?'':`<div class="row endrow">${btn('compare:'+j.id,n?'Compare '+word+'s':'View details','btn navy')+icon('ask:'+j.id,'trash','Delete '+j.car+' request','square danger')}</div>`}</article>`
}
function threadRow(t){
 const f=member(t.owner),j=jobOf(t),m=historyFor(t).at(-1)
 const text=paused(t)?'Messaging unavailable':m?(m.from===app.state.me.id?'You · ':'')+(m.voice?'Voice note':m.text||'Photo'):app.hasOldQuote(t)?'':t.voice?'Voice note':t.msg||(j.scrap?'New offer':'New quote')
 return btn('thread:'+t.id,face(f)+`<span class="grow">
 <span class="spread"><b class="truncate">${e(f.name)}</b><span class="meta">${latest(t)}</span></span>
 <span class="spread"><span class="small truncate">${e(j.car)}</span><b class="small">${pounds(t.price)}</b></span>
 <span class="recent truncate">${e(text)}</span></span>`,'thread'+(t.unread?' unread':''))
}
const empty=(txt,action='post',label='Get a quote')=>`<div class="center blank">${sym('file')}<h3>${txt}</h3>${btn(action,label,'btn navy')}</div>`
function home(){
 const n=unread(),r=live()
 const welcome=n?`You have <b>${n} unread message${n===1?'':'s'}</b> and <b>${r.length} live request${r.length===1?'':'s'}</b>.`:r.length?'Check your latest quotes and messages.':'Get transport quotes or sell a vehicle for scrap.'
 return `<div class="stack dashboard">
 ${app.banner('dashboard')||`<div class="cover welcome"><div class="headcopy"><h1>Welcome back, ${e(app.state.me.name.split(' ')[0])}</h1>
 <p>${welcome}</p><div class="row">${btn('post','Get a quote','btn main','plus')+btn('scrap','Scrap vehicle','btn public','recycle')}</div></div></div>`}
 <div class="dashgrid">
 <section class="card listbox"><header class="spread"><h2>My requests <span class="number">${r.length}</span></h2>${btn('requests','View all '+ic('right'),'link')}</header>
 ${r.slice(0,3).map(j=>requestCard(j,true)).join('')||empty('No live requests')}
 </section><aside class="stack rightside"><section class="card listbox recents"><header class="spread"><h2>Messages ${n?`<span class="badge">${n}</span>`:''}</h2>${btn('messages','View all '+ic('right'),'link')}</header>
 ${visible().slice(0,3).map(t=>threadRow(t)).join('')||'<p class="pad">Transporters’ quotes and replies will appear here.</p>'}</section>
 <section class="card supportbox row">${sym('help')}<div class="grow"><h3>Need a hand?</h3><p class="small">Get help with quotes and collections.</p></div>${icon('support','right','Help & support')}</section></aside></div></div>`
}
const editor=window.createOverviewEditor(app,{action,btn,ic,head,rows,owner,date,verified})
function overview(){
 const n=unread(),prof=app.state.me,enquiries=app.state.tickets
 return `<div class="cover">${editor.portrait('portrait')}<div class="headcopy"><div class="row wrap"><h1>${e(prof.name)}</h1>${activeStatus()}</div>
 <div class="sub wrap"><span>${ic('user')} Customer</span><i></i><span>Member since ${date(prof.joined,true)}</span></div>
 </div></div>
 <div class="pairs profilePair">${editor.personal()}
 <section class="card tile">${head('shield','Login & security',btn('security','Manage','btn slim'))}
 ${rows([['Login email',verified()],['Email address',btn('email','Change email','link')],['Password',btn('password','Change password','link')],['Account status',app.state.restricted?tag('Restricted','','warm'):status('Active')]])}</section></div>
 ${app.contactChecks()}
 ${app.quoteTextSwitch(true)}
 <section class="card pad stack">${head('grid','Your activity')}<div class="trio activity">
 ${[['requests','file','Live requests',live().length],['messages','chat','Unread messages',n],['tickets','help','Support enquiries',enquiries.length]].map(([a,i,t,n])=>btn(a,ic(i)+`<span class="grow"><b>${n}</b><small>${t}</small></span>`+ic('right'),'well row')).join('')}</div></section>`
}
function requests(){
 const tabs=['All','Transport','Scrap'],rows=live().filter(j=>requestTab==='All'||!!j.scrap===(requestTab==='Scrap'))
 return `<div class="stack">${pageTitle('Compare transport quotes and scrap offers for each vehicle.',btn('post','Get a quote','btn main','plus'))}
 <div class="tools">${tabs.map(t=>btn('filter:'+t,t,t===requestTab?'active':'')).join('')}</div>
 ${rows.map(j=>`<div class="card request">${requestCard(j)}</div>`).join('')||empty('No matching requests',requestTab==='Scrap'?'scrap':'post',requestTab==='Scrap'?'Scrap vehicle':'Get a quote')}
 ${note('Your request stays live until the last collection date. Delete it sooner if you’ve made arrangements.','calendar')}${app.offersFor(false)}</div>`
}
function compare(j){
 const list=offers(j).sort((a,b)=>ordering==='Rating'?average(member(b.owner))-average(member(a.owner)):ordering==='Newest'?b.revisionIndex-a.revisionIndex:(j.scrap?b.price-a.price:a.price-b.price))
 const best=price(j)
 return `<div class="stack"><div class="row">${btn('requests','My requests','link','back')}</div>
 ${pageTitle('Agree dates and payment directly with your chosen transporter.',btn('ask:'+j.id,'Delete request','btn danger','trash'),j.scrap?'Compare scrap offers':'Compare quotes')}
 <div class="compareGrid"><aside class="card pad stack requestFocus">${thumb(j)}
 <h2 class="break">${e(j.car)}</h2>${rows([['Collection',e(j.from)],...(j.to?[['Delivery',e(j.to)]]:[]),['Dates',dates(j)],['Condition',e(j.run)],...(j.scrap?[['V5C logbook',j.v5==='yes'?'Yes':j.v5==='no'?'No':'—'],['Keys available',e(j.keys||'—')]]:[['Transport',e(app.methodText31(j))]])])}
 ${j.notes?`<p class="small break">${e(j.notes)}</p>`:''}</aside>
 <section class="stack"><div class="spread"><h2>${list.length} ${j.scrap?'offer':'quote'}${list.length===1?'':'s'}</h2>${select('order','',['Price','Rating','Newest'],ordering)}</div>
 ${list.map((t,i)=>{const f=member(t.owner),id=t.id
 return `<article class="card pad stack offer"><div class="row">${face(f)}<div class="grow"><h2>${btn('profile:'+id,e(f.name),'titlelink')}</h2><div class="row small">${rating(f)} · ${e(f.town||'United Kingdom')}</div></div>
 <div class="right"><h2>${pounds(t.price)}</h2>${pounds(t.price)===best&&list.length>1?tag(j.scrap?'Highest offer':'Lowest price','','green'):''}</div></div>
 ${paused(t)?'<p>Messaging unavailable</p>':app.hasOldQuote(t)?'':`<p class="break">${e(t.msg)}${t.voice?app.voiceClip(t.voice):''}</p>`}<div class="spread">${btn('profile:'+id,'View profile & reviews','link','user')+btn('thread:'+id,t.connected||paused(t)?'Open conversation':'Message transporter','btn navy','chat')}</div></article>`}).join('')||empty('Waiting for the first reply','requests','My requests')}</section></div></div>`
}
function profile(){
 const t=visible().find(x=>x.id===app.state.focusId)
 if(!t)return empty('This conversation is no longer available.','messages','Messages')
 const f=member(t.owner)
 return `<div class="stack"><div class="row">${btn('return',fromCompare?'Back to '+(jobOf(t).scrap?'offers':'quotes'):'Back to messages','link','back')}</div>
 <div class="publicgrid"><section class="card intro"><div class="publicbanner">${f.truck?`<img src="${e(f.truck)}" alt="Transport vehicle">`:''}</div>
 <div class="stack pad"><div class="row">${face(f)}<div class="grow"></div>${btn('thread:'+t.id,'Message','btn main','chat')}</div>
 <h2 class="break">${e(f.name)}</h2><div class="row">${rating(f)}</div>
 <div class="row small">${ic('pin')}${e(f.town||'United Kingdom')}</div><p class="break">${e(f.bio)}</p></div></section>
 <section class="card pad"><h2>Customer reviews</h2>${reviews(f).map(([name,car,when,n,text])=>`<article class="review"><div class="row"><span class="avatar">${name[0]||''}</span><div class="grow"><b>${name}</b><div class="meta">${car} · ${when}</div></div>${stars(n)}</div><p class="break">${e(text)}</p></article>`).join('')||'<p>No reviews yet.</p>'}</section></div></div>`
}
function notifications(){
 const notes=visible().filter(t=>!paused(t))
 return pageTitle('New quotes, offers and replies.',notes.some(t=>t.unread)?btn('readall','Mark all as read','btn','check'):'')+app.quoteTextSwitch(true)+`<div class="card pad">${notes.map(t=>{
  const f=member(t.owner),j=jobOf(t)
  return btn('thread:'+t.id,face(f)+`<span class="grow"><strong>${e(f.name)} · ${e(j.car)}</strong><small>${t.connected?'Conversation updated':j.scrap?'Scrap offer':'New transport quote'} · ${pounds(t.price)} · ${latest(t)}</small></span>`+(t.unread?tag('New','','warm'):'')+ic('right'),'notice row')
 }).join('')||'<p>No new notifications.</p>'}</div>`
}
function personal(){
 const {me}=app.state
 return pageTitle('Your login email and phone number are private.')+`<section class="card pad stack personal">
 <div class="row">${owner()}<div class="grow"><h2 class="break">${e(me.name)}</h2><p class="small">Customer since ${date(me.joined)}</p></div>${btn('portrait','Change photo','btn','camera')}</div><hr>
 <form id="details" class="pairs">${field('name','Full name',me.name,'required minlength="2" maxlength="56"')+field('phone','Mobile number',me.phone||'','required type="tel" maxlength="30"')}
 <div class="fullrow well spread"><div><strong>Login email</strong><p class="small break">${e(me.email)} &nbsp; ${verified()}</p></div>${btn('email','Change email','btn slim')}</div>${submit()}</form></section>
 <section class="card pad">${head('shield','Account status')}${rows([['Account',activeStatus()]])}</section>`
}
function security(){return pageTitle('Manage your sign-in details and account access.')+`<section class="card pad"><h2>Sign-in details</h2>${setting('mail','Email address',e(app.state.me.email)+' &nbsp; '+verified(),btn('email','Change email','btn'))+setting('lock','Password','••••••••••••',btn('password','Change password','btn'))}</section><section class="card pad"><h2>Account access</h2>${setting('exit','Sign out','End your session on this device.',btn('signout','Sign out','btn'))+setting('trash','Delete account','Review what happens if you permanently close your account.',btn('delete','Delete account','btn danger'))}</section>`}
const qa=(title,body)=>`<details><summary>${e(title)}${ic('down')}</summary>${body.map(p=>`<p>${e(p)}</p>`).join('')}</details>`
function support(){
 const ask=supportTab==='faq', enquiries=app.state.tickets
 const tickets=enquiries.map(t=>`<details><summary><span class="grow break">${e(t.head)}<small>${date(t.when)}</small></span>
 ${t.response?tag('Answered'):t.done?tag('Closed','','neutral'):tag('Awaiting reply','','warm')}${ic('down')}</summary>
 <p class="break">${e(t.text)}</p>${t.response?`<p class="well break"><b>MoveAMotor support</b><br>${e(t.response)}</p>`:''}</details>`).join('')
 return pageTitle('Find an answer or check your support enquiries.',btn('contact','Contact support','btn main','chat'))+
 `<div class="card pad stack"><div class="tools">${btn('support','Help centre',ask?'active':'')+btn('tickets','My enquiries ('+enquiries.length+')',!ask?'active':'')}</div>
 ${ask?`<div class="find">${ic('search')}<input name="helpsearch" aria-label="Search help" placeholder="Search help articles"></div>
 <div class="faqs">${app.faq.map(([title,...body])=>qa(title,body)).join('')}<p hidden id="nohits">No matches. Try “quote” or “insurance”.</p></div>`:
 `<div>${tickets||'<p>No support enquiries yet.</p>'}</div>`}</div>
 <div class="row">${btn('terms','Terms & Conditions','btn','file')+btn('privacy','Privacy Policy','btn','shield')}</div>`
}
function policy(){
 const [title,sub,parts]=app.policy[page]
 return pageTitle(e(sub),btn('overview','Back to account'),e(title))+`<section class="card pad">${page==='privacy'&&window.MoveAMotorAds?'<button type="button" class="btn" data-ad-preferences>Ad cookie settings</button>':''}${parts.map(([title,...body])=>qa(title,body)).join('')}</section>`
}
const control=(key,title,value,hint)=>field(key,title,value||'',`required maxlength="${key==='model'?55:key==='make'?50:75}" placeholder="${e(hint)}"`)
const yesNo=(key,title,value,yes,no)=>`<label class="field">${title}<span class="select"><select name="${key}" required>
<option value="" disabled ${!value?'selected':''}>Select</option><option value="${yes}" ${value===yes?'selected':''}>Yes</option><option value="${no}" ${value===no?'selected':''}>No</option></select>${ic('down')}</span></label>`
function uploader(photo,scrap){
 return `<div class="row uploader">
 ${photo?`<img alt="Selected vehicle" src="${e(photo)}">`:sym('camera')}
 <div class="grow"><b>Vehicle photo</b><small>${photo?'Photo added':'Optional'}</small></div>
 ${btn('replace-photo',photo?(scrap?'Change':'Change photo'):'Add photo','upload btn slim','upload')}
 ${photo&&!scrap?btn('unattach','Remove','btn slim danger'):''}</div>`
}
function collectionWindow(v){
 return `<div class="field">
 <span id="collectionLabel">Collection date window</span>
 <input type="hidden" name="date" value="${v.date}"><input type="hidden" name="end" value="${v.end}">
 <button type="button" aria-haspopup="dialog" aria-labelledby="collectionLabel windowval" aria-describedby="until" class="date-choice" data-a="window">${ic('calendar')}<span id="windowval">${dates(v)}</span>${ic('down')}</button>
 <span id="until" class="visually"></span>
 </div>`
}
function quotePhotoBox(src){
 return src?`<div class="quote-photo has-photo">
 <img class="preview-car" src="${e(src)}" alt="Vehicle photo in your request summary">
 <div class="picture-tools">${btn('replace-photo','Change photo','btn slim','camera')}${icon('unattach','trash','Remove summary photo','square delpic')}</div>
 </div>`:`<button type="button" data-a="cd:replace-photo" class="quote-photo blank-photo">
 <span class="pcamera">${ic('camera')}</span><b>Add a vehicle photo</b><span>Optional · JPG, PNG or WebP</span></button>`
}
function optionGroup(v,key,title){
 const method=key==='method'
 const options=method
  ? methods31.map(({code,name})=>[name,methodMarks31[code],{OPEN:'Open',ENCLOSED:'Enclosed'}[code]||name])
  : vehicleTypes.map((name,index)=>[name,vehicles31[index],name.replace('Motorhome / campers','Motorhome / camper').replace('Caravan / trailers','Caravan / trailer')])
 return `<fieldset class="pickGroup31 ${key}31" aria-describedby="guide31"><legend>${title}${method?'<span class="methodHint31">Choose one or more</span>':''}</legend><div class="pickGrid31">${options.map(([value,picture,label])=>{
   const why=why31(v,key,value)
   return `<label class="pick31" title="${e(why||value)}"><input type="${method?'checkbox':'radio'}" ${method?'':'required'} aria-label="${e(value)}" name="${key}" value="${e(value)}" ${(method?app.methodNames31(v).includes(value):value===v[key])?'checked':''} ${why?'disabled':''}><span class="pickBody31">${picture}<span class="pickName31">${e(label)}</span>${method?app.mark31:''}</span></label>`
 }).join('')}</div></fieldset>`
}
function quoteRequest(v,photo){
 return `<div class="stack quote-page">
 ${pageTitle('Tell transporters what needs moving and when.','','Get a quote')}
 <form id="post" class="post quote-layout">
 <div class="stack quote-main">
 <section class="card pad stack">
 ${head('pin','Collection & delivery')}
 <div class="pairs journey">
 ${control('from','Collect from',v.from,'Town, address or postcode')+control('to','Deliver to',v.to,'Town, address or postcode')}
 </div>
 <div class="schedule">
 ${collectionWindow(v)}
 ${optionGroup(v,'method','Transport type')}
 </div>
 <div id="guide31" role="status" aria-live="polite" aria-atomic="true">${app.guide31(v)}</div>
 </section>
 <section class="card pad stack">
 ${head('car','Vehicle details')}
 <div class="vehicle-data">
 ${control('make','Make',v.make,'e.g. BMW')+control('model','Model',v.model,'e.g. 3 Series')}
 ${select('run','Condition',runs31,v.run)}
 ${field('reg','Registration (optional)',v.reg,'maxlength="12" placeholder="e.g. AB12 CDE"')}
 </div>
 ${optionGroup(v,'type','Vehicle type')}
 ${uploader(photo,false)}
 ${area('notes','Collection notes (optional)',v.notes,'maxlength="450" rows="2" placeholder="Access, vehicle condition or anything else that might help."')}
 </section>
 </div>
 <aside class="sticky stack quote-side">
 <section class="card summary">${quotePhotoBox(photo)}
 <div class="pad stack">
 <h2>Request summary</h2>
 <div id="summary" aria-live="polite"></div>
 <button type="submit" class="btn main full lg">Request quotes ${ic('arrow')}</button>
 <p class="meta">Your request stays live through the last collection date.</p>
 </div></section>
 <div class="qprivacy">${ic('lock')}<div><h3>Private conversations</h3><p>Each transporter can only see the messages you exchange with them.</p></div></div>
 </aside></form></div>`
}
function scrapRequest(v,photo){
 return `<div class="stack quote-page scrap-request">
 ${pageTitle('Get offers from transporters who buy and collect vehicles.','','Scrap vehicle')}
 <form id="post" data-scrap="yes" class="createGrid">
 <div class="stack quote-main">
 <section class="card pad stack">${head('car','Vehicle details')}<div class="pairs formgrid">
 ${select('type','Vehicle type',vehicleTypes,v.type)+select('run','Condition',['Non-runner','Runs & drives','Accident damage','Missing parts'],v.run)}
 ${control('make','Make',v.make,'e.g. Ford')+control('model','Model',v.model,'e.g. Transit')}
 ${yesNo('v5','V5C logbook',v.v5,'yes','no')+yesNo('keys','Keys available',v.keys,'Keys available','No keys')}
 ${field('reg','Registration (optional)',v.reg,'maxlength="12" placeholder="e.g. AB12 CDE"')}
 ${uploader(photo,true)}
 </div></section>
 <section class="card pad stack">${head('pin','Collection details')}<div class="pairs formgrid">
 ${control('from','Collection location',v.from,'Town, address or postcode')}
 ${collectionWindow(v)}
 ${area('notes','Anything buyers should know? (optional)',v.notes,'rows="2" maxlength="500" placeholder="Access, vehicle condition or anything else that might help."')}
 </div></section>
 </div>
 <aside class="stack sticky quote-side"><section class="card summary">${quotePhotoBox(photo)}<div class="pad stack">
 <h2>Request summary</h2><div id="summary" aria-live="polite"></div>
 <button type="submit" class="btn main full lg">Get scrap offers ${ic('arrow')}</button>
 <p class="meta">You keep the full offer. No collection fee.</p></div></section>
 ${note(`Use a lawful payment method. No cash for vehicles scrapped in England or Wales. ${btn('terms','Check the scrap sale rules','link')}`,'chat')}</aside></form></div>`
}

function form(v,scrap){
 const photo=app.image(scrap)
 return wrap(scrap?scrapRequest(v,photo)+app.banner("scrap"):quoteRequest(v,photo))
}
function summary(f,v){
 if(!el('summary'))return
 if(!f.dataset.scrap){
  v=app.update31(f)
 }
 const where=s=>s?.trim()?e(s.trim()):'<span class="unset">To add</span>'
 const car=[v.make,v.model].map(x=>x.trim()).filter(Boolean).join(' ')
 el('summary').innerHTML=rows([['Vehicle',e(car||v.type)],
  ...(v.reg?.trim()?[['Registration',e(v.reg.trim().toUpperCase())]]:[]),
  ['Collection',where(v.from)],...(f.dataset.scrap?[]:[['Delivery',where(v.to)]]),
  ['Dates',dates(v)],['Condition',v.run==='Runs & drives'?'Runs and drives':e(v.run)],
  ...(f.dataset.scrap?[]:[['Transport',e(app.methodText31(v)||'Choose a transport type')]])])
}

const accountPages={overview,personal,security,notifications,support,tickets:support,terms:policy,privacy:policy}
function wrap(view){
 return `<div class="cdRoot">${view}
 <footer class="footer"><span class="brandnote">© MoveAMotor</span>${btn('terms','Terms & Conditions','')+btn('privacy','Privacy Policy','')+btn('support','Help & support','','help')}</footer></div>`
}
function body(){
 const {mode}=app.state
 if(mode==='home'){page='home';return wrap(home())}
 if(mode==='mine'){
  const j=live().find(j=>j.id===selected)
  if(!j)selected=''
  page=j?'compare':'requests'
  return wrap(j?compare(j):requests())
 }
 if(mode==='account'){
  if(!Object.hasOwn(accountPages,page))page='overview'
  supportTab=page==='tickets'?'tickets':'faq'
  return wrap(`<div class="layout">${sidebar()}<div class="stack content">${accountPages[page]()}</div></div>`)
 }
 if(mode==='profile')return wrap(profile())
 return null
}
function inboxHead(){
 return '<div class="mailtitle"><h1>Messages</h1><button class="btn slim" type="button" data-a="mine">My requests</button></div>'
}
function filters(jobs,current,folder,lists){
 const tabs=[['all','All'],['unread','Unread'],['star','Favourites']]
 const tab=tabs.map(([id,name])=>`<button type="button" data-a="folder:${id}" class="${folder===id?'chosen':''}" aria-pressed="${folder===id}">${name}</button>`).join('')
 const option=(id,title,selected)=>`<option value="${e(id)}" ${selected?'selected':''}>${e(title)}</option>`
 return `<div class="filterRail"><div class="folders" id="chips" role="group" aria-label="Filter messages">${tab}</div>
 <select id="jobSelect" aria-label="Filter by request">
 <option value="0">All requests</option>${jobs.map(j=>option(j.id,j.car+(j.scrap?' · Scrap':''),j.id===current)).join('')}
 <optgroup label="More filters">${[{key:'regular',name:'Transport'},{key:'scrap',name:'Scrap'},...lists].map(x=>option('folder:'+x.key,x.name,folder===x.key)).join('')}
 <option value="folder:new">Create a private list</option></optgroup></select></div>`
}
function windowLabel(j){
 return `<span class="spanlabel">${ic('calendar')} Collection window <strong>${dates(j)}</strong></span>`
}
function menu(show){
 const panel=el('cdMenu')
 if(!panel)return
 panel.hidden=!show
 $('.cdRoot .identity').setAttribute('aria-expanded',String(show))
}
function restore(state){
 restoring=true
 page=Object.hasOwn(accountPages,state?.section)?state.section:'overview'
 selected=state?.comparison||''
 fromCompare=false
}
function navigate(k){
 if(k!=='mine'||!restoring)selected=''
 if(k==='mine'&&!restoring){requestTab='All';ordering='Price'}
 if(k==='account'&&!Object.hasOwn(accountPages,page))page='overview'
 fromCompare=false
 restoring=false
}
function rememberPage(){
 if(!enabled())return
 const {mode}=app.state
 if(mode==='account'&&history.state?.section!==page)history.replaceState({section:page},'')
 if(mode==='mine'&&history.state?.comparison!==selected)history.replaceState({comparison:selected},'')
}
function beforeAction(a){
 if(a==='account')page='overview'
 if(a.startsWith('profile:'))fromCompare=app.state.mode==='mine'&&!!selected
 if(a.startsWith('open:')){app.remember();fromCompare=false}
}
function backToQuotes(){
 if(!fromCompare||!selected)return false
 fromCompare=false
 restoring=true
 app.jump('mine')
 return true
}
function portrait(image=null,remove=false){
 const existing=app.state.me.portrait,src=image||existing
 const preview=src?`<span class="pic"><img alt="Your photo" src="${e(src)}"></span>`:`<span class="pic photoempty">${ic('user')}</span>`
 modal('Your photo',editor.photoPicker({customer:true,preview,existing,remove,pending:!!image}))
 if(image){
  const save=el('cdSavePortrait')
  save.onclick=()=>savePortrait(image)
  save.focus()
 }
}
function savePortrait(image){
 return act(async()=>{
  await send('customerPortrait',{image})
  await refresh();render(true);toast(image?'Photo saved.':'Photo removed.')
 })
}
function click(a){
 if(!enabled())return
 const [key,id]=a.split(':')
 if(key==='menu')return menu(el('cdMenu').hidden)
 menu(false)
 if(key==='editCard'||key==='cancelEdit')return editor.toggle(id,key==='editCard')
 if(Object.hasOwn(accountPages,key)){
  app.remember()
  page=key
  if(app.state.mode!=='account')return app.jump('account')
  if(history.state?.section!==page)history.pushState({section:page},'')
  return render()
 }
 if(key==='contact')return modal('Contact support',app.contactForm())
 if(key==='replace-photo'){
  app.remember()
  return app.chooseFile(app.state.mode==='scrap'?'scrapImage':'photo')
 }
 if(key==='unattach')return app.removeImage(app.state.mode==='scrap')
 if(key==='filter'){requestTab=id;return render()}
 if(key==='compare'){
  if(!live().some(j=>j.id===id))return
  ordering='Price';selected=id
  if(app.state.mode!=='mine'){restoring=true;return app.jump('mine')}
  history.pushState({comparison:id},'')
  return render()
 }
 if(key==='return')return app.chatReturn()
 if(key==='readall'){
  app.readAll()
  render(true)
 }
 if(key==='portrait')return portrait()
 if(key==='askRemovePortrait')return portrait(null,true)
 if(key==='removePortrait')return savePortrait(null)
}
document.addEventListener('input',({target:t})=>{
 if(t.name!=='helpsearch'||!t.closest('.cdRoot'))return
 const needle=t.value.trim().toLowerCase()
 for(const row of document.querySelectorAll('.cdRoot .faqs details'))row.hidden=!row.textContent.toLowerCase().includes(needle)
 el('nohits').hidden=!!$('.cdRoot .faqs details:not([hidden])')
})
document.addEventListener('change',({target:t})=>{
 if(!enabled()||!t.closest('.cdRoot'))return
 if(t.name==='order'){ordering=t.value;render(true);$('.cdRoot [name=order]')?.focus({preventScroll:true})}
 if(t.id==='cdPortrait'&&t.files.length)act(async()=>{
  const file=t.files[0],image=await photoData(file)
  if(!t.isConnected||file!==t.files[0])return
  portrait(image)
 })
})
document.addEventListener('click',event=>{if(!event.target.closest('.cdRoot .identity'))menu(false)})
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&el('cdMenu')&&!el('cdMenu').hidden){event.stopImmediatePropagation();menu(false);$('.cdRoot .identity')?.focus()}
})
return {enabled,top,body,form,summary,windowLabel,filters,inboxHead,click,restore,navigate,rememberPage,beforeAction,backToQuotes}
}

