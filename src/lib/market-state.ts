import {liveInbox} from './market-live'
import {messagePreferences} from './transporter-alerts'
import {smsUsage} from './sms'
import {quoteTextPreference,quoteTextsEnabled} from './quote-texts'
import {readPlacements} from './market-advertising'
import {acceptedTransportLabels} from './transport-types'
import {prisma} from './prisma'
import {collectionDateCutoff} from './job-expiry'
import {hasDeclaration} from './transporter-declaration'
import {profileImageUrl} from './supabase-storage'
import type {User,Prisma} from '@prisma/client'

export const dateKey=(date:Date)=>date.toISOString().slice(0,10)
export const todayUK=()=>dateKey(collectionDateCutoff())
export const activeJob=(j:any)=>['OPEN','QUOTED'].includes(j.status)&&!j.marketHidden&&dateKey(j.windowEnd||j.collectionDate)>=todayUK()
export const activeQuote=(q:any)=>q.status==='PENDING'&&(!q.expiresAt||q.expiresAt>new Date())
const media=(id:string|null)=>id?'/api/market?file='+encodeURIComponent(id):null
const methods:Record<string,string>={DRIVEN:'Driven',ANY:'Any',OPEN:'Open transport',ENCLOSED:'Enclosed transport'}
const member={id:true,name:true,role:true,workRestricted:true,insuranceDeclaredAt:true,insuranceDeclarationVersion:true,marketProfile:true,emailVerifiedAt:true,transporterVerification:{select:{transporterPhotoPath:true,businessName:true,profileImagePath:true,truckPhotoPath:true}}} as const

