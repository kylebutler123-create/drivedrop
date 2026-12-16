// Measurement controller. No Google tags before the corresponding opt-in.
;(() => {
  'use strict'
  if (location.origin !== 'https://moveamotor.co.uk' || window.top !== window ||
      window.ReactNativeWebView || window.MoveAMotorAds) return
  const tag = 'AW-18621321647'
  const labels = Object.freeze({
    transport: 'Az3oCJzGns0dEK-jq69F',
    scrap: 'utl5CJ_Gns0dEK-jq69F',
    TRANSPORTER: 'MIZjCKLGns0dEK-jq69F',
    CUSTOMER: '6WZUCKXGns0dEK-jq69F'
  })
  const choiceKey = 'mam-ad-choice-v1'
  const day = 86400000
  const page = new URL(location.href)
  const landing = new URL(location.origin)
  const publicPath = /^\/(?:get-quotes|scrap-my-car|non-running-car-transport|for-transporters|register|for-customers|how-it-works|about|contact|help|login)?\/?$/
  if (publicPath.test(page.pathname)) {
    landing.pathname = page.pathname
    for (const name of ['gclid','gbraid','wbraid','gad_source','gad_campaignid']) {
      const value = page.searchParams.get(name)
      if (value && /^[a-zA-Z0-9_.~-]{1,512}$/.test(value)) landing.searchParams.set(name, value)
    }
  }
  const fromAds = !!landing.search
  const preference = (key=choiceKey) => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) || 'null')
      if (stored && stored.expires > Date.now() && ['allow','decline'].includes(stored.choice)) return stored.choice
    } catch {}
    return ''
  }
  // Google Analytics is separately optional. A previous choice for our own
  // dashboard or Google Ads never enables a new measurement destination.
  const ga='G-2X4Y54T234'
  const gaKey='mam-google-analytics-v1'
  const usage=window.MoveAMotorUsage
  const denied={analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'}
  const adsAllowed=()=>preference(choiceKey)==='allow'
  const analyticsAllowed=()=>preference(gaKey)==='allow'
  const pages={
    start:['/','Homepage'],how:['/how-it-works','How it works'],about:['/about','About us'],
    client:['/for-customers','For customers'],trader:['/for-transporters','For transporters'],
    contact:['/contact','Contact'],advertise:['/advertise','Advertise with us'],help:['/help','Help centre'],
    terms:['/terms','Terms'],privacy:['/privacy','Privacy'],erase:['/delete-account','Account deletion guide'],
    login:['/login','Sign in'],register:['/register','Create account'],
    home:['/customer','Customer dashboard'],mine:['/customer/requests','Customer requests'],
    jobs:['/transporter','Available jobs'],quotes:['/transporter/quotes','My quotes'],
    account:['/account','Customer account'],business:['/account','Transporter account'],
    inbox:['/messages','Messages'],profile:['/messages','Profile'],
    scrap:['/scrap','Sell a scrap vehicle'],buy:['/scrap','Scrap vehicles'],post:['/get-quotes','Get a quote'],
    guideQuote:['/get-quotes','Vehicle transport quotes'],guideScrap:['/scrap-my-car','Scrap car collection'],
    guideRecovery:['/non-running-car-transport','Non-running vehicle transport']
  }
  const guides={'/get-quotes':'guideQuote','/scrap-my-car':'guideScrap','/non-running-car-transport':'guideRecovery'}
  let loaded=false,configured=false,adsConfigured=false,blocked=false,screen='',sent='',previous='',started=''
  let lastConsent=''
  function gtag(){window.dataLayer.push(arguments)}
  function consentUpdate(){
    const next={...denied}
    if(!blocked&&analyticsAllowed())next.analytics_storage='granted'
    if(!blocked&&adsAllowed())next.ad_storage=next.ad_user_data='granted'
    const state=JSON.stringify(next)
    if(state!==lastConsent){gtag('consent','update',next);lastConsent=state}
  }
  function ensureTag(id){
    if(blocked||(id===ga?!analyticsAllowed():!adsAllowed()))return false
    if(!loaded){
      window.dataLayer=window.dataLayer||[]
      window.gtag=gtag
      gtag('consent','default',denied)
      gtag('set','ads_data_redaction',true)
      consentUpdate()
      gtag('set',{allow_ad_personalization_signals:false,allow_google_signals:false,
        allow_enhanced_conversions:false,send_page_view:false,cookie_expires:90*86400,
        cookie_update:false,page_title:'MoveAMotor',page_location:location.origin+'/',page_referrer:''})
      gtag('js',new Date())
      const script=document.createElement('script')
      script.async=true
      script.referrerPolicy='origin'
      script.src='https://www.googletagmanager.com/gtag/js?id='+id
      document.head.append(script)
      loaded=true
    }else consentUpdate()
    if(id===ga&&!configured){
      gtag('config',ga,{send_page_view:false,allow_google_signals:false,
        allow_ad_personalization_signals:false,allow_enhanced_conversions:false})
      configured=true
    }
    if(id===tag&&!adsConfigured){
      gtag('config',tag,{send_page_view:false,page_location:landing.href,page_referrer:'',
        allow_ad_personalization_signals:false,allow_enhanced_conversions:false})
      adsConfigured=true
    }
    return true
  }
  // Use only approved page names and paths. Never send chat text, account
  // data, route addresses, reset links, full referrers or arbitrary parameters.
  function details(){
    const [path,name]=pages[screen]
    const dst=new URL(path,location.origin)
    let ref=previous
    if(!ref){
      try{
        const r=new URL(document.referrer)
        if(['https:','http:'].includes(r.protocol))ref=r.origin+'/'
      }catch{}
      if(adsAllowed())dst.search=landing.search
      for(const param of ['utm_source','utm_medium']){
        const value=page.searchParams.get(param)?.toLowerCase()
        if(value&&/^(google|googleads|google_ads|facebook|fb|instagram|ig|bing|tiktok|twitter|x|linkedin|social|social_media|paid_social|organic|paid|ppc|cpc|display|email|newsletter|referral)$/.test(value))dst.searchParams.set(param,value)
      }
    }
    return {send_to:ga,page_title:name+' | MoveAMotor',page_location:dst.href,page_referrer:ref}
  }
  function event(name,extra={}){
    if(!screen||!Object.hasOwn(pages,screen)||!ensureTag(ga))return false
    gtag('event',name,{...details(),...extra})
    return true
  }
  function sync(){
    if(blocked||document.hidden||!screen)return
    if(analyticsAllowed()&&sent!==screen){
      if(event('page_view'))sent=screen
    }
    if(fromAds&&adsAllowed())ensureTag(tag)
  }
  function route(name,exclude=false){
    try{
      if(exclude){
        if(loaded){window['ga-disable-'+ga]=true;window['ga-disable-'+tag]=true}
        blocked=true;screen='';previous='';sent='';started=''
        return
      }
      if(blocked)return
      const next=Object.hasOwn(pages,name)?name:''
      if(next!==screen){
        if(sent&&pages[sent])previous=location.origin+pages[sent][0]
        sent='';started='';screen=next
      }
      sync()
    }catch{}
  }
  function engagement(e){
    try{
      if(!e.isTrusted||blocked||!screen||!analyticsAllowed())return
      const f=e.target.closest?.('form')
      if(!f||!['post','quick','find29'].includes(f.id))return
      if(f.id==='find29'&&!['move','sell'].includes(f.dataset.task))return
      const type=f.dataset.scrap||f.dataset.task==='sell'?'scrap_listing_start':'quote_request_start'
      if(started!==type&&event(type))started=type
    }catch{}
  }
  for(const type of ['input','change'])document.addEventListener(type,engagement,true)
  document.addEventListener('visibilitychange',()=>{try{sync()}catch{}})
  function remember(key,choice){
    try{localStorage.setItem(key,JSON.stringify({choice,expires:Date.now()+180*day}))}catch{}
  }
  function removeCookies(gaOff,adsOff){
    if(adsOff)try{localStorage.removeItem('_gcl_ls')}catch{}
    for(const item of document.cookie.split(';')){
      const k=item.split('=')[0].trim()
      if(!(gaOff&&/^_ga(?:_[a-zA-Z0-9_]+)?$/.test(k))&&!(adsOff&&/^_gcl_[a-zA-Z0-9_]+$/.test(k)))continue
      for(const domain of ['','; Domain=moveamotor.co.uk'])document.cookie=k+'=; Path=/; Max-Age=0; Secure; SameSite=Lax'+domain
    }
  }
  function applyChoices(){
    const gaOff=!analyticsAllowed(),adsOff=!adsAllowed()
    const stopGA=gaOff&&configured,stopAds=adsOff&&adsConfigured
    if(stopGA)window['ga-disable-'+ga]=true
    if(stopAds)window['ga-disable-'+tag]=true
    if(loaded)consentUpdate()
    if(gaOff||adsOff)removeCookies(gaOff,adsOff)
    if(stopGA||stopAds){location.reload();return}
    sync()
  }
  function showOptions(settings=false) {
    if(document.getElementById('mamAdChoice'))return
    const box=document.createElement('dialog')
    const both=settings||fromAds&&!preference()||!usage
    box.id='mamAdChoice'
    box.setAttribute('tabindex','-1')
    box.setAttribute('aria-labelledby','mamAdTitle')
    box.setAttribute('aria-describedby','mamAdInfo')
    box.innerHTML=`<style>
      #mamAdChoice{position:fixed;box-sizing:border-box;width:min(410px,calc(100% - 24px));padding:18px;border:1px solid #d8e1ee;border-radius:17px;color:#0b2345;background:white;box-shadow:0 10px 42px #04152e30;font:14px/1.42 system-ui,sans-serif;margin:auto;max-height:86dvh;overflow:auto;z-index:5001}
      #mamAdChoice:not(:modal){inset:auto auto max(14px,env(safe-area-inset-bottom)) max(12px,calc((100vw - 1360px)/2))}
      #mamAdChoice::backdrop{background:#071e4345}
      #mamAdChoice strong{font-size:17px;letter-spacing:-.4px;color:#091f43}
      #mamAdChoice p{font:inherit;color:#445771;margin:6px 0 12px}
      #mamAdChoice a{color:#0a365f;text-decoration:underline;font:inherit}
      #mamAdChoice .choices{display:flex;gap:9px}
      #mamAdChoice button{background:#082753;color:white;font:650 14px/1.25 system-ui,sans-serif;min-height:42px;flex:1;cursor:pointer;border-radius:10px;padding:10px 4px;border:0}
      #mamAdChoice .detail[hidden]{display:none!important}
      #mamAdChoice label{display:flex;gap:9px;align-items:center;font:600 14px system-ui;margin:10px 0}
      #mamAdChoice input{width:18px;height:18px;min-height:0;accent-color:#082753}
      #mamAdChoice button.plain{background:#fff;color:#082753;padding:6px;width:100%;min-height:34px;margin-top:4px}
      #mamAdChoice button:focus-visible{outline:3px solid #ef7215;outline-offset:2px}
    </style>
    <strong id="mamAdTitle">${settings?'Cookie settings':'Optional cookies'}</strong>
    <p id="mamAdInfo">${usage?'MoveAMotor uses a browser ID to count visits and sponsor views and clicks. ':''}Google Analytics uses cookies to measure site use and form progress.${both?' Google Ads uses cookies to measure sign-ups and requests from ads.':''} You can change your choices in our <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</p>
    <div class="detail" ${settings?'':'hidden'}>
      ${usage?`<label><input type="checkbox" name="stats" ${usage.choice()==='allow'?'checked':''}>MoveAMotor analytics and sponsor reporting</label>`:''}
      <label><input type="checkbox" name="ga" ${analyticsAllowed()?'checked':''}>Google Analytics</label>
      ${both?`<label><input type="checkbox" name="ads" ${adsAllowed()?'checked':''}>Google Ads measurement</label>`:''}
    </div>
    <div class="choices"><button type="button" value="decline">Decline all</button><button type="button" value="allow">Allow all</button></div>
    <button class="plain" type="button" value="more">${settings?'Save choices':'Choose settings'}</button>`
    box.addEventListener('click',e=>{
      if(e.target.tagName!=='BUTTON')return
      const value=e.target.value,detail=box.querySelector('.detail')
      if(value==='more'&&detail.hidden){
        detail.hidden=false
        e.target.textContent='Save choices'
        detail.querySelector('input').focus()
        return
      }
      box.close();box.remove()
      const mode=k=>value==='more'?(box.querySelector('[name='+k+']').checked?'allow':'decline'):value
      usage?.consent(mode('stats'))
      remember(gaKey,mode('ga'))
      if(both||value==='decline')remember(choiceKey,mode('ads'))
      try{applyChoices()}catch{}
    })
    box.addEventListener('close',()=>box.remove())
    document.body.append(box)
    if(settings||both)box.showModal()
    else{
      const focused=document.activeElement
      box.show()
      box.focus({preventScroll:true})
      if(focused&&focused!==document.body)focused.focus({preventScroll:true})
    }
  }

  document.addEventListener('click', e => {
    if (e.target.closest('[data-ad-preferences]')) {
      document.getElementById('mamAdChoice')?.remove()
      showOptions(true)
    }
  })
  window.addEventListener('storage',e=>{
    if(![choiceKey,gaKey,null].includes(e.key))return
    document.getElementById('mamAdChoice')?.remove()
    try{applyChoices()}catch{}
  })
  const outcomes={CUSTOMER:'customer_sign_up',TRANSPORTER:'transporter_sign_up',
    transport:'quote_request_submitted',scrap:'scrap_listing_submitted'}
  window.MoveAMotorAds=Object.freeze({
    route,
    complete(kind){
      if(!Object.hasOwn(labels,kind)||blocked)return
      try{if(event(outcomes[kind]))started=''}catch{}
      // Keep the existing four Ads actions separate from Analytics events.
      try{
        if(!ensureTag(tag))return
        gtag('event','conversion',{send_to:tag+'/'+labels[kind],transaction_id:crypto.randomUUID(),
          value:0,currency:'GBP',page_location:landing.href,page_referrer:'',page_title:'MoveAMotor'})
      }catch{}
    }
  })
  const opening=JSON.parse(document.getElementById('initialMarket')?.textContent||'null')
  if(page.pathname==='/admin'||opening?.me?.role==='ADMIN'||['/reset-password','/forgot-password'].includes(page.pathname)){
    route('',true)
    return
  }
  if(!document.getElementById('stage')&&Object.hasOwn(guides,page.pathname))route(guides[page.pathname])
  if(page.pathname==='/privacy'&&page.searchParams.get('cookies')==='1')showOptions(true)
  else if(page.pathname!=='/privacy'&&(fromAds&&!preference()||usage&&!usage.choice()||!usage&&!preference(gaKey)))showOptions()
})()
