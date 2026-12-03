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
});

test('a reviewed preview keeps registration, password reset and help in that environment', () => {
  const origin = 'https://drivedrop-ios-test-future-9f39.vercel.app';
  const config = links(origin + '/');
  assert.equal(config.API_ORIGIN, origin);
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

test('public account links cannot be configured to an unreviewed or credential-bearing origin', () => {
  for (const origin of [
    'http://moveamotor.co.uk',
    'https://unrelated.vercel.app',
    'https://drivedrop-ios-test-future-9f39.vercel.app.evil.invalid',
    'https://name:secret@moveamotor.co.uk',
    'https://moveamotor.co.uk/register',
    'https://moveamotor.co.uk?token=secret',
  ]) assert.throws(() => links(origin), /canonical MoveAMotor HTTPS origin/);
});
