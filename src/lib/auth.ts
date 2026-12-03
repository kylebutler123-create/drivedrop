import { cookies } from 'next/headers'
import { createHash, randomBytes } from 'crypto'
import { prisma } from './prisma'
import { storeSession } from './session-store'

const COOKIE='drivedrop_session'
const SESSION_MS=1000*60*60*24*14
const hash=(v:string)=>createHash('sha256').update(v).digest('hex')

export async function createSession(userId:string){
  const token=randomBytes(32).toString('hex')
  const expiresAt=new Date(Date.now()+SESSION_MS)
  await storeSession({userId,tokenHash:hash(token),expiresAt})
  const jar=await cookies()
  jar.set(COOKIE,token,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',expires:expiresAt})
}

export async function currentSessionTokenHash(){
  const jar=await cookies()
  const token=jar.get(COOKIE)?.value
  return token?hash(token):null
}

export async function currentUser(){
  const tokenHash=await currentSessionTokenHash()
  if(!tokenHash)return null
  const s=await prisma.session.findUnique({where:{tokenHash},include:{user:true}})
  // This helper also runs in Server Components, where cookies cannot be changed.
  // Expired records are cleaned up by createSession; logout clears its own cookie.
  if(!s||s.expiresAt<=new Date())return null
  return s.user
}

export async function clearSession(){
  const jar=await cookies()
  const token=jar.get(COOKIE)?.value
  if(token)await prisma.session.deleteMany({where:{tokenHash:hash(token)}})
  jar.delete(COOKIE)
}
