import {createHash,randomUUID} from 'node:crypto'
import type {Prisma} from '@prisma/client'
import {z} from 'zod'
import {prisma} from './prisma'
import {ensure} from './market-problem'
import {groupCounts,inventory,version} from './job-digest'
import {deliverAnnouncement,jobTextRecipients} from './admin-announcements'
import {reserveAnnouncementTexts,singleAnnouncement,smsCost,smsEnabled,smsPence,smsUsage,spareTexts} from './sms'

const ids=z.array(z.string().min(1).max(100)).min(1).max(500)
const action=z.discriminatedUnion('action',[
  z.object({action:z.literal('previewText'),ids}).strict(),
  z.object({action:z.literal('sendText'),ids,id:z.string().uuid(),quantity:z.number().int().positive(),confirmed:z.literal(true)}).strict()
])
const kind={audience:'jobAlerts',channel:'sms'}
const stale='This preview has changed, expired or already been used. Refresh and check the selection again.'
const budget='This group exceeds the remaining text allowance. No texts have been sent.'
const maxAge=600000

export async function textDashboard(){
  const [targets,usage,history]=await Promise.all([jobTextRecipients(prisma),smsUsage(),
    prisma.adminAnnouncement.findMany({where:{...kind,sentAt:{not:null}},orderBy:{sentAt:'desc'},take:10,
      select:{sentAt:true,quantity:true,accepted:true,rejected:true,complete:true}})])
  return {recipients:targets.length,unverified:targets.filter(t=>t.noticeOnly).length,
    enabled:smsEnabled(),available:spareTexts(usage),smsPence,maxCost:usage.maxCost,history}
}

// The destination only filters the signed-in transporter's existing listings.
// Never put customer details, addresses or login credentials in an alert.
function textFor(id:string,{jobs,scrap}:{jobs:number,scrap:number}){
  const list=[jobs&&jobs+' transport job'+(jobs===1?'':'s'),scrap&&scrap+' scrap vehicle'+(scrap===1?'':'s')].filter(Boolean).join(' and ')
  return `MoveAMotor - ${list}. View or stop texts: https://moveamotor.co.uk/transporter?a=${id}`
}

async function resolve(db:Prisma.TransactionClient,actor:string,selection:string[],id:string){
  ensure(smsEnabled(),'Text sending is currently unavailable.')
  const [admin,items,targets]=await Promise.all([
    db.user.findFirst({where:{id:actor,role:'ADMIN',accountStatus:'ACTIVE'},select:{id:true}}),
    inventory(db,selection),jobTextRecipients(db)])
  ensure(admin,'Administrator access required.')
  ensure(items.length===selection.length&&new Set(selection).size===selection.length,stale)
  ensure(targets.length,'No transporters can receive this update.')
  const counts=groupCounts(items)
  const body=textFor(id,counts)
  ensure(singleAnnouncement(body),'The update must fit in a single text.')
  // Stable across preview IDs so a second preview cannot bypass duplicate protection.
  const digest=createHash('sha256').update(JSON.stringify([kind,textFor('',counts),items.map(version),targets])).digest('hex')
  return {targets,body,digest,quantity:targets.length,counts,listingIds:items.map(j=>j.id)}
}

export async function jobTextAction(actor:string,raw:unknown){
  const d=action.parse(raw)
  if(d.action==='previewText'){
    const id=randomUUID()
    const {quantity,body,digest,targets,counts}=await resolve(prisma,actor,d.ids,id)
    ensure(quantity<=spareTexts(await smsUsage()),budget)
    await prisma.adminAnnouncement.deleteMany({where:{...kind,sentAt:null,createdAt:{lt:new Date(Date.now()-maxAge)}}})
    await prisma.adminAnnouncement.create({data:{id,actor,...kind,digest,quantity}})
    return {id,quantity,body,...counts,cost:smsCost(quantity),unverified:targets.filter(t=>t.noticeOnly).length}
  }
  const run=await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1::int AS locked FROM pg_advisory_xact_lock(381715343)`
    const draft=await resolve(tx,actor,d.ids,d.id)
    ensure(draft.quantity===d.quantity,stale)
    const now=new Date()
    const duplicate=await tx.adminAnnouncement.findFirst({where:{...kind,digest:draft.digest,
      sentAt:{gt:new Date(+now-300000)}},select:{id:true}})
    ensure(!duplicate,'This update was just submitted. Check the text history.')
    // SMS has no email subject. Store only the server-selected listing IDs there.
    const claimed=await tx.adminAnnouncement.updateMany({
      where:{id:d.id,...kind,actor,quantity:draft.quantity,digest:draft.digest,sentAt:null,createdAt:{gt:new Date(+now-maxAge)}},
      data:{sentAt:now,body:draft.body,subject:JSON.stringify(draft.listingIds)}})
    ensure(claimed.count===1,stale)
    const reserved=await reserveAnnouncementTexts(tx,draft.quantity)
    ensure(reserved,budget)
    return {...draft,reserved,subject:''}
  },{isolationLevel:'ReadCommitted',timeout:15000})
  return deliverAnnouncement(d.id,run)
}
