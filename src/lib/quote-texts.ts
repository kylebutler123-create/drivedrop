import type {User} from '@prisma/client'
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

export function quoteTextPreference(customer: User) {
  if (customer.role !== 'CUSTOMER' || !quoteTextsEnabled()) return undefined
  return {enabled:wantsQuoteTexts(customer.marketProfile), mobile:!!customer.verifiedMobile && customer.verifiedMobile===ukMobile(customer.phone)}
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
          customer:{select:{id:true, role:true, phone:true, verifiedMobile:true, accountStatus:true, marketProfile:true}},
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
    const recipient = ukMobile(customer.phone)
    if (!recipient || recipient !== customer.verifiedMobile) return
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
