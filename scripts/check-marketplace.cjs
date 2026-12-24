// Offline integration tests. Start a fresh disposable PostgreSQL and local Next
// server with synthetic users only. External mail and map requests are disabled.
// Run after a production build in a disposable Linux x64 test runner.
const {execFileSync,spawn}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const {PrismaClient}=require('@prisma/client')
const bcrypt=require('bcryptjs')
const checkAnnouncements=process.argv.includes('--announcements')
const checkSummary=process.argv.includes('--summary')
const checkSms=checkSummary||checkAnnouncements||process.argv.includes('--sms')
const tmp=fs.mkdtempSync('/tmp/mam-tests-'),dir=tmp+'/pg',root=process.env.MAM_TEST_MODULES||tmp+'/node_modules'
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
 pg=spawn(postgres,['-D',dir+'/data','-k','','-p','5517','-h','127.0.0.1','-F'],opts)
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
   if(String(url.url||url)==='https://connect-api.divergent.cloud/sms/send'){
    const body=await new Request(url,opts).json()
    fs.appendFileSync(__dirname+'/texts',JSON.stringify(body)+'\\n')
    if(body.content?.includes('QA decline'))return Response.json({error:'fixture'},{status:400})
    if(body.content?.includes('QA timeout'))throw Error('Simulated timeout')
    return Response.json({id:'offline-only'})
   }
   if(String(url.url||url).startsWith('https://api.resend.com/')){
    console.log('QA email delivery to local outbox')
    const body=await new Request(url,opts).json()
    fs.appendFileSync(__dirname+'/emails',JSON.stringify(body)+'\\n')
    if(body.subject?.includes('verification code'))fs.writeFileSync(__dirname+'/mail',body.html)
    return Response.json({id:'local'})
   }
   if(String(url.url||url).startsWith('https://'))throw Error('External network disabled for tests')
   return raw(url,opts)
 }`)
 server=spawn(process.execPath,['--require',tmp+'/mail.cjs','node_modules/next/dist/bin/next','start','-H','localhost','-p','3517'],{env:{...env,POSTGRES_PRISMA_URL:db,...(checkSms?{CRON_SECRET:'offline-only',VERCEL_ENV:'production',MOVEAMOTOR_SMS_ENABLED:'true',PURESMS_API_KEY:'offline-only',NEXT_PUBLIC_APP_URL:'https://example.test',TRANSACTIONAL_EMAILS_SENDER_VERIFIED:'true'}:{VERCEL_ENV:'preview'}),TRANSACTIONAL_EMAILS_ENABLED:'true',RESEND_API_KEY:'fixture-only'},stdio:'inherit'})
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
 const scoped=src+'&chatQuote='+encodeURIComponent(q.id)
 const portraitStatus=async(who,path=scoped)=>(await fetch(base+path,{headers:{cookie:who.cookie}})).status
 const replied=await t()
 assert.equal(replied.quotes.find(v=>v.id===q.id).customerPhoto,scoped)
 assert.equal(replied.quotes.find(v=>v.id===offer.id).customerPhoto,undefined)
 assert(!JSON.stringify([replied.jobs,replied.members]).includes(src))
 assert.equal(await portraitStatus(t),200)
 await c({action:'reply',id:q.id,audio:'data:audio/mp4;base64,AAAAGGZ0eXBpc29tAAAAAGlzb20='})
 const voiceChat=(await t()).quotes.find(v=>v.id===q.id)
 assert(voiceChat.log.every(m=>Number.isFinite(m.createdAt)))
 assert.equal(voiceChat.customerPhoto,scoped)
 assert.equal(await portraitStatus(t),200)
 assert.equal(await portraitStatus(t,src+'&chatQuote='+offer.id),404)
 assert.equal(await portraitStatus(a),404)
 assert.equal(await mediaFor(t),404)
 await c({action:'block',id:q.id})
 assert.equal(await portraitStatus(t),404)
 await c({action:'unblock',id:tId})
 assert.equal(await portraitStatus(t),200)
 // Remove this synthetic audio probe before the UI checks exercise real recordings.
 const probe=await prisma.marketMessage.delete({where:{id:voiceChat.log.at(-1).id}})
 await prisma.marketMedia.delete({where:{id:probe.audioId}})
 assert.equal(await portraitStatus(t),200)
 await c({...portrait,image:null})
 assert.equal(await portraitStatus(t),404)
 assert.equal((await t()).quotes.find(v=>v.id===q.id).customerPhoto,undefined)
 assert.equal(await mediaFor(c),404)
 console.log('QA PASS customer photo restricted to the replied-to conversation, including text-only replies')
 await c({...post,to:'',scrap:true,model:'Salvage',v5:'yes',keys:'Keys available'})
 await c({...post,model:'Other',image:'data:image/jpeg;base64,'+jpeg.toString('base64')})
 console.log('QA PASS post, scrap, quote, edit, conversation, reports, block, withdraw, undo, admin')
 return {c,t,a}
}
async function checkPublicSearch(roles){
 const paths=['/','/get-quotes','/scrap-my-car','/non-running-car-transport','/for-customers','/for-transporters','/how-it-works','/about','/contact','/help','/privacy','/terms']
 const seen=new Set()
 for(const path of paths){
  const res=await fetch(base+path)
  assert.equal(res.status,200,path)
  const html=await res.text()
  const title=html.match(/<title>([^<]+)<\/title>/)?.[1]
  console.log('QA public route',path,title,html.match(/rel="canonical" href="([^"]+)"/)?.[1])
  assert(title&&!seen.has(title)&&title.includes('MoveAMotor'),path+' title')
  seen.add(title)
  assert(html.includes('rel="canonical" href="https://moveamotor.co.uk'+(path==='/'?'':path)+'"'),path+' canonical')
  assert.match(html,/<meta name="description" content="[^"]{45,}"/)
  assert.match(html,/<meta name="robots" content="noindex,nofollow"/,'Keep previews out of search')
  assert.match(html,/<h1>[^<]+<\/h1>/)
  const visible=html.replace(/<noscript>[\s\S]*?<\/noscript>/g,'')
  for(const href of ['/get-quotes','/scrap-my-car','/non-running-car-transport','/for-transporters']){
   if(href!==path)assert(visible.includes('href="'+href+'"'),path+' link to '+href)
  }
  assert(!html.includes('@example.test'))
 }
 for(const path of ['/login','/register','/account','/messages','/customer/requests','/transporter','/scrap','/admin','/get-quotes']){
  const html=await (await fetch(base+path,{headers:{cookie:roles.c.cookie}})).text()
  assert(html.includes('noindex,nofollow')&&!html.includes('rel="canonical"'),path+' private')
 }
 console.log('QA PASS 12 public pages, canonical links, preview robots, first HTML and private account boundaries')
}
async function checkFirstPage(roles){
 await checkPublicSearch(roles)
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

async function checkReplyButtons(page){
 const row=page.locator('#reply')
 await row.locator('.cvMic').waitFor()
 const boxes=await row.evaluate(form=>['.photoButton','#compose','.cvMic'].map(sel=>{
  const {top,height}=form.querySelector(sel).getBoundingClientRect()
  return [top,height]
 }))
 assert.deepEqual(boxes[0],boxes[1])
 assert.deepEqual(boxes[2],boxes[1])
}

// Exercise the browser's real MediaRecorder and audio player without a physical
// microphone. The only input is a tone generated inside this isolated page.
async function testBidNote(page,form,keepVoice,draft,kind,width){
 await page.evaluate(()=>{
  window.testTracks=[]
  let denied=true
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{
   if(denied){denied=false;throw new DOMException('Test denial','NotAllowedError')}
   if(window.delayMic)await new Promise(resolve=>{window.openMic=resolve})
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
 if(kind==='quote'&&width===390){
  // Release while a slow microphone request is still outstanding. It must
  // remain cancellable and start exactly once when permission arrives.
  await page.evaluate(()=>{window.delayMic=true})
  const cancel=form.getByRole('button',{name:'Cancel microphone request'})
  await mic.click()
  await cancel.waitFor()
  assert(await submit.isDisabled()&&await msg.isDisabled())
  await cancel.click()
  await page.evaluate(()=>window.openMic())
  await page.waitForFunction(()=>window.testTracks.length===1&&window.testTracks[0].readyState==='ended')
  await page.evaluate(async()=>{await window.releaseTone();window.testTracks=[]})
  assert(await mic.isVisible()&&await submit.isEnabled())
  await mic.click({delay:480})
  await cancel.waitFor()
  assert.equal(await height(),normal)
  await page.evaluate(()=>{window.delayMic=false;window.openMic()})
 }else await mic.click()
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
  for(const cancel of [true,false]){
   await mic.scrollIntoViewIfNeeded()
   const box=await mic.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
   await page.mouse.move(x,y)
   await page.mouse.down()
   await form.locator('.vnSlide').waitFor()
   assert(await submit.isDisabled())
   assert.equal(await height(),normal)
   await page.waitForTimeout(600)
   if(cancel)await page.mouse.move(x-104,y,{steps:5})
   await page.mouse.up()
   if(cancel)await page.locator('#toast').evaluate(el=>{el.hidden=true})
   else{
    await play.waitFor()
    assert(await form.isVisible())
    await form.getByRole('button',{name:'Delete voice note'}).click()
   }
   await mic.waitFor()
   assert(await page.evaluate(()=>window.testTracks.every(t=>t.readyState==='ended')))
   await page.evaluate(()=>window.releaseTone())
   assert.equal(await msg.inputValue(),draft)
   assert(await submit.isEnabled())
  }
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
 const player=card.locator('.cvPlayer')
 assert(await card.locator('.cvAvatar').isVisible())
 assert(await audio.evaluate(a=>a.hidden&&!a.controls))
 assert(await player.locator('.cvTrack i').count()>0)
 assert(await player.getByRole('slider',{name:'Voice note position'}).isVisible())
 const play=player.getByRole('button',{name:'Play voice note'})
 await play.click()
 await player.getByRole('button',{name:'Pause voice note'}).click()
 await play.waitFor()
 assert(await audio.evaluate(a=>a.paused))
 console.log('QA PASS saved quote waveform, playback and customer access',kind,width)
}

async function ui(roles){
 process.env.AWS_EXECUTION_ENV='AWS_Lambda_nodejs22.x'
 const chromium=(await import(require.resolve('@sparticuz/chromium',{paths:[tmp]}))).default
 const pw=require(root+'/playwright-core')
 const executable=await chromium.executablePath()
 const ld=require('node:child_process').spawnSync('ldd',[executable],{encoding:'utf8'})
 console.log('QA shared libraries',ld.stdout?.split('\n').filter(t=>t.includes('not found')).join(', '))
 browser=await pw.chromium.launch({args:chromium.args.filter(a=>a!=='--single-process' && a!=='--disable-web-security'),executablePath:executable,headless:true})
 const errors=[]
 for(const width of [390,412,1440]){
  for(const [role,account] of Object.entries({guest:null,...roles})){
   const phone=width<=760
   const ua=width===390?'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1':'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36'
   const page=await browser.newPage({viewport:{width,height:850},...(phone?{userAgent:ua,isMobile:true,hasTouch:true}:{})})
   page.setDefaultTimeout(6000)
   if(width===412)await page.setExtraHTTPHeaders({'sec-ch-ua-mobile':'?1'})
   let marketReads=0
   page.on('request',r=>{if(r.method()==='GET'&&r.url()===base+'/api/market')marketReads++})
   {
    await page.addInitScript(()=>{
     // Sample every frame during page entry, including delayed downloads.
     const check=()=>{
      const main=document.getElementById('main')
      if(main&&getComputedStyle(main).visibility==='visible'&&main.innerText.includes('Compare UK vehicle transport quotes and scrap offers. Agree the price and collection directly.'))console.error('Unexpected holding page')
      requestAnimationFrame(check)
     }
     requestAnimationFrame(check)
    })
    page.on('console',m=>{if(m.text()==='Unexpected holding page')errors.push('Unexpected holding page')})
   }
   page.on('response',r=>{if(r.request().method()==='POST')console.log('QA submit',r.status(),r.request().headers().origin)})
   page.on('requestfailed',r=>{if(r.method()==='POST')console.log('QA submission transport error',new URL(r.url()).pathname,r.failure()?.errorText)})
   page.on('pageerror',e=>{console.log('QA JS error',e.stack.slice(0,270));errors.push(e.message)})
   await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
   await page.route('https://tile.openstreetmap.org/**',r=>r.fulfill({contentType:'image/png',body:fs.readFileSync('public/market/pin.png')}))
   if(phone)await page.route('**/market/market.js*',async route=>{await wait(230);await route.continue()})
   // Session cookies are revoked on sign-out. Use a fresh login for each phone.
   const active=phone&&['c','t'].includes(role)?await auth(role==='c'?'customer':'transporter'):account
   if(active)await page.context().addCookies([{name:active.cookie.split('=')[0],value:active.cookie.split('=')[1],url:base}])
   const click=k=>page.locator((phone&&k==='account'?'#foot ':'')+'[data-a="'+k+'"]:visible').first().click()
   let step='opening'
   try{
    await page.goto(base)
    await page.locator('#heading > *').first().waitFor({state:'attached'})
    const inspect=async name=>{
     step=name
     const text=await page.locator('body').innerText()
     assert(!/sample date|Reset preview|private preview|undefined|sample voice|demo email|Jamie Taylor/i.test(text))
     const overflow=await page.locator('#scroll').evaluate(el=>el.scrollWidth-el.clientWidth)
     if(overflow>3)throw Error('Horizontal overflow '+overflow)
    }
    const checkLabel=async (selector,colour='rgb(255, 255, 255)')=>{
     const label=page.locator(selector).first()
     assert.equal(await label.evaluate(el=>getComputedStyle(el).color),colour,selector)
     for(const stroke of await label.locator('svg[stroke="currentColor"]').evaluateAll(nodes=>nodes.map(el=>getComputedStyle(el).stroke)))assert.equal(stroke,colour,selector+' icon')
    }
    await inspect('home')
    assert.equal(await page.locator('#site.cd').count(),Number(role==='c'&&!phone))
    if(phone)assert.equal(await page.locator('[src*="customer-desktop"],[href*="customer-desktop"]').count(),0)
    assert.equal(await page.locator('#site.td').count(),Number(role==='t'&&!phone))
    if(phone)assert.equal(await page.locator('[src*="transporter-desktop"],[href*="transporter-desktop"]').count(),0)
    assert.equal(marketReads,0,'First render should use initial session data')
    assert(!await page.locator('html.opening').count())
    if(role==='c'||role==='t'){
     assert.equal(await page.locator('#heading .links [data-a=scrap] svg,#heading .links [data-a=post] svg').count(),0)
     assert.equal(await page.locator('#foot [data-a=scrap] svg').count(),1)
     assert.equal(await page.locator('#foot button:has(svg)').count(),5)
     if(width<=760){
      assert(await page.locator('#foot [data-a=scrap] svg').isVisible())
      await page.locator('#heading .alertBell').click()
      await page.locator('#mobileHeaderMenu .viewall').waitFor()
      await page.locator('#heading .start').click()
      const menu=page.locator('#mobileHeaderMenu.profileMenu')
      assert.equal(await menu.locator('.menuAction').count(),3)
      assert.deepEqual(await menu.locator('.menuAction').allTextContents(),['Manage account','Help & support','Sign out'])
      await menu.locator('.displayPhoto').click()
      await page.locator('#mobilePortrait').waitFor()
      await click('close')
      assert.equal(await menu.count(),0)
     }
    }
    const nav=async k=>{step=k;await click(k);await inspect(k)}
    if(role==='guest'){
     if(phone)await checkLabel('.premiumQuoteButton')
     step='public landing pages'
     for(const [path,intent] of [['/get-quotes','quote'],['/scrap-my-car','scrap'],['/non-running-car-transport','non-running']]){
      assert(await page.locator('footer a[href="'+path+'"]').first().isVisible(),path+' discovery link')
      await page.locator('footer a[href="'+path+'"]').first().click()
      await page.locator('main .hero .action').waitFor()
      assert.equal(new URL(page.url()).pathname,path)
      assert.equal(await page.locator('h1').count(),1)
      assert.equal(await page.locator('main .hero .action').getAttribute('href'),'/register?request='+intent)
      for(const w of width===1440?[320,390,768,912,1024,1440]:[width]){
       await page.setViewportSize({width:w,height:850})
       await page.evaluate(()=>document.fonts.ready)
       assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' overflow '+w)
       assert(await page.locator('main .hero .action').isVisible())
      }
      if(intent==='scrap'){
       await page.locator('main .hero .action').click()
       await page.locator('#name62').waitFor()
       await click('sign62')
       await page.locator('#mail62').waitFor()
       assert(new URL(page.url()).searchParams.get('request')==='scrap')
       assert.equal(await page.locator('link[rel=canonical]').count(),0)
      }
      await page.goto(base)
      await page.locator('#heading > *').first().waitFor({state:'attached'})
     }
     console.log('QA PASS mobile and desktop guide links, navigation, buttons and fit',width)
     await nav('m29:login')
     await checkLabel('.submit62')
     await nav('join62')
     await checkLabel('.submit62')
     await nav('a62:1')
     await page.locator('[name=agree]').waitFor()
     await checkLabel('.submit62')
     await nav('z:terms')
     step='register and verify'
     await page.goto(base+'/non-running-car-transport')
     await page.locator('.hero .action').click()
     await page.locator('#name62').waitFor()
     assert(new URL(page.url()).searchParams.get('request')==='non-running')
     if(width>760){await click('a62:1');await page.locator('#terms62').check()}
     await page.locator('#name62').fill('User Example')
     await page.locator('#mail62').fill('signup'+width+'@example.test')
     await page.locator('#tel62').fill('07700900000')
     await page.locator('#pwd62').fill(testPassword)
     await page.locator('.submit62').click()
     await page.locator('#inputCode').waitFor()
     await checkLabel('#checkCode')
     const value=fs.readFileSync(tmp+'/mail','utf8').match(/code is\s+([0-9]{6})/)[1]
     await page.locator('#inputCode').fill(value)
     await page.locator('#checkCode').click()
     await click('finishJoin')
     await page.locator('[data-a="account"]:visible').first().waitFor()
     if(phone)assert.equal(await page.locator('#post').evaluate(f=>new FormData(f).get('run')),'Non-running')
     else await page.locator('.newrow').first().waitFor()
    }
    if(role==='c'){
     step='signed-in service links'
     const checkRun=()=>page.locator('#post').evaluate(f=>new FormData(f).get('run'))
     await page.goto(base+'/scrap-my-car')
     await page.locator('.hero .action').click()
     await page.locator('#post[data-scrap]').waitFor()
     await page.goto(base+'/non-running-car-transport')
     await page.locator('.hero .action').click()
     await page.locator('#post').waitFor()
     assert.equal(await checkRun(),'Non-running')
     assert.equal(await page.locator('link[rel=canonical]').count(),0)
     await page.goto(base)
     await page.locator('#heading > *').first().waitFor({state:'attached'})
     console.log('QA PASS registration, non-runner preselection and signed-in scrap and transport forms',width)
    }
    if(role==='c'){
     if(phone){
      await page.setViewportSize({width:1120,height:520})
      assert.equal(await page.locator('#site.cd,.cdRoot').count(),0)
      await page.setViewportSize({width,height:850})
     }
     if(!phone){
      await page.locator('.dashboard .welcome').waitFor()
      for(const w of [1023,1024,1120,1280,1440]){
       await page.setViewportSize({width:w,height:850})
       if(w===1023)await page.locator('.cdRoot').first().waitFor({state:'detached'})
       else await page.locator('.dashboard .welcome').waitFor()
       await inspect('customer dashboard '+w)
      }
      await nav('cd:menu')
      await nav('cd:notifications')
      await nav('account')
      assert.equal(await page.locator('.cover .headcopy button').count(),0)
      assert.equal(await page.locator('.cover .editPhoto .camera').count(),1)
      await nav('cd:editCard:details')
      const inline=page.locator('#details.inlineCard')
      await inline.locator('[name=name]').fill('Customer Example')
      await inline.locator('[name=phone]').fill('07700900123')
      await page.locator('.cover .editPhoto .avatar').click()
      await page.locator('#cdPortrait').setInputFiles(path.resolve('public/market/vehicle1.webp'))
      await page.locator('#cdSavePortrait').click()
      await page.locator('.cover .avatar img').waitFor()
      await page.locator('#heading .identity .avatar img').waitFor()
      assert.equal(await inline.locator('[name=name]').inputValue(),'Customer Example')
      await inline.locator('[type=submit]').click()
      await page.locator('.cover h1').filter({hasText:'Customer Example'}).waitFor()
      assert.equal((await active()).me.phone,'07700900123')
      await nav('cd:editCard:details')
      await inline.locator('[name=name]').fill('Discard this')
      await nav('cd:cancelEdit:details')
      assert.equal(await page.locator('.cover h1').innerText(),'Customer Example')
      await nav('cd:personal')
      await nav('cd:portrait')
      await page.locator('#cdPortrait').setInputFiles(path.resolve('public/market/vehicle1.webp'))
      await page.locator('#cdSavePortrait').click()
      await page.locator('.personal .avatar img').waitFor()
      await click('cd:portrait')
      await click('cd:askRemovePortrait')
      await click('cd:removePortrait')
      await page.locator('#overlay').waitFor({state:'hidden'})
      assert.equal((await active()).me.portrait,null)
      await nav('cd:support')
      await click('cd:contact')
      await page.locator('#contact26').waitFor()
      await click('close')
      await nav('mine')
      const colour=async selector=>page.locator(selector).first().evaluate(el=>getComputedStyle(el).backgroundColor)
      assert.equal(await colour('.pagetitle [data-a=post]'),'rgb(255, 100, 20)')
      for(const type of ['Transport','Scrap']){
       await nav('cd:filter:'+type)
       const compare=page.locator('.endrow .btn').filter({hasText:'Compare'}).first()
       assert.equal(await compare.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(11, 33, 68)')
       await checkLabel('.request .btn.navy')
       await compare.click()
       await inspect('compare '+type)
       assert.equal(await colour('.offer .navy'),'rgb(11, 33, 68)')
       await page.locator('.offer .link').first().click()
       await page.locator('.publicgrid').waitFor()
       await nav('cd:return')
       await page.locator('.compareGrid').waitFor()
       await page.locator('.offer .navy').first().click()
       await page.locator('.talkpane #compose').waitFor()
       assert.equal(await page.locator('.threadrow.current.new').count(),0)
       await page.locator('.talkhead .tdStar').click()
       await page.locator('.talkhead .tdStar.saved').waitFor()
       await page.locator('.talkhead .tdStar').click()
       await page.locator('.talkhead .tdStar:not(.saved)').waitFor()
       await page.locator('#jobSelect').selectOption({index:1})
       await inspect('filtered inbox')
       await page.locator('#jobSelect').selectOption('0')
       await nav('mine')
      }
     }
     await nav('mine');await nav('inbox');await page.locator('.mailrows [data-a^="open:"]:visible').first().click();await inspect('thread')
     if(phone)await checkReplyButtons(page)
     if(width<=760)await click('back')
     if(!phone){
      await page.locator('.talkjob').getByText('Collection window',{exact:false}).first().waitFor()
      const pos=async selector=>page.locator(selector).first().boundingBox()
      assert(Math.abs((await pos('#jobSelect')).y-(await pos('#chips button')).y)<6)
      await page.locator('#query').fill('no match 12349')
      await click('showall')
      await nav('folder:star')
      await nav('folder:all')
     }
     await nav('account')
     if(phone){
      await checkLabel('.idaccount .orangeDisc')
      await nav('profilepane:personal')
      await checkLabel('#details .primary')
      await click('close')
     }
     else{
      for(const key of ['personal','security','notifications','support','tickets','terms','privacy'])await nav('cd:'+key)
      await nav('scrap')
      await page.locator('#post [name=make]').fill('QA')
      await click('window')
      await checkLabel('.datecell .chosenDate')
      await checkLabel('.calActions .primary')
      await click('applyDays')
      const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('cd:replace-photo')])
      await chooser.setFiles(path.resolve('public/market/vehicle1.webp'))
      await page.locator('.preview-car').waitFor()
      assert.equal(await page.locator('.preview-car').getAttribute('src'),await page.locator('.uploader img').getAttribute('src'))
      assert.equal(await page.locator('#post [name=make]').inputValue(),'QA')
      await click('cd:unattach')
      assert.equal(await page.locator('.preview-car').count(),0)
      console.log('QA PASS customer desktop dashboard, comparisons, conversations, account and scrap photo')
     }
     await nav('scrap')
     if(phone)await checkLabel('.sfSubmit')
     await nav('home')
     if(phone){
      await checkLabel('#post .next56')
      await click('window')
      await checkLabel('.datecell .chosenDate')
      await checkLabel('.calActions .primary')
      await click('applyDays')
     }else await nav('post')
     step='post form'
     const form=page.locator('#post')
     if(!phone){
      assert.deepEqual(await form.locator('.vehicle-data [name]').evaluateAll(a=>a.map(x=>x.name)),['make','model','run','reg'])
      await click('window')
      await checkLabel('.datecell .chosenDate')
      await checkLabel('.calActions .primary')
      await click('applyDays')
      const [file]=await Promise.all([page.waitForEvent('filechooser'),click('cd:replace-photo')])
      await file.setFiles(path.resolve('public/market/vehicle1.webp'))
      await page.locator('.preview-car').waitFor()
      assert.equal(await page.locator('.preview-car').getAttribute('src'),await page.locator('.uploader img').getAttribute('src'))
     }
     await form.locator('[name=from]').fill('Reading')
     await form.locator('[name=to]').fill('Newbury')
     if(!phone){
      await form.locator('[name=run]').selectOption('Non-running')
      assert.equal(await form.locator('[name=method][disabled]').count(),2)
      await form.locator('[name=run]').selectOption('Runs & drives')
      for(const w of [1024,1100,1280,1440]){
       await page.setViewportSize({width:w,height:850})
       await inspect('quote layout '+w)
       assert.equal(await page.locator('.quote-main .pickBody31').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+3).length),0,'vehicle control overflow at '+w)
      }
      await page.setViewportSize({width:1023,height:850})
      await page.locator('.quote-layout').waitFor({state:'detached'})
      await page.setViewportSize({width:1440,height:850})
      await page.locator('.quote-layout').waitFor()
      assert.equal(await form.locator('[name=from]').inputValue(),'Reading')
      assert.equal(await page.locator('.preview-car').count(),1)
      console.log('QA PASS landscape phones, customer photos and filters, 1023 to 1440px quote controls and draft preservation')
     }
     if(width<760&&await form.locator('[data-a=expand56]').isVisible())await click('expand56')
     step='choose multiple transport types'
     const choose=name=>form.locator('.method31 .pick31').filter({has:page.locator('input[value="'+name+'"]')}).click()
     const selected=()=>form.evaluate(f=>new FormData(f).getAll('method'))
     await choose('Enclosed transport')
     assert.deepEqual(await selected(),['Open transport','Enclosed transport'])
     await choose('Any transport')
     assert.deepEqual(await selected(),['Any transport'])
     await choose('Driven')
     assert.deepEqual(await selected(),['Driven'])
     await form.locator('[name=run]').selectOption('Non-running')
     assert.deepEqual(await selected(),['Open transport'])
     await form.locator('[name=run]').selectOption('Runs & drives')
     await choose('Open transport')
     assert(await form.locator('button.lg').isDisabled())
     await choose('Open transport')
     await choose('Enclosed transport')
     if(!phone)assert((await page.locator('#summary').innerText()).includes('Open transport or Enclosed transport'))
     await form.locator('.pick31 input:checked').first().dispatchEvent('change')
     if(phone)await checkLabel('#post button[type=submit]')
     await form.locator('[name=make]').fill('Test')
     await form.locator('[name=model]').fill('Model'+width)
     await form.locator('button:not([type]),button[type=submit]').last().click()
     // Wait for the saved card, not the live copy in the form's summary.
     const posted=phone?page:page.locator('.request .req')
     await posted.getByText('Test Model'+width,{exact:true}).first().waitFor()
     if(phone){
      const actions=posted.locator('.minejob .q27actions :is(.editQuote,.pill.peach)')
      assert(await actions.count()>0)
      for(const action of await actions.all()){
       assert.deepEqual(await action.evaluate(el=>{
        const s=getComputedStyle(el)
        return [s.color,s.backgroundColor,s.borderTopColor]
       }),['rgb(9, 31, 67)','rgb(255, 255, 255)','rgb(174, 192, 212)'])
      }
     }
     if(!phone){
      await page.locator('.request .req').filter({hasText:'Test Model'+width}).locator('img.local').waitFor()
      await nav('scrap')
      await page.locator('#post [name=from]').fill('Newbury')
      await page.locator('#post [name=make]').fill('QA')
      await page.locator('#post [name=model]').fill('Scrap')
      await page.locator('#post [name=v5]').selectOption('yes')
      await page.locator('#post button[type=submit]').click()
      await posted.getByText('QA Scrap',{exact:true}).first().waitFor()
      console.log('QA PASS posted customer transport and scrap requests in My requests')
     }
    }
    if(role==='t'){
     step='job opens the matching conversation'
     const replied=page.locator('.newrow').filter({has:page.locator('.jobcta [data-a^="open:"]')}).first()
     const replyJob=await replied.locator('[data-map]').getAttribute('data-map')
     const conversation=(await active()).quotes.find(q=>q.job===replyJob&&q.connected)
     assert(conversation)
     await replied.getByRole('button',{name:/^In messages/}).click()
     assert.equal(await page.locator('#reply').getAttribute('data-id'),conversation.id)
     assert.equal(await page.locator('.talkjob [data-map]').getAttribute('data-map'),replyJob)
     await click('jobs')
     if(phone){
      await page.setViewportSize({width:1120,height:520})
      await page.locator('.newrow').first().waitFor()
      assert.equal(await page.locator('#site.td,.tdRoot').count(),0)
      await checkLabel('.newrow .sendbid')
      await page.setViewportSize({width,height:850})
      await checkLabel('#nearby .primary')
      await checkLabel('.newrow .sendbid')
     }
     step='filter one job by either accepted type'
     const postedJobs=(await account()).jobs.filter(j=>j.car==='Test Model'+width)
     assert.equal(postedJobs.length,1)
     assert.deepEqual(postedJobs[0].methods,['Open transport','Enclosed transport'])
     if(phone)await click('toggleFilters')
     const picker=page.locator((phone?'#moreFilters':'#nearby')+' .methodFilter31')
     const listed=page.locator('.newrow').filter({hasText:postedJobs[0].car})
     for(const [name,count] of [['Enclosed transport',1],['Driven',0],['Any transport',0],['Open transport',1],['All transport types',1]]){
      await picker.locator('.methodButton31').click()
      assert.equal(await picker.locator('[role=option] .transportMark svg:visible').count(),5)
      await picker.getByRole('option',{name,exact:true}).click()
      assert.equal(await listed.count(),count,name+' filter at '+width)
      assert(await picker.locator('.methodButton31').evaluate(b=>b.scrollWidth<=b.clientWidth+2),'filter label fits at '+width)
     }
     assert.equal(await listed.locator('.jobmeta .mini31').count(),2)
     if(phone)await click('toggleFilters')
     console.log('QA PASS multi-select, eligibility, saved selections and all transport filters',width)
     const card=page.locator('.newrow').first()
     step='available job pin and address'
     await checkAddressLayout(page,card,width)
     if(!phone){
      await page.locator('.newrow .tdVehicle').first().click()
      await page.locator('.tdLargePhoto img').waitFor()
      await click('close')
     }
     step='listing map'
     const map=card.locator('[aria-label="Route map loaded"]')
     await map.waitFor()
     const box=await map.boundingBox()
     assert(box.width>70&&box.height>50)
     await card.locator('.mapTap').click()
     await page.locator('.routeLarge[aria-label="Route map loaded"]').waitFor()
     await page.keyboard.press('Escape')
     await page.locator('[data-a^="bid:"]:visible').first().click()
     await inspect('send quote')
     const bidForm=page.locator('#bid')
     assert.equal(await bidForm.locator('[data-a=record], #recordClip, .notice').count(),phone?0:3)
     assert.equal((await bidForm.innerText()).includes('Your quote goes to the customer'),!phone)
     assert(await bidForm.locator('[name=amount][required]').isVisible())
     assert(await bidForm.locator('textarea[name=msg]:not([required])').isVisible())
     assert.equal(await bidForm.locator('.vnMic').count(),phone?1:0)
     if(phone)assert(await bidForm.locator('.vnField + .btn.primary').isVisible())
     await checkLabel('#bid .btn.primary')
     await page.locator('#bid .mapTap').click()
     await page.locator('.routeDialog button').click()
     assert(await bidForm.isVisible())
     if(phone){
      step='submit compact quote'
      const job=await bidForm.getAttribute('data-id')
      const msg=width===390?'Available this afternoon':''
      await bidForm.locator('[name=amount]').fill('145.50')
      step='quote voice note'
      const withVoice=width===412
      await testBidNote(page,bidForm,withVoice,msg,'quote',width)
      await bidForm.locator('.btn.primary').click()
      await page.locator('.quoteItem .money').filter({hasText:'£145.50'}).first().waitFor()
      const sent=(await active()).quotes.find(q=>q.job===job&&q.active)
      assert(sent&&sent.price===145.50)
      if(withVoice)await checkBidNote(page,sent,roles.c,'quote',width)
      else assert(sent.msg===msg&&sent.voice===null)
      step='job opens the matching pending quote'
      await click('jobs')
      const quoted=page.locator('.newrow').filter({has:page.locator('[data-map="'+job+'"]')})
      await quoted.getByRole('button',{name:/^Quote sent · £145\.50/}).click()
      const target=page.locator('.quoteItem.landing')
      assert.equal(await target.locator('.editQuote').getAttribute('data-a'),'editQuote:'+sent.id)
      assert(await target.evaluate(card=>card===document.activeElement))
      assert(await target.locator('.money').evaluate(el=>{
       const price=el.getBoundingClientRect(),view=el.closest('#scroll').getBoundingClientRect()
       return price.top>=view.top&&price.bottom<=view.bottom
      }))
      await checkLabel('.quoteItem.landing .editQuote','rgb(9, 31, 67)')
      assert.deepEqual(await target.locator('.editQuote').evaluate(el=>{
       const s=getComputedStyle(el)
       return [s.backgroundColor,s.borderTopColor,s.borderTopWidth]
      }),['rgb(255, 255, 255)','rgb(174, 192, 212)','1px'])
      await click('editQuote:'+sent.id)
      await checkLabel('#bid .btn.primary')
      assert.equal(await bidForm.locator('[data-a=record], #recordClip').count(),0)
      assert(await bidForm.locator('.vnInput .vnMic').isVisible())
      assert.equal(Number(await bidForm.locator('[name=amount]').inputValue()),sent.price)
      assert.equal(await bidForm.locator('textarea[name=msg]').inputValue(),sent.msg||'')
      assert.equal(await bidForm.locator('.vnBar.ready').isVisible(),withVoice)
      if(withVoice){
       assert.equal(await bidForm.locator('.vnField audio').getAttribute('src'),sent.voice)
       await bidForm.locator('.vnRemove').click()
       assert(await bidForm.locator('.vnBar.ready').isHidden())
      }
      await click('close')
      await active({action:'withdrawBid',id:sent.id})
     }else await click('close')
     console.log('QA PASS transport quote form',width)
     await nav('quotes')
     if(!phone){
      await click('td:tab:2')
      assert(await page.locator('.quoteItem').count()>0)
      await click('td:tab:1')
      assert.equal(await page.locator('.quoteItem').count(),0)
      await click('td:tab:0')
     }
     await nav('inbox')
     await page.locator('.mailrows [data-a^="open:"]:visible').first().click()
     if(phone){
      const voice=page.locator('#reply .cvMic')
      await checkReplyButtons(page)
      await page.locator('#compose').fill('Draft reply')
      assert(await voice.isHidden())
      assert(await page.locator('#reply .primary').isVisible())
      await checkLabel('#reply .primary')
      await page.locator('#compose').fill('')
      await voice.waitFor()
      // testBidNote installed a synthetic microphone for this isolated page.
      const id=await page.locator('#reply').getAttribute('data-id')
      const thread=async()=>(await active()).quotes.find(x=>x.id===id).log
      const count=(await thread()).length
      for(const cancel of [true,false]){
       const box=await voice.boundingBox()
       const x=box.x+box.width/2,y=box.y+box.height/2
       await page.mouse.move(x,y)
       await page.mouse.down()
       await page.locator('#reply[data-note="recording"] time').filter({hasText:/0:0[1-9]/}).waitFor()
       if(cancel)await page.mouse.move(x-100,y,{steps:5})
       await page.mouse.up()
       await page.locator('#reply[data-note=""] .cvMic').waitFor()
       await page.evaluate(()=>window.releaseTone())
       assert(await page.evaluate(()=>window.testTracks.every(t=>t.readyState==='ended')))
       const messages=await thread()
       assert.equal(messages.length,cancel?count:count+1)
       if(cancel)continue
       const src=messages.at(-1).voice
       assert(src.startsWith('/api/market?file='))
       const row=page.locator('#log .cvEntry.cvMine.cvHasVoice').last()
       await row.locator('.cvAvatar').waitFor()
       assert.match(await row.locator('.cvSent').innerText(),/^\d{2}:\d{2}$/)
       assert.equal(await row.locator('.cvSent').getAttribute('datetime'),new Date(messages.at(-1).createdAt).toISOString())
       assert(await page.locator('#log .cvDay time').count()>0)
       const probe=await fetch(base+src,{headers:{cookie:roles.c.cookie,range:'bytes=0-1'}})
       assert.equal(probe.status,206)
       assert.equal((await probe.arrayBuffer()).byteLength,2)
       assert.equal((await fetch(base+src,{headers:{range:'bytes=0-1'}})).status,401)
       await page.locator('#log .own .cvPlayer button').last().click()
       await page.locator('#log .own .cvPlayer [aria-label="Pause voice note"]').last().click()
      }
      // A tap frees the user's hand. Neither Stop nor previewing can send the recording.
      const review=page.locator('#reply[data-note="review"]')
      for(const discard of [true,false]){
       if(discard){
        // A release while the mic is opening must not discard or auto-send.
        await page.evaluate(()=>{window.delayMic=true})
        await voice.click({delay:480})
        await page.locator('#reply[data-toggle="true"][data-note="starting"] .cvDelete').waitFor()
        await page.evaluate(()=>{window.delayMic=false;window.openMic()})
       }else await voice.click()
       await page.locator('#reply[data-toggle="true"][data-note="recording"] time').filter({hasText:/0:0[1-9]/}).waitFor()
       await page.locator('#reply .cvStop').click()
       await review.waitFor()
       await page.evaluate(()=>window.releaseTone())
       assert(await page.evaluate(()=>window.testTracks.every(t=>t.readyState==='ended')))
       await review.getByRole('button',{name:'Play voice note'}).click()
       await review.getByRole('button',{name:'Pause voice note'}).click()
       assert.equal((await thread()).length,count+1)
       await review.locator(discard?'.cvDelete':'.cvSendNote').click()
       await page.locator('#reply[data-note=""] .cvMic').waitFor()
       assert.equal((await thread()).length,discard?count+1:count+2)
      }
      await click('back')
      console.log('QA PASS Messages voice note control',width)
     }else{
      for(const k of ['#heading','.mailpanel','.talkpane','.replybox'])assert(await page.locator(k).first().isVisible(),k)
      await page.locator('.talkhead .tdStar').click()
      await page.locator('.talkhead .tdStar.saved').waitFor()
      await page.locator('.talkhead .tdStar').click()
      await page.locator('.talkhead .tdStar:not(.saved)').waitFor()
      await page.locator('#query').fill('non-existent')
      await page.locator('.neutralPane').waitFor()
     }
     await nav('scrap')
     if(!phone){
      await page.locator('#nearby [name=within]').selectOption({label:'50 miles'})
      assert.equal(await page.locator('#nearby [name=within]').inputValue(),'50 miles')
      await click('clear')
      await page.locator('#msort').selectOption({label:'Newest request'})
      await click('clear')
     }
     await page.locator('.scrapPic .scrapMark').first().waitFor()
     assert.equal(await page.locator('.scrapPic .mapTap, .scrapPic [data-map]').count(),0)
     assert.equal(await page.locator('.scrapPic .photoScrapBadge').first().innerText(),'Scrap')
     step='new scrap offer'
     if(phone)await checkLabel('.scrapCTAs .primary')
     await page.locator('.scrapCard [data-a^="bid:"]:visible').first().click()
     await bidForm.locator('.buytitle').waitFor()
     assert(await bidForm.locator('.buytitle .scrapMark').isVisible())
     assert(await bidForm.locator('.buytitle .photoScrapBadge').isVisible())
     await checkLabel('#bid .btn.primary')
     assert.equal(await bidForm.locator('.offerHelp, [data-a=record], #recordClip').count(),phone?0:3)
     const amount=bidForm.locator('input[name=amount]')
     assert.equal(await bidForm.locator('.vnMic').count(),phone?1:0)
     const message=bidForm.locator('textarea[name=msg]')
     assert(await message.isVisible())
     assert.equal(await message.getAttribute('required'),null)
     if(phone){
      assert.match(await bidForm.locator('label:has(input[name=amount])').innerText(),/^Your offer for the vehicle\s*£\s*$/)
      assert(await bidForm.locator('.vnField + .priceTotal').isVisible())
     }
     await amount.fill('350')
     assert.equal(await bidForm.locator('#sellerGets').innerText(),'£350')
     await amount.fill('285.50')
     assert.equal(await bidForm.locator('#sellerGets').innerText(),'£285.50')
     assert((await bidForm.locator('.priceTotal').innerText()).includes('No collection fee'))
     if(phone){
      step='send mobile scrap offer'
      const job=await bidForm.getAttribute('data-id')
      const msg=width===390?'Can collect on Friday':''
      step='scrap voice note'
      const withVoice=width===390
      await testBidNote(page,bidForm,withVoice,msg,'scrap',width)
      await bidForm.getByRole('button',{name:'Send offer'}).click()
      await page.locator('.quoteItem .money').filter({hasText:'£285.50'}).first().waitFor()
      const sent=(await active()).quotes.find(q=>q.job===job&&q.active)
      assert(sent&&sent.price===285.50)
      if(withVoice)await checkBidNote(page,sent,roles.c,'scrap',width)
      else assert(sent.msg===msg&&sent.voice===null)
      step='filter pending quotes and open the matching scrap offer'
      assert.equal(await page.locator('#quoteSelect span').innerText(),'All')
      for(const kind of ['scrap','all','transport']){
       await click('quoteMenu')
       await click('quoteKind:'+kind)
       assert.equal(await page.locator('#quoteSelect').getAttribute('data-chosen'),kind)
       assert(await page.locator('#quoteMenu').isHidden())
       if(kind==='scrap')assert.equal(await page.locator('.quoteItem .mapTap').count(),0)
       assert.equal(await page.locator('.quoteItem [data-a="editQuote:'+sent.id+'"]').count(),kind==='transport'?0:1)
      }
      await click('scrap')
      const offer=page.locator('.scrapCTAs [data-a="viewQuote:'+sent.id+'"]')
      assert.equal(await offer.innerText(),'Offer sent · £285.50')
      assert.equal(await offer.evaluate(b=>getComputedStyle(b).backgroundColor),'rgb(255, 255, 255)')
      await offer.click()
      const selectedOffer=page.locator('.quoteItem.landing')
      assert.equal(await selectedOffer.locator('.editQuote').getAttribute('data-a'),'editQuote:'+sent.id)
      assert(await selectedOffer.locator('.photoScrapBadge').isVisible())
      assert(await selectedOffer.locator('.scrapMark').isVisible())
      await checkLabel('.quoteItem.landing .editQuote','rgb(9, 31, 67)')
      assert.deepEqual(await selectedOffer.locator('.editQuote').evaluate(el=>{
       const s=getComputedStyle(el)
       return [s.backgroundColor,s.borderTopColor,s.borderTopWidth]
      }),['rgb(255, 255, 255)','rgb(174, 192, 212)','1px'])
      await click('editQuote:'+sent.id)
      assert(await bidForm.locator('.offerHelp').isVisible())
      assert.equal(await bidForm.locator('[data-a=record], #recordClip').count(),0)
      assert(await bidForm.locator('.vnInput .vnMic').isVisible())
      assert.equal(Number(await amount.inputValue()),sent.price)
      assert.equal(await message.inputValue(),sent.msg||'')
      assert.equal(await bidForm.locator('.vnBar.ready').isVisible(),withVoice)
      if(withVoice)assert.equal(await bidForm.locator('.vnField audio').getAttribute('src'),sent.voice)
      await page.evaluate(()=>{window.testTracks=[];window.delayMic=true})
      await bidForm.locator('.vnMic').click()
      await bidForm.locator('.vnCancel').waitFor()
      assert(await bidForm.locator('button.primary').isDisabled())
      await click('close')
      await page.evaluate(()=>{window.delayMic=false;window.openMic()})
      await page.waitForFunction(()=>window.testTracks.some(t=>t.readyState==='ended')&&window.testTracks.every(t=>t.readyState==='ended'))
      await page.evaluate(()=>window.releaseTone())
      await active({action:'withdrawBid',id:sent.id})
     }else await click('close')
     console.log('QA PASS scrap offer form',width)
     await nav('account')
     assert.equal(await page.locator('.tdRoot .sidebar').isVisible(),!phone)
     assert.equal(await page.locator('.transacc').isVisible(),phone)
     if(!phone){
      for(const w of [1023,1024,1120,1280,1440]){
       await page.setViewportSize({width:w,height:850})
       await page.locator(w===1023?'.transacc':'.tdRoot .sidebar').waitFor()
       await inspect('account '+w)
      }
      await click('td:menu')
      await click('alerts')
      await page.getByRole('heading',{name:'Notifications'}).waitFor()
      await click('close')
      await nav('td:editCard:details')
      await page.locator('#details [name=name]').fill('Unsaved Name')
      await nav('td:editCard:desktopBusiness')
      const biz=page.locator('#desktopBusiness.inlineCard')
      await biz.locator('[name=business]').fill('Inline Logistics')
      await biz.locator('summary').click()
      await biz.locator('[name=town]').fill('Reading and Newbury')
      for(const w of [1024,1120,1280,1440]){
       await page.setViewportSize({width:w,height:850})
       await inspect('inline profile '+w)
       assert(await page.locator('.inlineCard').evaluateAll(nodes=>nodes.length===2&&nodes.every(n=>n.scrollWidth<=n.clientWidth+2)))
      }
      await biz.locator('[type=submit]').click()
      await page.locator('.cover h1').filter({hasText:'Inline Logistics'}).waitFor()
      assert.equal(await page.locator('#details [name=name]').inputValue(),'Unsaved Name')
      assert.equal((await active()).me.name,'Transporter Test')
      await nav('td:cancelEdit:details')
      await nav('td:editCard:desktopBusiness')
      await biz.locator('[name=business]').fill('Discard company')
      await nav('td:editCard:details')
      await page.locator('#details [name=name]').fill('Transporter Example')
      await page.locator('#details [type=submit]').click()
      await page.locator('#details').waitFor({state:'detached'})
      assert.equal((await active()).me.name,'Transporter Example')
      assert.equal(await biz.locator('[name=business]').inputValue(),'Discard company')
      await nav('td:cancelEdit:desktopBusiness')
      assert.equal(await page.locator('.cover h1').innerText(),'Inline Logistics')
      assert.equal(await page.locator('.gallery .frame').count(),3)
      await page.locator('.cover .editPhoto .camera').click()
      await page.locator('#tdPhoto').setInputFiles(path.resolve('public/market/vehicle1.webp'))
      await page.locator('[data-a="td:save:driver"]:enabled').click()
      await page.locator('.cover .avatar img').waitFor()
      await page.locator('.cover .editPhoto').click()
      await click('td:askremove:driver')
      await click('td:remove:driver')
      await page.locator('.cover .avatar img').waitFor({state:'detached'})
      console.log('QA PASS independent inline saves, drafts, cancellation, desktop display photos and gallery')
      await nav('td:business')
      await page.locator('#desktopBusiness [name=business]').fill('Example Transport')
      await page.locator('#desktopBusiness [type=submit]').click()
      await page.locator('.identity b').filter({hasText:'Example Transport'}).waitFor()
      assert.equal((await active()).me.business.company,'Example Transport')
      await nav('td:personal')
      assert.equal(await page.locator('#details [name=phone]').inputValue(),'07700900000')
      await nav('td:photos')
      await click('td:photo:logo')
      await page.locator('#tdPhoto').setInputFiles(path.resolve('public/market/vehicle1.webp'))
      await page.locator('[data-a="td:save:logo"]:enabled').waitFor()
      await click('td:save:logo')
      await page.locator('.gallery .frame img[alt="Business logo"]').waitFor()
      assert((await active()).me.business.logo)
      await click('td:photo:logo')
      await click('td:askremove:logo')
      await click('td:remove:logo')
      await page.locator('.gallery .frame img[alt="Business logo"]').waitFor({state:'detached'})
      assert.equal((await active()).me.business.logo,null)
      await nav('td:public')
      const publicInfo=await page.locator('.publicgrid').innerText()
      assert(!/07700900000|transporter@example.test|Private office/.test(publicInfo))
      for(const section of ['insurance','reviews','alerts'])await nav('td:'+section)
      const was=(await active()).me.daily
      await click('td:daily')
      await page.locator('.switch[aria-checked="'+(!was)+'"]').waitFor()
      assert.equal((await active()).me.daily,!was)
      await click('td:daily')
      await page.locator('.switch[aria-checked="'+was+'"]').waitFor()
      await nav('td:security')
      await click('profilepane:password')
      await page.locator('form#password').waitFor()
      await click('close')
      await nav('td:support')
      await click('td:contact')
      await page.locator('#contact26').waitFor()
      await click('close')
      for(const section of ['tickets','privacy','terms'])await nav('td:'+section)
      console.log('QA PASS transporter desktop screens, privacy, breakpoint and saved preferences')
     }
    }
    if(role==='a'){
     await nav('z:myadmin')
     await click('z:settings')
     await checkLabel('#settings26 .primary')
     await click('close')
     await nav('z:users')
     const order=page.locator('#sortBy26'),search=page.locator('#search26'),filter=page.locator('#filter26')
     const names=()=>page.locator('#results26 .grow b').allTextContents()
     const alphabetical=await names()
     assert.deepEqual(alphabetical,[...alphabetical].sort(new Intl.Collator('en-GB',{numeric:true,sensitivity:'base'}).compare))
     const business=(await active()).members.find(m=>m.role==='TRANSPORTER').name
     assert(alphabetical.includes(business))
     assert.equal(await order.locator('b').innerText(),'Name A–Z')
     await filter.selectOption('Customer')
     await search.fill('ORDER')
     assert.deepEqual(await names(),['anna Order','Zara Order'])
     assert.deepEqual(await page.locator('#results26 time').allTextContents(),['Joined 2 Jul 2025','Joined 2 Jul 2025'])
     await order.click()
     await page.getByRole('menuitemradio',{name:'Newest first'}).click()
     assert.deepEqual(await names(),['Zara Order','anna Order'])
     assert.equal(await search.inputValue(),'ORDER')
     assert.equal(await filter.inputValue(),'Customer')
     await filter.selectOption('Restricted')
     assert.deepEqual(await names(),['Zara Order'])
     await filter.selectOption('Transporter')
     await page.getByText('No matching results.',{exact:true}).waitFor()
     await search.fill('')
     await filter.selectOption('All')
     const times=await page.locator('#results26 time').evaluateAll(nodes=>nodes.map(t=>Date.parse(t.dateTime)))
     assert.equal(times.length,alphabetical.length)
     assert.deepEqual(times,[...times].sort((a,b)=>b-a))
     await order.press('ArrowDown')
     await page.keyboard.press('Escape')
     assert.equal(await order.getAttribute('aria-expanded'),'false')
     await order.press('ArrowDown')
     await page.keyboard.press('Enter')
     assert.deepEqual(await names(),alphabetical)
     await inspect('admin user order')
     console.log('QA PASS admin A-Z, newest first, same-day sign-ups, UK join dates, filters and keyboard',width)
     await page.locator('[data-a^="z:person:"]:visible').filter({hasText:'Transporter'}).first().click()
     await page.getByText('transporter@example.test',{exact:true}).waitFor()
     await page.getByText('07700900000',{exact:true}).waitFor()
     await click('close')
     await nav('z:centre')
     await nav('z:drivers')
     const providers=(await active()).members.filter(m=>m.role==='TRANSPORTER')
     const byName=new Intl.Collator('en-GB',{numeric:true,sensitivity:'base'})
     assert.deepEqual(await names(),providers.map(m=>m.name).sort(byName.compare))
     assert.equal(await order.locator('b').innerText(),'Name A–Z')
     await filter.selectOption('Declaration required')
     await search.fill('& VALE')
     assert.deepEqual(await names(),['North & Vale','West & Vale'])
     await order.click()
     await page.getByRole('menuitemradio',{name:'Newest first'}).click()
     assert.deepEqual(await names(),['West & Vale','North & Vale'])
     assert.equal(await filter.inputValue(),'Declaration required')
     await search.fill('')
     await filter.selectOption('All')
     const joined=await page.locator('#results26 time').evaluateAll(nodes=>nodes.map(t=>Date.parse(t.dateTime)))
     assert.deepEqual(joined,providers.map(m=>m.joined).sort((a,b)=>b-a))
     await inspect('transporters sorted by join date')
     console.log('QA PASS admin transporter order, search, declaration filter and same-day sign-ups',width)
     for(const k of ['requests','support','centre']){
      await nav('z:'+k)
      assert.equal(await order.count(),0)
     }
    }
    if(role==='c'||role==='t'){
     step='refresh'
     await nav('account')
     if(phone){
      step='mobile profile picture'
      await checkMobilePortrait(page,active,role,width)
      step='refresh'
     }
     const which=role==='c'?'customer':'transporter'
     const header=page.locator('#heading .links')
     const activeNav=phone?page.locator('#foot [data-a=account]'):header
     const reads=marketReads
     await page.reload()
     await activeNav.waitFor()
     assert.equal(marketReads,reads)
     assert.equal(new URL(page.url()).pathname,'/account')
     assert(await page.locator((phone?'#foot':'#heading .links')+' [data-a=account].on').isVisible())
     step='sign out'
     await click('profilepane:signout')
     const logout=page.waitForResponse(r=>r.url()===base+'/api/auth/logout')
     await click('logout')
     assert.equal((await logout).status(),200)
     await page.locator('[data-a="m29:login"]:visible').first().waitFor()
     assert.equal(new URL(page.url()).pathname,'/')
     assert.equal(await header.count(),0)
     assert.equal((await (await page.request.get(base+'/api/market')).json()).me,null)
     if(phone){
      await page.locator('#premium-home-title').waitFor()
      assert.equal(marketReads,reads)
      await page.reload()
      await page.locator('#premium-home-title').waitFor()
      assert.equal(marketReads,reads)
     }
     step='sign in'
     await click('m29:login')
     if(role==='t')await click('a62:3')
     await page.locator('#mail62').fill(which+'@example.test')
     await page.locator('#pwd62').fill(testPassword)
     await page.locator('.submit62').click()
     await activeNav.waitFor()
     assert.equal(new URL(page.url()).pathname,'/'+which)
     if(phone){
      await page.locator(role==='c'?'#hero56':'.introJobs').waitFor()
      assert.equal(await page.locator('#foot button:visible:has(svg)').count(),5)
      assert.equal(await page.locator('#premium-home-title').count(),0)
     }
     assert.equal(await header.locator('svg').count(),0)
     assert.equal(await header.locator('[data-a=scrap]').innerText(),role==='c'?'Scrap vehicle':'Scrap vehicles')
     if(role==='c')assert.equal(await header.locator('[data-a=post]').innerText(),'Get a quote')
     console.log('QA PASS sign out, sign in, refresh and navigation',width,which)
    }
    if(phone)console.log('QA PASS white mobile buttons',width,role)
    console.log('QA PASS UI',width,role)
   }catch(e){console.log('QA form error',(await page.locator('.formError, #toast, [aria-invalid=true] + small').allTextContents()).join(',').slice(0,240));console.log('QA UI failure',role,width,step,e.message.slice(0,270));errors.push(role+step)}
   await page.close()
  }
 }
 assert.equal(errors.length,0)
}
async function main(){
 if(!process.env.MAM_TEST_MODULES)run('npm',['install','--prefix',tmp,'--no-audit','--no-fund','--ignore-scripts','--fetch-retries=1','@embedded-postgres/linux-x64@17.10.0-beta.17','playwright-core@1.55.0','@sparticuz/chromium@140.0.0'])
 await database()
 if(checkSms){
  await prisma.$executeRawUnsafe('CREATE TABLE "EmailChangeToken" ("userId" TEXT)')
  if(checkSummary)return require('./check-summary.cjs')({base,tmp,prisma,auth,head,root})
  if(checkAnnouncements)return require('./check-announcements.cjs')({base,tmp,prisma,auth,head,ready,root})
  return require('./check-sms.cjs')({base,tmp,prisma,auth,testPassword,head,ready,root})
 }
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
