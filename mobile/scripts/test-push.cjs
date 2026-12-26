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
