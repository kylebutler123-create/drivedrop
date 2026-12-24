// Run via node scripts/check-marketplace.cjs --sms. Only runs against the
// harness's temporary PostgreSQL, local Next server and intercepted providers.
const fs=require('node:fs'),assert=require('node:assert/strict')
module.exports=async function({base,tmp,prisma,auth,testPassword,head,ready,root}){
 const out=name=>fs.existsSync(tmp+'/'+name)?fs.readFileSync(tmp+'/'+name,'utf8').trim().split('\n').map(l=>JSON.parse(l)):[]
 const texts=()=>out('texts'),emails=()=>out('emails')
 const digits=t=>t.match(/(?:code is |Enter |code is: )([0-9]{6})/)[1]
 const code=()=>digits(texts().at(-1).content)
 const call=async(data,cookie='',status=200,path='/api/market')=>{
  const r=await fetch(base+path,{method:data?'POST':'GET',headers:{...head,cookie},body:data?JSON.stringify(data):undefined})
  const result=await r.json()
  assert.equal(r.status,status,(data?.action||path)+' '+result.error)
  return {...result,cookie:r.headers.get('set-cookie')?.split(';')[0]}
 }
 const login=(email,password=testPassword,status=200)=>call({email,password},'',status,'/api/auth/login')
 const a=await auth('admin'),t=await auth('transporter')
 const {today}=await t()
 const firstListing={from:'Reading',to:'Newbury',make:'Example',model:'Car',type:'Car',run:'Runs & drives',method:'Open transport',date:today,end:today,scrap:false}
 const email='typo@example.test',phone='07701 123456'
 const reg={action:'register',role:'CUSTOMER',email,display:'Test user',phone,password:testPassword,agree:true}
 const challenge=await call(reg)
 assert.equal(challenge.channel,'sms')
 assert.equal(texts()[0].kind,'Authentication')
 const verify={action:'verify',email,challenge:challenge.challenge,code:code(),firstListing}
 await call({...verify,code:verify.code==='000000'?'111111':'000000'},'',400)
 const c=await call(verify)
 assert(c.signedIn&&c.jobId)
 await call(verify,'',400)
 await ready(()=>emails().some(x=>x.subject.includes('backup')))
 const owner=await call(null,c.cookie)
 assert.equal(owner.me.backupPending,true)
 assert.equal(owner.me.phoneVerified,true)
 assert.equal(owner.smsUsage,undefined)
 await login(email,testPassword,401)
 await login('+447701123456')
 await call({email},'',200,'/api/auth/password-reset')
 assert.equal(emails().length,1)
 await call({action:'details',name:'Other',phone:'07701 987654'},c.cookie,400)
 await call({...reg,email:'duplicate@example.test'},'',400)
 console.log('QA PASS mobile registration, one advert, replay, private usage, typo-safe login, reset and change guards')
 await t({action:'declare'})
 const bid={action:'bid',id:c.jobId,amount:'120.50',msg:'Example'}
 await t(bid)
 await ready(()=>texts().some(m=>m.kind==='Transactional'))
 const firstQuote=(await t()).quotes[0]
 await t({...bid,edit:firstQuote.id,revision:firstQuote.revisionIndex,amount:'140'})
 assert.equal(texts().length,2)
 assert.equal((await a()).smsUsage.used,2)
 await call({action:'verifyBackup',code:digits(emails()[0].html)},c.cookie)
 await login(email)
 await call({email},'',200,'/api/auth/password-reset')
 assert.equal(emails().at(-1).subject,'Reset your MoveAMotor password')
 console.log('QA PASS single quote SMS, verified backup and email recovery')
 await prisma.smsDispatch.updateMany({data:{createdAt:new Date(Date.now()-90000)}})
 const recovery=await call({action:'recoverMobile',phone})
 await ready(()=>texts().length===3)
 const reset={action:'resetMobile',challenge:recovery.challenge,phone,code:code(),password:'changed-'+testPassword}
 await call(reset)
 await call(reset,'',400)
 assert.equal((await call(null,c.cookie)).me,null)
 assert.equal(await prisma.passwordResetToken.count(),0)
 await login(phone,testPassword,401)
 await login(phone,reset.password)
 console.log('QA PASS recovery proof, session revocation and password reset replay')
 await prisma.mobileLoginRateLimit.deleteMany()
 const trade={...reg,role:'TRANSPORTER',phone:'07701 123458',email:'wrong-address@example.test'}
 const regTrade=await call(trade)
 const tr=await call({action:'verify',email:trade.email,challenge:regTrade.challenge,code:code()})
 await ready(()=>emails().some(m=>m.to.includes(trade.email)))
 const corrected='correct@example.test'
 const change=await call({action:'changeEmail',email:corrected,password:testPassword},tr.cookie)
 const fixed=await call({action:'verify',email:corrected,challenge:change.challenge,code:digits(emails().at(-1).html)},tr.cookie)
 assert.equal((await call(null,fixed.cookie)).me.backupPending,false)
 await login(corrected)
 const linked=await call({action:'addMobile',phone:'07701123459',password:testPassword},fixed.cookie)
 await call({action:'verifyMobile',challenge:linked.challenge,code:code()},fixed.cookie)
 await login(trade.phone,testPassword,401)
 await login('07701123459')
 console.log('QA PASS transporter, correcting backup email and re-verifying a changed phone')
 await prisma.mobileLoginRateLimit.deleteMany()
 const one=await call({...reg,email:'throttle@example.test',phone:'07701123460'})
 assert.equal(one.channel,'sms')
 const limit=await call({...reg,email:'second@example.test',phone:'+44 7701 123460'})
 assert.equal(limit.channel,'email')
 assert(limit.fallback)
 const recent=await prisma.smsDispatch.count({where:{purpose:'registration'}})
 await prisma.smsDispatch.createMany({data:Array.from({length:19-recent},()=>({purpose:'registration',state:'accepted'}))})
 const attempts=await Promise.all([1,2,3].map(i=>call({...reg,email:'burst'+i+'@example.test',phone:'0770112347'+i})))
 assert.equal(attempts.filter(r=>r.channel==='sms').length,1)
 const fallback=attempts.findIndex(r=>r.channel==='email')
 const address='burst'+(fallback+1)+'@example.test'
 const mailed=emails().find(m=>m.to.includes(address))
 const joined=await call({action:'verify',email:address,challenge:attempts[fallback].challenge,code:digits(mailed.html)})
 assert.equal((await call(null,joined.cookie)).me.phoneVerified,false)
 assert.equal((await a()).smsUsage.rows[0].today,20)
 console.log('QA PASS per-mobile cooldown, concurrent final allowance and valid email fallback')
 await prisma.mobileLoginRateLimit.deleteMany()
 await prisma.smsDispatch.deleteMany()
 const earlier=new Date(new Date().toISOString().slice(0,7)+'-01T00:00:00.000Z')
 await prisma.smsDispatch.createMany({data:[...Array(149).fill('registration'),...Array(90).fill('quotes')].map(purpose=>({purpose,state:'accepted',createdAt:earlier}))})
 if(earlier.getUTCDate()!==new Date().getUTCDate()){
  await prisma.mobileLoginRateLimit.deleteMany()
  const last=await call({...reg,email:'monthly@example.test',phone:'07701123482'})
  assert.equal(last.channel,'sms')
  assert(emails().some(e=>e.subject.includes('80%')))
  const next=await call({...reg,email:'exhausted@example.test',phone:'07701123483'})
  assert.equal(next.channel,'email')
  const stats=(await a()).smsUsage
  assert.equal(stats.used,240);assert.equal(stats.maxCost,10.08)
  console.log('QA PASS monthly cap, 80% warning, budget and fallback')
 }
 process.env.AWS_EXECUTION_ENV='AWS_Lambda_nodejs22.x'
 const {chromium}=require(root+'/playwright-core')
 const executablePath=process.env.TEST_CHROMIUM||(await import(require.resolve('@sparticuz/chromium',{paths:[root]}))).default
 const browser=await chromium.launch({executablePath:typeof executablePath==='string'?executablePath:await executablePath.executablePath(),args:typeof executablePath==='string'?['--no-sandbox']:executablePath.args.filter(v=>v!=='--single-process'&&v!=='--disable-web-security'),headless:true})
 try{
  for(const width of [390,1440]){
   for(const [name,session,selector] of [['admin',a.cookie,'.smsPanel'],['customer',joined.cookie,'.contactChecks'],['transporter',fixed.cookie,'.contactChecks'],['signup',null,'#registerForm .smsFallback']]){
    const ctx=await browser.newContext({viewport:{width,height:900},...(width<500?{userAgent:'Mozilla/5.0 (iPhone; Mobile) AppleWebKit/605.1.15 Safari/604.1'}:{})})
    if(session)await ctx.addCookies([{name:session.split('=')[0],value:session.split('=')[1],url:base}])
    const page=await ctx.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort())
    await page.goto(base+(name==='admin'?'/admin':session?'/account':'/register'))
    const node=page.locator(selector).first()
    await node.waitFor({state:'visible',timeout:5000}).catch(e=>{throw Error(name+' '+width+' '+errors.join(' ')+' '+e.message)})
    assert(await node.evaluate(e=>e.scrollWidth<=e.clientWidth+2))
    if(name==='admin')assert.match(await node.innerText(),/£10.08/)
    if(name==='signup'){
     await page.goto(base+'/login')
     await page.locator('[data-a=forgot62]').first().click({timeout:3000})
     await page.locator('#recover62 input').fill('07701123456')
     await page.locator('#recover62 button').click()
     await page.locator('#resetMobile').waitFor({timeout:4000})
    }
    assert.deepEqual(errors,[])
    console.log('QA PASS UI',name,width)
    await ctx.close()
   }
  }
 }finally{await browser.close()}
}
