import {homeStructuredData,publicPages,SITE_URL,siteMetadata} from '@/lib/seo'
export const dynamic='force-dynamic'
export function GET(request:Request){
 const entry=new URL(request.url).searchParams.get('entry')||'/'
 const page=Object.hasOwn(publicPages,entry)?publicPages[entry as keyof typeof publicPages]:null
 const title=page?.title||'MoveAMotor | Your account'
 const description=page?.description||'Manage your UK transport quotes and scrap offers.'
 const index=page&&process.env.VERCEL_ENV==='production'
 const html=`<!doctype html><html lang="en-GB"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <meta name="theme-color" content="#091f43"><meta name="referrer" content="strict-origin-when-cross-origin">
 <title>${title}</title><meta name="description" content="${description}">
 <meta name="robots" content="${index?'index,follow,max-image-preview:large':'noindex,nofollow'}">
 <meta name="google-site-verification" content="${siteMetadata.verification?.google}">
 ${page?'<link rel="canonical" href="'+SITE_URL+(entry==='/'?'':entry)+'">':''}
 <link rel="icon" type="image/png" sizes="64x64" href="/market/pin.png?v=1214c"><link rel="icon" type="image/svg+xml" sizes="any" href="/market/pin.svg?v=1214c"><link rel="apple-touch-icon" href="/mobile-app/icon-192.png">
 <link rel="stylesheet" href="/market/market.css?v=1214c">
 <meta property="og:title" content="${title}"><meta property="og:description" content="${description}">
 <meta property="og:image" content="https://moveamotor.co.uk/mobile-app/icon-512.png">
 ${entry==='/'?'<script type="application/ld+json">'+JSON.stringify(homeStructuredData)+'</script>':''}
 <script defer src="/market/market.js?v=1214c"></script>
 </head><body>
<div id="stage"><div id="site"><aside id="aside26"></aside><header id="heading"></header><div id="scroll"><main id="main"><div class="panel" style="max-width:750px;margin:3rem auto"><h1>MoveAMotor</h1><p>Compare UK vehicle transport quotes and scrap offers. Agree the price and collection directly.</p><nav><a href="/get-quotes">Get free quotes</a> · <a href="/for-transporters">Find jobs</a> · <a href="/how-it-works">How it works</a> · <a href="/help">Help</a> · <a href="/contact">Contact</a></nav><noscript>Enable JavaScript to sign in and manage requests.</noscript></div></main></div><nav id="foot" aria-label="Mobile navigation"></nav><div id="overlay" hidden><div id="dialog" role="dialog" aria-modal="true" aria-labelledby="dtitle"></div></div><div id="toast" role="status" hidden></div></div></div>
</body></html>`
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store'}})
}
