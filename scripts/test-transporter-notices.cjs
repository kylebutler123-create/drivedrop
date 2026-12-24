// Offline only. All database, email and SMS activity is simulated.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {createHash,randomUUID}=require('node:crypto')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {transformSync}=require('next/dist/build/swc')

function fixture(){
  const contact=(i,role='TRANSPORTER')=>({
    id:'account-'+i,role,accountStatus:'ACTIVE',email:'user'+i+'@example.co.uk',
    insuranceDeclaredAt:new Date(),insuranceDeclarationVersion:'2026-12-10',phone:'+447701'+String(i).padStart(6,'0'),verifiedMobile:null,emailVerifiedAt:new Date(),marketProfile:null
  })
  const users=Array.from({length:23},(_,i)=>contact(i))
  users[0].verifiedMobile=users[0].phone
  const key=u=>createHash('sha256').update('transporter-notice-account-v1:'+u.id).digest('hex')
  const env={VERCEL_ENV:'production',MOVEAMOTOR_SMS_ENABLED:'true',PURESMS_API_KEY:'offline',RESEND_API_KEY:'offline',
    MOVEAMOTOR_TRANSPORTER_NOTICE_ACCOUNTS:users.slice(1,15).map(key).join(',')}
  for(const u of users.slice(15))u.phone=null
  const customer=contact(100,'CUSTOMER'),admin=contact(101,'ADMIN')
  customer.verifiedMobile=customer.phone
  users.push(customer)
  const out=[],usage=[],previews=[]
  const listings=[{id:'car',transportType:'ANY',vehicleMake:'Ford'},{id:'scrap',transportType:'SCRAP',vehicleMake:'Nissan'}]
  const db={
    transportJob:{findMany:async({where})=>listings.filter(j=>where.id.in.includes(j.id))},
    user:{findFirst:async()=>admin,findMany:async()=>users.filter(u=>u.accountStatus==='ACTIVE')},
    smsDispatch:{findMany:async()=>usage,createMany:async({data})=>usage.push(...data),
      update:async({where,data})=>Object.assign(usage.find(u=>u.id===where.id),data)},
    adminAnnouncement:{findMany:async()=>[],deleteMany:async()=>{},findFirst:async()=>null,
      create:async({data})=>{const row={id:randomUUID(),...data};previews.push(row);return row},
      updateMany:async({where,data})=>{
        const match=previews.find(p=>p.id===where.id&&p.digest===where.digest&&!p.sentAt)
        if(match)Object.assign(match,data)
        return {count:match?1:0}
      }, update:async()=>{}},
    $transaction:fn=>fn(db),$queryRaw:async()=>[]
  }
  const mocks={'./prisma':{prisma:db},'./email':{transactionalNotificationsEnabled:()=>true},
    './job-expiry':{collectionDateCutoff:()=>new Date()},'./supabase-storage':{},
    './daily-job-email':{jobInfo:j=>({vehicle:j.vehicleMake,scrap:j.transportType==='SCRAP'})},'./mobile-rate-limit':{},'./seo':{SITE_URL:'https://moveamotor.co.uk'}}
  const offline=async(_url,options)=>{out.push(JSON.parse(options.body));return Response.json({id:'ok'})}
  for(const mod of ['uk-mobile','market-problem','sms','quote-texts','transporter-alerts','transporter-declaration','admin-announcements','job-digest','job-texts']){
    const {code}=transformSync(readFileSync(join(__dirname,'../src/lib',mod+'.ts'),'utf8'),{
      jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}})
    const api={}
    new Function('exports','require','process','fetch',code)(api,k=>mocks[k]||require(k),{env},offline)
    mocks['./'+mod]=api
  }
  const {announcementDashboard,announcementAction}=mocks['./admin-announcements']
  const draft={channel:'sms',audience:'transporterNotices',subject:'',body:'Scheduled maintenance on Sunday.'}
  const preview=(d={})=>announcementAction(admin,{...draft,action:'preview',...d})
  const confirm=(p,d={})=>announcementAction(admin,{...draft,action:'send',quantity:p.quantity,
    previewId:p.previewId,serviceOnly:true,generalNotice:true,...d})
  const text=d=>mocks['./job-texts'].jobTextAction(admin.id,d)
  const review=(ids=['car','scrap'])=>text({action:'previewText',ids})
  const sendReview=(p,changes={})=>text({action:'sendText',id:p.id,quantity:p.quantity,ids:['car','scrap'],confirmed:true,...changes})
  return {users,env,usage,out,preview,confirm,listings,review,sendReview,previews,
    preferences:mocks['./transporter-alerts'],textDashboard:mocks['./job-texts'].textDashboard,dashboard:()=>announcementDashboard(admin,0)}
}

