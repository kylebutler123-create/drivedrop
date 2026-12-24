const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),swc=require('next/dist/build/swc');
function load(relative,stubs={}){const file=path.resolve(relative),m=new Module(file,module);m.filename=file;m.paths=module.paths;const original=m.require.bind(m);m.require=id=>id in stubs?stubs[id]:original(id);m._compile(swc.transformSync(fs.readFileSync(file,'utf8'),{filename:file,jsc:{parser:{syntax:'typescript',tsx:true},target:'es2020'},module:{type:'commonjs'}}).code,file);return m.exports;}
async function main(){
 const updateWrites=[],prisma={user:{update:async input=>{updateWrites.push(input);return input.data}}}
 const instant=new Date('2026-10-19T08:10:00Z')
 const runtime=load('src/lib/payment-runtime.ts',{'./availability-error':load('src/lib/availability-error.ts')});
 const mail=load('src/lib/email.ts',{'./payment-runtime':runtime});
 const template=load('src/lib/daily-job-email.ts',{'./email':mail,'./transport-types':load('src/lib/transport-types.ts')});
 const lib=load('src/lib/job-digest.ts',{'./prisma':{prisma},'./market-problem':load('src/lib/market-problem.ts'),'./job-expiry':load('src/lib/job-expiry.ts'),'./transporter-declaration':load('src/lib/transporter-declaration.ts'),'./email':mail,'./daily-job-email':template,'./supabase-storage':{}})
 assert.equal(lib.parseUKTime('2027-07-18T09:30').toISOString(),'2027-07-18T08:30:00.000Z')
 assert.equal(lib.parseUKTime('2027-01-18T09:30').toISOString(),'2027-01-18T09:30:00.000Z')
 assert.throws(()=>lib.parseUKTime('2027-03-28T01:30'))
 assert.throws(()=>lib.parseUKTime('2027-10-31T01:30'))
 assert.throws(()=>lib.parseUKTime('2027-02-30T08:30'))
 process.env.NEXT_PUBLIC_APP_URL='https://preview.example.test';
 process.env.RESEND_API_KEY='mock-key';process.env.VERCEL_ENV='preview';
 const inputJob={vehicleMake:'A&B',vehicleModel:'<Estate>',collection:'<London>',delivery:'York',collectionDate:instant,transportType:'ANY',vehiclePhotoPath:null};
 const two=mail.resendMessage(template.digestMessage({name:'<Sam>',email:'sam@example.test'},[inputJob,inputJob],instant,new Map()));
 assert.equal(two.subject,'2 transport jobs available on MoveAMotor');
 assert.ok(two.html.includes('A&amp;B &lt;Estate&gt;') && !two.html.includes('<London>') && two.html.includes('Hello, &lt;Sam&gt;.'));
 assert.ok(two.html.includes('Any transport') && !two.html.includes('<img class="photo"'));
 assert.ok(!two.html.includes('src="data:') && !two.html.includes('<Estate>'));
 const scrap={...inputJob,transportType:'SCRAP',collection:'45 Test Street, Ford AB12 3XY',delivery:'SECRET',marketDetails:{keys:'Keys available',v5:'yes',notes:'PRIVATE'},vehiclePhotoPath:'test'}
 const one=mail.resendMessage(template.digestMessage({name:'',email:'test@example.test'},[scrap],instant,new Map([['test','https://example.test/img?a=1&b=2']])))
 assert.match(one.html,/img\?a=1&amp;b=2/)
 for(const body of [one.html,one.text]){
  assert.doesNotMatch(body,/SECRET|PRIVATE|Test Street|3XY|View available jobs|Any transport|Morning,/)
  assert.match(body,/Keys available · V5C available/)
  assert.match(body,/Collection · Ford AB12/)
  assert.match(body,/account#email-preferences/)
  assert.match(body,/View scrap vehicles/)
 }
 let user=null;
 const route=load('src/app/api/account/email-preferences/route.ts',{'@/lib/auth':{currentUser:async()=>user},'@/lib/prisma':{prisma}});
 const request=data=>new Request('https://example.test/api/account/email-preferences',{method:'PUT',body:JSON.stringify(data)});
 assert.equal((await route.PUT(request({dailyJobEmails:false}))).status,401);
 user={id:'customer',role:'CUSTOMER',accountStatus:'ACTIVE'};assert.equal((await route.PUT(request({dailyJobEmails:false}))).status,403);
 user={id:'owner',role:'TRANSPORTER',accountStatus:'ACTIVE'};assert.equal((await route.PUT(request({dailyJobEmails:'false'}))).status,400);assert.equal((await route.PUT(request({dailyJobEmails:false,userId:'someone-else'}))).status,400);
 assert.equal((await route.PUT(request({dailyJobEmails:false}))).status,200);assert.equal(updateWrites.at(-1).where.id,'owner');assert.equal(updateWrites.at(-1).data.dailyJobEmails,false);
 let called=0;const cron=load('src/app/api/cron/daily-job-summary/route.ts',{'@/lib/job-digest':{processScheduledSummary:async()=>{called++;return{state:'complete',sent:0}}}});process.env.CRON_SECRET='test-secret';
 assert.equal((await cron.GET(new Request('https://example.test/cron'))).status,401);assert.equal(called,0);assert.equal((await cron.GET(new Request('https://example.test/cron',{headers:{Authorization:'Bearer test-secret'}}))).status,200);assert.equal(called,1);
 assert.equal(mail.transactionalNotificationsEnabled(),true);process.env.VERCEL_ENV='production';assert.equal(mail.transactionalNotificationsEnabled(),false);
 process.env.NEXT_PUBLIC_APP_URL='https://production.example';
 const rendered=mail.resendMessage({to:'test@example.test',subject:'Test',heading:'Test',body:'<script>bad()</script>',preferencesPath:'/account#email-preferences'});assert.ok(rendered.html.includes('&lt;script&gt;'));assert.ok(rendered.html.includes('Manage job email preferences'));
 assert.ok(!fs.readFileSync('src/app/api/jobs/route.ts','utf8').includes('sendTransactionalEmail'));
 console.log('PASS UK scheduling, template, anonymised scrap, email preferences, cron auth and production guard')
}
main().catch(error=>{console.error(error);process.exitCode=1})
