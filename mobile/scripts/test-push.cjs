const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const {conversationId, trustedPage, productionOrigin, linkDevice, openThread} = require('../src/lib/conversationPush.ts');
const id = 'quote901234';
test('only conversation references may open a chat', () => {
  assert.equal(conversationId({type:'conversation', quoteId:id}),id);
  for(const value of [null, {}, {type:'other',quoteId:id}, ...['', 'bad','javascript:evil()', 'x'.repeat(72), id+"');alert(1)//"].map(quoteId=>({type:'conversation',quoteId}))]){
    assert.equal(conversationId(value), null);
  }
  assert.equal(openThread('https://example.org'), '');
});
test('only the live site is trusted', () => {
  assert.ok(trustedPage(productionOrigin+'/messages'));
  for (const url of ['http://moveamotor.co.uk','https://moveamotor.co.uk.invalid','https://qa.moveamotor.co.uk','https://elsewhere@moveamotor.co.uk','about:blank']) assert.equal(trustedPage(url),false);
});
function context(origin, nested=false) {
  const events = [], sends = [];
  const window = {dispatchEvent: event => events.push(event), ReactNativeWebView: {postMessage:()=>{}}};
  window.top = nested ? {} : window;
  const ctx = {window,location:{origin},CustomEvent:class {constructor(type,event){this.type=type;this.detail=event.detail;}},
    fetch:async (path,options)=>{sends.push([path,options]);return {json:()=>({ok:true})};}};
  return {events,sends,run:script=>vm.runInNewContext(script,ctx)};
}
test('neither nested frames nor other origins see a push token or a target', () => {
  for (const c of [context(productionOrigin,true),context('https://example.com')]) {
    c.run(openThread(id)); c.run(linkDevice('binding','android','example'));
    assert.equal(c.events.length+c.sends.length,0);
  }
});
test('exact thread opens, device binds using same-origin cookies and unregisters on denial', () => {
  const c=context(productionOrigin);
  c.run(openThread(id));
  assert.equal(c.events[0].type,'mam-chat');
  assert.equal(c.events[0].detail,id);
  for(const token of ['example',null]) {
    c.run(linkDevice('binding','ios',token));
    const [path,options]=c.sends.at(-1);
    assert.equal(path,'/api/market');
    assert.equal(options.credentials,'same-origin');
    assert.equal(options.redirect,'error');
    assert.deepEqual(JSON.parse(options.body),{action:'pushDevice',binding:'binding',platform:'ios',token});
  }
});

function registrationHarness(os) {
  const ts = require('typescript');
  const source = require('node:fs').readFileSync(require.resolve('../src/lib/useConversationPush.ts'), 'utf8');
  const js = ts.transpileModule(source, {compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText;
  const page=context(productionOrigin);
  const effects=[];
  const state={requests:0, exchanges:0, granted:true};
  const token={type:os,data:'first'};
  const sub={remove(){}};
  const expo={
    setNotificationHandler(){}, setNotificationChannelAsync:async()=>{}, AndroidImportance:{HIGH:4}, IosAuthorizationStatus:{PROVISIONAL:3},
    getLastNotificationResponse:()=>null, addNotificationResponseReceivedListener:()=>sub,
    addPushTokenListener:fn=>{state.rotate=fn;return sub;},
    getPermissionsAsync:async()=>({granted:state.granted,status:state.granted?'granted':'denied'}),
    async getDevicePushTokenAsync(){
      // iOS emits the registration event even when we requested this token.
      state.requests++;
      if(state.requests>3)return new Promise(()=>{}); // bound a runaway implementation
      state.rotate(token);
      return token;
    },
    async getExpoPushTokenAsync({devicePushToken}){
      state.exchanges++;
      const current=devicePushToken||await expo.getDevicePushTokenAsync();
      return {data:'ExponentPushToken['+current.data+']'};
    },
  };
  const modules={
    react:{useEffect:f=>effects.push(f),useRef:current=>({current})},
    'react-native':{Platform:{OS:os},AppState:{addEventListener:(_,fn)=>{state.active=fn;return sub;}}},
    'expo-constants':{expoConfig:{extra:{eas:{projectId:'test'}}}},
    'expo-notifications':expo,'./conversationPush':require('../src/lib/conversationPush.ts'),
  };
  const output={};
  vm.runInNewContext(js,{exports:output,require:name=>modules[name],setTimeout,clearTimeout});
  const hook=output.useConversationPush(true,page.run);
  effects.forEach(f=>f());
  const ready=()=>hook.receive('mam-ready:inbox-'+'e'.repeat(64)+':',productionOrigin);
  const tokens=()=>page.sends.map(([,opts])=>JSON.parse(opts.body).token);
  return {state,ready,tokens,hook};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));
for (const os of ['ios','android']) {
  test(os+' registers once even if the device echoes its token, then handles rotation and denial',async()=>{
    const {state,ready,tokens,hook}=registrationHarness(os);
    ready();await settle();
    assert.equal(state.requests,1);
    assert.equal(state.exchanges,1);
    assert.deepEqual(tokens(),['ExponentPushToken[first]']);
    state.rotate({type:os,data:'second'});
    await settle();
    assert.equal(state.requests,1);
    assert.equal(tokens().at(-1),'ExponentPushToken[second]');
    state.granted=false;
    state.active('active');await settle();
    assert.equal(tokens().at(-1),null);
    hook.reset();
    state.rotate({type:os,data:'stale'});await settle();
    assert.equal(tokens().length,3);
  });
}
