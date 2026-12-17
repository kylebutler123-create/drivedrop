const assert = require('node:assert/strict');
const {test} = require('node:test');
const vm = require('node:vm');
const {backReply, backScript, createAndroidBack} = require('../src/lib/androidBack.ts');

const origin = 'https://qa.moveamotor.co.uk';
function setup(t) {
  const actions = [];
  const scripts = [];
  const back = createAndroidBack({
    origin,
    inject: script => scripts.push(script),
    show: prompt => actions.push(prompt),
    goBack: () => actions.push('history'),
    exit: () => actions.push('exit'),
  });
  t.after(back.dispose);
  return {actions, scripts, back};
}

for (const role of ['home', 'jobs']) {
  test(role + ' tab returns home before offering to exit, ignoring stale web history', () => {
    const window = {ReactNativeWebView: {postMessage: data => replies.push(data)}};
    window.top = window;
    const replies = [];
    const home = {
      current: false,
      getAttribute: () => home.current ? 'page' : null,
      click: () => {home.current = true;},
    };
    const document = {querySelector: s => s.includes('#foot [data-a="' + role + '"]') ? home : null};
    for (const id of [1, 2]) {
      vm.runInNewContext(backScript(origin, id), {window, document, location: {origin}});
    }
    assert.deepEqual(replies, ['mam-back:1:done', 'mam-back:2:exit']);
  });
}

test('Back consumes repeats and Stay in app invalidates the exit action', t => {
  const {actions, scripts, back} = setup(t);
  assert.equal(back.press(true), true);
  assert.equal(back.press(true), true);
  assert.equal(scripts.length, 1);
  back.receive('mam-back:1:exit', origin, true);
  assert.equal(back.press(true), true);
  back.decide(1, false);
  back.decide(1, true);
  assert.deepEqual(actions, [{id: 1, kind: 'exit'}, null]);
});

test('an offline screen exits only on explicit confirmation and only once', t => {
  const {actions, back} = setup(t);
  assert.equal(back.press(false), true);
  assert.deepEqual(actions, [{id: 1, kind: 'exit'}]);
  back.decide(1, true);
  back.decide(1, true);
  assert.deepEqual(actions, [{id: 1, kind: 'exit'}, null, 'exit']);
});

test('if the page does not reply, time out to a prompt and ignore the late reply', t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const {actions, back} = setup(t);
  back.press(true);
  t.mock.timers.tick(1600);
  back.receive('mam-back:1:history', origin, true);
  assert.deepEqual(actions, [{id: 1, kind: 'exit'}]);
});

test('only the pending press from the current site can request navigation', t => {
  const {actions, back} = setup(t);
  back.press(true);
  back.receive('mam-back:1:exit', origin + '.invalid', false);
  back.receive('mam-back:2:exit', origin, false);
  back.receive('mam-back:1:constructor', origin, false);
  assert.deepEqual(actions, []);
  back.receive('mam-back:1:history', origin + '/help', true);
  back.receive('mam-back:1:exit', origin, false);
  assert.deepEqual(actions, ['history']);
  assert.equal(backReply('mam-back:1:exit', 'about:blank', origin, 1), null);
});

test('navigation cancels pending prompts and decisions', t => {
  const {actions, scripts, back} = setup(t);
  back.press(true);
  back.receive('mam-back:1:bid', origin, false);
  back.reset();
  back.decide(1, true);
  assert.deepEqual(actions, [{id: 1, kind: 'bid'}, null]);
  assert.equal(scripts.length, 1);
});

for (const kind of ['voice', 'bid', 'edits']) {
  test('discarding ' + kind + ' targets only the same form and never exits', t => {
    const {actions, scripts, back} = setup(t);
    back.press(true);
    back.receive('mam-back:1:' + kind, origin, true);
    back.decide(1, true);
    assert.deepEqual(actions, [{id: 1, kind}, null]);
    assert.equal(scripts.length, 2);
    assert.match(scripts[1], /form\[data-mm-back="1"\]/);
  });
}
