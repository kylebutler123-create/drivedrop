import {changedPreferences} from './transporter-alerts'
import {ukMobile} from './uk-mobile'
import {savePlacement} from './market-advertising'
import {createHash} from 'node:crypto'
import {Prisma,type User} from '@prisma/client'
import {z} from 'zod'
import {prisma} from './prisma'
import {activeJob,activeQuote,todayUK} from './market-state'
import {ensure,contactNumber,Problem} from './market-verification'
import {parseCollectionDateInput} from './job-expiry'
import {isTransportRunningCompatible,isTransportVehicleCompatible} from './transport-compatibility'
import {transportTypeCategory} from './transport-types'
import {vehicleTypes} from './vehicle-types'
import {hasDeclaration,declarationVersion} from './transporter-declaration'
import {sendTransactionalEmailSafely} from './email'

type Tx=Prisma.TransactionClient
const id=z.string().regex(/^[a-z0-9-]{8,70}$/i)
const text=(n:number)=>z.string().trim().min(1).max(n)
const optional=(n:number)=>z.string().trim().max(n).optional().default('')
const method=z.enum(['Any','Any transport','Driven','Open transport','Enclosed transport'])
const listing=z.object({
 from:text(75),to:optional(75),type:z.enum(vehicleTypes),make:text(50),model:text(55),reg:optional(12),
 date:z.string(),end:z.string(),notes:optional(900),scrap:z.boolean(),method:method.optional(),methods:z.array(method).min(1).max(3).optional(),
 run:z.enum(['Non-running','Runs & drives','Non-runner','Accident damage','Missing parts']),
 keys:z.enum(['Keys available','No keys']).optional(),v5:z.enum(['yes','no']).optional()
})
const settings=z.object({
 read:z.record(id,z.number().int().nonnegative()),removed:z.array(z.tuple([id,z.object({count:z.number().int().nonnegative(),last:z.number().int().nonnegative()})])).max(5000),
 favourites:z.array(id).max(5000),lists:z.array(z.object({name:text(50),key:z.string().regex(/^list\d{1,7}$/),ids:z.array(id).max(5000)})).max(100),
 alerts:z.object({n0:z.boolean(),n1:z.boolean()}).optional()
})

async function attachment(tx:Tx,uid:string,kind:string,value:unknown,audio=false){
 if(!value)return null
 const match=z.string().max(1800000).parse(value).match(/^data:(image\/jpeg|audio\/webm|audio\/mp4|audio\/ogg);base64,([A-Za-z0-9+/=]+)$/)
 ensure(match,'Choose another file.')
 const mime=match[1],bytes=Buffer.from(match[2],'base64')
 const prefix=mime==='audio/mp4'?bytes.subarray(4,8).toString('hex'):bytes.subarray(0,4).toString('hex')
 ensure(audio?mime.startsWith('audio/')&&['1a45dfa3','66747970','4f676753'].includes(prefix):mime==='image/jpeg'&&prefix.startsWith('ffd8ff'),'Unsupported file format.')
 const entry=await tx.marketMedia.create({data:{author:uid,mime,kind,bytes:new Uint8Array(bytes)},select:{id:true}})
 return entry.id
}

export async function contact(d:any,user:User|null){
 const data={name:text(60).parse(d.who),email:z.string().trim().max(254).email().parse(d.email),category:text(80).parse(d.topic),
  head:text(100).parse(d.subject),ref:optional(100).parse(d.ref),text:text(900).parse(d.message)}
 await prisma.marketTicket.create({data:{kind:'support',author:user?.id,content:data}})
 return {ok:true}
}
export async function notifySupport(kind:'support'|'report'){
 const admins=await prisma.user.findMany({where:{role:'ADMIN',accountStatus:'ACTIVE'},select:{id:true,email:true}})
 for(const a of admins){
  const prefs:any=(await prisma.marketInbox.findUnique({where:{owner:a.id}}))?.settings
  if(prefs?.alerts?.[kind==='report'?'n0':'n1']===false)continue
  const subject=kind==='report'?'New message report':'New support enquiry'
  await sendTransactionalEmailSafely({to:a.email,subject,heading:subject,body:'Sign in to your MoveAMotor Control Centre to review the details.',ctaPath:'/admin',ctaLabel:'Open Control Centre'})
 }
}

