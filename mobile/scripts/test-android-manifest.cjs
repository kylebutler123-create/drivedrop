const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const {test} = require('node:test');

test('voice notes keep recording permission without requiring Android microphone hardware', () => {
  const output = execFileSync(process.execPath, [
    require.resolve('expo/bin/cli'), 'config', '--type', 'introspect', '--json',
  ], {cwd: path.resolve(__dirname, '..'), encoding: 'utf8'});
  const {android, ios} = JSON.parse(output)._internal.modResults;
  const {manifest} = android.manifest;
  assert.ok(ios.infoPlist.NSMicrophoneUsageDescription.includes('voice note'));
  const audio = manifest['uses-permission'].filter(node => node.$['android:name'] === 'android.permission.RECORD_AUDIO');
  assert.equal(audio.length, 1);
  assert.notEqual(audio[0].$['tools:node'], 'remove');
  const mic = (manifest['uses-feature'] ?? []).filter(node => node.$['android:name'] === 'android.hardware.microphone');
  assert.deepEqual(mic.map(node => node.$['android:required']), ['false']);
  const actions = manifest.queries.flatMap(query =>
    (query.intent ?? []).flatMap(intent => (intent.action ?? []).map(action => action.$['android:name']))
  );
  assert.equal(actions.filter(name => name === 'android.media.action.IMAGE_CAPTURE').length, 1);
  const camera = manifest['uses-permission'].filter(node => node.$['android:name'] === 'android.permission.CAMERA');
  assert.deepEqual(camera.map(node => node.$['tools:node']), ['remove']);
});
