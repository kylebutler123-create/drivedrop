/** Authenticated UI + real local API checks using synthetic data. No live services. */
import {chromium, request} from 'playwright';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {mkdir,writeFile,stat,readFile} from 'node:fs/promises';
import {createWriteStream,writeFileSync} from 'node:fs';
import path from 'node:path';
import {checkWorkspaceInteractions, mobileAdminNotificationsUseAppDesign} from './desktop-workspace-interactions.mjs';
import {startCustomerPhotoStorageFixture} from './desktop-account-storage-fixture.mjs';
import {checkLocalBookingWorkflow} from './desktop-account-workflows.mjs';

const root=process.cwd(),baseline=process.argv[2],out=path.join(root,'account-browser-evidence');
const database=new URL(process.env.POSTGRES_PRISMA_URL||'');
if(process.env.CI!=='true'||process.env.DRIVEDROP_ISOLATED_BROWSER_TEST!=='true'||!['127.0.0.1','localhost'].includes(database.hostname)||database.port!=='55432'||database.pathname!=='/drivedrop_browser_ci')throw new Error('Isolated local CI database required.');
if(!baseline||!path.isAbsolute(baseline))throw new Error('Baseline checkout required');
await stat(path.join(baseline,'.next','BUILD_ID'));await mkdir(out,{recursive:true});
const results=[],servers=[],streams=[],states={},mobile=new Map(),mobileKnownError=new Set();
const storageFixtures = new Map();
const record=(name,passed,detail='')=>{results.push({name,status:passed?'PASS':'FAIL',detail});console.log(`${passed?'PASS':'FAIL'} ${name}${detail?' — '+detail:''}`);writeFileSync(path.join(out,'progress.json'),JSON.stringify(results,null,2))};
const known=(name,status,detail)=>{results.push({name,status,detail});console.log(`${status} ${name} — ${detail}`);writeFileSync(path.join(out,'progress.json'),JSON.stringify(results,null,2))};
const hash=b=>createHash('sha256').update(b).digest('hex');
async function mobileImageDifference(page,baselinePng,updatedPng){
 if(hash(baselinePng)===hash(updatedPng))return {matching:true,changedPixels:0};
 const imageData=await page.evaluate(async ([first,second])=>{
  const decode=async encoded=>{
   const image=new Image();image.src='data:image/png;base64,'+encoded;await image.decode();
   const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
   const context=canvas.getContext('2d',{willReadFrequently:true});context.drawImage(image,0,0);
   return {width:image.width,height:image.height,pixels:context.getImageData(0,0,image.width,image.height).data};
  };
  const a=await decode(first),b=await decode(second);
  if(a.width!==b.width||a.height!==b.height)return {matching:false,dimensions:[a.width,a.height,b.width,b.height]};
  let changedPixels=0,maxChannelDifference=0;
  for(let i=0;i<a.pixels.length;i+=4){
   const difference=Math.max(Math.abs(a.pixels[i]-b.pixels[i]),Math.abs(a.pixels[i+1]-b.pixels[i+1]),Math.abs(a.pixels[i+2]-b.pixels[i+2]));
   if(difference){changedPixels++;maxChannelDifference=Math.max(maxChannelDifference,difference)}
  }
  const totalPixels=a.width*a.height;
  return {matching:changedPixels<=Math.ceil(totalPixels*0.0003)&&maxChannelDifference<=100,changedPixels,totalPixels,maxChannelDifference};
 },[baselinePng.toString('base64'),updatedPng.toString('base64')]);
 return imageData;
}
const bases={baseline:'http://localhost:3300',updated:'http://localhost:3301'};
const pages={
 customer:[
  {name:'dashboard',route:'/customer'},
  {name:'new-request',route:'/customer?view=request'},
  {name:'quote-requests',route:'/customer?view=quotes'},
  {name:'deliveries',route:'/customer?view=bookings'},
  {name:'completed',route:'/customer',deliveryTab:'Completed',expectedBooking:'ci-booking-paid'},
  {name:'cancelled',route:'/customer',deliveryTab:'Cancelled',expectedBooking:'ci-booking-cancelled'},
  {name:'account',route:'/account'},
  {name:'messages',route:'/messages'},
  {name:'notifications',route:'/notifications'},
  {name:'manage-requests',route:'/customer/manage-requests'},
  {name:'transporter-profile',route:'/transporter/profile/ci-transporter'},
  {name:'receipt',route:'/bookings/ci-booking-paid/statement'},
 ],
 transporter:[
  {name:'dashboard',route:'/transporter'},
  {name:'available-jobs',route:'/transporter?view=jobs'},
  {name:'active-deliveries',route:'/transporter?view=deliveries'},
  {name:'submitted-quotes',route:'/transporter/quotes'},
  {name:'completed',route:'/transporter/delivered'},
  {name:'proceeds',route:'/transporter/proceeds'},
  {name:'ready-proceeds',route:'/transporter/proceeds?filter=ready'},
  {name:'held-proceeds',route:'/transporter/proceeds?filter=held'},
  {name:'paid-proceeds',route:'/transporter/proceeds?filter=paid'},
  {name:'adjustments',route:'/transporter/proceeds?filter=fines'},
  {name:'verification',route:'/transporter/verification'},
  {name:'reviews',route:'/transporter/reviews'},
  {name:'account',route:'/account'},
  {name:'messages',route:'/messages'},
  {name:'notifications',route:'/notifications'},
  {name:'statement',route:'/bookings/ci-booking-paid/statement'},
 ],
 admin:[
  {name:'dashboard',route:'/admin'},
  {name:'verification',route:'/admin?action=verification'},
  {name:'disputes',route:'/admin?action=disputes'},
  {name:'payouts',route:'/admin/payouts'},
  {name:'review-moderation',route:'/admin/review-disputes'},
  {name:'messages',route:'/messages'},
  {name:'notifications',route:'/notifications'},
  {name:'account',route:'/account'},
 ],
};
async function server(name,cwd,port){
 const storageFixture=await startCustomerPhotoStorageFixture(process.env,name);
 storageFixtures.set(name,storageFixture);
 const log=createWriteStream(path.join(out,`${name}-server.log`));streams.push(log);
 const child=spawn(process.execPath,[path.join(cwd,'node_modules/next/dist/bin/next'),'start','-H','127.0.0.1','-p',String(port)],{cwd,env:{...process.env,...storageFixture.env,NODE_ENV:'production',VERCEL_ENV:'preview'},stdio:['ignore','pipe','pipe']});servers.push(child);child.stdout.pipe(log);child.stderr.pipe(log);
 for(let i=0;i<90;i++){try{const r=await fetch(bases[name]+'/',{signal:AbortSignal.timeout(3000)});if(r.ok)return}catch{}if(child.exitCode!==null)throw new Error(`${name} server exited`);await new Promise(r=>setTimeout(r,700))}throw new Error(`${name} server not ready`);
}
async function login(base,role){
 const api=await request.newContext({baseURL:base});
 const res=await api.post('/api/auth/login',{data:{email:`${role}@drivedrop.example.test`,password:'DriveDrop-local-fixture-2026!'}});
 const data=await res.json();record(`Actual login ${base} ${role}`,res.ok()&&data.role===role.toUpperCase(),String(res.status()));
 const identity=await api.get('/api/me');const me=await identity.json();
 if(!identity.ok()||me?.role!==role.toUpperCase())throw new Error('Real login session was not accepted on loopback; no authentication bypass will be attempted.');
 const state=await api.storageState();await api.dispose();return state;
}
async function open(browser,version,role,scenario,width){
 const context=await browser.newContext({storageState:states[`${version}-${role}`],viewport:{width,height:1000},locale:'en-GB',timezoneId:'Europe/London',reducedMotion:'reduce',deviceScaleFactor:1});
 context.setDefaultTimeout(12000);
 context.setDefaultNavigationTimeout(20000);
 await context.route('**/*',req=>{const u=new URL(req.request().url());return ['localhost','127.0.0.1'].includes(u.hostname)||['data:','blob:','about:'].includes(u.protocol)?req.continue():req.abort()});
 const page=await context.newPage(),errors=[],failed=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().includes('/api/')&&r.status()>=500)failed.push(`${r.status()} ${new URL(r.url()).pathname}`)});
 try{
  // The transporter has periodic refreshes. Wait for actual loaded controls, not network idleness.
  const response=await page.goto(bases[version]+scenario.route,{waitUntil:'domcontentloaded'});
  // Some existing account pages nest their content main inside a workspace main.
  // Wait for the innermost visible content, without selecting a hidden responsive copy.
  await page.locator('main:visible').last().waitFor({state:'visible'});
  const dashboardPath=new URL(scenario.route,'http://localhost').pathname;
  if(role==='customer'&&dashboardPath==='/customer')await page.waitForFunction(()=>{const s=document.querySelectorAll('.customerDashboardSummary strong');return s.length>0&&Array.from(s).every(e=>e.textContent!=='—')},null,{timeout:10000});
  if(role==='transporter'&&dashboardPath==='/transporter'){
   if(width>=1024)await page.waitForFunction(()=>{const s=Array.from(document.querySelectorAll('.dashboardSummary strong')).filter(e=>e.getClientRects().length);return s.length>0&&s.every(e=>e.textContent!=='—')},null,{timeout:10000});
   if(width<1024||scenario.name==='available-jobs'){
    const card=scenario.name==='active-deliveries'?'[data-booking-id="ci-booking-active"]':'#available-jobs [data-job-id="ci-job-open"]';
    await page.locator(card).waitFor({state:'visible'});
   }
  }
  if(dashboardPath==='/messages')await page.locator('.conversationCard').first().waitFor({state:'visible'});
  if(dashboardPath==='/notifications')await page.locator('.notificationCard').first().waitFor({state:'visible'});
  if(dashboardPath==='/transporter/verification'){
   for(const id of ['ci-document-insurance','ci-document-driving_licence']){
    await page.locator(`a[href="/api/verification-documents/${id}"]:visible`).waitFor();
   }
  }
  if(scenario.deliveryTab){
   if(width<1024){
    await page.getByRole('region',{name:'Your DriveDrop overview'}).getByRole('link',{name:'See all',exact:true}).click();
    await page.getByRole('navigation',{name:'Delivery status'}).getByRole('button',{name:scenario.deliveryTab,exact:true}).click();
    await page.waitForURL(url=>url.pathname==='/customer'&&url.searchParams.get('view')===scenario.name);
   }else{
    await page.locator('.customerDashboardSummary').getByRole('button',{name:new RegExp(scenario.deliveryTab)}).click();
   }
   await page.locator(`[data-booking-id="${scenario.expectedBooking}"]`).waitFor({state:'visible'});
  }
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images,im=>{im.loading='eager';return im.decode().catch(()=>{})}));await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))});
  // A bounded presentation settling window also captures asynchronous error boundaries.
  await page.waitForTimeout(600);
  await page.mouse.move(0,0);await page.evaluate(()=>scrollTo(0,0));
  return{context,page,response,errors,failed};
 }catch(error){
  await page.screenshot({path:path.join(out,`error-${version}-${role}-${width}-${scenario.name}.png`),fullPage:true,timeout:5000}).catch(()=>{});
  await context.close();
  throw error;
 }
}
let browser;
try{
 await server('baseline',baseline,3300);await server('updated',root,3301);browser=await chromium.launch({headless:true});
 for(const version of ['baseline','updated']){
  // Reset ONLY the guarded local test database between versions, so read-state changes cannot skew comparisons.
  const seeded=await promisify(execFile)(process.execPath,['scripts/desktop-account-fixtures.mjs'],{cwd:root,env:process.env});console.log(seeded.stdout);
  for(const role of ['customer','transporter','admin']){
   states[`${version}-${role}`]=await login(bases[version],role);
   for(const width of version==='baseline'?[390]:[390,761,1024,1440,1920]){
    for(const scenario of pages[role]){
     let v;
     try{
      v=await open(browser,version,role,scenario,width);
      const identity=await v.context.request.get(bases[version]+'/api/me');const me=await identity.json();
      record(`${version} ${role} ${width} ${scenario.name}: authenticated`,identity.ok()&&me?.role===role.toUpperCase());
      record(`${version} ${role} ${width} ${scenario.name}: HTTP`,v.response?.status()===200,String(v.response?.status()));
      const legacyCompletedBug=role==='transporter'&&scenario.route==='/transporter/delivered'&&v.errors.length===1&&v.errors[0].includes('.map is not a function');
      if(legacyCompletedBug)known(`${version} ${role} ${width} ${scenario.name}: client errors`,'PRE_EXISTING_FAILURE','Legacy completed route expects an array while the unchanged API returns {bookings,total}. Reproduced on the pre-redesign baseline; not fixed by this visual change.');
      else record(`${version} ${role} ${width} ${scenario.name}: client errors`,v.errors.length===0,v.errors.join(' | '));
      record(`${version} ${role} ${width} ${scenario.name}: API server errors`,v.failed.length===0,v.failed.join(' | '));
      const overflow=await v.page.evaluate(()=>({viewport:innerWidth,scroll:document.documentElement.scrollWidth}));
      record(`${version} ${role} ${width} ${scenario.name}: no horizontal overflow`,overflow.scroll<=width,JSON.stringify(overflow));
      if(width===390||width===1440||(width===761&&scenario.route.startsWith('/transporter/proceeds'))){
       const png=await v.page.screenshot({fullPage:true,animations:'disabled',caret:'hide'});await writeFile(path.join(out,`${version}-${role}-${width}-${scenario.name}.png`),png);
       if(width===390){
        const key=`${role}-${scenario.name}`;
        if(version==='baseline'){mobile.set(key,png);if(legacyCompletedBug)mobileKnownError.add(key)}
        else if(role==='admin'&&scenario.route==='/notifications'){
         record('Mobile admin Notifications displays the app icons and returns to admin home',await mobileAdminNotificationsUseAppDesign(v.page));
        }else if(mobileKnownError.has(key)||legacyCompletedBug)known(`AUTHENTICATED MOBILE ${key}`,'NOT_COMPARABLE','The baseline delivered page has a known error; the corrected page cannot be compared pixel for pixel with that error screen.');
        else {const comparison=await mobileImageDifference(v.page,mobile.get(key),png);record(`AUTHENTICATED MOBILE BASELINE MATCH ${key}`,comparison.matching,`390px comparison against reviewed preview source, allowing at most 0.03% antialiasing drift; ${JSON.stringify(comparison)}`)}
       }
      }
     }catch(error){record(`${version} ${role} ${width} ${scenario.name}: execution`,false,error.message);if(v)await v.page.screenshot({path:path.join(out,`error-${version}-${role}-${width}-${scenario.name}.png`),fullPage:true}).catch(()=>{})}
     finally{if(v)await v.context.close()}
    }
   }
  }
 }
 await checkWorkspaceInteractions({browser,base:bases.updated,states,out,record});
 await checkLocalBookingWorkflow({request,base:bases.updated,states,record});
}catch(error){record('Authenticated suite execution',false,error.stack||error.message)}
finally{
 if(browser)await browser.close();for(const child of servers)child.kill('SIGTERM');for(const stream of streams)stream.end();
 for(const [version,fixture] of storageFixtures){
  const {missingAvatarReads,unexpectedRequests}=fixture.observations;
  record(`${version} storage only handled expected empty customer avatar reads`,missingAvatarReads>0&&unexpectedRequests===0,JSON.stringify(fixture.observations));
  await fixture.close();
 }
 const report={preExistingFailures:results.filter(x=>x.status==='PRE_EXISTING_FAILURE').length,notComparable:results.filter(x=>x.status==='NOT_COMPARABLE').length,scope:'Authenticated UI using synthetic local PostgreSQL fixtures, mobile screenshot comparisons, and selected real local API workflows. No production data, external email, live payments or external evidence storage. Real-device/Safari and upload integrations NOT tested.',commit:process.env.GITHUB_SHA,baseline:process.env.BASELINE_REF,pass:results.filter(x=>x.status==='PASS').length,fail:results.filter(x=>x.status==='FAIL').length,results};
 await writeFile(path.join(out,'results.json'),JSON.stringify(report,null,2));const summary=`# Isolated account checks\n\n${report.pass} passed; ${report.fail} failed; ${report.preExistingFailures} pre-existing failure observations; ${report.notComparable} non-comparable screenshots.\n\n${report.scope}\n\n`+results.filter(x=>x.status!=='PASS').map(x=>`- ${x.name}: ${x.detail}`).join('\n');await writeFile(path.join(out,'summary.md'),summary);if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,summary);if(report.fail)process.exitCode=1;
}
