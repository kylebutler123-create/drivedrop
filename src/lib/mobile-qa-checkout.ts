import {AvailabilityError} from './availability-error';
import {mobileQaConfigurationValid, mobileQaEnabled} from './mobile-qa-policy';

export const mobileQaCheckoutCustomer = 'qa-customer-a';
export const mobileQaCheckoutFixtures = (['ios', 'android'] as const).map(device => ({
  quoteId: `qa-phone-checkout-quote-${device}`,
  jobId: `qa-phone-checkout-job-${device}`,
  requestId: `qa-phone-checkout-request-${device}`,
  transporterId: 'qa-phone-checkout-transporter',
}));
export type MobileQaCheckoutFixture = typeof mobileQaCheckoutFixtures[number];

export function mobileQaCheckoutConfigured() {
  return mobileQaConfigurationValid() && process.env.MOBILE_QA_DATABASE_PROJECT === 'yfgalazccebwspcnprig' &&
    process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_PROJECT_ID === 'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK' &&
    /^(sk|rk)_test_[a-zA-Z0-9]+$/.test(process.env.MOBILE_QA_STRIPE_KEY || '');
}

export function mobileQaCheckoutFixture(id: string, kind: 'job'|'quote'|'request') {
  return mobileQaCheckoutFixtures.find(fixture => fixture[`${kind}Id`] === id);
}

export function checkoutFixtureForCustomer(actor: {id:string; role:string; accountStatus?:string}, id: string, kind: 'quote'|'request') {
  if (!mobileQaEnabled()) return undefined;
  const fixture = mobileQaCheckoutFixture(id, kind);
  if (!mobileQaCheckoutConfigured() || !fixture || actor.id !== mobileQaCheckoutCustomer ||
      actor.role !== 'CUSTOMER' || actor.accountStatus !== 'ACTIVE') {
    throw new AvailabilityError('This test checkout is unavailable.');
  }
  return fixture;
}

type Row = {id?: unknown; jobId?: unknown; quoteId?: unknown; customerId?: unknown; transporterId?: unknown;
  status?: unknown; activeJobId?: unknown; paymentProvider?: unknown; paymentEnvironment?: unknown; paymentState?: unknown;
  authorisedAmountPence?: unknown; pricePence?: unknown; bookingId?: unknown; confirmedAt?: unknown;
  checkoutSessionId?: unknown; paymentIntentId?: unknown};

export function mobileQaCheckoutRow(row: Row) {
  const fixture = typeof row?.id === 'string' && mobileQaCheckoutFixture(row.id, 'request');
  if (!fixture || row.jobId !== fixture.jobId || row.activeJobId !== fixture.jobId || row.quoteId !== fixture.quoteId ||
      row.customerId !== mobileQaCheckoutCustomer || row.transporterId !== fixture.transporterId || row.paymentProvider !== 'STRIPE' ||
      row.paymentEnvironment !== 'preview' || row.pricePence !== 100 || row.authorisedAmountPence !== 110 ||
      row.bookingId != null || row.confirmedAt != null) return false;
  if (row.checkoutSessionId != null && !/^cs_test_[a-zA-Z0-9]+$/.test(String(row.checkoutSessionId))) return false;
  return (row.status === 'AWAITING_AUTHORISATION' && row.paymentState === 'PENDING' && row.paymentIntentId == null) ||
    (row.status === 'AWAITING_TRANSPORTER' && row.paymentState === 'AUTHORISED' && row.checkoutSessionId != null &&
      /^pi_[a-zA-Z0-9]+$/.test(String(row.paymentIntentId)));
}