async function moderate(tx:Tx,u:User,d:any){
 ensure(u.role==='ADMIN')
 const target=id.parse(d.id),action=z.enum(['person','job','case','review','ticket']).parse(d.kind)
 const reason=text(800).parse(d.reason), next=z.boolean().parse(d.next)
 let reply
 if(action==='person')await tx.user.update({where:{id:target,role:{not:'ADMIN'},accountStatus:'ACTIVE',workRestricted:!next},data:{workRestricted:next}})
 if(action==='job')await tx.transportJob.update({where:{id:target,marketHidden:!next},data:{marketHidden:next}})
 if(action==='review')await tx.review.update({where:{id:target},data:{moderationStatus:next?'HIDDEN':'VISIBLE',moderationNote:reason,moderatedAt:new Date()}})
 if(action==='case'||action==='ticket'){
  const t=await tx.marketTicket.update({where:{id:target,done:!next,kind:action==='ticket'?'support':'report'},data:{done:next,...(action==='ticket'&&next?{response:reason}:{})}})
  const r=t.content as any
  if(next&&action==='ticket')reply={to:r.email as string,subject:'MoveAMotor support reply',heading:'Your support enquiry',body:reason}
 }
 await tx.marketAudit.create({data:{actor:u.id,action:action+' '+(next?({person:'restricted',job:'hidden',ticket:'answered',case:'resolved',review:'hidden'})[action]:'restored'),target,reason}})
 return {reply}
}

// Use the same validation, attachment storage and visibility rules for an
// existing customer and for the first advert created during email verification.
export async function publishCustomerListing(tx:Tx,u:User,d:unknown){
  ensure(u.role==='CUSTOMER'&&u.accountStatus==='ACTIVE'&&!u.workRestricted)
  const uid=u.id
  const v=listing.extend({image:z.string().optional()}).parse(d)
  ensure(v.date>=todayUK()&&v.end>=v.date,'Check your collection window.')
  const running=v.run==='Runs & drives'
  const transportTypes=(v.methods??(v.method?[v.method]:[])).map(transportTypeCategory)
  const transportType=v.scrap?'SCRAP':transportTypes[0]
  if(v.scrap)ensure(v.keys&&v.v5,'Select the keys and V5C options.')
  else ensure(v.to&&transportTypes.length>0&&['Runs & drives','Non-running'].includes(v.run)
   &&(!v.method||transportTypeCategory(v.method)===transportType)
   &&new Set(transportTypes).size===transportTypes.length
   &&(!transportTypes.includes('ANY')||transportTypes.length===1)
   &&transportTypes.every(type=>isTransportRunningCompatible(type,running)&&isTransportVehicleCompatible(type,v.type)),
   'Check the vehicle and transport method.')
  const collectionDate=parseCollectionDateInput(v.date),windowEnd=parseCollectionDateInput(v.end)
  const imageId=await attachment(tx,uid,'listing',v.image)
  const job=await tx.transportJob.create({data:{customerId:uid,collection:v.from,delivery:v.to,vehicleType:v.type,vehicleMake:v.make,vehicleModel:v.model,registration:v.reg||null,
   running,transportType,collectionDate,windowEnd,marketDetails:{scrap:v.scrap,...(v.scrap?{}:{transportTypes}),condition:v.run,notes:v.notes,imageId,v5:v.v5||null,keys:v.keys||null}}})
  return job.id
}

// The same ticket holds the sender's support history. Only remove it from the admin queue.
async function changeSupportInbox(tx:Tx,u:User,d:any){
 ensure(u.role==='ADMIN')
 const target=id.parse(d.id),actor=u.id
 if(d.action==='deleteSupport'){
  const done=z.boolean().parse(d.done)
  await tx.marketTicket.update({where:{id:target,kind:'support',done},data:{kind:'support-deleted'}})
  const receipt=await tx.marketAudit.create({data:{actor,action:'ticket deleted',target,reason:'Removed from support inbox.'}})
  return {undoId:receipt.id}
 }
 // Bind Undo to the last deletion, including after a restore and another delete.
 const undoId=id.parse(d.undoId)
 const last=await tx.marketAudit.findFirst({where:{target,action:'ticket deleted'},orderBy:[{createdAt:'desc'},{id:'desc'}]})
 ensure(last?.actor===actor&&last.id===undoId&&Date.now()-last.createdAt.getTime()<=30000,'Undo is no longer available.')
 await tx.marketTicket.update({where:{id:target,kind:'support-deleted'},data:{kind:'support'}})
 await tx.marketAudit.create({data:{actor,action:'ticket restored',target,reason:'Restored to support inbox.'}})
 return {}
}

