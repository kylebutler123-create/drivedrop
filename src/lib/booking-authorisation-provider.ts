import {createHmac,timingSafeEqual} from 'node:crypto';
import {AvailabilityError} from './availability-error';
import {mobileQaCheckoutConfigured,mobileQaCheckoutFixture,mobileQaCheckoutRow,type MobileQaCheckoutFixture} from './mobile-qa-checkout';
import {assertMobileQaServiceDisabled,mobileQaEnabled,MOBILE_QA_ORIGIN} from './mobile-qa-policy';
import {assertProductionPaymentConfiguration,expectedStripePlatform,paymentEnvironment,productionAppOrigin,stripeLivemode} from './payment-runtime';
export {paymentEnvironment} from './payment-runtime';

export function authorisationProvider(fixture?:MobileQaCheckoutFixture){
 if(mobileQaEnabled() && fixture && mobileQaCheckoutConfigured() && mobileQaCheckoutFixture(fixture.requestId,'request')===fixture)return 'STRIPE';
 assertMobileQaServiceDisabled('Payments');
 const key=process.env.STRIPE_SECRET_KEY;
 if(paymentEnvironment()==='production'){
  assertProductionPaymentConfiguration();
  if(!key?.startsWith('rk_live_'))throw new AvailabilityError('Production requires a restricted Stripe live-mode key.');
 }else if(key&&!key.startsWith('sk_test_')&&!key.startsWith('rk_test_'))throw new AvailabilityError('Preview requires a Stripe test-mode key.');
 if(key){if(!process.env.STRIPE_WEBHOOK_SECRET||!process.env.CRON_SECRET)throw new AvailabilityError('Configure the Stripe webhook and payment recovery scheduler before enabling Stripe checkout.');return 'STRIPE';}
 return 'TEST';
}
export function assertNewCheckoutAllowed(fixture?:MobileQaCheckoutFixture){
 authorisationProvider(fixture);
 if(paymentEnvironment()==='production'&&process.env.STRIPE_CHECKOUT_ENABLED!=='true')throw new AvailabilityError('New booking payments are temporarily paused.');
}
type CheckoutRow = Parameters<typeof mobileQaCheckoutRow>[0];
const qaCreationFields=new Set(['mode','payment_method_types[0]','payment_intent_data[capture_method]',
 'payment_intent_data[metadata][availabilityRequestId]','payment_intent_data[metadata][environment]',
 'metadata[availabilityRequestId]','client_reference_id','line_items[0][price_data][currency]',
 'line_items[0][price_data][unit_amount]','line_items[0][price_data][product_data][name]',
 'line_items[0][quantity]','custom_text[submit][message]','success_url','cancel_url']);
