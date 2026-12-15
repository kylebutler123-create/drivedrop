// First-party counts only. Raw URLs, referrers, member IDs and form fields never leave this module.
;(() => {
  'use strict'
  if (location.origin!=='https://moveamotor.co.uk'||window.top!==window||window.ReactNativeWebView||window.MoveAMotorUsage) return
  const key='mam-usage-v1', browserKey='mam-browser-v1', channelKey='mam-source-v1'
  const day=86400000
  const read=(storage,k)=>{
    try {
      const value=JSON.parse(window[storage].getItem(k)||'null')
      if(value?.expires>Date.now())return value.value
    } catch {}
  }
  const save=(storage,k,value,age)=>{
    try { window[storage].setItem(k,JSON.stringify({value,expires:Date.now()+age})) } catch {}
  }
  const choice=()=>read('localStorage',key)
  const origin=new URL(location.href)
  const guides={'/get-quotes':'guideQuote','/scrap-my-car':'guideScrap','/non-running-car-transport':'guideRecovery'}
  const channels=['Google Ads','Google Search','Social media','Other search','Referral','Direct / unknown','Email','Other paid']
  function classify(){
    const q=origin.searchParams
    const campaign=(q.get('utm_source')||'').toLowerCase()
    const medium=(q.get('utm_medium')||'').toLowerCase()
    let ref=''
    try {ref=new URL(document.referrer).hostname.toLowerCase()} catch {}
    const google=/(^|\.)google\.(co\.uk|com|[a-z]{2,3})$/
    const social=/(^|\.)(facebook|fb|instagram|tiktok|linkedin|twitter|x|t|reddit|youtube|pinterest|whatsapp|threads|lnkd)\.(com|co|net|be|it|in)$/
    const paid=/^(paid|cpc|ppc|paidsearch|paid_search|display|cpm)$/.test(medium)
    if(['gclid','gbraid','wbraid','gad_source','gad_campaignid'].some(x=>q.get(x))||
      /^(googleads|google_ads|adwords|google-ads)$/.test(campaign)||
      (paid&&campaign==='google')||/(^|\.)(googleadservices|doubleclick)\.(com|net)$/.test(ref))return 'Google Ads'
    if(medium==='email')return 'Email'
    if(q.has('fbclid')||social.test(ref)||/social/.test(medium)||/^(fb|ig|facebook|instagram|tiktok|linkedin|twitter|x|whatsapp|youtube|reddit|pinterest)$/.test(campaign))return 'Social media'
    if(paid)return 'Other paid'
    if(google.test(ref)||campaign==='google')return 'Google Search'
    if(/(^|\.)(bing|duckduckgo|ecosia|yahoo|brave)\.(com|org|co\.uk)$/.test(ref)||medium==='organic')return 'Other search'
    if(campaign||(ref&&ref!==location.hostname&&ref!=='www.moveamotor.co.uk'))return 'Referral'
    if(!ref||ref===location.hostname){
      const last=read('sessionStorage',channelKey)
      if(channels.includes(last))return last
    }
    return 'Direct / unknown'
  }
  let page='', excluded=false, source='', view='', observer, viewing=false
  const observed=new Map(), seen=new Set(), clicked=new Set()
  function clear(){
    view=''; source=''; viewing=false; stop()
    try { localStorage.removeItem(browserKey) } catch {}
    try { sessionStorage.removeItem(channelKey) } catch {}
  }
  function consent(v){
    save('localStorage',key,v,180*day)
    if(v!=='allow')clear()
    else sync()
  }
  function send(kind,slot='',brand=''){
    if(excluded||!view||!page||choice()!=='allow')return false
    let visitor=read('localStorage',browserKey)
    if(!visitor){
      visitor=crypto.randomUUID()
      save('localStorage',browserKey,visitor,30*day)
    }
    if(!source)source=classify()
    save('sessionStorage',channelKey,source,1800000)
    const device=/iPad|Tablet|Android(?!.*Mobile)/i.test(navigator.userAgent)?'Tablet':
      /iPhone|iPod|Mobi|Android/i.test(navigator.userAgent)?'Mobile':'Desktop'
    const payload={action:'audience',view,visitor,kind,page,slot,brand,source,device}
    fetch('/api/market',{method:'POST',credentials:'same-origin',referrerPolicy:'no-referrer',
      headers:{'content-type':'application/json','x-moveamotor':'web'},body:JSON.stringify(payload),
      keepalive:true,cache:'no-store'}).catch(()=>{})
    return true
  }
  function stop(){
    observer?.disconnect()
    for(const timer of observed.values())clearTimeout(timer)
    observed.clear()
  }
  function count(node,hit=false){
    if(!node.isConnected||document.hidden||!viewing||excluded||!document.getElementById('overlay')?.hidden)return
    const {placement,advertiser}=node.dataset
    if(!placement||!advertiser)return
    const id=placement+'|'+advertiser
    if(!seen.has(id)&&send('seen',placement,advertiser))seen.add(id)
    if(hit&&!clicked.has(id)&&send('click',placement,advertiser))clicked.add(id)
  }
  function observe(){
    stop()
    if(!window.IntersectionObserver||!viewing||document.hidden||choice()!=='allow'||excluded)return
    const nodes=document.querySelectorAll('#main [data-placement][data-advertiser]')
    if(!nodes.length)return
    observer=new IntersectionObserver(entries=>{
      for(const e of entries){
        const n=e.target
        clearTimeout(observed.get(n));observed.delete(n)
        if(e.isIntersecting&&e.intersectionRatio>=0.5&&!document.hidden)
          observed.set(n,setTimeout(()=>count(n),1000))
      }
    },{threshold:[0,0.5]})
    nodes.forEach(n=>observer.observe(n))
  }
  function sync(){
    try{
      stop()
      if(!page||document.hidden||excluded||choice()!=='allow')return
      if(!viewing){
        view=crypto.randomUUID()
        viewing=send('page')
      }
      observe()
    }catch{}
  }
  function route(name,blocked=false){
    excluded=blocked
    if(name!==page||excluded){
      page=name; view=''; viewing=false
      seen.clear();clicked.clear()
    }
    sync()
  }
  function press(e){
    if(!e.isTrusted||e.type==='auxclick'&&e.button!==1)return
    const el=e.target.closest?.('a[href]')?.closest('[data-placement][data-advertiser]')
    if(el)count(el,true)
  }
  document.addEventListener('click',press,true)
  document.addEventListener('auxclick',press,true)
  document.addEventListener('visibilitychange',sync)
  window.addEventListener('pagehide',stop)
  window.addEventListener('pageshow',e=>{if(e.persisted&&!document.getElementById('stage'))routeAfterBack()})
  function routeAfterBack(){viewing=false;seen.clear();clicked.clear();sync()}
  window.addEventListener('storage',e=>{
    if(e.key===key||e.key===null){if(choice()==='allow')sync();else clear()}
  })
  window.MoveAMotorUsage=Object.freeze({choice,consent,route})
  if(!document.getElementById('initialMarket')&&!document.getElementById('stage')&&Object.hasOwn(guides,location.pathname))
    route(guides[location.pathname])
})()
