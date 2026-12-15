// Offline integration tests. Start a fresh disposable PostgreSQL and local Next
// server with synthetic users only. External mail and map requests are disabled.
// Run after a production build in a disposable Linux x64 test runner.
const {execFileSync,spawn}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const {PrismaClient}=require('@prisma/client')
const bcrypt=require('bcryptjs')
const tmp=fs.mkdtempSync('/tmp/mam-tests-'),dir=tmp+'/pg',root=tmp+'/node_modules'
const env={HOME:tmp,PATH:process.env.PATH,LANG:'C',NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1'}
const base='http://localhost:3517',db='postgresql://postgres@127.0.0.1:5517/postgres'
const run=(bin,args,opts={})=>execFileSync(bin,args,{stdio:'inherit',env,...opts})
let browser,pg,server,prisma
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function ready(fn){for(let i=0;i<60;i++){try{if(await fn())return}catch{}await wait(250)}throw Error('Service did not start')}
const testPassword=randomUUID()
async function database(){
 const folder=root+'/@embedded-postgres/linux-x64'
 const find=name=>execFileSync('find',[folder,'-type','f','-name',name],{encoding:'utf8'}).trim().split('\n')[0]
 const init=find('initdb'),postgres=find('postgres')
 console.log('QA PostgreSQL',init)
 assert(init&&postgres)
 const bin=path.dirname(init)
 const libs=path.join(bin,'../lib')
 for(const file of fs.readdirSync(libs)){
  const base=file.match(/^(.+?\.so\.\d+)\./)?.[1]
  if(base&&!fs.existsSync(libs+'/'+base))fs.symlinkSync(file,libs+'/'+base)
 }
 console.log('QA libs',fs.readdirSync(libs).filter(n=>n.includes('.so')).slice(0,28).join(','))
 const opts={env:{...env,LD_LIBRARY_PATH:libs},cwd:tmp,stdio:'inherit'}
 fs.chmodSync(tmp,0o755)
 fs.mkdirSync(dir)
 if(process.getuid()===0){fs.chownSync(dir,65534,65534);opts.uid=65534;opts.gid=65534}
 run(init,['-D',dir+'/data','-A','trust','-U','postgres','--no-locale','-E','UTF8'],opts)
 pg=spawn(postgres,['-D',dir+'/data','-k',dir,'-p','5517','-h','127.0.0.1','-F'],opts)
 prisma=new PrismaClient({datasources:{db:{url:db}}})
 await ready(()=>prisma.$queryRawUnsafe('SELECT 1'))
 run('node_modules/.bin/prisma',['db','push','--skip-generate'],{env:{...env,POSTGRES_PRISMA_URL:db}})
 const pw=await bcrypt.hash(testPassword,10)
 for(const role of ['CUSTOMER','TRANSPORTER','ADMIN']){
  await prisma.user.create({data:{email:role.toLowerCase()+'@example.test',name:role+' Test',role,passwordHash:pw,emailVerifiedAt:new Date(),emailVerificationSource:'existing-account',insuranceDeclaredAt:new Date(),insuranceDeclarationVersion:'2026-12-10'}})
 }
 // Both sign-ups fall on 2 July in London. Their alphabetical order is the reverse of sign-up order.
 for(const [name,created,restricted] of [['Zara Order','2025-07-02T13:00:00Z',true],['anna Order','2025-07-01T23:45:00Z',false]]){
  await prisma.user.create({data:{email:name.split(' ')[0]+'@example.test',role:'CUSTOMER',name,passwordHash:pw,createdAt:new Date(created),workRestricted:restricted}})
 }
 for(const [company,created] of [['West & Vale','2025-07-02T13:00:00Z'],['North & Vale','2025-07-01T23:45:00Z']]){
  await prisma.user.create({data:{email:company.split(' ')[0]+'@example.test',role:'TRANSPORTER',name:'Test courier',marketProfile:{business:company},passwordHash:pw,createdAt:new Date(created)}})
 }
 fs.writeFileSync(tmp+'/mail.cjs',`const fs=require('node:fs'),raw=global.fetch;global.fetch=async function(url,opts){
   if(String(url.url||url).startsWith('https://api.resend.com/')){
    console.log('QA email delivery to local outbox')
    const body=await new Request(url,opts).json()
    if(body.subject?.includes('verification code'))fs.writeFileSync(__dirname+'/mail',body.html)
    return Response.json({id:'local'})
   }
   if(String(url.url||url).startsWith('https://'))throw Error('External network disabled for tests')
   return raw(url,opts)
 }`)
 server=spawn(process.execPath,['--require',tmp+'/mail.cjs','node_modules/next/dist/bin/next','start','-H','localhost','-p','3517'],{env:{...env,POSTGRES_PRISMA_URL:db,VERCEL_ENV:'preview',TRANSACTIONAL_EMAILS_ENABLED:'true',RESEND_API_KEY:'fixture-only'},stdio:'inherit'})
 await ready(async()=> (await fetch(base+'/api/market')).ok)
 console.log('QA clean database ready')
}
const head={'content-type':'application/json','x-moveamotor':'web',origin:base}
async function auth(role){
 const r=await fetch(base+'/api/auth/login',{method:'POST',headers:head,body:JSON.stringify({email:role+'@example.test',password:testPassword})})
 assert.equal(r.status,200,'Login '+role+' '+await r.text())
 const cookie=r.headers.get('set-cookie').split(';')[0]
 const api=async(d,expected=200)=>{
  const res=await fetch(base+'/api/market',{method:d?'POST':'GET',headers:{...head,cookie},body:d?JSON.stringify(d):undefined})
  const data=await res.json()
  if(res.status!==expected)throw Error('QA '+role+' '+d?.action+' '+res.status+' '+data.error)
  return data
 }
 api.cookie=cookie
 return api
}
async function testMarketplace(){
 const c=await auth('customer'),t=await auth('transporter'),a=await auth('admin')
 const {today}=await c()
 const tId=(await t()).me.id
 const contact=api=>fetch(base+'/api/market?contact='+tId,{headers:{cookie:api.cookie}})
 assert.equal((await contact(c)).status,403)
 assert.equal((await contact(t)).status,403)
 assert.equal((await contact(a)).status,200)
 const details={action:'desktopProfile',name:'Transporter Test',business:'Example Logistics',phone:'07700900000',town:'Reading',businessAddress:'Private office',yearsOperating:'4',website:'example.test',companyNumber:'TEST',bio:'Transport in the UK'}
 await c(details,400)
 await t(details)
 const business={...details,action:'desktopBusiness',name:'Should be ignored',phone:'Ignored'}
 await c(business,400)
 await t(business)
 assert.equal((await t()).me.name,details.name)
 await c({action:'removeProfilePhoto',slot:'avatar'},400)
 await t({action:'removeProfilePhoto',slot:'unknown'},400)
 await t({action:'removeProfilePhoto',slot:'avatar'})
 assert.equal((await t()).members.find(m=>m.id===tId).photo,null)
 console.log('QA PASS profile controls restricted to owner and correct fields')
 assert.equal((await t()).me.business.address,details.businessAddress)
 const person=await (await contact(a)).json()
 assert.equal(person.email,'transporter@example.test')
 assert.equal(person.phone,details.phone)
 assert(!(await a()).members.some(m=>m.email||m.phone))
 console.log('QA PASS private contacts and desktop profile')
 
 const post={action:'post',from:'Reading',to:'Newbury',make:'Example',model:'Car',type:'Car',run:'Runs & drives',method:'Open transport',date:today,end:today,scrap:false}
 for(const invalid of [
  {methods:[]},
  {methods:['Open transport','Any transport']},
  {methods:['Open transport','Open transport']},
  {methods:['Open transport','Driven'],run:'Non-running'},
  {methods:['Open transport','Enclosed transport'],type:'Van'}
 ])await c({...post,...invalid},400)
 await c({...post,method:'Any'})
 const anyJob=(await t()).jobs[0]
 assert.deepEqual(anyJob.methods,['Any transport'])
 await prisma.transportJob.delete({where:{id:anyJob.id}})
 await c(post)
 await c({...post,to:'',scrap:true,model:'Van',v5:'yes',keys:'Keys available'})
 const feed=await t()
 assert.equal(feed.jobs.length,2)
 const j=feed.jobs.find(j=>!j.scrap)
 const bid={action:'bid',id:j.id,amount:'120.50',msg:'Available today'}
 await prisma.transportJob.update({where:{id:j.id},data:{collectionFrom:'12:30',collectionUntil:'13:00',windowEnd:null,marketDetails:require('@prisma/client').Prisma.DbNull}})
 await t(bid)
 assert(!JSON.stringify(await c()).includes('Private office'))
 assert(!JSON.stringify(await c()).includes('transporter@example.test'))
 let q=(await c()).quotes[0]
 assert.equal(q.price,120.50)
 assert.deepEqual((await c()).jobs.find(x=>x.id===j.id).methods,['Open transport'])
 console.log('QA PASS transport validation, legacy Any and scalar-only jobs')
 assert.equal((await c()).jobs.find(x=>x.id===j.id).hours,'12:30–13:00')
 await t({...bid,edit:q.id,revision:q.revisionIndex,amount:'110'})
 q=(await c()).quotes[0]
 await c({action:'reply',id:q.id,revision:q.revisionIndex,text:'When can you collect?'})
 await t({action:'reply',id:q.id,text:'At four.'})
 await c({action:'report',id:q.id,message:(await c()).quotes[0].log[1].id,reason:'Other'})
 await c({action:'block',id:q.id})
 await t({action:'reply',id:q.id,text:'Message should be blocked'},400)
 await c({action:'unblock',id:q.owner})
 const scrap=feed.jobs.find(j=>j.scrap)
 await t({...bid,id:scrap.id})
 const offer=(await t()).quotes.find(q=>q.job===scrap.id)
 await t({action:'withdrawBid',id:offer.id})
 await t({action:'restoreBid',id:offer.id})
 assert.equal((await a()).tickets.length,1)
 assert.equal((await a()).quotes.find(v=>v.id===q.id).log.length,0)
 assert.equal((await t()).quotes.find(v=>v.id===q.id).log.length,2)
 await c({action:'withdraw',id:j.id})
 assert((await c()).quotes.find(v=>v.id===q.id).connected)
 await c({action:'restore',id:j.id})
 const sharp=require('sharp')
 const jpeg=await sharp('public/market/vehicle1.webp').resize(128).jpeg().toBuffer()
 const portrait={action:'customerPortrait',image:'data:image/jpeg;base64,'+jpeg.toString('base64')}
 await t(portrait,400)
 await c(portrait)
 const src=(await c()).me.portrait
 assert(src.startsWith('/api/market?file='))
 const mediaFor=async who=>(await fetch(base+src,{headers:{cookie:who.cookie}})).status
 assert.equal(await mediaFor(c),200)
 assert.equal(await mediaFor(t),404)
 assert.equal(await mediaFor(a),404)
 await c({...portrait,image:null})
 assert.equal(await mediaFor(c),404)
 console.log('QA PASS private customer portrait')
 await c({...post,to:'',scrap:true,model:'Salvage',v5:'yes',keys:'Keys available'})
 await c({...post,model:'Other',image:'data:image/jpeg;base64,'+jpeg.toString('base64')})
 console.log('QA PASS post, scrap, quote, edit, conversation, reports, block, withdraw, undo, admin')
 return {c,t,a}
}
async function checkFirstPage(roles){
 const get=(api,ua='Desktop')=>fetch(base+'/account',{headers:{cookie:api?.cookie||'','user-agent':ua}})
 const read=async (api,ua)=>{
  const response=await get(api,ua)
  assert.match(response.headers.get('cache-control'),/private, no-store/)
  assert.match(response.headers.get('vary'),/Cookie/i)
  const html=await response.text()
  assert(html.includes('<main id="main"><noscript>'))
  assert(html.includes('blocking="render"'))
  assert(!html.includes(testPassword))
  if(ua&&/Mobile|iPhone|Android/i.test(ua))assert(!/transporter-desktop|customer-desktop|account-desktop/.test(html))
  assert(!html.includes('passwordHash'))
  const raw=html.match(/<script type="application\/json" id="initialMarket">([\s\S]*?)<\/script>/)?.[1]
  assert(raw&&!raw.includes('<'))
  return JSON.parse(raw)
 }
 for(const account of [roles.c,roles.t,roles.a]){
  const data=await read(account)
  assert.deepEqual(data,await account())
  for(const member of data.members){
   if(account===roles.a)assert(Number.isFinite(member.joined))
   else assert(!('joined' in member))
  }
 }
 assert.equal((await read(null)).me,null)
 for(const ua of ['iPhone Mobile','Android Mobile']){
  for(const account of [roles.c,roles.t,roles.a])assert.deepEqual(await read(account,ua),await account())
  assert.equal((await read(null,ua)).me,null)
 }
 console.log('QA PASS initial data matches the signed-in account, no guest leakage')
}
// Measure actual text lines, not just the containing block. Reuse a synthetic
// listing while checking long addresses, short places and unbroken input.
async function checkAddressLayout(page,card,width){
 await page.evaluate(()=>document.fonts.ready.then(()=>true))
 const columns=width===1440?[320,820,1120,1440]:[width]
 for(const w of columns){
  if(w!==page.viewportSize().width)await page.setViewportSize({width:w,height:850})
  // matchMedia switches the rendered card asynchronously at the desktop breakpoint.
  await page.locator(w>=1024?'#site.td .newrow':'#site:not(.td) .newrow').first().waitFor()
  await page.evaluate(()=>document.fonts.ready.then(()=>true))
  const failures=await card.locator('.routeinfo .addresses').evaluate(row=>{
   const pairs=[...row.querySelectorAll('.stopPair')]
   const labels=pairs.map(pair=>pair.querySelector('bdi'))
   const saved=labels.map(node=>node.textContent)
   const issues=[]
   if(pairs.length!==2||!saved.every(Boolean))return ['Missing route']
   try{
    for(const [type,a,b] of [
     ['town','Reading','Newbury'],['postcode','RG1 1LZ','RG14 5AN'],
     ['long','Unit 4, Westside Business Park, Worting Road, Basingstoke RG22 6NH','Station Road, Reading, Berkshire RG1 1LZ'],
     ['unbroken','A'.repeat(100),'B'.repeat(100)]
    ]){
     labels[0].textContent=a;labels[1].textContent=b
     const bounds=row.getBoundingClientRect()
     const tops=[]
     for(const [index,pair] of pairs.entries()){
      const icon=pair.querySelector('svg').getBoundingClientRect()
      const range=document.createRange()
      range.selectNodeContents(labels[index])
      const lines=[...range.getClientRects()]
      const first=lines[0]
      if(!first||first.left<=icon.right||Math.abs(first.top+first.height/2-icon.top-icon.height/2)>3)issues.push(type+' detached icon '+index)
      if(lines.some(line=>Math.abs(line.left-first.left)>1||line.right>bounds.right+1))issues.push(type+' indentation or clipping '+index)
      tops.push(icon.top)
     }
     if((type==='town'||type==='postcode')&&bounds.width>210&&Math.abs(tops[0]-tops[1])>1)issues.push(type+' unnecessary line break')
    }
   }finally{labels.forEach((node,i)=>{node.textContent=saved[i]})}
   return issues
  })
  assert.deepEqual(failures,[],'Address alignment at '+w+': '+failures.join(', '))
  console.log('QA PASS available job pin and delivery arrow',w)
 }
}
async function checkMobilePortrait(page,active,role,width){
 const picker=page.locator('#mobilePortrait'),button=page.locator('.idaccount .displayPhoto')
 const save=picker.locator('.confirmPhoto'),cancel=picker.locator('.cancelPhoto')
 const photo=async()=>{
  const s=await active()
  return role==='c'?s.me.portrait:s.members.find(m=>m.id===s.me.id).photo
 }
 const pick=async camera=>{
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),picker.locator(camera?'#takePortrait':'#choosePortrait').click()])
  await chooser.setFiles(path.resolve('public/market/vehicle1.webp'))
  await picker.locator('.portraitPreview img').waitFor()
  assert(await save.isEnabled())
 }
 assert.equal(await photo(),null)
 assert.equal(await button.getAttribute('aria-label'),'Add your photo')
 await button.locator('.pf').click()
 await picker.waitFor()
 assert.equal(await picker.locator('#portraitCamera').getAttribute('capture'),'user')
 assert.equal(await picker.locator('#portraitLibrary').getAttribute('capture'),null)
 assert(await save.isDisabled())
 assert.equal(await picker.locator('.removePhoto').isVisible(),false)
 await picker.locator('#portraitLibrary').setInputFiles({name:'bad.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')})
 await picker.locator('.hint.error').waitFor()
 assert(await save.isDisabled())
 await pick(width===390)
 await cancel.click()
 await picker.waitFor({state:'detached'})
 assert.equal(await photo(),null)
 await button.locator('.cameraBadge').click()
 await pick(width===412)
 await save.click()
 await button.locator('img').waitFor()
 const url=await photo()
 assert(url.startsWith('/api/market?file='))
 assert.equal(await button.locator('img').getAttribute('src'),url)
 await page.reload()
 await button.locator('img').waitFor()
 assert.equal(await page.locator('#heading .liveAvatar img').getAttribute('src'),url)
 assert.equal(await button.getAttribute('aria-label'),'Change your photo')
 assert(await button.locator('img').evaluate(img=>img.complete&&img.naturalWidth>0))
 if(role==='t'){
  await page.locator('[data-a="profilepane:business"]:visible').click()
  await page.locator('#dialog [data-a="profilepane:photo"]').click()
 }else await button.click()
 await picker.locator('.removePhoto').click()
 assert.equal(await save.innerText(),'Remove photo')
 await cancel.click()
 assert.equal(await photo(),url)
 await picker.locator('.removePhoto').click()
 await save.click()
 await picker.waitFor({state:'detached'})
 assert.equal(await photo(),null)
 assert.equal(await button.locator('img').count(),0)
 assert.equal(await page.locator('#heading .liveAvatar img').count(),0)
 await page.locator('.idaccount .orangeDisc').click()
 await page.locator('#dialog #details').waitFor()
 await page.locator('#dialog [data-a=close]').first().click()
 console.log('QA PASS mobile account photo chooser, camera input, cancellation, save, reload, removal and pencil',role,width)
}

