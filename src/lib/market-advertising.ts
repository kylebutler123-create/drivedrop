import type {Prisma} from '@prisma/client'
import {z} from 'zod'
import {prisma} from './prisma'
import {ensure} from './market-verification'

// MarketInbox is the existing JSON settings store. These reserved site keys
// cannot collide with user IDs. Never include user settings in a public read.
const prefix='site:advertising:'
const banners=['dashboard','jobs','homepage','business','scrap'] as const
const affiliates=['history','camera','parts'] as const
const placements=[...banners,...affiliates] as const
const slot=z.enum(placements)
const label=(max:number)=>z.string().trim().min(1).max(max)
const destination=label(2048).refine(raw=>{
 try{
  const url=new URL(raw)
  return /^https:\/\//i.test(raw)&&url.protocol==='https:'&&!url.username&&!url.password&&
   url.hostname.includes('.')&&!/[\s\\]/.test(raw)
 }catch{return false}
})
const common=z.object({
 active:z.boolean(),brand:label(35),url:destination,title:label(48),
 until:z.union([z.literal(''),z.iso.date()])
})
const banner=common.extend({copy:label(96),button:label(26),art:z.enum(['car','truck','card'])})
type Slot=z.infer<typeof slot>
type Entry=z.infer<typeof common>|z.infer<typeof banner>
const schema=(key:Slot)=>banners.some(v=>v===key)?banner:common

export async function readPlacements(role:string|undefined,today:string){
 const keys=role==='ADMIN'?placements:role==='CUSTOMER'?['dashboard','scrap',...affiliates]:
  role==='TRANSPORTER'?['jobs','business','camera','parts']:['homepage']
 const entries=await prisma.marketInbox.findMany({where:{owner:{in:keys.map(key=>prefix+key)}},select:{owner:true,settings:true}})
 const out:Partial<Record<Slot,Entry>>={}
 for(const entry of entries){
  const id=slot.safeParse(entry.owner.slice(prefix.length))
  if(!id.success)continue
  const result=schema(id.data).safeParse(entry.settings)
  if(!result.success)continue
  const item=result.data
  if(role==='ADMIN'||(item.active&&(!item.until||item.until>=today)))out[id.data]=item
 }
 return out
}

// Call only after rechecking the current administrator inside the transaction.
export async function savePlacement(tx:Prisma.TransactionClient,actor:string,d:unknown,today:string){
 const data=z.object({slot,entry:z.unknown()}).parse(d)
 const owner=prefix+data.slot
 const result=schema(data.slot).safeParse(data.entry)
 ensure(result.success,'Check the advert fields and enter a full HTTPS link without login details.')
 const settings=result.data
 ensure(!settings.active||!settings.until||settings.until>=today,'Choose today or a later end date.')
 await tx.marketInbox.upsert({where:{owner},create:{owner,settings},update:{settings}})
 await tx.marketAudit.create({data:{actor,action:'Advertising',target:data.slot,reason:settings.active?'Published':'Paused'}})
}
