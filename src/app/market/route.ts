import {currentUser} from '@/lib/auth'
import {snapshot} from '@/lib/market-state'
import {publicHead,publicIntro,servicePage} from '@/lib/market-public'
import {homeStructuredData,publicPages,SITE_URL,isProductionSite} from '@/lib/seo'
export const dynamic='force-dynamic'
// Use the same authorised, role-filtered data as GET /api/market. Never
// serialise the session, a database User object or a previous visitor's state.
async function initialState(){
 try{
  const data=await snapshot(await currentUser())
  // A name, address or message must not be able to end the JSON script.
  return {json:JSON.stringify(data).replace(/</g,'\\u003c'),role:data.me?.role}
 }catch{
  // Let the client retry once through its normal API and show its error UI.
  return null
 }
}
export async function GET(request:Request){
 // Resolve the session before sending the page, at every viewport size.
 const state=await initialState()
 const url=new URL(request.url)
 // The standalone server keeps the public pathname. Vercel also supplies the rewritten entry.
 const entry=url.pathname==='/market'?(url.searchParams.get('entry')||'/'):url.pathname
 const page=Object.hasOwn(publicPages,entry)&&!(state?.role&&(entry==='/'||entry==='/get-quotes'))?entry as keyof typeof publicPages:null
 const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Vary':'Cookie, User-Agent, Sec-CH-UA-Mobile'}
 const guide=page&&servicePage(page,state?.role)
 if(guide)return new Response(guide,{headers})
 const publicInfo=JSON.stringify({pages:publicPages,home:homeStructuredData,origin:SITE_URL,production:isProductionSite()}).replace(/</g,'\\u003c')
 const panel=`<div class="panel" style="max-width:750px;margin:3rem auto"><h1>MoveAMotor</h1><p>Compare UK vehicle transport quotes and scrap offers. Agree the price and collection directly.</p><nav><a href="/get-quotes">Get free quotes</a> · <a href="/for-transporters">Find jobs</a> · <a href="/how-it-works">How it works</a> · <a href="/help">Help</a> · <a href="/contact">Contact</a></nav>Enable JavaScript to sign in and manage requests.</div>`
 const publicHome=state&&!state.role&&entry==='/'
 const jobEntry=(state?.role==='TRANSPORTER'&&['/','/transporter','/scrap'].includes(entry))||
  (state?.role==='CUSTOMER'&&entry==='/customer/requests')
 const mapEntry=state?.role==='TRANSPORTER'&&entry==='/transporter/quotes'
 const mobileQuote=state?.role==='CUSTOMER'&&['/','/customer','/get-quotes'].includes(entry)
 const mobileClient=request.headers.get('sec-ch-ua-mobile')==='?1'||/Android|Mobile|iPhone|iPad|iPod|WebView/i.test(request.headers.get('user-agent')||'')
 // Signed-out users may sign in without a navigation. The client also checks
 // role, device and viewport before mounting any transporter presentation.
 const transporterAssets=!mobileClient&&(!state?.role||state.role==='TRANSPORTER')
 const customerAssets=!mobileClient&&(!state?.role||state.role==='CUSTOMER')
 const html=`<!doctype html><html lang="en-GB"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <meta name="theme-color" content="#091f43"><meta name="referrer" content="strict-origin-when-cross-origin">
 ${publicHead(page,state?.role)}
 ${mapEntry?'<link rel="preconnect" href="https://tile.openstreetmap.org">':''}
 <link rel="preload" as="font" type="font/woff" href="/market/regular.woff" crossorigin>
 <link rel="preload" as="font" type="font/woff" href="/market/bold.woff" crossorigin>
 <link rel="preload" as="image" href="/market/logo.svg"${publicHome?' media="(min-width:1024px)"':''}>
 ${publicHome?'<link rel="preload" as="image" href="/market/mobileLogo.svg" media="(max-width:1023px)"><link rel="preload" as="image" href="/market/seaside.webp" media="(max-width:1023px)">':''}
 ${publicHome?'<link rel="preload" as="image" href="/market/hero-flatbed-1217.webp" media="(min-width:1024px)" fetchpriority="high">':''}
 ${mobileQuote?'<link rel="preload" as="image" href="/market/intro.webp" media="(max-width:760px)">':''}
 ${publicHome?`<script type="module" async src="/market/live-jobs-feed.js?v=1222jobs1"></script>
 <link rel="modulepreload" href="/market/desktop-route-jobs.js?v=1222jobs1" media="(min-width:1024px)">
 <link rel="modulepreload" href="/market/mobile-jobs.js?v=1222jobs1" media="(max-width:1023px)">
 <link rel="preload" as="style" href="/market/desktop-route-jobs.css?v=1222jobs1" media="(min-width:1024px)">
 <link rel="preload" as="image" href="/market/job-areas.svg" fetchpriority="low">`:''}
 ${jobEntry?'<link rel="preload" as="image" href="/market/job-areas.svg">':''}
 <link rel="stylesheet" href="/market/market.css?v=1226requests1">
 ${transporterAssets||customerAssets?'<script defer src="/market/account-desktop.js?v=1216photos1"></script>':''}
 ${transporterAssets?'<link rel="stylesheet" media="(min-width:1024px)" href="/market/transporter-desktop.css?v=1215m"><script defer src="/market/transporter-desktop.js?v=1224alerts1"></script>':''}
 ${customerAssets?'<link rel="stylesheet" media="(min-width:1024px)" href="/market/customer-desktop.css?v=1226requests1"><script defer src="/market/customer-desktop.js?v=1226requests1"></script>':''}
 ${!mobileClient?'<link rel="stylesheet" media="(min-width:1024px)" href="/market/account-desktop.css?v=1215f">':''}
 <link rel="stylesheet" href="/market/advertising.css?v=1215placements1">
 <script defer src="/market/advertising.js?v=1215stats1"></script>
 <link rel="stylesheet" href="/market/mobile-market.css?v=1222jobs1">
 <link rel="stylesheet" href="/market/voice-notes.css?v=1216gestures1">
 <script defer src="/market/voice-notes.js?v=1226inbox1"></script>
 <style>html.opening #stage{visibility:hidden}html.opening body{background:#f5f7fb}</style><script>document.documentElement.classList.add("opening")</script>
 <link rel="stylesheet" href="/market/mobile-request.css?v=1218email1">
 <link rel="stylesheet" href="/market/transporter-messages.css?v=1224alerts1">
 <script defer src="/market/mobile-request.js?v=1224sms1"></script>
 <script defer blocking="render" src="/market/market.js?v=1226requests1" onerror="document.documentElement.classList.remove('opening');document.addEventListener('DOMContentLoaded',function(){if(!document.querySelector('.publicIntro'))document.getElementById('main').textContent='Unable to open MoveAMotor. Please refresh the page.'})"></script>
 </head><body>
<div id="stage"><div id="site"><aside id="aside26"></aside><header id="heading"></header><div id="scroll"><main id="main">${page?publicIntro(page):'<noscript>'+panel+'</noscript>'}</main></div><nav id="foot" aria-label="Mobile navigation"></nav><div id="overlay" hidden><div id="dialog" role="dialog" aria-modal="true" aria-labelledby="dtitle"></div></div><div id="toast" role="status" hidden></div></div></div>
<script type="application/json" id="publicInfo">${publicInfo}</script>
${state?'<script type="application/json" id="initialMarket">'+state.json+'</script>':''}
</body></html>`
 return new Response(html,{headers})
}