test('only the new SMS group includes the earlier numbers, with one charge per mobile',async()=>{
  const {users,dashboard,out,usage,preview,confirm}=fixture()
  const snapshot=await dashboard()
  assert.deepEqual(snapshot.groups.transporterNotices,{total:23,sms:15,unverified:14})
  assert.equal(snapshot.groups.transporters.sms,1)
  assert.equal(snapshot.groups.all.sms,2)
  assert.equal(snapshot.groups.customers.sms,1)
  assert.equal(snapshot.usage.maxCost,10.08)
  assert.equal((await preview({audience:'transporters'})).quantity,1)
  assert.equal((await preview({audience:'all'})).quantity,2)
  assert.equal((await preview({audience:'self'})).quantity,1)
  assert.equal((await preview({audience:'transporters',channel:'email',subject:'Maintenance'})).quantity,23)
  await assert.rejects(preview({channel:'email',subject:'Update'}),/by text only/)
  users[1].phone='07701 000001'
  const p=await preview()
  assert.equal(p.quantity,15)
  assert.equal(p.unverified,14)
  assert.equal(p.cost,0.50)
  assert(!JSON.stringify([p,snapshot]).includes('447701'))
  assert.equal(out.length,0)
  assert.equal(usage.length,0)
  await assert.rejects(confirm(p,{generalNotice:undefined}),/general/)
  await assert.rejects(confirm(p,{serviceOnly:false}))
  assert.equal(out.length,0)
  const before=JSON.stringify(users)
  assert.equal((await confirm(p)).accepted,15)
  assert.equal(usage.length,15)
  assert.equal(new Set(out.map(s=>s.recipient)).size,15)
  assert(out.every(s=>s.kind==='Transactional'&&s.recipient!==users[23].phone))
  assert.equal(JSON.stringify(users),before)
  await assert.rejects(confirm(p),/expired/)
  assert.equal(out.length,15)
})

test('a saved mobile change invalidates a review and sends only to the new number after fresh review',async()=>{
  for(const index of [0,1]){
    const {users,preview,confirm,out,dashboard,usage}=fixture()
    const account=users[index],old=account.phone
    const stale=await preview()
    if(index===0){
      account.phone=account.verifiedMobile='+447701006666'
    }else{
      account.phone='07701 006666'
    }
    await assert.rejects(confirm(stale),/expired/)
    assert.equal(out.length,0)
    assert.equal(usage.length,0)
    const p=await preview()
    assert.equal(p.quantity,15)
    assert.equal(p.unverified,14)
    assert.equal((await dashboard()).groups.transporters.sms,1)
    assert.equal((await confirm(p)).accepted,15)
    assert.equal(out.filter(s=>s.recipient==='+447701006666').length,1)
    assert(!out.some(s=>s.recipient===old))
  }
})

test('the exception stays with the original account, not the original number',async()=>{
  const {users,preview,confirm,out}=fixture()
  const old=users[1].phone
  users[1].phone='+447701005555'
  users[17].phone=old
  const p=await preview()
  assert.equal(p.quantity,15)
  await confirm(p)
  assert(!out.some(s=>s.recipient===old))
  assert.equal(out.filter(s=>s.recipient===users[1].phone).length,1)
})

test('account status, UK number, duplicates, opt-outs and verification are rechecked',async()=>{
  for(const edit of [
    u=>u[1].phone='02079460123',u=>u[1].phone='+14155550199',u=>u[1].id='another',u=>u[1].role='CUSTOMER',
    u=>u[1].accountStatus='SUSPENDED',u=>u[1].marketProfile={quoteTexts:false},
    u=>u[1].emailVerifiedAt=null,u=>u[1].verifiedMobile='+447701006666',
    u=>u[17].phone=u[1].phone,u=>u[1].phone=u[0].verifiedMobile,u=>u[1].phone=null
  ]){
    const {users,preview,confirm,out}=fixture()
    const p=await preview()
    edit(users)
    assert.equal((await preview()).quantity,14,String(edit))
    await assert.rejects(confirm(p))
    assert.equal(out.length,0)
  }
  const {users,preview,confirm,out}=fixture()
  const p=await preview()
  users[1].verifiedMobile=users[1].phone
  assert.equal((await preview()).unverified,13)
  await assert.rejects(confirm(p),/expired/)
  assert.equal(out.length,0)
})
test('no extra numbers without configuration and no non-production sends',async()=>{
  const {env,preview,dashboard}=fixture()
  env.VERCEL_ENV='preview'
  assert.equal((await dashboard()).groups.transporterNotices.unverified,0)
  await assert.rejects(preview())
  env.VERCEL_ENV='production'
  delete env.MOVEAMOTOR_TRANSPORTER_NOTICE_ACCOUNTS
  await assert.rejects(preview(),/No unverified mobiles/)
  assert.equal((await preview({audience:'transporters'})).quantity,1)
})
test('both daily and monthly reserves prevent over-budget previews',async()=>{
  for(const [n,age] of [[26,0],[236,86400000]]){
    const {preview,usage,out}=fixture()
    for(let i=0;i<n;i++)usage.push({purpose:'quotes',state:'accepted',createdAt:new Date(Date.now()-age)})
    await assert.rejects(preview(),/allowance/)
    assert.equal(out.length,0)
  }
})

