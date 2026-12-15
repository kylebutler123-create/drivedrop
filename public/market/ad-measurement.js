// First-party controller. No Google network requests or advertising storage before opt-in.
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
  const preference = () => {
    try {
      const stored = JSON.parse(localStorage.getItem(choiceKey) || 'null')
      if (stored && stored.expires > Date.now() && ['allow','decline'].includes(stored.choice)) return stored.choice
    } catch {}
    return ''
  }
  let active = false
  const denied = {ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied', analytics_storage:'denied'}
  function loadTag() {
    if (preference() !== 'allow') return false
    if (active) return true
    window.dataLayer = window.dataLayer || []
    function gtag(){window.dataLayer.push(arguments)}
    window.gtag = gtag
    gtag('consent','default',denied)
    gtag('consent','update',{...denied,ad_storage:'granted',ad_user_data:'granted'})
    gtag('set',{
      allow_ad_personalization_signals:false, allow_google_signals:false,
      allow_enhanced_conversions:false, send_page_view:false, cookie_expires:90*86400,
      page_location:landing.href, page_referrer:'', page_title:'MoveAMotor'
    })
    gtag('js',new Date())
    const script = document.createElement('script')
    script.async = true
    script.referrerPolicy = 'origin'
    // The Google-only installation URL supplied for this Ads account.
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + tag
    document.head.append(script)
    active = true
    return true
  }
  function clearAttribution() {
    if (active) window.gtag('consent','update',denied)
    try { localStorage.removeItem('_gcl_ls') } catch {}
    for (const item of document.cookie.split(';')) {
      const key = item.split('=')[0].trim()
      if (!/^_gcl_[a-zA-Z0-9_]+$/.test(key)) continue
      for (const domain of ['', '; Domain=moveamotor.co.uk']) {
        document.cookie = key + '=; Path=/; Max-Age=0; Secure; SameSite=Lax' + domain
      }
    }
  }
  function choose(choice) {
    try {
      localStorage.setItem(choiceKey, JSON.stringify({choice, expires:Date.now()+180*day}))
    } catch {}
    if (choice === 'decline') {
      clearAttribution()
      if (active) location.reload()
    } else if (fromAds) loadTag()
  }
  const usage=window.MoveAMotorUsage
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
      #mamAdChoice label{display:flex;gap:9px;align-items:center;font:600 14px system-ui;margin:10px 0}
      #mamAdChoice input{width:18px;height:18px;min-height:0;accent-color:#082753}
      #mamAdChoice button.plain{background:#fff;color:#082753;padding:6px;width:100%;min-height:34px;margin-top:4px}
      #mamAdChoice button:focus-visible{outline:3px solid #ef7215;outline-offset:2px}
    </style>
    <strong id="mamAdTitle">${settings?'Cookie settings':both?'Optional cookies':'Help us improve MoveAMotor?'}</strong>
    <p id="mamAdInfo">${usage?'With your permission, we use a random browser ID to count visitors, page views, traffic sources and sponsor advert views and clicks. ':''}${both?'Google Ads uses cookies to measure registrations, transport requests and scrap listings from ads. ':''}Change your choice in our <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</p>
    ${both&&usage?`<div class="detail" ${settings?'':'hidden'}>
      <label><input type="checkbox" name="stats" ${usage.choice()==='allow'?'checked':''}>Website analytics</label>
      <label><input type="checkbox" name="ads" ${preference()==='allow'?'checked':''}>Google Ads measurement</label></div>`:''}
    <div class="choices"><button type="button" value="decline">Decline${both&&usage?' all':''}</button><button type="button" value="allow">Allow${both&&usage?' all':''}</button></div>
    ${both&&usage?`<button class="plain" type="button" value="more">${settings?'Save choices':'Choose settings'}</button>`:''}`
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
      if(both)choose(mode('ads'))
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
  window.addEventListener('storage', e => {
    if (e.key !== choiceKey && e.key !== null) return
    document.getElementById('mamAdChoice')?.remove()
    if (preference() !== 'allow') clearAttribution()
    else if (active) window.gtag('consent','update',{...denied,ad_storage:'granted',ad_user_data:'granted'})
    else if (fromAds) loadTag()
  })
  window.MoveAMotorAds = Object.freeze({
    complete(kind) {
      // A failed or blocked optional tag must never interrupt a successful request.
      try {
        if (!Object.hasOwn(labels,kind) || !loadTag()) return
        window.gtag('event','conversion',{
          send_to:tag+'/'+labels[kind], transaction_id:crypto.randomUUID(),
          value:0, currency:'GBP', page_location:landing.href, page_title:'MoveAMotor'
        })
      } catch {}
    }
  })
  if(fromAds&&preference()==='allow')loadTag()
  const opening=JSON.parse(document.getElementById('initialMarket')?.textContent||'null')
  if(page.pathname==='/privacy'&&page.searchParams.get('cookies')==='1')showOptions(true)
  else if(page.pathname!=='/admin'&&opening?.me?.role!=='ADMIN'&&!['/reset-password','/forgot-password','/privacy'].includes(page.pathname)){
    if(fromAds&&!preference()||usage&&!usage.choice())showOptions()
  }
})()
