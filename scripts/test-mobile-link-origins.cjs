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
