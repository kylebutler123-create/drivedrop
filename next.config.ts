import type { NextConfig } from 'next'
// Permit direct uploads only to this project's configured storage origin.
const storageOrigin=(()=>{try{const url=new URL(process.env.SUPABASE_URL||'');return url.protocol==='https:'?url.origin:''}catch{return ''}})()
const nextConfig:NextConfig={
  async rewrites(){
    // Allow only marketplace, account and maintenance routes. Incoming links to
    // former booking pages open the signed-in marketplace with the same session.
    return {beforeFiles:[
      {source:'/favicon.ico',destination:'/market/pin.png'},
      {source:'/api/:old((?!(?:retired|market|admin/announcements|admin/job-summary|auth/login|auth/logout|auth/password-reset|account/password|account/close|account/deletion-status|cron/daily-job-summary|cron/push-receipts|cron/expire-quote-requests|cron/account-erasure-storage|cron/booking-authorisations|stripe/webhook|webhooks/stripe)/?$).*)',destination:'/api/retired'},
      {source:'/',destination:'/market?entry=/'},
      {source:'/:entry((?!api/|_next/|market/|market$|delete-account/receipt$|.*[.](?:xml|txt|ico|webp|png|jpg|svg|woff2?|ttf|webmanifest)$).+)',destination:'/market?entry=/:entry'}
    ],afterFiles:[],fallback:[]}
  },
  poweredByHeader:false,
  reactStrictMode:true,
  outputFileTracingIncludes:{'/api/customer/payments/download':['./public/payment-fonts/*.ttf'],'/api/transporter/proceeds/export':['./public/payment-fonts/*.ttf']},
  // Move public entry pages only. Keep existing sessions, signed payment
  // returns, webhook POSTs and recovery URLs working on the original host.
  async redirects(){return ['/', '/get-quotes', '/for-customers', '/for-transporters', '/how-it-works', '/about', '/help', '/contact', '/terms', '/privacy'].map(source=>({
    source, has:[{type:'host' as const,value:'drive-drop.com'}],
    destination:`https://moveamotor.co.uk${source}`, permanent:true
  }))},
  async headers(){return [{source:'/:path*',headers:[
    {key:'Content-Security-Policy',value:`default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.googleadservices.com https://www.google.com; media-src 'self' blob: data:; worker-src 'self' blob:; connect-src 'self' ${storageOrigin} wss://srqhjgrhgyyfdaxckjum.supabase.co https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://pagead2.googlesyndication.com https://www.google.com https://www.google.co.uk https://ad.doubleclick.net; frame-src 'self' https://www.openstreetmap.org https://www.google.com https://www.googletagmanager.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`},
    {key:'Permissions-Policy',value:'camera=(self), microphone=(self), geolocation=(self)'},
    {key:'Strict-Transport-Security',value:'max-age=31536000; includeSubDomains'}
  ]},
  // Canonicals consolidate public aliases; this also keeps deployment hosts out
  // of search without redirecting Stripe callbacks or authenticated sessions.
  {source:'/:path*',missing:[{type:'host',value:'moveamotor\\.co\\.uk'}],headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]},
  ...['/api/:path*','/orange-design-preview','/orange-design-preview/index.html','/desktop-design-proposal','/desktop-design-proposal/index.html'].map(source=>({source,headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}))
  ]}
}
export default nextConfig
