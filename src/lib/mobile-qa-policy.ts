// Dedicated testing build only. Never fall back to the public database or another deployment.
export const MOBILE_QA_ORIGIN = 'https://qa.moveamotor.co.uk'
export const reviewCustomerId = 'qa-customer-a'
export const reviewTransporterId = 'qa-transporter-a'
const project = 'yfgalazccebwspcnprig'

export function reviewEnvironmentConfigured() {
  if (process.env.MOBILE_QA_MODE !== 'true' || process.env.NEXT_PUBLIC_APP_URL !== MOBILE_QA_ORIGIN ||
    process.env.MOBILE_QA_DATABASE_PROJECT !== project || process.env.VERCEL_ENV !== 'preview' ||
    process.env.VERCEL_PROJECT_ID !== 'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK') return false
  try {
    const db = new URL(process.env.POSTGRES_PRISMA_URL || '')
    return ['postgres:', 'postgresql:'].includes(db.protocol) && db.pathname === '/postgres' &&
      (db.hostname === 'db.' + project + '.supabase.co' ||
       (db.hostname.endsWith('.pooler.supabase.com') && decodeURIComponent(db.username) === 'postgres.' + project))
  } catch { return false }
}
export function reviewRequestAllowed(h: Pick<Headers,'get'>) {
  const host = new URL(MOBILE_QA_ORIGIN).host
  return reviewEnvironmentConfigured() && h.get('host') === host &&
    (!h.get('x-forwarded-host') || h.get('x-forwarded-host') === host) &&
    (!h.get('x-forwarded-proto') || h.get('x-forwarded-proto') === 'https')
}
export function sharedReviewAccount(id: string) {
  return (id === reviewCustomerId || id === reviewTransporterId) && reviewEnvironmentConfigured()
}
