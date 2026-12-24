import {randomBytes,randomInt,createHash,timingSafeEqual} from 'node:crypto'
import bcrypt from 'bcryptjs'
import {z} from 'zod'
import {prisma} from './prisma'
import {createSession} from './auth'
import {declarationVersion} from './transporter-declaration'
import {sendTransactionalEmailSafely} from './email'
import {checkMobileIpLimit,checkMobileAccountLimit,checkSmsIpLimit} from './mobile-rate-limit'
import type {User,Prisma} from '@prisma/client'

import {ensure,Problem} from './market-problem'
export {ensure,Problem}
import {sendBackup} from './mobile-verification'
import {smsEnabled,sendSms} from './sms'
import {ukMobile} from './uk-mobile'
export const contactNumber=z.string().trim().regex(/^\+?[\d ()-]{7,30}$/).refine(s=>/^\d{7,15}$/.test(s.replace(/\D/g,'')))
const address=z.string().trim().max(125).email().toLowerCase()
const credentials=z.object({email:address,password:z.string().min(8).max(72).refine(v=>Buffer.byteLength(v)<=72),display:z.string().trim().min(2).max(56),phone:contactNumber,role:z.enum(['CUSTOMER','TRANSPORTER']),agree:z.boolean(),serviceTexts:z.boolean().optional()})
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
  ensure(!prev||Date.now()-prev.sent.getTime()>=60000,'Please wait one minute before requesting another code.')
  let data
  let mobile:string|null=null
  if(change){
   ensure(u&&typeof d.password==='string'&&await bcrypt.compare(d.password,u.passwordHash),'Check your current password.')
   data={account:u.id,original:u.email,credential:hash(u.passwordHash)}
  }else{
   ensure(!u,'Sign out before creating an account.')
   const c=credentials.parse(d)
   ensure(c.role!=='TRANSPORTER'||c.agree,'Confirm the insurance and licence declaration first.')
   if(smsEnabled() && d.useEmail!==true){
    mobile=ukMobile(c.phone)
    ensure(mobile,'Enter a valid UK mobile number or choose email verification.')
    ensure(!await prisma.user.findUnique({where:{verifiedMobile:mobile},select:{id:true}}),'This mobile is already registered. Sign in or reset your password.')
   }
   data={name:c.display,phone:c.phone,role:c.role,...(c.role==='TRANSPORTER'?{serviceTexts:c.serviceTexts!==false}:{}),passwordHash:await bcrypt.hash(c.password,12)}
  }
  ensure(!await prisma.user.findUnique({where:{email},select:{id:true}}),accountError)
  const challenge=randomBytes(32).toString('hex')
  const code=String(randomInt(1000000)).padStart(6,'0')
  let texted=false
  if(mobile&&(await checkSmsIpLimit(request)).allowed){
   texted=await sendSms('registration',mobile,'MoveAMotor - Your sign-up code is '+code+'. It expires in 10 minutes. Do not share this code.').catch(()=>false)
  }
  // The email fallback has a separate code. A timeout is not proof that the SMS failed.
  const emailCode=String(randomInt(1000000)).padStart(6,'0')
  if(!texted){
   const result=await sendTransactionalEmailSafely({to:email,heading:'Confirm your email',subject:'Your MoveAMotor verification code',body:`Your six-digit code is ${emailCode}.\n\nEnter it on the MoveAMotor page where you requested it. It expires in 10 minutes. Do not share this code.\n\nIf you did not request this email, you can ignore it.`})
   ensure(result.sent,'We could not send your code. Check your email address and try again.')
  }
  const record={digest:key(challenge,texted?code:emailCode),challenge:hash(challenge),
   data:texted?{...data,smsPhone:mobile}:data,attempts:0,sent:new Date(),expires:new Date(Date.now()+600000)}
  await prisma.marketCode.deleteMany({where:{expires:{lt:new Date()}}})
  await prisma.marketCode.upsert({where:{email},create:{email,...record},update:record})
  return {challenge,channel:texted?'sms':'email',fallback:!!mobile&&!texted}
 }
 const code=z.string().regex(/^\d{6}$/).parse(d.code), challenge=z.string().length(64).parse(d.challenge)
 const result=await prisma.$transaction(async tx=>{
  const attempt=await tx.marketCode.updateMany({where:{email,challenge:hash(challenge),attempts:{lt:5},expires:{gt:new Date()}},data:{attempts:{increment:1}}})
  if(attempt.count!==1)return null
  const record=await tx.marketCode.findUniqueOrThrow({where:{email}})
  if(!timingSafeEqual(Buffer.from(record.digest),Buffer.from(key(challenge,code))))return null
  const data=record.data as any
  const verified={email,pendingEmail:null,emailVerifiedAt:new Date(),emailVerificationSource:'email-code'}
  let user
  if(data.account){
   ensure(u&&u.id===data.account&&hash(u.passwordHash)===data.credential&&u.email===data.original,invalid)
   user=await tx.user.update({where:{id:u.id,email:u.email,passwordHash:u.passwordHash,accountStatus:'ACTIVE'},data:verified})
   await tx.session.deleteMany({where:{userId:u.id}})
   await tx.passwordResetToken.deleteMany({where:{userId:u.id}})
   await tx.$executeRaw`DELETE FROM public."EmailChangeToken" WHERE "userId"=${u.id}`
  }else{
   ensure(!u&&['CUSTOMER','TRANSPORTER'].includes(data.role),invalid)
   // Never assign an unconfirmed address to the unique login field. A typo
   // cannot reserve someone else's email or receive their account messages.
   const identity=data.smsPhone?{
    verifiedMobile:data.smsPhone as string,email:'mobile-'+randomBytes(18).toString('hex')+'@pending.invalid',
    pendingEmail:email,emailVerifiedAt:null,emailVerificationSource:null
   }:verified
   if(data.smsPhone)ensure(ukMobile(data.phone)===data.smsPhone,invalid)
   user=await tx.user.create({data:{...identity,role:data.role,name:data.name,passwordHash:data.passwordHash,phone:data.phone,...(data.role==='TRANSPORTER'?{marketProfile:{serviceTexts:data.serviceTexts!==false},insuranceDeclaredAt:new Date(),insuranceDeclarationVersion:declarationVersion}:{})}})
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
 sendBackup(result.user)
 const signedIn=await createSession(result.user.id,result.user.passwordHash)
 return {verified:true,signedIn,jobId:result.jobId}
}
