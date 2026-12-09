import {isReviewId, reviewCustomerId, reviewTransporterId} from './mobile-qa-review';
import {qaEvidence, qaEvidenceConfigured} from './mobile-qa-evidence';
import {mobileQaCheckoutConfigured} from './mobile-qa-checkout';

/** Server-controlled QA boundary. No client header or query can enable it. */
export const MOBILE_QA_ORIGIN = 'https://qa.moveamotor.co.uk';
export const MOBILE_QA_HOST = 'qa.moveamotor.co.uk';
export const MOBILE_QA_NOTICE = 'Test environment — fake accounts and deliveries only. Payments, email, uploads and marketplace changes are disabled.';
export function mobileQaNotice() {
  if (reviewEnvironmentConfigured()) return 'This action is unavailable in the test app. The reviewer accounts can use fictional bookings and simulated payments.';
  if (mobileQaCheckoutConfigured()) return 'Test environment — fake accounts and deliveries only. Use a Stripe test card for the £1.10 checkout.' +
    (qaEvidenceConfigured() ? ' The booking photo check saves one test image.' : '');

  return qaEvidenceConfigured()
    ? 'Test environment — fake accounts and deliveries only. The booking photo check saves one test image. Payments, email and marketplace changes are disabled.'
    : MOBILE_QA_NOTICE;
}
export const mobileQaEnabled = () => process.env.MOBILE_QA_MODE === 'true';

const excludedProjects = new Set(['srqhjgrhgyyfdaxckjum', 'yozbuuvebzxitoqrvyer', 'gviakvzdhchwqbrqcpks']);
export const mobileQaFixtureIds = new Set(['qa-customer-a', 'qa-customer-b', 'qa-transporter-a', 'qa-transporter-b']);

export function mobileQaConfigurationValid() {
  if (!mobileQaEnabled() || process.env.NEXT_PUBLIC_APP_URL !== MOBILE_QA_ORIGIN) return false;
  const project = process.env.MOBILE_QA_DATABASE_PROJECT || '';
  if (!/^[a-z0-9]{20}$/.test(project) || excludedProjects.has(project)) return false;
  try {
    const db = new URL(process.env.POSTGRES_PRISMA_URL || '');
    return ['postgres:', 'postgresql:'].includes(db.protocol) &&
      (db.hostname === `db.${project}.supabase.co` ||
        (db.hostname.endsWith('.pooler.supabase.com') && decodeURIComponent(db.username) === `postgres.${project}`));
  } catch {return false;}
}

export function mobileQaHostAllowed(headers: Pick<Headers, 'get'>) {
  return headers.get('host') === MOBILE_QA_HOST &&
    (!headers.get('x-forwarded-host') || headers.get('x-forwarded-host') === MOBILE_QA_HOST) &&
    (!headers.get('x-forwarded-proto') || headers.get('x-forwarded-proto') === 'https');
}

// Review writes are confined to the dedicated preview and its isolated database.
export function reviewEnvironmentConfigured() {
  return mobileQaConfigurationValid() && process.env.MOBILE_QA_DATABASE_PROJECT === qaEvidence.project &&
    process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_PROJECT_ID === 'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK';
}
export function reviewRequestAllowed(headers: Pick<Headers, 'get'>) {
  return reviewEnvironmentConfigured() && mobileQaHostAllowed(headers);
}

export function sharedReviewAccount(userId: string) {
  return (userId === reviewCustomerId || userId === reviewTransporterId) && reviewEnvironmentConfigured();
}

const reviewerRequests = new Set([
  'PATCH /api/notifications',
  'GET /api/customer/payments/download', 'GET /api/transporter/proceeds/export', 'POST /api/reviews',
  'GET /api/address/search', 'GET /api/address/resolve',
  'GET /api/jobs/locations', 'POST /api/jobs/radius',
  'POST /api/jobs', 'PATCH /api/jobs/cancel', 'POST /api/quotes', 'DELETE /api/quotes',
  'PATCH /api/quotes/date-negotiation', 'POST /api/bookings',
  'GET /api/availability/authorise', 'HEAD /api/availability/authorise', 'POST /api/availability/authorise',
  'PATCH /api/availability', 'POST /api/bookings/messages', 'PATCH /api/bookings/messages',
  'POST /api/bookings/messages/safety', 'DELETE /api/bookings/messages', 'PATCH /api/bookings/status', 'PATCH /api/bookings/confirm-delivery',
  ...['collection','delivery'].flatMap(kind => ['GET','HEAD','POST'].map(method => `${method} /api/bookings/proof-of-${kind}`)),
]);
function reviewRouteAllowed(method: string, path: string) {
  if (reviewerRequests.has(`${method} ${path}`)) return true;
  const read = method === 'GET' || method === 'HEAD';
  const parts = path.split('/');
  if (read && parts.length === 5 && parts[1] === 'api' && parts[2] === 'bookings' && parts[4] === 'map-areas') {
    return isReviewId(parts[3], 'booking');
  }
  if (parts.length === 5 && parts[1] === 'api' && parts[2] === 'jobs' && parts[4] === 'photo') {
    return (read || method === 'PATCH') && isReviewId(parts[3], 'job');
  }
  if (read && parts.length === 5 && parts[1] === 'api' && parts[2] === 'messages' && parts[3] === 'attachments') {
    return isReviewId(parts[4], 'attachment');
  }
  return read && parts.length === 4 && parts[1] === 'api' && parts[2] === 'evidence' && isReviewId(parts[3], 'proof');
}