export async function stripeRequest(path:string,body?:Record<string,string>,idempotencyKey?:string,row?:CheckoutRow):Promise<any>{
 const qa=mobileQaEnabled();
 const fixture=qa&&row&&mobileQaCheckoutRow(row)?mobileQaCheckoutFixture(String(row.id),'request'):undefined;
 if(authorisationProvider(fixture)!=='STRIPE')throw new AvailabilityError('Stripe is not configured.');
 if(qa){
  const allowedCreate=path==='checkout/sessions' && !row?.checkoutSessionId && body?.mode==='payment' &&
    Object.keys(body).every(field=>qaCreationFields.has(field)) && body['payment_method_types[0]']==='card' &&
    body['payment_intent_data[capture_method]']==='manual' && body['line_items[0][quantity]']==='1' &&
    body['line_items[0][price_data][unit_amount]']==='110' && body['line_items[0][price_data][currency]']==='gbp' &&
    body['metadata[availabilityRequestId]']===fixture?.requestId && body['client_reference_id']===fixture?.requestId &&
    body['payment_intent_data[metadata][availabilityRequestId]']===fixture?.requestId &&
    body['payment_intent_data[metadata][environment]']==='preview' && idempotencyKey===`availability-checkout-${fixture?.requestId}` &&
    body.success_url===`${MOBILE_QA_ORIGIN}/payment-return.html?authorisation=returned` &&
    body.cancel_url===`${MOBILE_QA_ORIGIN}/payment-return.html?authorisation=cancelled`;
  const sessionPath=`checkout/sessions/${row?.checkoutSessionId}`;
  const allowedRead=!body && row?.checkoutSessionId && (path===sessionPath || path===sessionPath+'?expand[]=payment_intent.latest_charge');
  if(!fixture || !(allowedCreate || allowedRead))throw new AvailabilityError('This Stripe operation is disabled in the test environment.');
 }
 const key=(qa?process.env.MOBILE_QA_STRIPE_KEY:process.env.STRIPE_SECRET_KEY)!;
 const headers={Authorization:`Bearer ${key}`,'Stripe-Version':'2024-06-20'};
 if(qa || paymentEnvironment()==='production'){
  const accountResponse=await fetch('https://api.stripe.com/v1/account',{headers,cache:'no-store',signal:AbortSignal.timeout(15000)});
  const account=await accountResponse.json();
  if(!accountResponse.ok||account.id!==expectedStripePlatform())throw new AvailabilityError('Stripe platform account does not match this environment.');
 }
 const response=await fetch('https://api.stripe.com/v1/'+path,{method:body?'POST':'GET',headers:{...headers,...(body?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(idempotencyKey?{'Idempotency-Key':idempotencyKey}:{})},body:body?new URLSearchParams(body):undefined,cache:'no-store',signal:AbortSignal.timeout(15000)});
 const value=await response.json();
 if(!response.ok)throw new AvailabilityError('Stripe could not complete this payment operation. Please retry or check the payment status.');
 if(qa && (!/^cs_test_[a-zA-Z0-9]+$/.test(value.id) || value.livemode!==false || value.mode!=='payment' ||
    value.client_reference_id!==fixture?.requestId || value.metadata?.availabilityRequestId!==fixture?.requestId ||
    value.currency!=='gbp' || value.amount_total!==110 || row?.checkoutSessionId && value.id!==row.checkoutSessionId)){
  throw new AvailabilityError('The Stripe test session does not match this request.');
 }
 return value;
}
export function checkoutOrigin(fixture?:MobileQaCheckoutFixture){
 if(mobileQaEnabled()){authorisationProvider(fixture);return MOBILE_QA_ORIGIN;}
 if(paymentEnvironment()==='production'){assertProductionPaymentConfiguration();return productionAppOrigin();}
 const value=process.env.STRIPE_CHECKOUT_ORIGIN||(process.env.VERCEL_BRANCH_URL?`https://${process.env.VERCEL_BRANCH_URL}`:'http://localhost:3000');
 const url=new URL(value);if(url.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(url.hostname))throw new Error('Invalid checkout origin');return url.origin;
}
export function verifyStripeEvent(raw:string,signature:string|null){
 assertMobileQaServiceDisabled('Payments');
 const secret=process.env.STRIPE_WEBHOOK_SECRET;if(!secret||!signature)throw new Error('Webhook signature required');
 const parts=signature.split(',').map(p=>p.split('='));const timestamp=parts.find(p=>p[0]==='t')?.[1];
 if(!timestamp||!/^\d+$/.test(timestamp)||Math.abs(Date.now()/1000-Number(timestamp))>300)throw new Error('Webhook timestamp invalid');
 const expected=createHmac('sha256',secret).update(`${timestamp}.${raw}`).digest();
 if(!parts.some(([k,v])=>{if(k!=='v1'||!v||!/^[a-f0-9]{64}$/i.test(v))return false;return timingSafeEqual(expected,Buffer.from(v,'hex'));}))throw new Error('Webhook signature invalid');
 assertProductionPaymentConfiguration();
 const event=JSON.parse(raw);if(event.livemode!==stripeLivemode())throw new Error('Live/test Stripe event does not match this environment');return event;
}