test('service defaults keep offers separate, opt-outs persist and offers stay tied to each destination',()=>{
  const {users,preferences:{messagePreferences,changedPreferences}}=fixture()
  const member=users[1]
  member.marketProfile={business:'Original'}
  const set=(setting,enabled)=>member.marketProfile=changedPreferences(member,{setting,enabled})
  const state=()=>messagePreferences(member)
  assert.deepEqual(state(),{serviceTexts:true,offerEmail:false,offerSms:false,offersSeen:false,hasMobile:true})
  set('serviceTexts',false)
  set('offers',true)
  assert.equal(member.marketProfile.business,'Original')
  assert.deepEqual(state(),{serviceTexts:false,offerEmail:true,offerSms:true,offersSeen:true,hasMobile:true})
  member.phone='+447701005001'
  assert.equal(state().offerSms,false)
  assert.equal(state().offerEmail,true)
  set('offerEmail',false)
  assert.equal(state().offersSeen,true)
  assert.throws(()=>set('offers',true))
  assert.throws(()=>set('serviceTexts','false'))
  assert.throws(()=>changedPreferences(users.at(-1),{setting:'offers',enabled:true}))
})

test('selected transport and scrap alerts use one SMS and can only be confirmed once',async()=>{
  const {out,usage,review,sendReview,previews,textDashboard}=fixture()
  const stats=await textDashboard()
  assert.equal(stats.recipients,15)
  assert.equal(stats.unverified,14)
  assert.equal(stats.maxCost,10.08)
  const p=await review()
  assert.equal(p.cost,0.5)
  assert.equal(p.quantity,15)
  assert.match(p.body,/1 transport job and 1 scrap vehicle/)
  assert(p.body.endsWith(p.id)&&p.body.length<=160)
  assert.doesNotMatch(JSON.stringify(p),/447701|@example/)
  assert.doesNotMatch((await review(['scrap'])).body,/transport job/)
  assert.doesNotMatch((await review(['car'])).body,/scrap vehicle/)
  assert.equal(usage.length,0)
  assert.equal(out.length,0)
  await assert.rejects(sendReview(p,{confirmed:false}))
  await assert.rejects(sendReview(p,{ids:['scrap']}))
  await assert.rejects(sendReview(p,{body:'freeform'}))
  assert.equal(out.length,0)
  assert.equal((await sendReview(p)).accepted,15)
  assert.deepEqual(JSON.parse(previews[0].subject),['car','scrap'])
  await assert.rejects(sendReview(p))
  assert.equal(out.length,15)
  assert.equal(usage.length,15)
})

test('recheck opted-out, suspended and changed accounts and selected listings before send',async()=>{
  for(const change of [
    x=>x.users[0].marketProfile={serviceTexts:false},
    x=>x.users[1].marketProfile={serviceTexts:false},
    x=>x.users[1].phone='+447701005500',
    x=>x.users[1].transporterVerification={status:'SUSPENDED'},
    x=>x.users[1].workRestricted=true,
    x=>x.listings.pop(),
    x=>x.listings[1].vehicleMake='Changed'
  ]){
    const x=fixture(),p=await x.review()
    change(x)
    await assert.rejects(x.sendReview(p),/changed/)
    assert.equal(x.out.length,0)
    assert.equal(x.usage.length,0)
  }
  const x=fixture()
  x.users[1].marketProfile={serviceTexts:false,offerSms:true}
  assert.equal((await x.dashboard()).groups.transporterNotices.sms,14)
  assert.equal((await x.review()).quantity,14)
})

test('changes to daily or monthly headroom after review block all job alerts',async()=>{
  for(const [count,age] of [[26,0],[236,86400000]]){
    const x=fixture(),p=await x.review()
    for(let i=0;i<count;i++)x.usage.push({purpose:'quotes',state:'accepted',createdAt:new Date(Date.now()-age)})
    await assert.rejects(x.review(),/allowance/)
    await assert.rejects(x.sendReview(p),/allowance/)
    assert.equal(x.out.length,0)
    assert.equal(x.usage.length,count)
  }
})