// Exercise the browser's real MediaRecorder and audio player without a physical
// microphone. The only input is a tone generated inside this isolated page.
async function testBidNote(page,form,keepVoice,draft,kind,width){
 await page.evaluate(()=>{
  window.testTracks=[]
  let denied=true
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{
   if(denied){denied=false;throw new DOMException('Test denial','NotAllowedError')}
   const ctx=new AudioContext(),osc=ctx.createOscillator(),out=ctx.createMediaStreamDestination()
   osc.connect(out);osc.start();await ctx.resume()
   window.testTracks.push(...out.stream.getAudioTracks())
   window.releaseTone=()=>{osc.stop();return ctx.close()}
   return out.stream
  }})
 })
 const mic=form.getByRole('button',{name:'Record voice note'}),msg=form.locator('[name=msg]')
 const submit=form.locator('button.primary'),stop=form.getByRole('button',{name:'Stop recording'})
 const box=form.locator('.vnField'),height=async()=>(await box.boundingBox()).height
 const normal=await height()
 assert(await mic.isVisible()&&normal>50)
 assert.equal(await page.evaluate(()=>window.testTracks.length),0)
 await msg.fill(draft||'Unsent draft')
 await mic.click()
 await page.locator('#toast').filter({hasText:'Allow microphone'}).waitFor()
 assert(await msg.isEnabled()&&await submit.isEnabled())
 // Avoid covering the controls with the temporary permission warning.
 await page.locator('#toast').evaluate(el=>{el.hidden=true})
 await mic.click()
 await stop.waitFor()
 assert(await submit.isDisabled()&&await msg.isDisabled())
 assert.equal(await height(),normal)
 await form.locator('.vnBar.live time').filter({hasText:/0:0[1-9]/}).waitFor()
 await stop.click()
 const play=form.getByRole('button',{name:'Play voice note'})
 await play.waitFor()
 assert(await submit.isEnabled())
 assert.equal(await height(),normal)
 assert(await page.evaluate(()=>window.testTracks.length===1&&window.testTracks.every(t=>t.readyState==='ended')))
 await page.evaluate(()=>window.releaseTone())
 await play.click()
 await form.getByRole('button',{name:'Pause voice note'}).click()
 await play.waitFor()
 assert.equal(await form.evaluate(el=>new FormData(el).get('msg')),null)
 if(!keepVoice){
  await form.getByRole('button',{name:'Delete voice note'}).click()
  assert.equal(await msg.inputValue(),draft||'Unsent draft')
  assert.equal(await height(),normal)
  assert(await mic.isVisible())
  await msg.fill(draft)
 }
 console.log('QA PASS inline recorder, denial, playback and '+(keepVoice?'voice draft':'text recovery'),kind,width)
}