async function run(tx:Tx,account:User,d:any):Promise<{undoId?:string,jobId?:string,newQuoteId?:string,messageQuoteId?:string,livePeer?:string,liveListing?:string,reply?:{to:string,subject:string,heading:string,body:string}}>{
 const uid=account.id
 const u=await tx.user.findUniqueOrThrow({where:{id:uid,accountStatus:'ACTIVE'}})
 const c=u.role==='CUSTOMER',t=u.role==='TRANSPORTER',a=d.action
 if(a==='moderate')return moderate(tx,u,d)
 if(a==='deleteSupport'||a==='undoSupport')return changeSupportInbox(tx,u,d)
 if(a==='placement'){
  ensure(u.role==='ADMIN')
  await savePlacement(tx,uid,d,todayUK())
  return {}
 }
 if(a==='settings'){
  const parsed=settings.parse(d.settings)
  await tx.marketInbox.upsert({where:{owner:uid},create:{owner:uid,settings:parsed},update:{settings:parsed}})
  return {}
 }
 if(a==='transporterAlerts'){
  const marketProfile=changedPreferences(u,d)
  await tx.user.update({where:{id:uid},data:{marketProfile}})
  return {}
 }
 if(a==='quoteTexts'){
  ensure(c)
  const profile:Prisma.JsonObject=u.marketProfile&&typeof u.marketProfile==='object'&&!Array.isArray(u.marketProfile)?u.marketProfile:{}
  await tx.user.update({where:{id:uid},data:{marketProfile:{...profile,quoteTexts:z.boolean().parse(d.enabled)}}})
  return {}
 }
 if(a==='customerPortrait'){
  ensure(c)
  const profile:any=u.marketProfile||{}
  const value=z.union([z.string().min(1),z.null()]).parse(d.image)
  const portraitId=await attachment(tx,uid,'portrait',value)
  if(profile.portraitId)await tx.marketMedia.deleteMany({where:{id:profile.portraitId,author:uid,kind:'portrait'}})
  await tx.user.update({where:{id:uid},data:{marketProfile:{...profile,portraitId}}})
  return {}
 }
 if((a==='details'||a==='desktopProfile')&&u.verifiedMobile)ensure(ukMobile(typeof d.phone==='string'?d.phone:null)===u.verifiedMobile,'Use Change mobile in Account to verify your new number first.')
 if(a==='details'){
  await tx.user.update({where:{id:uid,AND:{verifiedMobile:u.verifiedMobile}},data:{name:text(56).parse(d.name),phone:contactNumber.parse(d.phone)}})
  return {}
 }
 if(a==='alerts'||a==='declare'){
  ensure(t)
  await tx.user.update({where:{id:uid},data:a==='alerts'?{dailyJobEmails:z.boolean().parse(d.daily)}:{insuranceDeclaredAt:new Date(),insuranceDeclarationVersion:declarationVersion}})
  return {}
 }
 if(a==='desktopProfile'||a==='desktopBusiness'){
  ensure(t)
  const p:any=u.marketProfile||{}
  const profile=z.object({business:optional(80),
   companyNumber:optional(40),businessAddress:optional(280),yearsOperating:z.string().trim().regex(/^\d{0,3}$/),
   website:optional(200),town:optional(75),bio:optional(600)}).parse(d)
  const details=a==='desktopProfile'?{name:text(56).parse(d.name),phone:z.union([contactNumber,z.literal('')]).parse(d.phone)||null}:{}
  await tx.user.update({where:{id:uid,AND:{verifiedMobile:u.verifiedMobile}},data:{...details,marketProfile:{...p,...profile}}})
  return {}
 }
 if(a==='profile'||a==='removeProfilePhoto'){
  ensure(t)
  const p:any=u.marketProfile||{}
  if(d.image||a==='removeProfilePhoto'){
   const slot=z.enum(['avatar','logo','truck']).parse(a==='profile'&&d.slot===undefined?'avatar':d.slot)
   const key={avatar:'imageId',logo:'logoId',truck:'truckId'}[slot]
   const imageId=a==='removeProfilePhoto'?null:await attachment(tx,uid,'profile',d.image)
   if(p[key])await tx.marketMedia.deleteMany({where:{id:p[key],author:uid,kind:'profile'}})
   p[key]=imageId
  }else Object.assign(p,{business:text(80).parse(d.business),town:optional(75).parse(d.town),bio:optional(600).parse(d.bio)})
  await tx.user.update({where:{id:uid},data:{marketProfile:p}})
  return {}
 }
 ensure(t||c)
 if(a==='unblock'){
  const peer=id.parse(d.id)
  const removed=await tx.messageBlock.deleteMany({where:{blockerId:uid,blockedId:peer}})
  return removed.count?{livePeer:peer}:{}
 }
 if(['post','bid','restore','restoreBid'].includes(a))ensure(!u.workRestricted,'Your account is restricted. Contact support for a review.')
 if(a==='post'){
  const jobId=await publishCustomerListing(tx,u,d)
  return {jobId}
 }
 const target=id.parse(d.id)
 if(a==='withdraw'||a==='restore'||a==='bid'){
  const job=await tx.transportJob.findUniqueOrThrow({where:{id:target},include:{customer:{select:{accountStatus:true}},booking:{select:{id:true}}}})
  ensure(!job.booking&&job.customer.accountStatus==='ACTIVE')
  if(a!=='bid'){
   ensure(c&&job.customerId===uid)
   if(a==='withdraw')ensure(activeJob(job)||job.marketHidden)
   else ensure(job.status==='CANCELLED'&&job.withdrawnAt&&Date.now()-job.withdrawnAt.getTime()<60000&&!job.marketHidden)
   const quoted=await tx.quote.count({where:{jobId:job.id,status:'PENDING'}})
   await tx.transportJob.update({where:{id:target},data:{status:a==='withdraw'?'CANCELLED':quoted?'QUOTED':'OPEN',withdrawnAt:a==='withdraw'?new Date():null}})
   return {livePeer:uid,liveListing:job.id}
  }
  ensure(t&&activeJob(job)&&hasDeclaration(u),'Check that the listing is open and your declaration is complete.')
  ensure(!await blocked(tx,uid,job.customerId),'Contact is unavailable.')
  const old=await tx.quote.findUnique({where:{jobId_transporterId:{jobId:target,transporterId:uid}},include:{thread:{take:1},booking:true}})
  ensure(!old?.thread.length&&!old?.booking,'The customer has already replied. Check Messages.')
  const edit=old&&activeQuote(old)
  ensure(edit?d.edit===old.id&&d.revision===(old.marketRevision||old.createdAt).getTime():!d.edit,'This quote changed. Please refresh.')
  const pricePence=Math.round(Number(z.string().regex(/^\d{1,5}(\.\d{1,2})?$/).parse(d.amount))*100)
  ensure(pricePence>=(job.transportType==='SCRAP'?1:100)&&pricePence<=9999900,'Enter a price between £1 and £99,999.')
  const voiceId=d.audio?await attachment(tx,uid,'chat',d.audio,true):edit&&d.keepVoice?old.voiceId:null
  const data={pricePence,message:optional(500).parse(d.msg),marketRevision:new Date(),previousPence:edit?old.pricePence:null,voiceId}
  let newQuoteId:string|undefined
  if(old)await tx.quote.update({where:{id:old.id},data:{...data,status:'PENDING',expiresAt:null,withdrawnAt:null,proposedCollectionDate:null,proposedCollectionFrom:null,proposedCollectionUntil:null,dateNegotiationStatus:'ORIGINAL'}})
  else {
   const created=await tx.quote.create({data:{...data,jobId:target,transporterId:uid},select:{id:true}})
   newQuoteId=created.id
  }
  await tx.transportJob.update({where:{id:target},data:{status:'QUOTED'}})
  return {newQuoteId,livePeer:job.customerId}
 }
 const q=await tx.quote.findUniqueOrThrow({where:{id:target},include:{job:true,thread:{take:1},booking:{select:{id:true}}}})
 const peer=c?q.transporterId:q.job.customerId
 ensure(!q.booking&&uid===(c?q.job.customerId:q.transporterId))
 const connected=q.thread.length>0
 const open=activeJob(q.job)&&activeQuote(q)
 if(a==='withdrawBid'||a==='restoreBid'){
  ensure(t&&!connected&&activeJob(q.job))
  const restore=a==='restoreBid'
  ensure(restore?q.status==='WITHDRAWN'&&q.withdrawnAt&&Date.now()-q.withdrawnAt.getTime()<60000:open)
  await tx.quote.update({where:{id:q.id},data:{status:restore?'PENDING':'WITHDRAWN',withdrawnAt:restore?null:new Date()}})
  const count=await tx.quote.count({where:{jobId:q.jobId,status:'PENDING'}})
  await tx.transportJob.update({where:{id:q.jobId},data:{status:count?'QUOTED':'OPEN'}})
  return {livePeer:peer}
 }
 ensure(connected||open,'This request is no longer available.')
 if(a==='block'){
  ensure(c||connected)
  await tx.messageBlock.upsert({where:{blockerId_blockedId:{blockerId:uid,blockedId:peer}},update:{},create:{blockerId:uid,blockedId:peer}})
  return {livePeer:peer}
 }
 if(a==='report'){
  const message=d.message?await tx.marketMessage.findFirstOrThrow({where:{id:id.parse(d.message),sender:peer,quoteId:q.id}}):null
  ensure(message||c)
  const content={other:peer,car:q.job.vehicleMake+' '+q.job.vehicleModel,reason:text(70).parse(d.reason),detail:optional(600).parse(d.detail),
   snippet:message?message.body:q.message||'£'+q.pricePence/100,attachment:message?(message.imageId||message.audioId):q.voiceId,voice:!!(message?message.audioId:q.voiceId),quote:q.id}
  await tx.marketTicket.create({data:{author:uid,kind:'report',content}})
  return {}
 }
 ensure(a==='reply'&&(connected||c)&&!await blocked(tx,uid,peer),'Messaging is unavailable.')
 ensure(connected||d.revision===(q.marketRevision||q.createdAt).getTime(),'The price changed. Refresh before replying.')
 ensure(await tx.user.findFirst({where:{id:peer,accountStatus:'ACTIVE'},select:{id:true}}),'This account is no longer active.')
 // A lost response can leave a saved voice note on the server. Reuse its ID on manual retry.
 let voiceId:string|undefined
 if(d.audio&&d.voiceKey!==undefined){
  const key=z.string().uuid().parse(d.voiceKey)
  voiceId='vn-'+createHash('sha256').update(JSON.stringify([uid,q.id,key])).digest('hex')
  if(await tx.marketMessage.findFirst({where:{id:voiceId,quoteId:q.id,sender:uid,audioId:{not:null}},select:{id:true}}))return {}
 }
 const body=optional(3000).parse(d.text)
 const imageId=await attachment(tx,uid,'chat',d.picture), audioId=await attachment(tx,uid,'chat',d.audio,true)
 ensure((body||imageId||audioId)&&!(imageId&&audioId))
 await tx.marketMessage.create({data:{id:voiceId,quoteId:q.id,sender:uid,body,imageId,audioId}})
 return {livePeer:peer,messageQuoteId:q.id}
}
async function blocked(tx:Tx,a:string,b:string){
 return tx.messageBlock.findFirst({where:{OR:[{blockerId:a,blockedId:b},{blockerId:b,blockedId:a}]}})
}
export async function mutate(u:User,d:any){
 try{
  return await prisma.$transaction(tx=>run(tx,u,d),{isolationLevel:'Serializable',timeout:12000})
 }catch(e:any){
  if(['P2034','P2025','P2002'].includes(e?.code))throw new Problem('These details have changed. Refresh and try again.')
  throw e
 }
}
