// Isolated origin checks: no database, network or changes to the process environment.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const swc = require('next/dist/build/swc');

const filename = path.resolve(__dirname, '../mobile/src/lib/links.ts');
const {code} = swc.transformSync(fs.readFileSync(filename, 'utf8'), {
  filename, jsc: {parser: {syntax: 'typescript'}, target: 'es2022'}, module: {type: 'commonjs'},
});

function links(origin) {
  const module = {exports: {}};
  const env = origin === undefined ? {} : {EXPO_PUBLIC_API_ORIGIN: origin};
  new Function('process', 'module', 'exports', code)({env}, module, module.exports);
  return module.exports;
}

test('the default API and public account links both use MoveAMotor production', () => {
  const config = links();
  assert.equal(config.API_ORIGIN, 'https://moveamotor.co.uk');
  assert.equal(config.PUBLIC_ORIGIN, 'https://moveamotor.co.uk');
  assert.equal(config.IS_QA_ENVIRONMENT, false);
});

test('a reviewed preview keeps registration, password reset and help in that environment', () => {
  const origin = 'https://drivedrop-ios-test-future-9f39.vercel.app';
  const config = links(origin + '/');
  assert.equal(config.API_ORIGIN, origin);
  assert.equal(config.IS_QA_ENVIRONMENT, false);
  for (const route of ['/register', '/forgot-password', '/how-it-works', '/privacy', '/terms']) {
    assert.equal(new URL(`${config.PUBLIC_ORIGIN}${route}`).origin, origin);
  }
  assert.notEqual(config.TOKEN_KEY, links().TOKEN_KEY);
  assert.equal(config.navigationKind(origin + '/register'), 'internal');
});

test('an explicitly configured canonical origin retains production account links', () => {
  const config = links('https://moveamotor.co.uk/');
  assert.equal(config.PUBLIC_ORIGIN, 'https://moveamotor.co.uk');
  assert.equal(config.TOKEN_KEY, links().TOKEN_KEY);
});

test('the approved QA origin keeps API, public links and stored sessions isolated', () => {
  const origin = 'https://qa.moveamotor.co.uk';
  const config = links(origin + '/');
  assert.equal(config.API_ORIGIN, origin);
  assert.equal(config.PUBLIC_ORIGIN, origin);
  assert.equal(config.IS_QA_ENVIRONMENT, true);
  assert.notEqual(config.TOKEN_KEY, links().TOKEN_KEY);
  assert.notEqual(config.TOKEN_KEY, links('https://drivedrop-ios-test-future-9f39.vercel.app').TOKEN_KEY);
  assert.equal(config.webPath('/customer/dashboard'), '/customer/dashboard');
  assert.equal(config.webPath('//moveamotor.co.uk/customer/dashboard'), null);
  assert.equal(config.navigationKind(origin + '/customer/dashboard'), 'internal');
  assert.equal(config.navigationKind('https://moveamotor.co.uk/customer/dashboard'), 'blocked');
});

test('the TestFlight QA profile selects store distribution and the approved QA origin', () => {
  const config = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../mobile/eas.json'), 'utf8'));
  const profile = config.build['testflight-qa'];
  assert.equal(profile.distribution, 'store');
  assert.equal(profile.environment, 'preview');
  assert.equal(links(profile.env.EXPO_PUBLIC_API_ORIGIN).IS_QA_ENVIRONMENT, true);
});

test('Android device tests produce incrementing internal QA APKs', () => {
  const {build} = require('../mobile/eas.json');
  const qa = build['android-qa'];
  assert.equal(qa.extends, 'preview');
  assert.equal(build.preview.distribution, 'internal');
  assert.equal(build.preview.android.buildType, 'apk');
  assert.equal(qa.autoIncrement, true);
  assert.equal(qa.environment, 'preview');
  assert.equal(links(qa.env.EXPO_PUBLIC_API_ORIGIN).IS_QA_ENVIRONMENT, true);
});

test('Android delegates photo capture and declares both foreground location grants', () => {
  const {android} = require('../mobile/app.json').expo;
  assert.ok(android.blockedPermissions.includes('android.permission.CAMERA'));
  assert.ok(!android.permissions.includes('CAMERA'));
  assert.ok(android.permissions.includes('ACCESS_COARSE_LOCATION'));
  assert.ok(android.permissions.includes('ACCESS_FINE_LOCATION'));
});

test('public account links cannot be configured to an unreviewed or credential-bearing origin', () => {
  for (const origin of [
    'http://moveamotor.co.uk',
    'https://unrelated.vercel.app',
    'https://drivedrop-ios-test-future-9f39.vercel.app.evil.invalid',
    'https://name:secret@moveamotor.co.uk',
    'https://moveamotor.co.uk/register',
    'https://moveamotor.co.uk?token=secret',
    'http://qa.moveamotor.co.uk',
    'https://qa.moveamotor.co.uk:8443',
    'https://qa.moveamotor.co.uk.evil.invalid',
    'https://other.moveamotor.co.uk',
    'https://name:secret@qa.moveamotor.co.uk',
    'https://qa.moveamotor.co.uk/register',
  ]) assert.throws(() => links(origin), /canonical MoveAMotor HTTPS origin/);
});


