import {MOBILE_QA_ORIGIN,reviewRequestAllowed} from './src/lib/mobile-qa-policy'
import { NextRequest, NextResponse } from 'next/server'

const pages=new Set(['/','/app','/market','/login','/account','/advertise','/register','/signup','/customer',
  '/customer/requests','/transporter','/transporter/quotes','/messages','/get-quotes','/scrap','/scrap-my-car',
  '/non-running-car-transport','/for-customers','/for-transporters','/help','/how-it-works','/about','/privacy',
  '/terms','/contact','/delete-account','/forgot-password','/reset-password'])
const writes=new Set(['/api/auth/login','/api/auth/logout','/api/market'])
const CSP=[
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-src 'self' https://www.openstreetmap.org https://www.google.com https://www.googletagmanager.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.googleadservices.com https://www.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https:",
  "media-src 'self' blob: data: https:",
  "worker-src 'self' blob:",
  "upgrade-insecure-requests"
].join('; ')

export function middleware(req:NextRequest){
  const {pathname,origin}=req.nextUrl
  const configured=reviewRequestAllowed(req.headers)&&origin===MOBILE_QA_ORIGIN
  const allowed=req.method==='POST' ? writes.has(pathname)&&req.headers.get('origin')===MOBILE_QA_ORIGIN :
    (req.method==='GET'||req.method==='HEAD') && (pages.has(pathname)||pathname==='/api/market'||
    pathname==='/favicon.ico'||/^\/market\/[a-zA-Z0-9_-]+\.(css|js|svg|png|jpg|webp|woff2?|ttf)$/.test(pathname))
  const res=configured&&allowed&&!req.headers.has('next-action') ? NextResponse.next() :
    NextResponse.json({error:'Unavailable in this test environment.'},{status:configured?403:503})
  res.headers.set('Cache-Control','private, no-store')
  res.headers.set('X-Robots-Tag','noindex, nofollow')
  res.headers.set('Content-Security-Policy',CSP)
  res.headers.set('X-Content-Type-Options','nosniff')
  res.headers.set('Referrer-Policy','strict-origin-when-cross-origin')
  res.headers.set('Permissions-Policy','camera=(self), microphone=(self), geolocation=(self)')
  res.headers.set('X-Frame-Options','DENY')
  if(process.env.NODE_ENV==='production') res.headers.set('Strict-Transport-Security','max-age=31536000; includeSubDomains')
  return res
}
export const config={matcher:['/:path*']}