// Only the two participants receive a conversation. Admin views see listing
// and price metadata. Reading message content requires a submitted report.
export async function snapshot(u:User|null){
 const today=todayUK()
 // A missing campaign should never prevent someone using the marketplace.
 const campaigns=readPlacements(u?.role,today).catch(error=>{
  if(u?.role==='ADMIN')throw error
  console.error('Unable to read advertising placements')
  return {}
 })
 if(!u)return {today,me:null,quoteTextsAvailable:quoteTextsEnabled(),placements:await campaigns}
 const admin=u.role==='ADMIN', customer=u.role==='CUSTOMER', uid=u.id
 const scope:Prisma.TransportJobWhereInput=admin?{}:customer?{customerId:uid}:{
  OR:[{marketHidden:false,status:{in:['OPEN','QUOTED']},customer:{accountStatus:'ACTIVE'},OR:[{windowEnd:{gte:collectionDateCutoff()}},{windowEnd:null,collectionDate:{gte:collectionDateCutoff()}}]},
    {quotes:{some:{transporterId:uid,thread:{some:{}}}}}]
 }
 const [jobs,blocks,inbox,tickets,audit,placements,quoteTexts]=await Promise.all([
  prisma.transportJob.findMany({where:scope,orderBy:[{collectionDate:'asc'},{createdAt:'desc'}],
    include:{quotes:{where:{...(!customer&&!admin?{transporterId:uid}:{}),transporter:{accountStatus:'ACTIVE'}},include:{thread:{orderBy:[{createdAt:'asc'},{id:'asc'}],...(admin?{take:1}:{})}}}}}),
  prisma.messageBlock.findMany({where:{OR:[{blockerId:uid},{blockedId:uid}]}}),
  prisma.marketInbox.findUnique({where:{owner:uid}}),
  prisma.marketTicket.findMany({where:admin?{kind:{in:['support','report']}}:{author:uid,kind:{in:['support','support-deleted']}},orderBy:{createdAt:'desc'}}),
  admin?prisma.marketAudit.findMany({orderBy:{createdAt:'desc'},take:250}):[],campaigns,quoteTextPreference(u)
 ])
 const ids=new Set([uid,...blocks.filter(b=>b.blockerId===uid).map(b=>b.blockedId)])
 const quotes=[]
 const replyCustomers=new Map<string,string>()
 const listings=[]
 for(const j of jobs){
  const extra:any=j.marketDetails||{}
  const mine=j.customerId===uid
  const related=j.quotes.filter(q=>admin||q.thread.length||activeJob(j)&&activeQuote(q))
  if(!admin&&!mine&&!activeJob(j)&&!related.length)continue
  if(!admin&&mine&&!activeJob(j)&&!related.length)continue
  // Do not expose a customer's identity to every passing transporter.
  if(mine||admin||related.some(q=>q.thread.length))ids.add(j.customerId)
  const client=ids.has(j.customerId)?j.customerId:null
  const barred=blocks.some(b=>b.blockerId===j.customerId||b.blockedId===j.customerId)
  listings.push({id:j.id,client,barred,car:j.vehicleMake+' '+j.vehicleModel,from:j.collection,to:j.delivery,type:j.vehicleType||'Car',
   run:extra.condition||(j.running?'Runs & drives':'Non-running'),date:dateKey(j.collectionDate),end:dateKey(j.windowEnd||j.collectionDate),
   hours:[j.collectionFrom,j.collectionUntil].filter(t=>t&&/^\d{2}:\d{2}$/.test(t)).join('–'),
   method:extra.scrap?'Scrap sale':methods[j.transportType]||'Any',
   methods:extra.scrap?[]:acceptedTransportLabels(j.transportType,extra),scrap:!!extra.scrap,keys:extra.keys,v5:extra.v5,notes:extra.notes||'',
   image:media(extra.imageId),pic:'blank',route:'unknown',created:j.createdAt.getTime(),hiddenByAdmin:j.marketHidden,withdrawn:!['OPEN','QUOTED'].includes(j.status)})
  for(const q of related){
   ids.add(q.transporterId)
   if(u.role==='TRANSPORTER'&&q.transporterId===uid&&!barred&&q.thread.some(m=>m.sender===j.customerId)){
    replyCustomers.set(q.id,j.customerId)
   }
   const revision=q.marketRevision||q.createdAt
   const last=q.thread.at(-1)?.createdAt||revision
   const proposal=q.proposedCollectionDate&&!q.marketRevision?`${dateKey(q.proposedCollectionDate)<today?'Previous suggestion':'Suggested collection'}: ${dateKey(q.proposedCollectionDate)} ${q.proposedCollectionFrom||''} ${q.proposedCollectionUntil||''}`:''
   quotes.push({id:q.id,owner:q.transporterId,job:j.id,price:q.pricePence/100,previous:q.previousPence===null?null:q.previousPence/100,
    revised:q.previousPence!==null,revisionIndex:revision.getTime(),last:last.getTime(),sent:last.toISOString(),
    msg:admin?'':[q.message,proposal].filter(Boolean).join('\n'),voice:admin?null:media(q.voiceId),active:activeQuote(q),connected:q.thread.length>0,
    closedLabel:admin&&!activeQuote(q)?(q.status==='PENDING'?'Expired':q.status==='WITHDRAWN'?'Withdrawn':'Closed'):null,
    incoming:(q.thread.at(-1)?.sender||q.transporterId)!==uid,
    log:admin?[]:q.thread.map(m=>({id:m.id,from:m.sender,createdAt:m.createdAt.getTime(),text:m.body,picture:media(m.imageId),voice:media(m.audioId)}))})
  }
 }
 const [members,reviews,legacy]=await Promise.all([
  prisma.user.findMany({where:{accountStatus:'ACTIVE',...(!admin?{id:{in:[...ids]}}:{})},select:{...member,createdAt:admin}}),
  prisma.review.findMany({where:admin?{}:{transporterId:{in:[...ids]},moderationStatus:'VISIBLE'},select:{id:true,rating:true,body:true,transporterId:true,moderationStatus:true,createdAt:true,booking:{select:{job:{select:{vehicleMake:true,vehicleModel:true}}}},customer:{select:{name:true}}},orderBy:{createdAt:'desc'}}),
  u.role==='TRANSPORTER'?prisma.transporterVerification.findUnique({where:{transporterId:uid},select:{
   phone:true,businessName:true,companyNumber:true,businessAddress:true,yearsOperating:true,website:true,profileImagePath:true,truckPhotoPath:true
  }}):null
 ])
 // Share the current portrait only after the customer replies to this transporter's quote.
 // Do not publish the portrait on the shared member or listing objects.
 const portraits=new Map<string,string>()
 if(replyCustomers.size)for(const m of members){
  const id=(m.marketProfile as {portraitId?:unknown}|null)?.portraitId
  if(m.role==='CUSTOMER'&&typeof id==='string'&&id)portraits.set(m.id,id)
 }
 const conversations=replyCustomers.size?quotes.map(q=>{
  const author=replyCustomers.get(q.id),photo=author&&portraits.get(author)
  return photo?{...q,customerPhoto:media(photo)+'&chatQuote='+encodeURIComponent(q.id)}:q
 }):quotes
 const p:any=u.marketProfile||{}
 const business=u.role==='TRANSPORTER'?{
  company:p.business??legacy?.businessName??'',number:p.companyNumber??legacy?.companyNumber??'',
  address:p.businessAddress??legacy?.businessAddress??'',years:p.yearsOperating??legacy?.yearsOperating??'',
  web:p.website??legacy?.website??'',logo:p.logoId===null?null:media(p.logoId)||profileImageUrl(legacy?.profileImagePath),
  truck:p.truckId===null?null:media(p.truckId)||profileImageUrl(legacy?.truckPhotoPath)
 }:undefined
 return {today,placements,live:admin?undefined:await liveInbox(),quoteTextsAvailable:quoteTextsEnabled(),smsUsage:admin?await smsUsage().catch(()=>null):undefined,me:{id:uid,messages:messagePreferences(u),phoneVerified:!!u.verifiedMobile,backupPending:!!u.pendingEmail,quoteTexts,portrait:customer?media(p.portraitId):undefined,email:u.pendingEmail||u.email,carried:u.emailVerificationSource==='existing-account',name:u.name,joined:u.createdAt,phone:u.phone||legacy?.phone||null,business,role:u.role,daily:u.dailyJobEmails,declared:hasDeclaration(u),declaredAt:u.role==='TRANSPORTER'?u.insuranceDeclaredAt:undefined},jobs:listings,quotes:conversations,
  members:members.map(m=>{
   const p:any=m.marketProfile||{}
   const old=m.transporterVerification
   const profilePhotos=m.role==='TRANSPORTER'&&(m.id===uid||customer)?{
    logo:p.logoId===null?null:media(p.logoId)||profileImageUrl(old?.profileImagePath),truck:p.truckId===null?null:media(p.truckId)||profileImageUrl(old?.truckPhotoPath)
   }:{}
   return {...profilePhotos,...(admin?{joined:m.createdAt.getTime()}:{}),id:m.id,role:m.role,restricted:m.workRestricted,declared:hasDeclaration(m),verified:!!m.emailVerifiedAt,version:m.insuranceDeclarationVersion,
    name:m.role==='TRANSPORTER'?(p.business||old?.businessName||m.name):m.name,photo:p.imageId===null?null:media(p.imageId)||profileImageUrl(old?.transporterPhotoPath),town:p.town||'',bio:p.bio||''}
  }),reviews:reviews.map(r=>({id:r.id,owner:r.transporterId,visible:r.moderationStatus==='VISIBLE',row:[r.customer.name.split(' ')[0],r.booking.job.vehicleMake+' '+r.booking.job.vehicleModel,dateKey(r.createdAt),r.rating,r.body||'']})),
  blocks:blocks.filter(b=>ids.has(b.blockerId)&&ids.has(b.blockedId)).map(b=>[b.blockerId,b.blockedId]),
  settings:inbox?.settings||{},tickets:tickets.map(t=>({...t.content as object,id:t.id,kind:t.kind==='support-deleted'?'support':t.kind,by:t.author,done:t.done,response:t.response,when:dateKey(t.createdAt)})),
  audit:audit.map(a=>({what:a.action+' · '+a.target+' — '+a.reason,when:dateKey(a.createdAt)}))}
}