test('website screens and ordinary form endpoints stay inside the configured environment', () => {
  const config = links('https://qa.moveamotor.co.uk');
  for (const route of ['/app', '/login', '/customer', '/transporter', '/admin', '/api/auth/logout', '/account']) {
    assert.equal(config.navigationKind(config.API_ORIGIN + route), 'internal');
  }
  assert.equal(config.navigationKind('https://moveamotor.co.uk/login'), 'blocked');
});

test('website directions and contact links open only reviewed external destinations', () => {
  const config = links();
  assert.equal(config.navigationKind('https://www.google.com/maps/dir/?api=1&destination=London'), 'external');
  assert.equal(config.navigationKind('https://maps.apple.com/?daddr=London'), 'external');
  assert.equal(config.navigationKind('https://www.google.com/maps?q=London'), 'external');
  assert.equal(config.navigationKind('mailto:support@moveamotor.co.uk'), 'email');
  assert.equal(config.navigationKind('tel:+441234567890'), 'telephone');
  for (const url of ['javascript:alert(1)', 'file:///secret', 'intent://anything', 'http://moveamotor.co.uk', 'https://www.google.com/search?q=other', 'https://maps.apple.com.evil.invalid', 'https://checkout.stripe.com:8443/pay', 'mailto:support@moveamotor.co.uk?bcc=other@example.invalid']) {
    assert.equal(config.navigationKind(url), 'blocked');
  }
});

test('embedded maps cannot navigate or launch arbitrary external applications', () => {
  const config = links();
  assert.equal(config.embeddedNavigationAllowed('https://www.google.com/maps/embed/v1/directions'), true);
  assert.equal(config.embeddedNavigationAllowed('https://www.openstreetmap.org/export/embed.html'), true);
  for (const url of ['https://www.google.com/search', 'https://www.google.com/maps/dir/', 'tel:0123456789', 'https://evil.invalid', 'https://user:secret@www.google.com/maps/embed', 'https://www.google.com:8443/maps/embed']) {
    assert.equal(config.embeddedNavigationAllowed(url), false);
  }
});

test('mobile job maps and official scrap guidance open outside the marketplace', () => {
  const {navigationKind, embeddedNavigationAllowed} = links();
  const osm = 'https://www.openstreetmap.org';
  for (const url of [
    osm + '/directions?engine=fossgis_osrm_car&route=51.512,-0.092;52.486,-1.890',
    osm + '/#map=12/51.400/-0.154',
    'https://www.gov.uk/scrapped-and-written-off-vehicles',
    'https://www.gov.uk/sold-bought-vehicle',
    'https://www.legislation.gov.uk/ukpga/1982/45/section/33A',
    'https://www.nidirect.gov.uk/articles/disposal-vehicle-end-its-life',
    'https://ico.org.uk/make-a-complaint/',
  ]) {
    assert.equal(navigationKind(url), 'external', url);
    assert.equal(embeddedNavigationAllowed(url), false);
    assert.equal(navigationKind(url, 'demo'), 'blocked');
  }
  for (const url of [osm + '/directions?redirect=other', osm + '/login',
    'https://www.gov.uk/elsewhere', 'https://ico.org.uk.evil.invalid/make-a-complaint/']) {
    assert.equal(navigationKind(url), 'blocked', url);
  }
});


const production = 'https://moveamotor.co.uk';
const qa = 'https://qa.moveamotor.co.uk';

test('demo entry appears only on an iOS production sign-in page', () => {
  const {canEnterDemo} = links();
  assert.equal(links(qa).canEnterDemo(production + '/login', 'ios'), false);
  assert.ok(canEnterDemo(production + '/login?account=transporter', 'ios'));
  assert.equal(canEnterDemo(production + '/login', 'android'), false);
  for (const url of [qa + '/login', production + '/customer', production + '/login/other',
    'https://moveamotor.co.uk.example.org/login', 'https://name@moveamotor.co.uk/login']) {
    assert.equal(canEnterDemo(url, 'ios'), false, url);
  }
});

test('demo navigation stays on the isolated website for both roles', () => {
  const {navigationKind, embeddedNavigationAllowed} = links();
  for (const path of ['/login', '/app', '/customer', '/transporter', '/api/qa/phone-checks']) {
    assert.equal(navigationKind(qa + path, 'demo'), 'internal');
  }
  for (const url of [production + '/login', 'https://checkout.stripe.com/pay',
    'https://connect.stripe.com', 'tel:0123456789', 'mailto:support@example.org',
    'https://qa.moveamotor.co.uk.example.org/login', 'https://qa.moveamotor.co.uk:8443/login',
    'https://name@qa.moveamotor.co.uk/login', 'http://qa.moveamotor.co.uk/login',
    'blob:https://qa.moveamotor.co.uk/id', 'about:blank']) {
    assert.equal(navigationKind(url, 'demo'), 'blocked', url);
    assert.equal(embeddedNavigationAllowed(url, 'demo'), false, url);
  }
  const map = 'https://www.google.com/maps/embed?place=London';
  assert.ok(embeddedNavigationAllowed(map, 'demo'));
  assert.equal(navigationKind(map, 'demo'), 'blocked');
});

test('marketplace navigation preserves checkout and continues to reject arbitrary QA links', () => {
  const {navigationKind, embeddedNavigationAllowed} = links();
  assert.equal(navigationKind(production + '/app'), 'internal');
  assert.equal(navigationKind('https://checkout.stripe.com/pay'), 'external');
  assert.equal(navigationKind(qa + '/login'), 'blocked');
  assert.equal(embeddedNavigationAllowed(qa + '/login'), false);
});
