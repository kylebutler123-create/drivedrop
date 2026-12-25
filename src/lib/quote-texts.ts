import type {User} from '@prisma/client'
import {z} from 'zod'
import {ukMobile} from './uk-mobile'
import {sendSms,smsEnabled} from './sms'
export {ukMobile} from './uk-mobile'
import {prisma} from './prisma'
import {collectionDateCutoff} from './job-expiry'
import {reserveQuoteText} from './mobile-rate-limit'
import {SITE_URL} from './seo'

// A single GSM segment. No free-form input, quote details or access tokens on a lock screen.
const transportText = `MoveAMotor - You have a new transport quote. View it at ${SITE_URL}/messages or turn off quote texts in Account.`
const scrapText = `MoveAMotor - You have a new offer for your scrap vehicle. View it at ${SITE_URL}/messages or turn off alerts in Account.`

export function wantsQuoteTexts(profile: User['marketProfile']) {
  return !(profile && typeof profile === 'object' && !Array.isArray(profile) && profile.quoteTexts === false)
}

export const quoteTextsEnabled = smsEnabled

// Production first offered mobile verification on 24 Dec 2026. Later accounts
// using the email fallback still need to verify their mobile for quote texts.
const mobileLaunch = Date.parse('2026-12-24T05:08:37.429Z')
const emailFormat = z.string().email()
type Customer = Pick<User,'id'|'phone'|'verifiedMobile'|'createdAt'|'role'|'accountStatus'|'email'|'emailVerifiedAt'>

// Only for the two fixed, detail-free notices above. This eligibility must
// never grant login, recovery, announcements or marketing permissions.
async function quoteDestination(customer:Customer) {
  if (customer.role!=='CUSTOMER' || customer.accountStatus!=='ACTIVE') return null
  const mobile=ukMobile(customer.phone)
  if (!mobile) return null
  if (customer.verifiedMobile) return customer.verifiedMobile===mobile ? mobile : null
  if (process.env.VERCEL_ENV!=='production' || !(customer.createdAt?.getTime()<mobileLaunch) ||
      !customer.emailVerifiedAt) return null
  const email=customer.email.trim().toLowerCase()
  if (!emailFormat.safeParse(email).success ||
      /(?:\.(?:test|invalid|example|localhost)|@(?:.*\.)?example\.(?:org|com|net))$/.test(email)) return null

  // Check equivalent UK formats, including +44 (0) and 0044. Match the saved
  // number again in case it changed while the callback was running. Return no
  // other account's details and fail closed if another account uses the number.
  const pattern='^(0|([+]|00)?440?)'+mobile.slice(3)+'$'
  const matches=await prisma.$queryRaw<{ok:number}[]>`
    SELECT 1::int AS ok FROM public."User" AS owner
    WHERE owner.id=${customer.id} AND owner."verifiedMobile" IS NULL
      AND owner."accountStatus"='ACTIVE' AND owner.role='CUSTOMER'
      AND owner."emailVerifiedAt" IS NOT NULL
      AND regexp_replace(owner.phone,'[[:space:]()-]','','g') ~ ${pattern}
      AND NOT EXISTS (
        SELECT 1 FROM public."User" AS other
        WHERE other.id<>owner.id AND other."accountStatus"='ACTIVE'
          AND (other."verifiedMobile"=${mobile} OR
               regexp_replace(other.phone,'[[:space:]()-]','','g') ~ ${pattern})
      )`
  return matches.length===1 ? mobile : null
}

export async function quoteTextPreference(customer: User) {
  if (customer.role !== 'CUSTOMER' || !quoteTextsEnabled()) return undefined
  const destination=await quoteDestination(customer).catch(()=>null)
  return {enabled:wantsQuoteTexts(customer.marketProfile), mobile:!!destination && !!customer.verifiedMobile,
    ...(destination&&!customer.verifiedMobile?{savedMobile:true}:{})}
}

// Called after commit, only for the first INSERT of a transporter/job pair.
// Re-check the live records. A bid can be withdrawn or a customer can opt out
// between saving the quote and running the background callback.
export async function notifyNewQuote(quoteId: string) {
  if (!quoteTextsEnabled()) return
  try {
    const q = await prisma.quote.findUnique({
      where:{id:quoteId},
      select:{
        status:true, createdAt:true, expiresAt:true, transporterId:true,
        transporter:{select:{accountStatus:true,workRestricted:true}},
        job:{select:{
          status:true, transportType:true, marketHidden:true, collectionDate:true, windowEnd:true,
          customer:{select:{id:true, role:true, phone:true, verifiedMobile:true, accountStatus:true, marketProfile:true,
            createdAt:true, email:true, emailVerifiedAt:true}},
        }},
      },
    })
    const now = Date.now()
    if (!q || q.status !== 'PENDING' || now - q.createdAt.getTime() > 300_000 ||
        (q.expiresAt && q.expiresAt.getTime() <= now) ||
        q.transporter.accountStatus !== 'ACTIVE' || q.transporter.workRestricted) return
    const {job, transporterId} = q
    const customer = job.customer
    if (job.marketHidden || job.status !== 'QUOTED' ||
        (job.windowEnd ?? job.collectionDate) < collectionDateCutoff() ||
        customer.role !== 'CUSTOMER' || customer.accountStatus !== 'ACTIVE' ||
        !wantsQuoteTexts(customer.marketProfile)) return
    const recipient = await quoteDestination(customer)
    if (!recipient) return
    const blocked = await prisma.messageBlock.findFirst({where:{OR:[
      {blockerId:customer.id,blockedId:transporterId},
      {blockerId:transporterId,blockedId:customer.id},
    ]},select:{blockerId:true}})
    if (blocked || !await reserveQuoteText(quoteId,recipient)) return
    // Both alerts share the customer switch, duplicate protection and SMS budget.
    await sendSms('quotes',recipient,job.transportType === 'SCRAP' ? scrapText : transportText)
  } catch {
    // Do not log phone numbers, credentials or provider response bodies.
    // A timeout may mean acceptance, so never blindly retry a paid send.
    console.error('MoveAMotor quote text could not be confirmed')
  }
}
