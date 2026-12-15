const fs=require('node:fs'),assert=require('node:assert/strict'),{stripTypeScriptTypes}=require('node:module')
const ts=p=>stripTypeScriptTypes(fs.readFileSync('src/'+p+'.ts','utf8')).replace(/^import .*$/gm,'').replaceAll('export default ','').replaceAll('export ','')
const get=Function('process','snapshot','currentUser',['lib/seo','lib/market-public','app/market/route'].map(ts).join('\n')+'\nreturn GET')({env:{VERCEL_ENV:'production'}},async u=>session,async()=>null)
const z=process.env.LOCAL_ZOD?require(process.env.LOCAL_ZOD).z:require('zod').z
let session,archive={},error=[],browser
const db={marketInbox:{findMany:async arg=>arg.where.owner.in.filter(owner=>archive[owner]).map(owner=>({owner,settings:archive[owner]})),upsert:async arg=>{archive[arg.create.owner]=arg.create.settings}},marketAudit:{create:async()=>{}}}
const {readPlacements,savePlacement}=Function('prisma','z','ensure',ts('lib/market-advertising')+'\nreturn {readPlacements,savePlacement}')(db,z,(v,msg)=>{if(!v)throw Error(msg)})
const today='2026-12-15',origin='https://moveamotor.co.uk'
const ad={brand:'Test Brand',title:'A fresh start for your car',copy:'Book a mobile valet at your home or workplace.',button:'Explore valeting',active:true,url:'https://example.test/deal?f=one&v=three',art:'car',until:''}
async function metadata(){
 assert.deepEqual(await readPlacements(undefined,today),{})
 for(const entry of [{...ad,url:'javascript:alert(1)'},{...ad,url:'http://example.test'},{...ad,url:'https://user:pass@x.test'},{...ad,until:'2026-12-12'},{...ad,title:''}]){
  await assert.rejects(()=>savePlacement(db,'admin',{slot:'dashboard',entry},today))
 }
 for(const slot of ['history','parts','camera','dashboard','business','jobs','scrap','homepage']){
  const entry=slot==='jobs'?{...ad,brand:'A & B',title:'Fuel cards for transporters',art:'card',button:'Explore fuel cards'}:{...ad}
  await savePlacement(db,'admin',{slot,entry},today)
 }
 assert.deepEqual(Object.keys(await readPlacements(undefined,today)),['homepage'])
 assert.deepEqual(Object.keys(await readPlacements('CUSTOMER',today)).sort(),['camera','dashboard','history','parts','scrap'])
 assert.deepEqual(Object.keys(await readPlacements('TRANSPORTER',today)).sort(),['business','camera','jobs','parts'])
 assert.equal(Object.keys(await readPlacements('ADMIN',today)).length,8)
 const item=archive['site:advertising:dashboard']
 item.until=today
 assert((await readPlacements('CUSTOMER',today)).dashboard)
 assert(!(await readPlacements('CUSTOMER','2026-12-16')).dashboard)
 item.active=false
 assert(!(await readPlacements('CUSTOMER',today)).dashboard)
 assert((await readPlacements('ADMIN',today)).dashboard)
 item.active=true;item.until=''
 session={today,me:null}
 for(const path of ['/advertise','/market?entry=/advertise']){
  const html=await(await get(new Request(origin+path))).text()
  assert(html.includes('href="https://moveamotor.co.uk/advertise"')&&html.includes('Advertise with us'))
 }
 const action=ts('lib/market-actions')
 const mutations=Function('ensure','savePlacement',action.slice(action.indexOf('async function run('))+';return run')((v)=>assert(v),savePlacement)
 for(const role of ['CUSTOMER','TRANSPORTER']){
  await assert.rejects(()=>mutations({user:{findUniqueOrThrow:async()=>({role})}},{id:'member'},{action:'placement',slot:'jobs',entry:ad}),{code:'ERR_ASSERTION'})
 }
 console.log('PASS production routes, validated URLs, active and expired dates, public visibility, role and edit permissions')
}
async function visitTests(){
 const {execFileSync}=require('node:child_process'),tmp=fs.mkdtempSync('/tmp/placements-qa-')
 execFileSync('npm',['install','--prefix',tmp,'--no-audit','--no-fund','--ignore-scripts','--fetch-retries=1','playwright-core@1.55.0','@sparticuz/chromium@140.0.0'],{stdio:'inherit'})
 process.env.AWS_EXECUTION_ENV='AWS_Lambda_nodejs22.x'
 const chromium=(await import(require.resolve('@sparticuz/chromium',{paths:[tmp]}))).default
 const pw=require(tmp+'/node_modules/playwright-core')
 browser=await pw.chromium.launch({args:chromium.args.filter(a=>a!=='--single-process'&&a!=='--disable-web-security'),executablePath:await chromium.executablePath(),headless:true})
 for(const width of [390,1440,320,768]){
  const page=await browser.newPage({viewport:{width,height:860},...(width<800?{isMobile:true,hasTouch:true}:{})})
  page.setDefaultTimeout(3500)
  let sent=[],third=[]
  page.on('pageerror',e=>{error.push(e.message);console.log('JS error',e.message.slice(0,185))})
  await page.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url()),path=url.pathname
   if(url.origin!==origin){
    if(url.hostname==='example.test')third.push(url.hostname)
    return route.abort()
   }
   if(path.startsWith('/market/'))return fs.existsSync('public'+path)?route.fulfill({path:'public'+path}):route.abort()
   if(path==='/api/market'){
    if(req.method()==='GET')return route.fulfill({json:session})
    const d=req.postDataJSON()
    sent.push(d)
    if(d.action==='placement'){
     await savePlacement(db,'admin',d,today)
     session.placements=await readPlacements('ADMIN',today)
    }
    return route.fulfill({json:{ok:true}})
   }
   if(req.resourceType()!=='document')return route.abort()
   const html=await(await get(new Request(req.url(),{headers:{'user-agent':req.headers()['user-agent']}}))).text()
   return route.fulfill({contentType:'text/html',body:html})
  })
  const go=async(path,role=null,show=false,n=2)=>{
   const me=role?{id:'person1',name:'Test Member',email:'user@example.test',role,joined:today,verified:true,carried:true,declared:true,business:{company:'Test Transport'}}:null
   const jobs=Array.from({length:n},(_,i)=>({id:'job'+i,car:'Ford Fiesta '+i,from:'Newbury',to:'Reading',type:'Car',run:'Runs & drives',date:'2026-12-16',end:'2026-12-18',client:role==='CUSTOMER'?'person1':null,scrap:false,method:'Any transport',methods:['Any transport'],pic:'blank',route:'unknown',created:1797363000000-i,notes:''}))
   session={today,me,jobs,members:me?[me]:[],settings:{},reviews:[],audit:[],tickets:[],blocks:[],quotes:[],placements:show?await readPlacements(role,today):{}}
   await page.goto(origin+path,{waitUntil:'load'})
   assert.equal(await page.locator('text=Could not open this page.').count(),0)
  }
  const count=async(sel,n)=>assert.equal(await page.locator(sel).count(),n,sel+' width '+width+' on '+page.url())
  const fit=async()=>assert.deepEqual(await page.locator('.revenue,.campaignForm,#scroll').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+3).map(n=>[n.className,n.scrollWidth,n.clientWidth])),[])
  await go('/')
  await count('footer a[href="/advertise"]',1)
  await go('/about')
  await page.locator('footer a[href="/advertise"]').click()
  await page.locator('.advHero').waitFor()
  await fit()
  await count('.slotPick',4)
  await page.locator('.extraPlans summary').click()
  for(const key of ['general',0,1,2,3,4,5,6]){
   await page.locator('[data-a="enquire:'+key+'"]').click()
   assert.equal(await page.locator('#advertEnquiry select').inputValue(),String(key))
   if(key===1){
    await page.locator('[name=who]').fill('Example Motor')
    await page.locator('[name=email]').fill('example@example.test')
    await page.locator('#advertEnquiry button').click()
    await page.getByText('Enquiry received',{exact:true}).waitFor()
    const payload=sent.find(x=>x.action==='contact')
    assert.equal(payload.topic,'Advertising');assert(payload.ref.includes('Available jobs · £99'))
   }
   await page.locator('#dialog .modalhead button').click()
  }
  console.log('PASS public footer, enquiry, all 7 placements and general',width)
  await go('/customer','CUSTOMER')
  await count('.revenue',0)
  assert((await page.locator('#main').innerText()).includes('Welcome back'))
  await go('/customer','CUSTOMER',true)
  await count('[data-placement=dashboard]',1)
  assert(!(await page.locator('#main').innerText()).includes('Welcome back'))
  await fit()
  if(width<761){
   await count('#post .quoteTitle',1);await count('#journey56',1)
   await page.locator('#post [name=from]').fill('Reading')
   await page.locator('#post [name=to]').fill('London')
   await page.locator('.dates56').click()
   await page.locator('#dialog').waitFor()
  }
  await go('/customer/requests','CUSTOMER',true)
  await count('.offerTile',3);await fit()
  assert.equal(await page.locator('.offerTile').first().getAttribute('rel'),'sponsored nofollow noopener noreferrer')
  await go('/transporter','TRANSPORTER')
  await count('.revenue',0)
  await count('article.job',2)
  await go('/transporter','TRANSPORTER',true)
  await count('article.job',2);await count('article.job + [data-placement=jobs] + article.job',1)
  await fit()
  await go('/transporter','TRANSPORTER',true,0);await count('.revenue',0)
  await go('/account','TRANSPORTER',true);await count('.offerTile',2);await count('[data-placement=business]',1);await fit()
  console.log('PASS dashboard fallback, quote, jobs, affiliates and account',width)
  await go('/admin','ADMIN',true)
  const open=page.locator('[data-a="z:advertising"]:visible')
  if(!await open.count())await page.locator('[data-a="z:more"]').click()
  await open.first().click()
  await count('[data-a^="editPlacement:"]',8)
  await page.locator('[data-a="editPlacement:dashboard"]').click()
  const box=page.locator('#placementForm [name=active]')
  assert(await box.isChecked());await box.uncheck()
  await page.locator('#placementForm button').click()
  await page.getByText('Placement saved.',{exact:true}).waitFor()
  assert(!archive['site:advertising:dashboard'].active)
  archive['site:advertising:dashboard'].active=true
  assert.deepEqual(third,[]);assert.deepEqual(error,[])
  console.log('PASS admin pause, no partner requests or JS errors',width)
  await page.close()
 }
}
metadata().then(()=>process.env.LOCAL_ZOD?null:visitTests()).catch(e=>{console.error(e.stack?.slice(0,1250)||e);process.exitCode=1}).finally(async()=>{if(browser)await browser.close()})
