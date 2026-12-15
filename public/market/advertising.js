// First-party rendering only. No advertising scripts, pixels or member data sent
// to partners. Destinations are only followed when a visitor selects a link.
window.createMarketAdvertising = function({esc,modal,send,refresh,render,toast}){
 let placements={},today=''
 const plans=[
  ['Customer dashboard',79,'Reach vehicle owners as they check their requests.'],
  ['Available jobs',99,'Reach transporters while they look for their next job.'],
  ['Homepage',149,'Introduce your brand to both customers and transporters.'],
  ['Transporter account',59],['Scrap vehicle page',79],['Exclusive category sponsorship',249],['Site-wide advertising',399]
 ]
 const slots={
  dashboard:['Customer dashboard','Replaces the welcome banner','car'],
  jobs:['Available jobs','After the first transport job','card'],
  homepage:['Homepage','Above How it works','truck'],
  business:['Transporter account','On the account overview','truck'],
  scrap:['Scrap vehicle page','Below the customer listing form','car'],
  history:['Vehicle history','Customer requests','Check a vehicle’s history'],
  camera:['Dash cams','Customer requests and transporter accounts','Explore dash cams'],
  parts:['Parts and tools','Customer requests and transporter accounts','Find parts and tools']
 }
 const services=['history','camera','parts']
 const drawings={"history": "<svg class=\"art\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 80 80\" fill=\"none\"><rect width=\"80\" height=\"80\" rx=\"19\" fill=\"#e6efff\"/>\n<g transform=\"rotate(-10 38 38)\"><rect x=\"17\" y=\"12\" width=\"40\" height=\"53\" rx=\"6\" fill=\"#4877c5\"/><rect x=\"21\" y=\"15\" width=\"39\" height=\"51\" rx=\"5\" fill=\"white\" stroke=\"#86b1eb\" stroke-width=\"1.5\"/>\n<path d=\"M28 49h23m-23 6h15\" stroke=\"#96b6dc\" stroke-width=\"3\" stroke-linecap=\"round\"/>\n<path d=\"M28 35l4-9q1-2 4-2h9q3 0 4 2l4 9v7H28z\" fill=\"#1b5095\"/><path d=\"M32 32l3-5h11l3 5Z\" fill=\"#d3eeff\"/>\n<path d=\"M31 37h3m13 0h3\" stroke=\"white\" stroke-linecap=\"round\" stroke-width=\"2\"/></g>\n<circle cx=\"56\" cy=\"54\" r=\"13\" fill=\"#087d67\" stroke=\"white\" stroke-width=\"3\"/><path d=\"M50.5 54l4 4 7-8\" stroke=\"white\" stroke-linejoin=\"round\" stroke-linecap=\"round\" stroke-width=\"3\"/></svg>", "camera": "<svg class=\"art\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 80 80\" fill=\"none\"><rect width=\"80\" height=\"80\" rx=\"19\" fill=\"#e0f4f4\"/><g transform=\"rotate(7 40 40)\"><rect x=\"36\" y=\"14\" width=\"12\" height=\"16\" rx=\"3\" fill=\"#223351\"/><rect x=\"26\" y=\"12\" width=\"31\" height=\"5\" rx=\"2.5\" fill=\"#485e75\"/><rect x=\"10\" y=\"24\" width=\"60\" height=\"34\" rx=\"8\" fill=\"#445873\"/><rect x=\"10\" y=\"28\" width=\"60\" height=\"33\" rx=\"7\" fill=\"#12233e\"/><circle cx=\"49\" cy=\"44\" r=\"17\" fill=\"#0c182a\" stroke=\"#617787\" stroke-width=\"2\"/><circle cx=\"49\" cy=\"44\" r=\"12\" fill=\"#1d485f\" stroke=\"#569497\" stroke-width=\"1.8\"/><circle cx=\"49\" cy=\"44\" r=\"8\" fill=\"#0a1c39\"/><circle cx=\"45\" cy=\"40\" r=\"3\" fill=\"#92e5db\"/><circle cx=\"18\" cy=\"36\" r=\"2.5\" fill=\"#ff6e51\"/><path d=\"M16 51h10m-10 4h10\" stroke=\"#7892a8\" stroke-width=\"1.4\"/></g></svg>", "parts": "<svg class=\"art\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 80 80\" fill=\"none\"><rect width=\"80\" height=\"80\" rx=\"19\" fill=\"#fff0e3\"/><circle cx=\"39\" cy=\"41\" r=\"28\" fill=\"#75849a\"/><circle cx=\"39\" cy=\"40\" r=\"26\" stroke=\"white\" stroke-width=\"1.5\" fill=\"#c3cfdb\"/><circle cx=\"39\" cy=\"41\" r=\"15\" fill=\"#334965\"/><circle cx=\"39\" cy=\"41\" r=\"7\" fill=\"#fbf4e9\"/><circle cx=\"60.0\" cy=\"41.0\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"57.2\" cy=\"51.5\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"49.5\" cy=\"59.2\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"39.0\" cy=\"62.0\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"28.5\" cy=\"59.2\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"20.8\" cy=\"51.5\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"18.0\" cy=\"41.0\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"20.8\" cy=\"30.5\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"28.5\" cy=\"22.8\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"39.0\" cy=\"20.0\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"49.5\" cy=\"22.8\" r=\"1.6\" fill=\"#6a7383\"/><circle cx=\"57.2\" cy=\"30.5\" r=\"1.6\" fill=\"#6a7383\"/><path d=\"M42 13Q61 11 68 33l-5 7-9-2-11-12-5-6Z\" fill=\"#bd3c12\"/><path d=\"M42 14Q60 13 65 31l-7 5-17-15Z\" fill=\"#ff6219\"/><path d=\"M49 19l10 10\" stroke=\"#ffbf80\" stroke-width=\"3\" stroke-linecap=\"round\"/></svg>"}
 const outside="<svg class=\"outside\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\"><path d=\"M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M13 3h8v8M21 3 11 13\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"/></svg>"
 const fuelCard="<svg class=\"fuelArt\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 260 170\" fill=\"none\"><defs>\n <linearGradient id=\"rear\" x2=\".95\" y2=\"1\"><stop stop-color=\"#9ef8e3\"/><stop offset=\"1\" stop-color=\"#22a3a0\"/></linearGradient>\n <linearGradient id=\"fc\" x2=\"1\" y2=\".5\"><stop stop-color=\"#17405c\"/><stop offset=\"1\" stop-color=\"#071932\"/></linearGradient>\n <clipPath id=\"cr\"><rect x=\"42\" y=\"39\" width=\"176\" height=\"107\" rx=\"12\"/></clipPath></defs>\n <g transform=\"rotate(13 151 70)\"><rect x=\"60\" y=\"14\" width=\"175\" height=\"105\" rx=\"12\" fill=\"url(#rear)\"/><path d=\"M173 14 114 119M196 14l-59 105\" stroke=\"#8ff9e5\" stroke-width=\"10\" opacity=\".65\"/></g>\n <g transform=\"rotate(-11 129 95)\"><rect x=\"42\" y=\"39\" width=\"176\" height=\"107\" rx=\"12\" fill=\"url(#fc)\" stroke=\"#69bcc1\" stroke-width=\"1.4\"/>\n <g clip-path=\"url(#cr)\" fill=\"none\" stroke=\"#28d2b4\" stroke-width=\"2.4\"><path d=\"m106 162 65-91 70 2M106 172l68-95 62 2M110 177l67-94 58 2M115 180l66-91 55 2M120 184l65-89 52 2\" opacity=\".75\"/></g>\n <path fill=\"#6ef1d5\" d=\"M57 72l12-20h8L65 72zm11 0 10-16h8L76 72z\"/><path d=\"M95 62h63\" stroke=\"#9ef4e7\" stroke-width=\"7\" stroke-linecap=\"round\"/>\n <rect x=\"59\" y=\"87\" width=\"25\" height=\"19\" rx=\"4\" fill=\"#e9cc83\"/><path d=\"M59 94h7v-7m0 19v-7h-7m25-5h-7v-7m0 19v-7h7\" stroke=\"#a18b52\"/>\n <path d=\"M60 127h43m5 0h10\" stroke=\"#96b8cf\" stroke-width=\"3\" stroke-linecap=\"round\"/></g></svg>"
 const placementsArt=["<svg class=\"slotArt\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 340 104\" fill=\"none\"><rect width=\"340\" height=\"104\" rx=\"0\" fill=\"#e1efff\"/><circle cx=\"171\" cy=\"96\" r=\"107\" fill=\"white\" opacity=\".24\"/><circle cx=\"170\" cy=\"96\" r=\"84\" fill=\"white\" opacity=\".27\"/>\n <g transform=\"translate(-9 4)\"><rect x=\"113\" y=\"10\" width=\"117\" height=\"82\" rx=\"6\" fill=\"#183856\"/><rect x=\"116\" y=\"19\" width=\"111\" height=\"70\" rx=\"3\" fill=\"white\"/>\n <path d=\"M119 15h1m4 0h1m4 0h1\" stroke=\"#e4f1fa\" stroke-width=\"2.5\" stroke-linecap=\"round\"/><rect x=\"120\" y=\"23\" width=\"103\" height=\"19\" rx=\"4\" fill=\"#d7e2ee\"/><path d=\"M126 30h35m-35 6h17\" stroke=\"white\" stroke-width=\"3\"/>\n <rect x=\"120\" y=\"48\" width=\"103\" height=\"17\" rx=\"3\" fill=\"#236ebc\"/><circle cx=\"130\" cy=\"56\" r=\"4\" fill=\"white\"/><path d=\"M140 56h40\" stroke=\"white\" stroke-width=\"3\"/><rect x=\"120\" y=\"71\" width=\"62\" height=\"14\" rx=\"3\" fill=\"#e6edf5\"/><rect x=\"188\" y=\"71\" width=\"35\" height=\"14\" rx=\"3\" fill=\"#e6edf5\"/>\n <rect x=\"224\" y=\"39\" width=\"32\" height=\"58\" rx=\"5\" fill=\"white\" stroke=\"#183856\" stroke-width=\"3\"/><rect x=\"227\" y=\"45\" width=\"26\" height=\"15\" rx=\"2\" fill=\"#dce6f3\"/><rect x=\"227\" y=\"63\" width=\"26\" height=\"13\" rx=\"2\" fill=\"#236ebc\"/><rect x=\"227\" y=\"79\" width=\"26\" height=\"12\" rx=\"2\" fill=\"#dce6f3\"/></g></svg>", "<svg class=\"slotArt\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 340 104\" fill=\"none\"><rect width=\"340\" height=\"104\" rx=\"0\" fill=\"#d5f4ee\"/><circle cx=\"171\" cy=\"96\" r=\"107\" fill=\"white\" opacity=\".24\"/><circle cx=\"170\" cy=\"96\" r=\"84\" fill=\"white\" opacity=\".27\"/>\n <g transform=\"translate(-9 4)\"><rect x=\"113\" y=\"10\" width=\"117\" height=\"82\" rx=\"6\" fill=\"#183856\"/><rect x=\"116\" y=\"19\" width=\"111\" height=\"70\" rx=\"3\" fill=\"white\"/>\n <path d=\"M119 15h1m4 0h1m4 0h1\" stroke=\"#e4f1fa\" stroke-width=\"2.5\" stroke-linecap=\"round\"/><path d=\"M124 26h46m22 0h28\" stroke=\"#c9d6e7\" stroke-width=\"4\" stroke-linecap=\"round\"/><rect x=\"120\" y=\"33\" width=\"103\" height=\"16\" rx=\"3\" fill=\"#e1eaf4\"/><rect x=\"124\" y=\"36\" width=\"19\" height=\"10\" rx=\"2\" fill=\"#afc5d7\"/><rect x=\"120\" y=\"53\" width=\"103\" height=\"14\" rx=\"3\" fill=\"#087965\"/><path d=\"M129 60h50\" stroke=\"white\" stroke-width=\"3\"/><rect x=\"120\" y=\"71\" width=\"103\" height=\"15\" rx=\"3\" fill=\"#e1eaf4\"/><rect x=\"124\" y=\"74\" width=\"19\" height=\"9\" rx=\"2\" fill=\"#afc5d7\"/>\n <rect x=\"224\" y=\"39\" width=\"32\" height=\"58\" rx=\"5\" fill=\"white\" stroke=\"#183856\" stroke-width=\"3\"/><rect x=\"227\" y=\"45\" width=\"26\" height=\"15\" rx=\"2\" fill=\"#dce6f3\"/><rect x=\"227\" y=\"63\" width=\"26\" height=\"13\" rx=\"2\" fill=\"#087965\"/><rect x=\"227\" y=\"79\" width=\"26\" height=\"12\" rx=\"2\" fill=\"#dce6f3\"/></g></svg>", "<svg class=\"slotArt\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 340 104\" fill=\"none\"><rect width=\"340\" height=\"104\" rx=\"0\" fill=\"#ffe7d8\"/><circle cx=\"171\" cy=\"96\" r=\"107\" fill=\"white\" opacity=\".24\"/><circle cx=\"170\" cy=\"96\" r=\"84\" fill=\"white\" opacity=\".27\"/>\n <g transform=\"translate(-9 4)\"><rect x=\"113\" y=\"10\" width=\"117\" height=\"82\" rx=\"6\" fill=\"#183856\"/><rect x=\"116\" y=\"19\" width=\"111\" height=\"70\" rx=\"3\" fill=\"white\"/>\n <path d=\"M119 15h1m4 0h1m4 0h1\" stroke=\"#e4f1fa\" stroke-width=\"2.5\" stroke-linecap=\"round\"/><rect x=\"120\" y=\"23\" width=\"103\" height=\"33\" rx=\"4\" fill=\"#9badc4\"/><rect x=\"125\" y=\"28\" width=\"46\" height=\"23\" rx=\"2\" fill=\"white\"/><path d=\"M131 34h23m-23 5h28\" stroke=\"#d1d9e4\" stroke-width=\"2\"/><rect x=\"120\" y=\"60\" width=\"103\" height=\"14\" rx=\"3\" fill=\"#d34a0e\"/><path d=\"M128 67h40\" stroke=\"white\" stroke-width=\"3\"/><rect x=\"120\" y=\"78\" width=\"103\" height=\"6\" rx=\"3\" fill=\"#d3e0eb\"/>\n <rect x=\"224\" y=\"39\" width=\"32\" height=\"58\" rx=\"5\" fill=\"white\" stroke=\"#183856\" stroke-width=\"3\"/><rect x=\"227\" y=\"45\" width=\"26\" height=\"15\" rx=\"2\" fill=\"#dce6f3\"/><rect x=\"227\" y=\"63\" width=\"26\" height=\"13\" rx=\"2\" fill=\"#d34a0e\"/><rect x=\"227\" y=\"79\" width=\"26\" height=\"12\" rx=\"2\" fill=\"#dce6f3\"/></g></svg>"]
 const active=k=>placements[k]?.active&&(!placements[k].until||placements[k].until>=today)
 function hydrate(state){
  placements=state.placements||{}
  today=state.today
 }
 function external(entry,cls,html,slot){
  let url
  try{url=new URL(entry.url)}catch{return ''}
  if(url.protocol!=='https:'||url.username||url.password)return ''
  return `<a href="${esc(url.href)}" class="${cls}" ${slot?`data-placement="${slot}" data-advertiser="${esc(entry.brand)}"`:''} target="_blank"  rel="sponsored nofollow noopener noreferrer" referrerpolicy="no-referrer">${html}${outside}</a>`
 }
 function banner(key){
  if(!active(key))return ''
  const entry=placements[key],hero=key==='dashboard'
  const action=external(entry,'adAction',esc(entry.button))
  if(!action)return ''
  const card=entry.art==='card'
  const cls=(card?'fleet':'valet')+(entry.art==='truck'?' adTruck':'')+(hero?' headAd':'')
  const tag=hero?'h1':'h2'
  return `<section class="revenue promo ${cls}" data-placement="${key}" data-advertiser="${esc(entry.brand)}" aria-label="Advertisement">
   <div class="adDesc"><div class="sponsorline"><span class="adMarker">Ad</span><b>${esc(entry.brand)}</b></div>
   <${tag}>${esc(entry.title)}</${tag}><p>${esc(entry.copy)}</p></div>
   ${card?fuelCard:''}${action}</section>`
 }
 function offers(trade){
  const content=services.filter(k=>(!trade||k!=='history')&&active(k)).map(k=>{
   const item=placements[k]
   return external(item,'offerTile',drawings[k]+'<span class="offerCopy"><b>'+esc(item.title)+'</b><span>'+esc(item.brand)+'</span></span>',k)
  }).join('')
  if(!content)return ''
  return `<section class="revenue offers"><div class="offerTop"><h2>${trade?'Business essentials':'Useful services'}</h2><span class="adMarker">Ad · Affiliate links</span></div>
   <p class="disclose">We may earn a commission if you buy through these links.</p><div class="offerList">${content}</div></section>`
 }
 const rate=i=>plans[i]?'£'+plans[i][1]+' / month':''
 const price=i=>plans[i]?plans[i][0]+' · '+rate(i):'Help me choose'
 function page(){
  const cards=plans.slice(0,3).map(([name,p,info],i)=>`<article class="adSlot"><div class="slotPaper">${placementsArt[i]}</div>
   <div class="slotBody"><h3>${name}</h3><p>${info}</p><div class="slotPrice"><b>£${p}</b> / month</div>
   <button data-a="enquire:${i}" class="slotPick" type="button" aria-label="Enquire now about ${name}">Enquire now</button></div></article>`).join('')
  const rows=plans.slice(3).map(([name],i)=>`<button type="button" data-a="enquire:${i+3}"><span>${name}</span><strong>${rate(i+3)}</strong></button>`).join('')
  return `<div class="paper26 marketAd"><div class="revenue"><section class="advHero">
   <h1>Advertise with us</h1><p>Put your business in front of UK vehicle owners, transporters and scrap buyers.</p>
   <button class="slotPick" type="button" data-a="enquire:general">Make an enquiry</button></section>
   <div class="advTitle"><h2>Choose your placement</h2><span>Monthly guide prices · Mobile and desktop included</span></div>
   <div class="slots">${cards}</div>
   <details class="extraPlans"><summary>More advertising options</summary>${rows}</details>
   <p class="guideNote">We’ll confirm availability and the final price by email before you book.</p>
  </div></div>`
 }
 function enquire(key){
  const options=plans.map((_,i)=>`<option value="${i}" ${String(i)===key?'selected':''}>${price(i)}</option>`).join('')
  modal('Make an enquiry',`<form class="stack campaignForm" id="advertEnquiry">
   <p>Tell us where you’d like your business to appear.</p>
   <label>Placement<select name="placement">${options}<option value="general" ${key==='general'?'selected':''}>Help me choose</option></select></label>
   <label>Business name<input name="who" autocomplete="organization" maxlength="60" required></label>
   <label>Contact email<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
   <small>We’ll use your details to reply to your enquiry. No payment is taken.</small>
   <button class="btn primary" type="submit">Send enquiry</button></form>`)
 }
 async function submitEnquiry(d){
  const who=d.who.trim(),email=d.email.trim()
  if(!who)throw Error('Please enter your business name.')
  const key=d.placement
  if(key!=='general'&&!/^[0-6]$/.test(key))throw Error('Please select a placement.')
  const placement=price(key)
  await send('contact',{who,email,topic:'Advertising',subject:'Advertising · '+(plans[key]?.[0]||'Help me choose'),ref:placement,
   message:who+' would like to advertise on MoveAMotor. '+(key==='general'?'Please help me choose a placement.':'Requested placement • '+placement+' (guide price).')})
  modal('Enquiry received','<p>Thanks for your interest in advertising on MoveAMotor. We’ll reply to '+esc(email)+'.</p><button type="button" class="btn primary full" data-a="close">Back to placements</button>')
 }
 function admin(){
  const row=key=>{
   const [name,where]=slots[key],item=placements[key]
   const state=active(key)?'Live':item?.active?'Expired':item?'Paused':'Not set up'
   return `<button type="button" class="row26" data-a="editPlacement:${key}"><span class="grow"><b>${name}</b><small>${where}${item?' · '+esc(item.brand):''}</small></span><span class="tag26 ${active(key)?'green':'orange'}">${state}</span></button>`
  }
  return `<header class="intro26"><h1>Advertising</h1><p>Manage placements on mobile and desktop. Enquiries arrive in the support inbox.</p></header>
   <div class="split26"><section class="block26"><div class="section26"><h2>Sponsored banners</h2></div>${Object.keys(slots).filter(k=>!services.includes(k)).map(row).join('')}</section>
   <section class="block26"><div class="section26"><h2>Affiliate links</h2></div>${services.map(row).join('')}
   <div class="box26"><p>Only publish links approved by your partners. Paused and expired placements stay hidden.</p>
   <button class="btn slim" data-a="z:support">Support inbox</button> <a href="/advertise" class="link26">Advertise with us</a></div></section></div>`
 }
 function edit(key){
  if(!Object.hasOwn(slots,key))return
  const [label,where,defaultValue]=slots[key],affiliate=services.includes(key)
  const item=placements[key]||{}
  const field=(k,name,n,type='text',initial='')=>`<label>${name}<input name="${k}" type="${type}" maxlength="${n}" required value="${esc(item[k]??initial)}"></label>`
  const art=[['car','Car photograph'],['truck','Transporter photograph'],['card','Fuel card illustration']]
  const visual=art.map(([k,v])=>`<option value="${k}" ${(item.art||defaultValue)===k?'selected':''}>${v}</option>`).join('')
  modal(label,`<form class="stack campaignForm" id="placementForm" data-slot="${key}">
    <small>${where}</small>
    ${field('brand',affiliate?'Partner name':'Advertiser name',35)}
    ${field('title',affiliate?'Link title':'Headline',48,'text',affiliate?defaultValue:'')}
    ${affiliate?'':field('copy','Description',96)+field('button','Button text',26)+`<label>Artwork<select name="art">${visual}</select></label>`}
    ${field('url',affiliate?'Affiliate URL (HTTPS)':'Destination URL (HTTPS)',2048,'url')}
    <label>Last day to show (optional, UK time)<input type="date" name="until" value="${esc(item.until)}"></label>
    <label class="flex"><input type="checkbox" name="active" ${active(key)?'checked':''}>Publish on mobile and desktop</label>
    <button class="btn primary" type="submit">Save placement</button></form>`)
 }
 async function save(form,d){
  await send('placement',{slot:form.dataset.slot,entry:{...d,active:d.active==='on'}})
  await refresh()
  render(true)
  toast('Placement saved.')
 }
 return {hydrate,banner,offers,page,enquire,submitEnquiry,admin,edit,save}
}
