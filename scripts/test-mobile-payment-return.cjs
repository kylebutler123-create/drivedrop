const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {test} = require('node:test');
const load = require('jiti').createJiti(__filename);
const {openBookingCheckout} = load('../src/lib/checkout-browser.ts');
const page = fs.readFileSync(require.resolve('../public/payment-return.html'), 'utf8');
const script = page.match(/<script>([\s\S]*?)<\/script>/)[1];

function returnPage(storage, outcome) {
  let redirect;
  const link = {href: '/customer?view=quotes'};
  vm.runInNewContext(script, {
    sessionStorage: storage, URLSearchParams, document: {getElementById: () => link},
    location: {search: '?authorisation=' + outcome, replace: url => {redirect = url;}},
  });
  return {redirect, link: link.href};
}

function tab() {
  const values = new Map();
  return {setItem: (key, value) => values.set(key, value), getItem: key => values.get(key) || null,
    removeItem: key => values.delete(key)};
}

test('website success and cancel return to Quotes once; installed app keeps its own page', () => {
  for (const outcome of ['returned', 'cancelled']) {
    const storage = tab(), website = '/customer?view=quotes&authorisation=' + outcome;
    let destination, opened = 0;
    try {
      globalThis.window = {sessionStorage: storage, navigator: {userAgent: 'Mobile Safari'}, location: {assign: url => {destination = url;}}};
      openBookingCheckout('https://checkout.stripe.com/test', () => {opened++;});
      assert.equal(destination, 'https://checkout.stripe.com/test');
      assert.equal(returnPage(storage, outcome).redirect, website);
      assert.equal(returnPage(storage, outcome).redirect, undefined);
      assert.equal(opened, 0);
      window.navigator.userAgent = 'WebView Mobile MoveAMotor/0.1.0';
      openBookingCheckout('https://checkout.stripe.com/test', () => {opened++;});
      assert.equal(opened, 1);
      assert.deepEqual(returnPage(tab(), outcome), {redirect: undefined, link: website});
      assert.equal(returnPage(storage, outcome).redirect, undefined);
    } finally {delete globalThis.window;}
  }
});

test('guest return exposes no account data, open redirect or browser-trusted payment result', () => {
  assert.match(page, /href="moveamotor:\/\/\/"/);
  for (const outcome of ['https://example.invalid', 'paid', '']) {
    assert.deepEqual(returnPage(tab(), outcome), {redirect: undefined, link: '/customer?view=quotes'});
  }
  assert.doesNotMatch(page, /fetch\(|document\.cookie|localStorage/);
  const blocked = {getItem: () => {throw Error('Unavailable');}};
  assert.equal(returnPage(blocked, 'returned').redirect, undefined);
  const expired = tab();
  expired.setItem('moveamotor.web-checkout-start', String(Date.now() - 25 * 3600000));
  assert.equal(returnPage(expired, 'returned').redirect, undefined);
});
