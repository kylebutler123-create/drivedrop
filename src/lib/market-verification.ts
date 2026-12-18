import {randomBytes,randomInt,createHash,timingSafeEqual} from 'node:crypto'
import bcrypt from 'bcryptjs'
import {z} from 'zod'
import {prisma} from './prisma'
import {createSession} from './auth'
import {declarationVersion} from './transporter-declaration'
import {sendTransactionalEmailSafely} from './email'
import {checkMobileIpLimit,checkMobileAccountLimit} from './mobile-rate-limit'
import type {User,Prisma} from '@prisma/client'

export class Problem extends Error {}
export function ensure(v:unknown, reason="This action is unavailable. Please refresh and try again."):asserts v {
 if(!v) throw new Problem(reason)
}
export const contactNumber=z.string().trim().regex(/^\+?[\d ()-]{7,30}$/).refine(s=>/^\d{7,15}$/.test(s.replace(/\D/g,'')))
const address=z.string().trim().max(125).email().toLowerCase()
const credentials=z.object({email:address,password:z.string().min(8).max(72).refine(v=>Buffer.byteLength(v)<=72),display:z.string().trim().min(2).max(56),phone:contactNumber,role:z.enum(['CUSTOMER','TRANSPORTER']),agree:z.boolean()})
const hash=(v:string)=>createHash('sha256').update(v).digest('hex')
const key=(challenge:string,code:string)=>hash('moveamotor:verify:'+challenge+':'+code)
const invalid='That code is invalid or has expired. Request another code.'
const rate='Too many attempts. Please wait 15 minutes before trying again.'
const accountError='This email is already registered. Please sign in or reset your password.'
type PublishFirstListing=(tx:Prisma.TransactionClient,user:User,listing:unknown)=>Promise<string>
export async function verification(request: Request,d:any,u:User|null,publish:PublishFirstListing){
 const email=address.parse(d.email)
 const check=d.action==='verify', change=d.action==='changeEmail'
 ensure((await checkMobileIpLimit(request)).allowed,rate)
 if(!check){
  ensure((await checkMobileAccountLimit('verify:'+email)).allowed,rate)
  const prev=await prisma.marketCode.findUnique({where:{email}})
  ensure(!prev||Date.now()-prev.sent.getTime()>59000,'Please wait one minute before requesting another code.')
  let data
  if(change){
   ensure(u&&typeof d.password==='string'&&await bcrypt.compare(d.password,u.passwordHash),'Check your current password.')
   data={account:u.id,original:u.email,credential:hash(u.passwordHash)}
  }else{
   ensure(!u,'Sign out before creating an account.')
   const c=credentials.parse(d)
   ensure(c.role!=='TRANSPORTER'||c.agree,'Confirm the insurance and licence declaration first.')
   data={name:c.display,phone:c.phone,role:c.role,passwordHash:await bcrypt.hash(c.password,12)}
  }
  ensure(!await prisma.user.findUnique({where:{email},select:{id:true}}),accountError)
  const challenge=randomBytes(32).toString('hex')
  const code=String(randomInt(1000000)).padStart(6,'0')
  const record={digest:key(challenge,code),challenge:hash(challenge),data,attempts:0,sent:new Date(),expires:new Date(Date.now()+600000)}
  await prisma.marketCode.deleteMany({where:{expires:{lt:new Date()}}})
  await prisma.marketCode.upsert({where:{email},create:{email,...record},update:record})
  const result=await sendTransactionalEmailSafely({to:email,heading:'Confirm your email',subject:'Your MoveAMotor verification code',body:`Your six-digit code is ${code}.\n\nEnter it on the MoveAMotor page where you requested it. It expires in 10 minutes. Do not share this code.\n\nIf you did not request this email, you can ignore it.`})
  if(!result.sent){
   await prisma.marketCode.deleteMany({where:{email,challenge:record.challenge}})
   throw new Problem('We could not send your code. Check the email address and try again.')
  }
  return {challenge}
 }
 const code=z.string().regex(/^\d{6}$/).parse(d.code), challenge=z.string().length(64).parse(d.challenge)
 const result=await prisma.$transaction(async tx=>{
  const attempt=await tx.marketCode.updateMany({where:{email,challenge:hash(challenge),attempts:{lt:5},expires:{gt:new Date()}},data:{attempts:{increment:1}}})
  if(attempt.count!==1)return null
  const record=await tx.marketCode.findUniqueOrThrow({where:{email}})
  if(!timingSafeEqual(Buffer.from(record.digest),Buffer.from(key(challenge,code))))return null
  const data=record.data as any
  const verified={email,emailVerifiedAt:new Date(),emailVerificationSource:'email-code'}
  let user
  if(data.account){
   ensure(u&&u.id===data.account&&hash(u.passwordHash)===data.credential&&u.email===data.original,invalid)
   user=await tx.user.update({where:{id:u.id,email:u.email,passwordHash:u.passwordHash,accountStatus:'ACTIVE'},data:verified})
   await tx.session.deleteMany({where:{userId:u.id}})
   await tx.passwordResetToken.deleteMany({where:{userId:u.id}})
   await tx.$executeRaw`DELETE FROM public."EmailChangeToken" WHERE "userId"=${u.id}`
  }else{
   ensure(!u&&['CUSTOMER','TRANSPORTER'].includes(data.role),invalid)
   user=await tx.user.create({data:{...verified,role:data.role,name:data.name,passwordHash:data.passwordHash,phone:data.phone,...(data.role==='TRANSPORTER'?{insuranceDeclaredAt:new Date(),insuranceDeclarationVersion:declarationVersion}:{})}})
  }
  // Consume the single-use code and create the first listing atomically.
  // A rejected listing leaves the code usable and creates no partial account.
  let jobId:string|undefined
  if(d.firstListing!==undefined){
   ensure(!data.account&&!u&&user.role==='CUSTOMER',invalid)
   jobId=await publish(tx,user,d.firstListing)
  }
  await tx.marketCode.delete({where:{email}})
  return {user,jobId}
 })
 ensure(result,invalid)
 const signedIn=await createSession(result.user.id,result.user.passwordHash)
 return {verified:true,signedIn,jobId:result.jobId}
}
