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
    gtag('set','allow_ad_personalization_signals',false)
    gtag('set','allow_google_signals',false)
    gtag('set','page_referrer','')
    gtag('set','page_location',landing.href)
    gtag('js',new Date())
    gtag('config',tag,{send_page_view:false,allow_enhanced_conversions:false,
      page_location:landing.href,page_title:'MoveAMotor',cookie_expires:90*86400})
    const script = document.createElement('script')
    script.async = true
    script.referrerPolicy = 'origin'
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + tag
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
  function showOptions() {
    if (document.getElementById('mamAdChoice')) return
    const box = document.createElement('dialog')
    box.id = 'mamAdChoice'
    box.setAttribute('aria-labelledby','mamAdTitle')
    box.setAttribute('aria-describedby','mamAdInfo')
    box.innerHTML = `<style>
      #mamAdChoice{box-sizing:border-box;width:min(435px,calc(100% - 32px));padding:23px;border:1px solid #dae3ef;border-radius:18px;color:#0b2345;background:white;box-shadow:0 14px 50px #04152e32;font:15px/1.46 system-ui,sans-serif;margin:auto;max-height:90dvh;overflow:auto}
      #mamAdChoice::backdrop{background:#071e4345}
      #mamAdChoice strong{font-size:19px;letter-spacing:-.45px;color:#091f43}
      #mamAdChoice p{font:inherit;color:#465771;margin:9px 0 18px}
      #mamAdChoice a{color:#0a365f;text-decoration:underline;font:inherit}
      #mamAdChoice div{display:flex;gap:10px}
      #mamAdChoice button{background:#082753;color:#fff;font:650 15px/1.25 system-ui,sans-serif;min-height:44px;flex:1;cursor:pointer;border-radius:10px;padding:10px 5px;border:0}
      #mamAdChoice button:focus-visible{outline:3px solid #ef7215;outline-offset:2px}
    </style>
    <strong id="mamAdTitle">Help us measure our ads?</strong>
    <p id="mamAdInfo">With your permission, Google Ads uses cookies to see if an ad click leads to a registration, transport request or scrap listing. You can use MoveAMotor either way and change your choice in our <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</p>
    <div><button type="button" value="decline">Decline</button><button type="button" value="allow">Allow</button></div>`
    box.addEventListener('click', e => {
      if (e.target.tagName !== 'BUTTON') return
      box.close()
      box.remove()
      choose(e.target.value)
    })
    box.addEventListener('close', () => box.remove())
    document.body.append(box)
    box.showModal()
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-ad-preferences]')) showOptions()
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
  if (fromAds && !preference()) showOptions()
  else if (fromAds) loadTag()
  else if (page.pathname === '/privacy' && page.searchParams.get('cookies') === '1') showOptions()
})()