export async function getFile(u:User,id:string,range:string|null=null,chatQuote:string|null=null){
 const missing=()=>new Response(null,{status:404})
 const file=await prisma.marketMedia.findUnique({where:{id},select:{kind:true,author:true}})
 if(!file)return missing()
 let permitted=file.author===u.id
 if(!permitted&&file.kind==='portrait'&&chatQuote&&u.role==='TRANSPORTER'){
  permitted=!!await prisma.quote.findFirst({where:{
   id:chatQuote,transporterId:u.id,thread:{some:{sender:file.author}},
   job:{customerId:file.author,customer:{
    role:'CUSTOMER',accountStatus:'ACTIVE',marketProfile:{path:['portraitId'],equals:id},
    messageBlocks:{none:{blockedId:u.id}},blockedBy:{none:{blockerId:u.id}}
   }}
  },select:{id:true}})
 }
 if(!permitted&&file.kind==='profile'){
  const owner=await prisma.user.findFirst({where:{id:file.author,accountStatus:'ACTIVE',OR:['imageId','logoId','truckId'].map(key=>({marketProfile:{path:[key],equals:id}}))},select:{id:true}})
  permitted=!!owner&&(u.role==='ADMIN'||!!await prisma.quote.findFirst({where:{transporterId:file.author,job:{customerId:u.id}},select:{id:true}}))
 }
 if(!permitted&&file.kind==='listing'){
  const job=await prisma.transportJob.findFirst({where:{marketDetails:{path:['imageId'],equals:id}},include:{quotes:{where:{transporterId:u.id,thread:{some:{}}},select:{id:true}}}})
  permitted=!!job&&(u.role==='ADMIN'||(u.role==='TRANSPORTER'&&(activeJob(job)||job.quotes.length>0)))
 }
 if(!permitted&&file.kind==='chat'){
  const q=await prisma.quote.findFirst({where:{OR:[{voiceId:id},{thread:{some:{OR:[{audioId:id},{imageId:id}]}}}],AND:[{OR:[{transporterId:u.id},{job:{customerId:u.id}}]}]},include:{job:true,thread:{take:1}}})
  permitted=!!q&&(q.thread.length>0||activeQuote(q)&&activeJob(q.job))
  if(!permitted&&u.role==='ADMIN')permitted=!!await prisma.marketTicket.findFirst({where:{kind:'report',content:{path:['attachment'],equals:id}},select:{id:true}})
 }
 if(!permitted)return missing()
 const data=await prisma.marketMedia.findUnique({where:{id}})
 if(!data)return missing()
 const bytes=new Uint8Array(data.bytes), size=bytes.length
 const headers=new Headers({'Content-Type':data.mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"})
 // WebKit probes audio with short byte requests. Check access before exposing even its length.
 if(data.mime.startsWith('audio/')){
  headers.set('Accept-Ranges','bytes')
  const part=range?.trim().match(/^bytes=(\d*)-(\d*)$/i)
  if(part&&(part[1]||part[2])){
   const start=part[1]?Number(part[1]):Math.max(0,size-Number(part[2]))
   const end=part[1]&&part[2]?Math.min(Number(part[2]),size-1):size-1
   if(start>end||start>=size){
    headers.set('Content-Range','bytes */'+size)
    return new Response(null,{status:416,headers})
   }
   headers.set('Content-Range','bytes '+start+'-'+end+'/'+size)
   headers.set('Content-Length',String(end-start+1))
   return new Response(bytes.subarray(start,end+1),{status:206,headers})
  }
 }
 headers.set('Content-Length',String(size))
 return new Response(bytes,{headers})
}
