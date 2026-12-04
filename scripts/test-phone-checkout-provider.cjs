const assert = require('node:assert/strict');
const {test} = require('node:test');
const load = require('jiti').createJiti(__filename);
const {stripeRequest} = load('../src/lib/booking-authorisation-provider.ts');
const {STRIPE_SANDBOX_ACCOUNT} = load('../src/lib/payment-runtime.ts');

test('isolated phone key rejects unapproved operations, resources, Stripe accounts and modes', async () => {
  const original = {...process.env}, originalFetch = globalThis.fetch;
  const project = 'yfgalazccebwspcnprig', origin = 'https://qa.moveamotor.co.uk';
  Object.assign(process.env, {MOBILE_QA_MODE:'true', MOBILE_QA_DATABASE_PROJECT:project, VERCEL_ENV:'preview',
    VERCEL_PROJECT_ID:'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK', NEXT_PUBLIC_APP_URL:origin,
    POSTGRES_PRISMA_URL:`postgresql://postgres@db.${project}.supabase.co/postgres`, MOBILE_QA_STRIPE_KEY:'rk_test_LocalOnly'});
  const row = {id:'qa-phone-checkout-request-ios', jobId:'qa-phone-checkout-job-ios', activeJobId:'qa-phone-checkout-job-ios',
    quoteId:'qa-phone-checkout-quote-ios', customerId:'qa-customer-a', transporterId:'qa-phone-checkout-transporter',
    paymentEnvironment:'preview', paymentProvider:'STRIPE', pricePence:100, authorisedAmountPence:110,
    status:'AWAITING_AUTHORISATION', paymentState:'PENDING', checkoutSessionId:'cs_test_IosOnly'};
  const session = {id:row.checkoutSessionId, livemode:false, mode:'payment', amount_total:110, currency:'gbp',
    client_reference_id:row.id, metadata:{availabilityRequestId:row.id}};
  const route = 'checkout/sessions/' + session.id;
  let account = STRIPE_SANDBOX_ACCOUNT, value = session;
  const requests = [];
  globalThis.fetch = async url => {
    requests.push(String(url));
    return Response.json(String(url).endsWith('/v1/account') ? {id:account} : value);
  };
  try {
    for (const [path, body, input] of [
      [route + '/expire', {}, row], ['payment_intents/pi_123/capture', {}, row], ['refunds', {}, row],
      ['transfers', {}, row], ['checkout/sessions/cs_test_Unknown', undefined, row], [route, undefined, {...row, customerId:'qa-customer-b'}],
      [route, undefined, {...row, authorisedAmountPence:111}], [route, undefined, {...row, checkoutSessionId:'cs_live_Example'}],
      ['checkout/sessions', {mode:'payment', 'payment_intent_data[transfer_data][destination]':'acct_example'}, {...row,checkoutSessionId:null}],
    ]) await assert.rejects(stripeRequest(path, body, undefined, input));
    assert.equal(requests.length, 0);
    account='acct_Different';
    await assert.rejects(stripeRequest(route, undefined, undefined, row), /account/);
    assert.deepEqual(requests, ['https://api.stripe.com/v1/account']);
    account=STRIPE_SANDBOX_ACCOUNT;
    for (const changed of [{livemode:true}, {id:'cs_test_Wrong'}, {client_reference_id:'wrong'}, {amount_total:111},
      {currency:'eur'}, {metadata:{}}, {mode:'subscription'}]) {
      value={...session,...changed};
      await assert.rejects(stripeRequest(route,undefined,undefined,row), /does not match/);
    }
    value=session;
    assert.equal((await stripeRequest(route,undefined,undefined,row)).id,session.id);
    const before=requests.length;
    process.env.MOBILE_QA_STRIPE_KEY='rk_live_LocalOnly';
    await assert.rejects(stripeRequest(route,undefined,undefined,row));
    assert.equal(requests.length,before);
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of Object.keys(process.env)) if (!(key in original)) delete process.env[key];
    Object.assign(process.env, original);
  }
});