const reads = new Set([
  '/api/health', '/api/me', '/api/mobile/overview', '/api/my-bookings', '/api/my-jobs', '/api/my-quotes',
  '/api/jobs', '/api/disputes', '/api/notifications', '/api/messages/unread-count', '/api/bookings/messages',
  '/api/support/messages', '/api/transporter/cancelled', '/api/transporter/delivered-count', '/api/transporter/reviews',
  '/api/transporter/delivered', '/api/transporter/verification', '/api/availability', '/api/account/payout-details',
]);
const pages = new Set(['/', '/app', '/login', '/customer', '/transporter', '/account', '/messages', '/notifications',
  '/help', '/how-it-works', '/privacy', '/terms', '/transporter/quotes', '/transporter/reviews', '/transporter/delivered',
  '/payments', '/transporter/proceeds', '/transporter/verification', '/about', '/for-customers', '/for-transporters',
  '/contact', '/register', '/forgot-password', '/reset-password', '/get-quotes', '/delete-account', '/delete-account/receipt',
  '/qa/phone-checks', '/payment-return.html', '/customer/manage-requests', '/transporter/manage-deliveries',
  '/transporter/profile/qa-transporter-a', '/transporter/profile/qa-transporter-b']);
const writes = new Set(['POST /api/auth/login', 'POST /api/auth/logout', 'POST /api/mobile/login',
  'POST /api/mobile/logout', 'POST /api/mobile/open-web', 'PUT /api/account/password']);
// These handlers also enforce the signed-in customer and synthetic quote/request.
const checkoutRoutes = new Set(['POST /api/bookings', 'GET /api/availability/authorise',
  'HEAD /api/availability/authorise', 'POST /api/availability/authorise']);
// The website's approved mobile design uses these original fonts. Keep the
// preview directory restricted to the exact font files, not arbitrary pages.
const designFonts = new Set([
  '/orange-design-preview/assets/drivedrop-sans-regular.woff',
  '/orange-design-preview/assets/drivedrop-sans-bold.woff',
  '/orange-design-preview/assets/caveat.ttf',
]);

export function mobileQaRequestDecision(request: {url: string; method: string; headers: Pick<Headers, 'get'>}): null | {status: number; error: string} {
  const url = new URL(request.url);
  if (!mobileQaEnabled()) {
    // A missing flag must not turn the approved QA hostname into a normal site.
    return url.hostname === MOBILE_QA_HOST || process.env.NEXT_PUBLIC_APP_URL === MOBILE_QA_ORIGIN
      ? {status: 503, error: 'The test environment is not configured.'} : null;
  }
  if (!mobileQaConfigurationValid() || url.origin !== MOBILE_QA_ORIGIN || !mobileQaHostAllowed(request.headers)) {
    return {status: 503, error: 'The test environment is not configured for this host.'};
  }
  const path = url.pathname;
  const method = request.method.toUpperCase();
  // Never allow action POSTs, even on a permitted API URL or static filename.
  if (request.headers.get('next-action') !== null) return {status: 403, error: mobileQaNotice()};
  if (qaEvidenceConfigured() && ((method === 'POST' && path === '/api/bookings/evidence') ||
    (['GET', 'HEAD'].includes(method) && path === `/api/evidence/${qaEvidence.id}`))) return null;
  if (reviewEnvironmentConfigured() && reviewRouteAllowed(method, path)) return null;
  if (writes.has(`${method} ${path}`)) return null;
  if (checkoutRoutes.has(`${method} ${path}`) && mobileQaCheckoutConfigured()) return null;
  if (method === 'GET' || method === 'HEAD') {
    if (reads.has(path) || pages.has(path)) return null;
    if (path.startsWith('/_next/static/') || designFonts.has(path) ||
      /^\/(?:(?:mobile-app|mobile-public)\/)?[a-zA-Z0-9_-]+\.(?:svg|png|jpg|jpeg|webp|ico|woff2)$/.test(path)) return null;
  }
  return {status: 403, error: mobileQaNotice()};
}

export function assertMobileQaServiceDisabled(service: string) {
  if (mobileQaEnabled() || process.env.NEXT_PUBLIC_APP_URL === MOBILE_QA_ORIGIN) {
    throw new Error(`${service} is disabled in the test environment.`);
  }
}
