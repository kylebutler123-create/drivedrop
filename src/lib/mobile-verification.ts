import {createHash,randomBytes,randomInt,timingSafeEqual} from 'node:crypto'
import {z} from 'zod'
import bcrypt from 'bcryptjs'
import {after} from 'next/server'
import type {User,Prisma} from '@prisma/client'
import {sendTransactionalEmailSafely} from './email'
import {checkMobileAccountLimit,checkMobileIpLimit,checkSmsIpLimit} from './mobile-rate-limit'
import {prisma} from './prisma'
import {sendSms,smsEnabled} from './sms'
import {ukMobile} from './uk-mobile'
import {ensure} from './market-problem'

type Tx=Prisma.TransactionClient
const hash=(s:string)=>createHash('sha256').update(s).digest('hex')
const challenge=()=>randomBytes(32).toString('hex')
const digest=(salt:string,pin:string)=>hash('mobile-code:'+salt+':'+pin)
const invalid='Incorrect or expired code. Check the latest code or request a new one.'
const wait='Too many attempts. Wait 15 minutes before trying again.'
const failed='We couldn’t send that code. Check the number or try again later.'
const password=z.string().min(8).max(72).refine(v=>Buffer.byteLength(v)<=72)
type Purpose='backup'|'recovery'|'mobile'
const recordName=(purpose:Purpose,ref:string)=>purpose+':'+hash(ref)
const backupKey=(user:User)=>hash('backup:'+user.id+':'+user.passwordHash+':'+user.pendingEmail)

async function issue(purpose:Purpose,ref:string,salt:string,user:User,destination:string){
  const email=recordName(purpose,ref)
  const prior=await prisma.marketCode.findUnique({where:{email},select:{sent:true}})
  if(prior&&Date.now()-prior.sent.getTime()<60000)return false
  const pin=String(randomInt(1000000)).padStart(6,'0')
  const data={purpose,account:user.id,credential:hash(user.passwordHash),oldMobile:user.verifiedMobile,destination}
  const record={challenge:hash(salt),digest:digest(salt,pin),data,attempts:0,sent:new Date(),expires:new Date(Date.now()+600000)}
  // Send first. A throttled or failed request must not displace the last valid code.
  const sent=purpose==='backup'
    ? (await sendTransactionalEmailSafely({to:destination,heading:'Confirm your backup email',subject:'MoveAMotor backup email code',
       body:'Enter '+pin+' in Account on MoveAMotor to confirm your backup email. It expires in 10 minutes. Never share the code. If you did not request it, ignore this email.'})).sent
    : await sendSms(purpose==='recovery'?'recovery':'registration',destination,
      'MoveAMotor - Your '+(purpose==='recovery'?'password reset':'mobile verification')+' code is '+pin+'. It expires in 10 minutes. Do not share this code.')
  if(!sent)return false
  await prisma.marketCode.deleteMany({where:{expires:{lt:new Date()}}})
  await prisma.marketCode.upsert({where:{email},create:{email,...record},update:record})
  return true
}

export function sendBackup(user:User){
  if(user.pendingEmail&&!user.emailVerifiedAt){
    const destination=user.pendingEmail
    after(async()=>{try{await issue('backup',user.id,backupKey(user),user,destination)}
      catch{console.error('Backup email delivery unavailable')}})
  }
}

async function consume(tx:Tx,purpose:Purpose,ref:string,salt:string,pin:string,owner?:string){
  const email=recordName(purpose,ref)
  const updated=await tx.marketCode.updateMany({
    where:{email,challenge:hash(salt),expires:{gt:new Date()},attempts:{lt:5}},
    data:{attempts:{increment:1}}
  })
  if(!updated.count)return null
  const row=await tx.marketCode.findUniqueOrThrow({where:{email}})
  if(!timingSafeEqual(Buffer.from(row.digest),Buffer.from(digest(salt,pin))))return null
  const info=row.data as {purpose:string,account:string,credential:string,oldMobile:string|null,destination:string}
  if(info.purpose!==purpose || (owner&&info.account!==owner))return null
  const user=await tx.user.findUnique({where:{id:info.account}})
  if(!user || user.accountStatus!=='ACTIVE'||user.role==='ADMIN'||hash(user.passwordHash)!==info.credential ||
    user.verifiedMobile!==info.oldMobile)return null
  await tx.marketCode.delete({where:{email}})
  return {user,destination:info.destination}
}

