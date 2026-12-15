const {stripTypeScriptTypes}=require('node:module'),fs=require('node:fs');
const ts=f=>stripTypeScriptTypes(fs.readFileSync('src/'+f+'.ts','utf8')).replace(/^import .*$/gm,'').replaceAll('export default ','').replaceAll('export ','')
const source=['lib/seo','lib/market-public','app/market/route'].map(ts).join('\n')
let me={id:'fixture1',name:'Test Fixture',phone:'07700900000',email:'fixture@example.test',role:'CUSTOMER',joined:'2026-12-15T12:00:00Z'}
const data={today:'2026-12-15',me,members:[me],jobs:[],quotes:[],reviews:[],tickets:[],audit:[],blocks:[],settings:{}}
fs.mkdirSync('fixtures',{recursive:true})
fs.writeFileSync('fixtures/state.json',JSON.stringify(data))
async function fixtures(){
for(const kind of ['user','guest','preview']){
 const app=Function('process','snapshot','currentUser',source+'\nreturn {GET}')({env:{VERCEL_ENV:kind==='preview'?'preview':'production'}},async()=>kind==='user'?data:{today:data.today,me:null},async()=>null)
 for(let p of ['get-quotes','scrap-my-car','non-running-car-transport','register','for-transporters','privacy','scrap','login','customer','messages','about']){
  let html=await(await app.GET(new Request('https://moveamotor.co.uk/'+p))).text()
  if(html.includes('ad-measurement.js')===(kind==='preview'))throw Error('environment scope '+p)
  fs.writeFileSync('fixtures/'+kind+'-'+p+'.html',html)
 }
}
const nc=stripTypeScriptTypes(fs.readFileSync('next.config.ts','utf8')).replace(/^import .*$/gm,'').replace('export default nextConfig','return nextConfig')
const csp=(await Function(nc)().headers())[0].headers[0].value
fs.writeFileSync('fixtures/csp',csp)
console.log('Rendered public, account and preview fixtures. No tag controller on previews.')
}
const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process')
const origin='https://moveamotor.co.uk',tmp=fs.mkdtempSync('/tmp/ads-qa-')
const paths=['transport','scrap','TRANSPORTER','CUSTOMER']
const labels=['Az3oCJzGns0dEK-jq69F','utl5CJ_Gns0dEK-jq69F','MIZjCKLGns0dEK-jq69F','6WZUCKXGns0dEK-jq69F']
let browser
async function run(){
 await fixtures()
 execFileSync('npm',['install','--prefix',tmp,'--no-audit','--no-fund','--ignore-scripts','--fetch-retries=1','playwright-core@1.55.0','@sparticuz/chromium@140.0.0'],{stdio:'inherit'})
 process.env.AWS_EXECUTION_ENV='AWS_Lambda_nodejs22.x'
 const chromium=(await import(require.resolve('@sparticuz/chromium',{paths:[tmp]}))).default
 const pw=require(tmp+'/node_modules/playwright-core')
 browser=await pw.chromium.launch({args:chromium.args.filter(a=>a!=='--single-process'&&a!=='--disable-web-security'),executablePath:await chromium.executablePath(),headless:true})
 const errors=[]
 const csp=fs.readFileSync('fixtures/csp','utf8')
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:850},...(width<450?{isMobile:true,hasTouch:true}:{})})
  page.setDefaultTimeout(4200)
  let signed=false,ads=0,postFail=false,verifiedRole=''
  const pending=[],hits=[]
  page.on('pageerror',err=>{console.log('QA JS',err.stack.slice(0,320));errors.push(err.message)})
  page.on('console',m=>{if(m.type()==='error'&&m.text().includes('Security Policy'))console.log('QA CSP',m.text().slice(0,200))})
  await page.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url()),p=url.pathname
   if(url.origin==='https://www.googletagmanager.com'){
    assert.equal(url.pathname,'/gtm.js')
    ads++;assert.equal(url.searchParams.get('id'),'AW-18621321647')
    return route.fulfill({contentType:'text/javascript',body:'window.mockTagLoaded=true;'})
   }
   if(url.origin!==origin){hits.push(url.hostname);return route.abort()}
   if(p==='/api/market'){
    if(req.method()==='GET')return route.fulfill({json:signed?data:{me:null,today:data.today}})
    const input=req.postDataJSON()
    pending.push(input.action)
    if(input.action==='register'){verifiedRole=input.role;return route.fulfill({json:{challenge:'simulation'}})}
    if(input.action==='verify'){
     if(input.code!=='432109')return route.fulfill({status:400,json:{error:'Check code'}})
     return route.fulfill({json:{verified:true,signedIn:false}})
    }
    if(input.action==='post'&&postFail)return route.fulfill({status:400,json:{error:'QA rejected'}})
    return route.fulfill({json:{ok:true}})
   }
   if(p.startsWith('/market/'))return fs.existsSync('public'+p)?route.fulfill({path:'public'+p}):route.abort()
   const file='fixtures/'+(signed?'user-':'guest-')+p.slice(1)+'.html'
   return fs.existsSync(file)?route.fulfill({path:file,headers:{'Content-Security-Policy':csp}}):route.abort()
  })
  const go=async path=>page.goto(origin+path,{waitUntil:'load'})
  const events=()=>page.evaluate(()=> (window.dataLayer||[]).filter(a=>a[0]==='event'&&a[1]==='conversion').map(a=>a[2]))
  const testEvent=async idx=>{
   const list=await events()
   assert.equal(list.length,1)
   assert.equal(list[0].send_to,'AW-18621321647/'+labels[idx])
   assert.equal(list[0].value,0)
   assert.match(list[0].transaction_id,/^[0-9a-f-]{36}$/)
   assert(!/fixture|example.test|432109|077009|private|123XYZ/.test(JSON.stringify(list)))
   console.log('QA PASS event',paths[idx],width)
  }
  const opt=async allow=>page.locator('#mamAdChoice [value='+(allow?'allow':'decline')+']').click()
  await go('/get-quotes')
  assert.equal(await page.locator('#mamAdChoice').count(),0)
  await go('/scrap-my-car?gclid=TestABC_98')
  await page.locator('#mamAdChoice').waitFor()
  assert.equal(ads,0)
  await opt(false)
  await go('/register?role=transporter&gbraid=test')
  assert.equal(await page.locator('#mamAdChoice').count(),0)
  await page.evaluate(()=>window.MoveAMotorAds.complete('CUSTOMER'))
  assert.equal(ads,0);assert.deepEqual(await events(),[])
  await go('/privacy')
  await page.locator('[data-ad-preferences]').click()
  await opt(true)
  await go('/non-running-car-transport?gclid=TestABC_98&mail=private')
  await page.waitForFunction(()=>window.mockTagLoaded)
  assert.equal(ads,1);assert.deepEqual(await events(),[])
  const settings=await page.evaluate(()=>window.dataLayer.map(a=>Array.from(a)))
  assert.equal(settings[0][2].ad_storage,'denied')
  assert.equal(settings[1][2].ad_personalization,'denied')
  assert.equal(settings[1][2].ad_storage,'granted')
  assert.equal(settings.find(s=>s[0]==='set')[1].allow_enhanced_conversions,false)
  assert(await page.evaluate(()=>window.dataLayer.find(x=>x[0]==='set')[1].page_location.endsWith('?gclid=TestABC_98')))
  await page.locator('.hero .action').click()
  await page.locator('#name62').waitFor()
  console.log('QA PASS opt-in, opt-out, clean landing and no page conversions',width)
  for(const driver of [false,true]){
   if(driver)await go('/register?role=transporter&gclid=TestABC_98')
   await page.locator('#name62').fill('QA Fixture')
   await page.locator('#mail62').fill('fixture@example.test')
   await page.locator('#tel62').fill('07700900000')
   await page.locator('#pwd62').fill('123XYZexample')
   if(driver)await page.locator('#terms62').check()
   await page.locator('.submit62').click()
   await page.locator('#inputCode').fill('123456')
   await page.locator('#checkCode').click()
   await page.locator('.formError').first().waitFor()
   assert.equal(verifiedRole,driver?'TRANSPORTER':'CUSTOMER')
   assert.deepEqual(await events(),[])
   await page.locator('#inputCode').fill('432109')
   await page.locator('#checkCode').click()
   await page.locator('#loginForm62').waitFor()
   await testEvent(driver?2:3)
  }
  signed=true
  for(const scrap of [false,true]){
   await go(scrap?'/scrap':'/get-quotes')
   const form=page.locator('#post')
   await form.waitFor()
   if(await page.locator('[data-a=expand56]').isVisible())await page.locator('[data-a=expand56]').click()
   await form.evaluate(f=>{
    for(const [k,v] of Object.entries({from:'London',to:'Oxford',date:'2026-12-17',end:'2026-12-19',make:'QA',model:'Test',v5:'yes'})){
      if(f.elements[k])f.elements[k].value=v
    }
    const pick=f.querySelector('input[name=method][value="Open transport"]')
    if(pick){f.querySelectorAll('[name=method]').forEach(e=>e.checked=e===pick)}
   })
   const submit=()=>form.evaluate(f=>f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})))
   postFail=true;await submit()
   await page.getByText('QA rejected',{exact:true}).first().waitFor()
   assert.deepEqual(await events(),[])
   postFail=false;await submit()
   await page.waitForFunction(()=>window.dataLayer?.some(x=>x[0]==='event'))
   await testEvent(scrap?1:0)
   await go('/customer')
   assert.deepEqual(await events(),[])
  }
  signed=false
  await go('/privacy')
  await page.evaluate(()=>document.cookie='_gcl_aw=sample;Path=/;Secure')
  await page.locator('[data-ad-preferences]').click();await opt(false)
  const prior=ads
  await go('/for-transporters?wbraid=test')
  assert.equal(ads,prior)
  assert(!await page.evaluate(()=>document.cookie.includes('_gcl_aw')))
  await page.evaluate(()=>window.MoveAMotorAds.complete('scrap'))
  assert.deepEqual(await events(),[])
  assert.equal(ads,prior)
  assert.equal(hits.length,0)
  console.log('QA PASS no conversions on error, refresh or withdrawal',width)
  await page.close()
 }
 assert.deepEqual(errors,[])
 console.log('QA PASS all 4 Google Ads events with no live network calls')
}
run().catch(e=>{console.error('QA FAILED',e.stack.slice(0,900));process.exitCode=1}).finally(async()=>{await browser?.close()})
