const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const {test} = require('node:test');

test('the generated Android app can find a camera without requesting direct camera access', () => {
  const output = execFileSync(process.execPath, [
    require.resolve('expo/bin/cli'), 'config', '--type', 'introspect', '--json',
  ], {cwd: path.resolve(__dirname, '..'), encoding: 'utf8'});
  const {manifest} = JSON.parse(output)._internal.modResults.android.manifest;
  const actions = manifest.queries.flatMap(query =>
    (query.intent ?? []).flatMap(intent => (intent.action ?? []).map(action => action.$['android:name']))
  );
  assert.equal(actions.filter(name => name === 'android.media.action.IMAGE_CAPTURE').length, 1);
  const camera = manifest['uses-permission'].filter(node => node.$['android:name'] === 'android.permission.CAMERA');
  assert.deepEqual(camera.map(node => node.$['tools:node']), ['remove']);
});
