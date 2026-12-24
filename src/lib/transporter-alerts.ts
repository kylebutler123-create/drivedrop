import {createHash} from 'node:crypto'
import type {Prisma,User} from '@prisma/client'
import {z} from 'zod'
import {ukMobile} from './uk-mobile'
import {ensure} from './market-problem'

function profile(value:Prisma.JsonValue|undefined):Prisma.JsonObject{
  return value && typeof value==='object' && !Array.isArray(value)?value:{}
}

// Service preferences apply to the account. Defaults are never evidence of
// marketing permission. Keep explicit older refusals until the owner changes them.
export function serviceTexts(value:User['marketProfile']){
  const p=profile(value)
  return typeof p.serviceTexts==='boolean'?p.serviceTexts:p.quoteTexts!==false
}

type Member=Pick<User,'id'|'email'|'pendingEmail'|'phone'|'marketProfile'|'role'>
function destinations(u:Member){
  const key=(s?:string|null)=>s?createHash('sha256').update('offers-v1:'+u.id+':'+s).digest('hex'):null
  return {offerEmail:key((u.pendingEmail||u.email).trim().toLowerCase()),offerSms:key(ukMobile(u.phone))}
}

export function messagePreferences(u:Member){
  if(u.role!=='TRANSPORTER')return undefined
  const p=profile(u.marketProfile),dest=destinations(u)
  const current=(kind:keyof typeof dest)=>{
    const item=profile(p[kind])
    return !!dest[kind]&&item.destination===dest[kind]&&item.enabled===true
  }
  return {serviceTexts:serviceTexts(p),offerEmail:current('offerEmail'),offerSms:current('offerSms'),
    offersSeen:p.offersSeen===true,hasMobile:!!dest.offerSms}
}

const choice=z.object({setting:z.enum(['serviceTexts','offerEmail','offerSms','offers']),enabled:z.boolean()})
export function changedPreferences(u:Member,raw:unknown){
  ensure(u.role==='TRANSPORTER')
  const {setting,enabled}=choice.parse(raw)
  const p:Prisma.JsonObject={...profile(u.marketProfile)}
  const changedAt=new Date().toISOString()
  if(setting==='serviceTexts')return {...p,serviceTexts:enabled,serviceTextsChangedAt:changedAt}
  const both=setting==='offers'
  if(both)ensure(enabled&&p.offersSeen!==true,'Manage offers in Account under Messages & alerts.')
  const dest=destinations(u)
  for(const kind of ['offerEmail','offerSms'] as const){
    if(!both&&setting!==kind)continue
    ensure(!enabled||dest[kind],'Add a valid UK mobile in Account first.')
    p[kind]={enabled,changedAt,source:both?'available-jobs':'account',version:'offers-v1',destination:dest[kind]}
  }
  if(enabled)p.offersSeen=true
  return p
}
