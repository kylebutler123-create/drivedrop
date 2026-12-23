import type {User} from '@prisma/client'
import {parsePhoneNumberFromString} from 'libphonenumber-js/max'
import {prisma} from './prisma'
import {collectionDateCutoff} from './job-expiry'
import {reserveQuoteText} from './mobile-rate-limit'
import {SITE_URL} from './seo'

// A single GSM segment. No free-form input, quote details or access tokens on a lock screen.
const content = `MoveAMotor - You have a new transport quote. View it at ${SITE_URL}/messages or turn off quote texts in Account.`

export function ukMobile(value: string | null) {
  if (!value || value.length > 30) return null
  const digits = value.trim().replace(/[ ()-]/g, '')
  if (!/^(?:0|(?:\+|00)?44(?:0)?)7\d{9}$/.test(digits)) return null
  const phone = parsePhoneNumberFromString(digits, {defaultCountry:'GB', extract:false})
  return phone?.country === 'GB' && phone.getType() === 'MOBILE' ? phone.number : null
}

export function wantsQuoteTexts(profile: User['marketProfile']) {
  return !(profile && typeof profile === 'object' && !Array.isArray(profile) && profile.quoteTexts === false)
}

export function quoteTextsEnabled() {
  return process.env.VERCEL_ENV === 'production' && process.env.QUOTE_SMS_ENABLED === 'true'
    && !!process.env.PURESMS_API_KEY?.trim()
}

export function quoteTextPreference(customer: User) {
  if (customer.role !== 'CUSTOMER' || !quoteTextsEnabled()) return undefined
  return {enabled:wantsQuoteTexts(customer.marketProfile), mobile:!!ukMobile(customer.phone)}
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
          customer:{select:{id:true, role:true, phone:true, accountStatus:true, marketProfile:true}},
        }},
      },
    })
    const now = Date.now()
    if (!q || q.status !== 'PENDING' || now - q.createdAt.getTime() > 300_000 ||
        (q.expiresAt && q.expiresAt.getTime() <= now) ||
        q.transporter.accountStatus !== 'ACTIVE' || q.transporter.workRestricted) return
    const {job, transporterId} = q
    const customer = job.customer
    if (job.transportType === 'SCRAP' || job.marketHidden || job.status !== 'QUOTED' ||
        (job.windowEnd ?? job.collectionDate) < collectionDateCutoff() ||
        customer.role !== 'CUSTOMER' || customer.accountStatus !== 'ACTIVE' ||
        !wantsQuoteTexts(customer.marketProfile)) return
    const recipient = ukMobile(customer.phone)
    if (!recipient) return
    const blocked = await prisma.messageBlock.findFirst({where:{OR:[
      {blockerId:customer.id,blockedId:transporterId},
      {blockerId:transporterId,blockedId:customer.id},
    ]},select:{blockerId:true}})
    if (blocked || !await reserveQuoteText(quoteId,recipient)) return
    await sendText(recipient)
  } catch {
    // Do not log phone numbers, credentials or provider response bodies.
    // A timeout may mean acceptance, so never blindly retry a paid send.
    console.error('MoveAMotor quote text could not be confirmed')
  }
}

async function sendText(recipient: string) {
  const response = await fetch('https://connect-api.divergent.cloud/sms/send', {
    method:'POST', cache:'no-store', redirect:'error', signal:AbortSignal.timeout(6000),
    headers:{'Content-Type':'application/json','X-Api-Key':process.env.PURESMS_API_KEY!.trim()},
    body:JSON.stringify({
      sender:'MoveAMotor', recipient, content, kind:'Transactional', unicode:'Deny',
      enableLinkShortening:false, messageLink:{include:false},
    }),
  })
  if (!response.ok) {
    console.error('MoveAMotor quote text rejected', response.status)
    return
  }
  const accepted = await response.json()
  if (!accepted?.id) throw new Error('Missing SMS acknowledgement')
}