async function checkBidNote(page,sent,receiver,kind,width){
 assert(sent.voice?.startsWith('/api/market?file='))
 const card=page.locator('.quoteItem').filter({has:page.locator('[data-a="editQuote:'+sent.id+'"]')})
 const audio=card.locator('audio')
 await audio.waitFor({state:'attached'})
 assert.equal(await audio.getAttribute('src'),sent.voice)
 const received=(await receiver()).quotes.find(q=>q.id===sent.id)
 assert.equal(received.voice,sent.voice)
 assert.equal(received.msg,'')
 const res=await fetch(base+sent.voice,{headers:{cookie:receiver.cookie}})
 assert.equal(res.status,200)
 assert(res.headers.get('content-type').startsWith('audio/'))
 assert((await res.arrayBuffer()).byteLength>100)
 assert.equal((await fetch(base+sent.voice)).status,401)
 await audio.evaluate(async a=>{await a.play();a.pause()})
 console.log('QA PASS saved voice note and customer access',kind,width)
}

async function ui(roles){
 process.env.AWS_EXECUTION_ENV='AWS_Lambda_nodejs22.x'
 const chromium=(await import(require.resolve('@sparticuz/chromium',{paths:[tmp]}))).default
 const pw=require(root+'/playwright-core')
 const executable=await chromium.executablePath()
 const ld=require('node:child_process').spawnSync('ldd',[executable],{encoding:'utf8'})
 console.log('QA shared libraries',ld.stdout?.split('\n').filter(t=>t.includes('not found')).join(', '))
 browser=await pw.chromium.launch({args:chromium.args.filter(a=>a!=='--single-process' && a!=='--disable-web-security'),executablePath:executable,headless:true})
 // Synthetic signed-in job, measuring the two text runs in the browser.
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 page.setDefaultTimeout(4000)
 await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
 await page.context().addCookies([{name:roles.t.cookie.split('=')[0],value:roles.t.cookie.split('=')[1],url:base}])
 const findings=[]
 const geometry=async locator=>locator.evaluate(e=>{
  const rect=n=>{const range=document.createRange();range.selectNodeContents(n);return range.getBoundingClientRect()}
  const mini=e.querySelector('.mini31')
  const text=rect(mini.lastChild),icon=mini.querySelector('svg').getBoundingClientRect()
  const before=rect(e.firstChild),after=mini.nextSibling&&rect(mini.nextSibling)
  return [before.top-text.top,after?after.top-text.top:0,Math.round(icon.top+icon.height/2-text.top-text.height/2),e.scrollWidth-e.clientWidth]
 })
 for(const width of [320,375,390,412,760,768,820,900,980,1023,1024,1100,1180,1181,1241,1280,1440]){
  await page.setViewportSize({width,height:900})
  await page.goto(base)
  await page.locator('.newrow').first().waitFor()
  await page.evaluate(()=>document.fonts.ready)
  const toggle=page.locator('[data-a=toggleFilters]:visible').first()
  if(await toggle.isVisible())await toggle.click()
  const picker=page.locator('.methodButton31:visible').first()
  await picker.click()
  const menu=page.locator('.methodMenu31:visible').first()
  const bounds=await menu.evaluate(e=>{
   const r=e.getBoundingClientRect();const t=document.elementFromPoint(r.left+r.width*.5,r.top+30)
   return [e.scrollWidth-e.clientWidth,Math.round(Math.min(r.left,window.innerWidth-r.right)),!!t&&e.contains(t),Math.round(r.top),Math.round(r.bottom),t?.tagName,(t?.className??"").toString().slice(0,20)]
  })
  const measures=await picker.evaluate(e=>{
   const t=e.querySelector('.methodValue31'),label=t.lastChild,orig=label.textContent
   const r=['All transport types','Any transport','Driven','Open transport','Enclosed transport'].map(name=>{label.textContent=name;return e.scrollWidth-e.clientWidth})
   label.textContent=orig
   return r
  })
  await page.keyboard.press('Escape')
  if(await toggle.isVisible())await toggle.click()
  const row=page.locator('.newrow').filter({has:page.locator('.sendbid')}).first()
  const card=await geometry(row.locator('.jobmeta'))
  await row.locator('.sendbid').click()
  const quote=await geometry(page.locator('#bid>.small:has(.mini31)').first())
  const metrics={width,bounds,measures,card,quote}
  if(bounds[0]>2||bounds[1]<0||!bounds[2]||Math.max(...measures)>2||[card,quote].some(([before,after,icon,extra])=>before||after||Math.abs(icon)>3||extra>2))findings.push(metrics)
  console.log('Transport geometry',JSON.stringify(metrics))
 }
 await page.close()
 console.log('Transport geometry findings',JSON.stringify(findings))
 assert.equal(findings.length,0)
 return


}
async function main(){
 run('npm',['install','--prefix',tmp,'--no-audit','--no-fund','--ignore-scripts','--fetch-retries=1','@embedded-postgres/linux-x64@17.10.0-beta.17','playwright-core@1.55.0','@sparticuz/chromium@140.0.0'])
 await database()
 const formLogout=await fetch(base+'/api/auth/logout',{method:'POST',redirect:'manual',headers:{origin:base}})
 assert.equal(formLogout.status,303)
 const roles=await testMarketplace()
 await checkFirstPage(roles)
 try{await ui(roles)}catch(e){console.error('QA UI ERROR',e.stack.slice(0,450));process.exitCode=1}
 const send=async d=>fetch(base+'/api/market',{method:'POST',headers:head,body:JSON.stringify(d)})
 for(const role of ['CUSTOMER','TRANSPORTER']){
  const email=role.toLowerCase()+'-join@example.test'
  const form={action:'register',role,display:'QA User',email,password:testPassword,agree:true}
  assert.equal((await send(form)).status,400)
  const r=await send({...form,phone:'07700900000'})
  const body=await r.json()
  if(!r.ok)throw Error(body.error)
  const code=fs.readFileSync(tmp+'/mail','utf8').match(/code is\s+([0-9]{6})/)[1]
  const verify={action:'verify',challenge:body.challenge,email,code}
  assert.equal((await send({...verify,code:'000000'===code?'111111':'000000'})).status,400)
  assert.equal(await prisma.user.count({where:{email}}),0)
  assert.equal((await send(verify)).status,200)
  assert.equal((await send(verify)).status,400)
  assert.equal(await prisma.user.count({where:{email,emailVerifiedAt:{not:null},role}}),1)
  console.log('QA PASS verify',role,'mandatory phone, incorrect code, good code, no replay')
 }
}
main().catch(e=>{console.error('QA FAILED',e.stack.slice(0,700));process.exitCode=1}).finally(async()=>{
 if(browser)await browser.close()
 if(server)server.kill()
 if(prisma)await prisma.$disconnect()
 if(pg)pg.kill()
})