export async function mobileVerification(request:Request,d:any,u:User|null){
  ensure((await checkMobileIpLimit(request)).allowed,wait)
  const pin=()=>z.string().regex(/^\d{6}$/).parse(d.code)
  if(d.action==='recoverMobile'){
    const phone=ukMobile(z.string().parse(d.phone))
    ensure(phone,'Enter a UK mobile number or use your verified email.')
    const salt=challenge()
    // Identical response for unknown, throttled and registered numbers.
    // Background delivery prevents an account lookup via provider response time.
    if(smsEnabled()&&(await checkSmsIpLimit(request)).allowed&&(await checkMobileAccountLimit('recover:'+phone)).allowed){
      after(async()=>{
        try{
          const target=await prisma.user.findUnique({where:{verifiedMobile:phone}})
          if(target&&target.role!=='ADMIN'&&target.accountStatus==='ACTIVE'&&ukMobile(target.phone)===phone)
            await issue('recovery',phone,salt,target,phone)
        }catch{console.error('Mobile recovery unavailable')}
      })
    }
    return {challenge:salt}
  }
  if(d.action==='resetMobile'){
    const phone=ukMobile(z.string().parse(d.phone))
    const salt=z.string().length(64).parse(d.challenge),code=pin()
    const secret=password.parse(d.password)
    ensure(phone,invalid)
    ensure((await checkMobileAccountLimit('reset:'+phone)).allowed,wait)
    const passwordHash=await bcrypt.hash(secret,12)
    const result=await prisma.$transaction(async tx=>{
      const proof=await consume(tx,'recovery',phone,salt,code)
      if(!proof||proof.user.verifiedMobile!==phone||proof.destination!==phone||ukMobile(proof.user.phone)!==phone)return false
      const user=proof.user
      await tx.user.update({where:{id:user.id,verifiedMobile:phone,passwordHash:user.passwordHash,accountStatus:'ACTIVE'},data:{passwordHash}})
      await revoke(tx,user.id)
      return true
    })
    ensure(result,invalid)
    return {ok:true}
  }

  ensure(u&&u.role!=='ADMIN'&&u.accountStatus==='ACTIVE','Sign in to manage your contact details.')
  ensure((await checkMobileAccountLimit('contacts:'+u.id)).allowed,wait)
  if(d.action==='sendBackup'){
    ensure(u.pendingEmail&&!u.emailVerifiedAt)
    ensure(await issue('backup',u.id,backupKey(u),u,u.pendingEmail),'Wait a minute between codes and check your email address.')
    return {ok:true}
  }
  if(d.action==='verifyBackup'){
    ensure(u.pendingEmail&&!u.emailVerifiedAt)
    const ok=await prisma.$transaction(async tx=>{
      const proof=await consume(tx,'backup',u.id,backupKey(u),pin(),u.id)
      if(!proof||proof.user.pendingEmail!==proof.destination||proof.user.emailVerifiedAt)return false
      await tx.user.update({where:{id:u.id,pendingEmail:proof.destination,passwordHash:u.passwordHash,emailVerifiedAt:null,accountStatus:'ACTIVE'},
        data:{email:proof.destination,pendingEmail:null,emailVerifiedAt:new Date(),emailVerificationSource:'email-code'}})
      return true
    })
    ensure(ok,invalid)
    return {ok:true}
  }
  if(d.action==='addMobile'){
    const phone=ukMobile(z.string().parse(d.phone))
    ensure(phone,'Enter a valid UK mobile number.')
    ensure(smsEnabled(),'Text verification is currently unavailable.')
    ensure(await bcrypt.compare(password.parse(d.password),u.passwordHash),'Check your current password.')
    ensure(!await prisma.user.findUnique({where:{verifiedMobile:phone},select:{id:true}}),'That mobile is already verified. Use a different number or contact support.')
    const salt=challenge()
    ensure((await checkSmsIpLimit(request)).allowed,wait)
    ensure(await issue('mobile',u.id,salt,u,phone),failed+' Wait at least one minute between codes.')
    return {challenge:salt}
  }
  ensure(d.action==='verifyMobile')
  const salt=z.string().length(64).parse(d.challenge)
  const ok=await prisma.$transaction(async tx=>{
    const proof=await consume(tx,'mobile',u.id,salt,pin(),u.id)
    if(!proof)return false
    await tx.user.update({where:{id:u.id,passwordHash:u.passwordHash,accountStatus:'ACTIVE',AND:{verifiedMobile:proof.user.verifiedMobile}},
      data:{phone:proof.destination,verifiedMobile:proof.destination}})
    await tx.marketCode.deleteMany({where:{data:{path:['account'],equals:u.id}}})
    return true
  })
  ensure(ok,invalid)
  return {ok:true}
}

async function revoke(tx:Tx,userId:string){
  await tx.session.deleteMany({where:{userId}})
  await tx.passwordResetToken.deleteMany({where:{userId}})
  await tx.$executeRaw`DELETE FROM public."EmailChangeToken" WHERE "userId"=${userId}`
}
