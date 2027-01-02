(()=>{ 'use strict';
const el=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6',chat:'M4 4h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-6 4V6a2 2 0 0 1 2-2Z',bell:'M4 18l2-4V9a6 6 0 0 1 12 0v5l2 4zM10 21h4M12 1v2',user:'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 22v-2a8 8 0 1 1 16 0v2',lock:'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2M12 15v2',unlock:'M7 10V7a5 5 0 0 1 10 0M6 10h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2M12 15v2',pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0',doc:'M5 2h10l5 5v15H5zM14 2v6h6M9 12h7M9 16h7',truck:'M2 17h2M9 17h6V5H2v12M15 9h4l3 4v4h-1M15 17h1M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M21 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',car:'M3 10l3-6h12l3 6v8H3zM3 10h18M6 14h2M16 14h2M6 18v3M18 18v3',cal:'M4 5h16q2 0 2 2v13q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M7 2v6M17 2v6M2 11h20M7 15h2M13 15h3M7 18h2',right:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',arrow:'M3 12h18m-7-7 7 7-7 7',play:'M7 4v16l13-8Z',pause:'M8 5v14M16 5v14',close:'M5 5l14 14M5 19 19 5',filter:'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11M8 4v4h4V4zM13 10v4h4v-4zM6 16v4h4v-4z',ok:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7',cancel:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 8l8 8M8 16l8-8',circle:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0',desktop:'M2 3h20v14H2zM12 17v4M8 21h8',phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 19h2',home:'M2 11l10-9 10 9M5 9v13h5v-7h4v7h5V9',reset:'M3 10a9 9 0 1 1 2 8M3 4v6h6',send:'M3 3l19 9-19 9 3-9zM6 12h16',call:'M6 2l4 5-3 3q2 5 7 7l3-3 5 4-2 4Q4 21 2 5Z',bank:'M2 8l10-6 10 6H2ZM5 11v7m5-7v7m4-7v7m5-7v7M2 21h20',cash:'M2 5h20v14H2ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h.2M19 12h.2',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 3',plus:'M12 4v16M4 12h16',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7h.01',map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17',edit:'M5 2h10l5 5v5M5 2v20h6M14 2v6h6M8 12h5M8 16h3M13 21l1-4 6-6 3 3-6 6z'};
const roundedCarrier='<svg aria-hidden="true" viewBox="0 0 34 26" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" class="carrierIcon">'+
 '<path d="M22.4 14.5H3.85C2.3 14.5 1.55 15.45 1.55 17.05C1.55 18.74 2.42 19.7 4.05 19.7H5.1M10.9 19.7H23.2M22.4 19.7V9.25Q22.4 7 24.65 7H26.3C27.72 7 28.57 7.47 29.35 8.55L31.18 11.14C32.06 12.4 32.45 13.48 32.45 14.98V17.1Q32.45 19.7 29.85 19.7H29M22.4 13.3H32.16"/>'+
 '<circle cx="8" cy="20" r="2.9"/><circle cx="26.1" cy="20" r="2.9"/>'+
 '<path d="M4.15 10.1C2.75 10.1 2.05 9.45 2.05 8.14C2.05 6.96 2.62 6.37 3.7 5.97C4.4 5.7 4.8 5.34 5.35 4.56C6.35 3.03 7.46 2.45 9.25 2.45H10.82C12.42 2.45 13.42 3 14.5 4.3L15.1 5C15.67 5.68 16.15 5.91 17.1 6.12C18.62 6.43 19.48 7.07 19.48 8.47C19.48 9.5 18.82 10.1 17.64 10.1Z" stroke-width="1.85"/>'+
 '<g fill="currentColor" stroke="none"><circle cx="6.1" cy="10.5" r="2"/><circle cx="15.3" cy="10.5" r="2"/></g></svg>';

const checklistIcon='<svg aria-hidden="true" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" class="checklistIcon"><path d="M8.4 4.4H6Q4 4.4 4 6.4V21.8Q4 23.8 6 23.8H20Q22 23.8 22 21.8V6.4Q22 4.4 20 4.4H17.6M10 2.2H16Q17.5 2.2 17.5 3.7V6.5H8.5V3.7Q8.5 2.2 10 2.2ZM7.75 11.9 9.05 13.15 11.4 10.5M14.2 12.1H18.3M7.75 17.9 9.05 19.15 11.4 16.5M14.2 18.1H18.3"/></svg>';
const ic=n=>n==='newMessages'?m2Icon:n==='newQuotes'?q3Icon:n==='carCarrier'?roundedCarrier:n==='r2'?checklistIcon:n?`<svg aria-hidden="true" viewBox="0 0 24 24" fill="${n==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="${n==='pause'?3:1.8}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[n]}"/></svg>`:'';
const btn=(a,t,c='',i='')=>`<button type="button" data-a="${a}" class="${c}">${ic(i)}${t}</button>`;
const icon=(a,i,label,c='ico')=>`<button type="button" data-a="${a}" class="${c}" aria-label="${label}" title="${label}">${ic(i)}</button>`;
const options=(list,v)=>list.map(o=>`<option ${o===v?'selected':''}>${esc(o)}</option>`).join('');
const note=(a,b='',i='info',c='')=>`<div class="notice ${c}">${ic(i)}<div><strong>${a}</strong>${b?`<p>${b}</p>`:''}</div></div>`;
const pill=(s,c='',i='')=>`<span class="pill ${c}">${ic(i)}${s}</span>`;

function routeRow(j){return `<div class="jobroute"><span>${ic('pin')}${esc(j.from)}</span>${ic('arrow')}<span>${ic('pin')}${esc(j.to)}</span></div>`}
const empty=(title,p,a,label)=>`<div class="panel empty">${ic('doc')}<h3>${title}</h3><p>${p}</p>${a?btn(a,label,'btn primary'):''}</div>`;

function stopAudio(){document.querySelectorAll("audio").forEach(a=>a.pause())}

function modal(title,content,isChat=false){
closeMobileMenu(true)
chatVoice?.interrupt()
bidNote?.dispose()
stopAudio();if(el('overlay').hidden)oldFocus=document.activeElement;
el('toast').hidden=true;el('overlay').hidden=false;
el('dialog').className=isChat?'chat':'';
el('dialog').innerHTML=`<div class="modalhead"><h2 id="dtitle">${title}</h2>${icon('close','close','Close')}</div>`+(isChat?content:`<div class="modalbody">${content}</div>`);
['heading','scroll','foot'].forEach(k=>el(k).inert=true);el('dialog').querySelector('button').focus({preventScroll:true});paintMaps()
}
function closeModal(){
bidNote?.dispose()
desktop?.clearPhoto()
if(typeof recordSession!=='undefined'&&recordSession)clearRecord();
stopAudio();staged=null;el('overlay').hidden=true;el('dialog').innerHTML='';['heading','scroll','foot'].forEach(k=>el(k).inert=false);
if(oldFocus?.isConnected)oldFocus.focus({preventScroll:true});oldFocus=null;
const s=el('jump');if(s)s.value=mode
}
function toast(text,a,t,duration=5800){
clearTimeout(toastTimer);el('toast').innerHTML=`<span>${esc(text)}</span>${a?btn(a,t):''}`;el('toast').hidden=false;toastTimer=setTimeout(()=>el('toast').hidden=true,duration)
}
function formdata(f){
 const data=new FormData(f),v=Object.fromEntries(data);
 if(f.id==='post'&&!f.dataset.scrap){
  v.methods=data.getAll('method');
  v.method=v.methods[0];
 }
 return v
}
function remember(){if(mode==='scrap'&&customer())return rememberScrap();if((mode==='post'||el('post')?.dataset.combined)&&el('post')&&!el('post').dataset.scrap)draft=formdata(el('post'))}

let prefs={},usingGPS=false,calStart='',calEnd='',month='';
const vehicleTypes=[
  'Car',
  'Van',
  'Motorcycle',
  'Classic / prestige',
  'Motorhome / campers',
  'Caravan / trailers',
  'Plant / farm',
  'Other vehicles',
]         ;

function vehicleTypeCategory(value        )                 {
  const type=typeof value==='string'?value.trim().toLowerCase():'';
  switch(type){
    case 'car':return 'Car';
    case 'van':return 'Van';
    case 'motorcycle':return 'Motorcycle';
    case 'classic':
    case 'classic / prestige':
    case 'classic / prestige vehicle':return 'Classic / prestige';
    case 'motor home':
    case 'motor_home':
    case 'motorhome':
    case 'motorhome / campers':return 'Motorhome / campers';
    case 'caravan':
    case 'trailer':
    case 'trailers':
    case 'caravan / trailer':
    case 'caravan / trailers':return 'Caravan / trailers';
    case 'plant machine':
    case 'plant machinery':
    case 'farm machine':
    case 'farm machinery':
    case 'plant / farm':
    case 'plant / farm machine':
    case 'plant / farm machinery':return 'Plant / farm';
    case 'other':
    case 'other vehicle':
    case 'other vehicles':
    case 'truck':return 'Other vehicles';
    default:return null;
  }
}

function vehicleTypeDisplay(value        )       {
  const original=typeof value==='string'?value.trim():'';
  if(!original)return 'Not specified';
  // Retain the older truck label while normalising previous category names.
  if(original.toLowerCase()==='truck')return original;
  return vehicleTypeCategory(original)||original;
}

const transportTypeValues=['ANY','DRIVEN','OPEN','ENCLOSED']         ;

const transportTypes=[
  {value:'ANY',label:'Any transport'},
  {value:'DRIVEN',label:'Driven'},
  {value:'OPEN',label:'Open transport'},
  {value:'ENCLOSED',label:'Enclosed transport'},
]                                                                     ;

function transportTypeCategory(value        )              {
  const type=typeof value==='string'?value.trim().toLowerCase():'';
  switch(type){
    case 'driven':return 'DRIVEN';
    case 'open':
    case 'open transport':return 'OPEN';
    case 'enclosed':
    case 'enclosed transport':return 'ENCLOSED';
    default:return 'ANY';
  }
}

function transportTypeDisplay(value        )       {
  const category=transportTypeCategory(value);
  return transportTypes.find(type=>type.value===category)?.label||'Any transport';
}

const enclosedTransportVehicleTypes=new Set(['Car','Motorcycle','Classic / prestige']);

const enclosedTransportCompatibilityMessage='Enclosed transport is only available for cars, motorcycles, and classic / prestige vehicles. Please choose a compatible vehicle type or another transport type.';
const drivenTransportCompatibilityMessage='Any transport and Driven are only available for vehicles that run and drive. For a non-running vehicle, choose Open transport or a compatible Enclosed transport option.';
function isTransportRunningCompatible(transportType        ,running        )        {
 return !['ANY','DRIVEN'].includes(transportTypeCategory(transportType))||(running!==false&&running!=='false');
}

function isTransportVehicleCompatible(transportType        ,vehicleType        )        {
 if(transportTypeCategory(transportType)!=='ENCLOSED')return true;
 const category=vehicleTypeCategory(vehicleType);
 return category!==null&&enclosedTransportVehicleTypes.has(category);
}
const line31=(body,w=1.95)=>'<svg viewBox="0 0 48 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+w+'">'+body+'</svg>';
const path31=d=>'<path d="'+d+'"/>';
const circle31=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
const axle31=(x,y=24,r=3.9)=>circle31(x,y,r)+'<circle cx="'+x+'" cy="'+y+'" r="1.15" fill="currentColor" stroke="none"/>';
const cab31='M30 24V11H36Q38 11 39.4 13L44.2 19Q45 20 45 21.4V23Q45 24 43 24H42M34 11.5V18H43';
const vehicles31=[
 line31(path31('M7.9 24H4.4Q2.5 24 2.5 21.5V18Q2.5 16 5 15.5L9 14.6 15.2 8.1Q16.6 6.6 19 6.6H25.4Q27.4 6.6 29.5 8.4L36 14L42 15.6Q45.5 16.6 45.5 20V22Q45.5 24 43 24H40M16 24H32M10 14.5H35.5M23 7V14.5M40.5 18.7H44M3 19H5')+axle31(12)+axle31(36)),
 line31(path31('M7.3 24H4Q2.5 24 2.5 22V7.7Q2.5 5 5.2 5H27Q31 5 33.2 8.4L37.8 15.5 43.3 17.4Q45.4 18.3 45.4 20.5V22Q45.4 24 43.5 24H40.6M15.6 24H32.4M26 5V23.5M27 15.5H37M6.5 10H21M6.5 14H21M42.5 20H45')+axle31(11.5)+axle31(36.5)),
 line31(circle31(9,22,6.3)+circle31(39,22,6.3)+path31('M9 22L17 14.5M39 22L30 5 26 4M31.7 8H37.8L39 12.2 34 12.5M34.5 14Q40 11.8 45.5 16M9 24.2H24Q27.5 24.2 28.8 21L32.2 14.5M13 11 6.5 8.5H3L5 12.7 13 14.5 19 20.7H25.7L28.8 15.4')+'<path d="M11.3 10.5H18.6C22.3 6.1 27.4 6.3 31 10.8L29.8 15H18L13 13.5Z" fill="currentColor"/>'+path31('M8.4 21.6H17M17 15 22 20.7M25.8 15.6 22 20.7')),
 line31(path31('M6.5 23.6H3V20C3.5 16 7.4 14.3 9 14L13 7Q14 5.4 16 5.4H21.7Q24 5.4 25 7L29 14H37.7Q42 14 43 18V22.7H45.5M15 24H30.8M9.5 14H28.6M18 6V13.8M15.5 18H18M31.7 17.2V19M35 17.2V19M40 23.5H43M3 16V9Q3 7.5 4.5 7.5H5.4Q7 7.5 7 9V14')+axle31(10.7,23.6,4.6)+axle31(35.8,23.6,4.6)),
 line31(path31('M7.5 24H4Q2.5 24 2.5 22V6Q2.5 3.5 5 3.5H32Q36.5 3.5 38 7.5V10H28V24H15.8M28 10H34L38 16.5 43 18Q45 18.7 45 21V24H40.6M28 16.5H38M28 24H32.4M6 8H14V14H6ZM18.5 23V8H24V23M6 18H12')+axle31(11.7)+axle31(36.5)),
 line31(path31('M14.6 24H6Q3 24 3 21V7Q3 4.5 6 4.5H25C31.5 4.5 36.5 9.5 36.5 17V21Q36.5 24 33.5 24H23M34 24H45V21.5M7.2 9H17.4V15H7.2ZM22 24V9.2H28.3V24M7.2 19H11.2M32 15.5H36')+axle31(18.8)),
 line31(circle31(12.5,21,7.7)+circle31(12.5,21,3.2)+axle31(38.5,23.2,5.3)+path31('M2.6 14A12 12 0 0 1 18 10.6M11 9V3.5H24.5L27 14H39.5Q42 14 42 16.5V18.9M20 24H33M7.8 3.5H27M18 4V13.5H27V23M34.5 14V7H37M31.2 18H34')),
 line31(path31('M7 24H3V12H27L24 22H16M4 16.5H26M9 13V16M15.5 13V16M22 13V16M15.5 24H33.5M30 12V9Q30 7 32 7H36Q38 7 39 9L42 15 44 16.5Q45 17 45 19V24H42M30 24V12M34 8V15H42M43 20H45')+axle31(11.3)+axle31(37.7))
];
const methodMarks31={
 ANY:line31(path31('M9 8H13C23 8 23 24 33 24H40M34 18 40 24 34 30M9 24H13C16 24 18.3 22 20.8 19.1M27 12Q29.6 8 33.4 8H40M34 2 40 8 34 14'),2.5),
 DRIVEN:line31(circle31(24,16,13.4)+circle31(24,16,3.2)+path31('M11.1 13.3Q24 8 36.9 13.3M11.1 15.1Q21 17.1 21 28M36.9 15.1Q27 17.1 27 28M24 19.2V29.4'),2.1),
 OPEN:roundedCarrier,
 ENCLOSED:line31(path31('M7.5 24H3V6Q3 4.5 5 4.5H28Q30 4.5 30 6.5V23.9M15.5 24H33.8M3 18.9H30'+cab31)+axle31(11.5)+axle31(37.8))
};
const methods31=transportTypes.map(({value,label})=>({code:value,name:label,label}));
const runs31=['Runs & drives','Non-running'];
function methodNames31(v){
 return (v.methods??(v.method?[v.method]:[])).map(name=>name==='Any'?'Any transport':name)
}
function methodText31(v){return methodNames31(v).join(' or ')}
function why31(v,k,value){
 if(k!=='method')return '';
 if(!isTransportVehicleCompatible(value,v.type))return 'Enclosed transport is only available for cars, motorcycles and classic / prestige vehicles.';
 if(!isTransportRunningCompatible(value,v.run===runs31[0]))return 'Any transport and Driven require a vehicle that runs and drives.';
 return '';
}
function fits31(v){
 const names=methodNames31(v);
 return vehicleTypes.includes(v.type)&&runs31.includes(v.run)&&names.length>0
  &&new Set(names).size===names.length&&(!names.includes('Any transport')||names.length===1)
  &&names.every(name=>methods31.some(m=>m.name===name)&&!why31(v,'method',name))
}
function reason31(v){
 if(!methodNames31(v).length)return 'Choose at least one transport type.';
 const canEnclose=isTransportVehicleCompatible('ENCLOSED',v.type);
 if(v.run===runs31[1])return canEnclose?'Non-running vehicles must be carried. Choose Open transport, Enclosed transport or both.':'Only Open transport is available for this non-running vehicle type.';
 return canEnclose?'':why31(v,'method','Enclosed transport')
}
function choose31(t){
 if(t.name!=='method'||t.form?.id!=='post'||!t.checked)return;
 for(const other of t.form.querySelectorAll('input[name=method]:checked')){
  if((other.value==='Any transport')!==(t.value==='Any transport'))other.checked=false;
 }
}
function guide31(v){
 const msg=reason31(v);
 return msg?ic('info')+'<span>'+esc(msg)+'</span>':'';
}
const mark31='<span class="pickTick31" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.1"><path d="m3.6 8 3 3.2 5.9-6.4"/></svg></span>';
function fields31(v){
 const row=(k,value,icon,name=value)=>{
  const why=why31(v,k,value);
  return `<label class="pick31"${why?' title="'+esc(why)+'"':''}><input type="${k==='method'?'checkbox':'radio'}" ${k==='method'?'':'required'} name="${k}" value="${esc(value)}" ${(k==='method'?methodNames31(v).includes(value):value===v[k])?'checked':''} ${why?'disabled':''}><span class="pickBody31">${icon}<span class="pickName31">${esc(name)}</span>${mark31}</span></label>`
 };
 const group=(title,k,rows)=>`<fieldset class="pickGroup31 ${k}31" aria-describedby="guide31"><legend>${title}</legend><div class="pickGrid31">${rows.join('')}</div></fieldset>`;
 return `<div class="choiceBox31 wide">
  ${group('Vehicle type','type',vehicleTypes.map((type,i)=>row('type',type,vehicles31[i])))}
  ${group('Running condition','run',runs31.map((run,i)=>row('run',run,'',i?run:'Runs and drives')))}
  ${group('Transport type<span class="methodHint31">Choose one or more</span>','method',methods31.map(({name,code})=>row('method',name,methodMarks31[code])))}
  <div id="guide31" role="status" aria-live="polite" aria-atomic="true">${guide31(v)}</div>
 </div>`
}
function update31(f){
 let v=formdata(f),removed=false;
 for(const i of f.querySelectorAll('.pick31 input[name=method]')){
  const reason=why31(v,i.name,i.value);
  if(reason&&i.checked){i.checked=false;removed=true}
  i.disabled=Boolean(reason);
  if(reason)i.parentElement.title=reason;else i.parentElement.removeAttribute('title');
 }
 if(removed&&!f.querySelector('input[name=method]:checked'))f.querySelector('input[value="Open transport"]').checked=true;
 if(removed)v=formdata(f);
 el('guide31').innerHTML=guide31(v);
 f.querySelector('button.lg').disabled=!fits31(v);
 return v;
}
function showMethod31(s){
 const found=methods31.find(m=>m.name===s);
 return found?'<span class="mini31">'+methodMarks31[found.code]+esc(found.name)+'</span>':esc(s)
}
function displayMethods31(j){
 const names=methodNames31(j);
 if(names.length<2)return showMethod31(names[0]||j.method);
 return '<span class="accepted31">'+names.map((n,i)=>'<span class="unit31">'+(i?'or ':'')+showMethod31(n)+'</span>').join(' ')+'</span>'
}
function transportMeta31(j,quote=false){
 if(methodNames31(j).length>1)return (quote?esc(j.type)+' · ':'')+esc(j.run)+displayMethods31(j);
 return quote?esc(j.type)+' · '+displayMethods31(j)+' · '+esc(j.run):esc(j.run)+' · '+displayMethods31(j)
}
function matchesMethod31(j,name){
 if(name===orig().method)return true;
 const names=methodNames31(j);
 return names.includes(name)||(names.includes('Any transport')&&!why31(j,'method',name))
}
const gridMark31='<svg viewBox="0 0 48 32" fill="none" stroke="currentColor" stroke-width="2.35"><rect x="11" y="3" width="10" height="10" rx="2"/><rect x="27" y="3" width="10" height="10" rx="2"/><rect x="11" y="19" width="10" height="10" rx="2"/><rect x="27" y="19" width="10" height="10" rx="2"/></svg>'
const optionCheck31='<svg viewBox="0 0 24 24"><path d="m4 12 5 5L20 6" stroke-width="2.7"/></svg>'
function filters31(vehicleOnly=false,menu='transportList31'){
 const enclosed=filter.method==='Enclosed transport';
 const vehicleRows=['All vehicle types',...vehicleTypes].map(t=>'<option '+(t===filter.type?'selected ':'')+(enclosed&&vehicleTypes.includes(t)&&!isTransportVehicleCompatible('ENCLOSED',t)?'disabled':'')+'>'+esc(t)+'</option>').join('');
 const vehicle='<label>Vehicle type<select name="type">'+vehicleRows+'</select></label>';
 if(vehicleOnly)return vehicle;
 const types=[{name:orig().method,label:'All transport types'},...methods31];
 const icon=m=>'<span aria-hidden="true" class="transportMark">'+(m.code?methodMarks31[m.code]:gridMark31)+'</span>';
 const current=types.find(m=>m.name===filter.method)||types[0];
 const options=types.map(m=>{
  const disabled=vehicleTypes.includes(filter.type)&&!isTransportVehicleCompatible(m.name,filter.type);
  return `<button type="button" role="option" tabindex="-1" value="${esc(m.name)}" aria-selected="${current===m}" ${disabled?'disabled':''}>${icon(m)}${esc(m.label)}<span aria-hidden="true" class="optionTick">${optionCheck31}</span></button>`
 }).join('');
 return vehicle+`<div class="field methodFilter31">Transport type
  <input type="hidden" name="method" value="${esc(current.name)}">
  <button class="methodButton31" aria-label="Transport type, ${esc(current.label)}" type="button" aria-haspopup="listbox" aria-controls="${menu}" aria-expanded="false"><span class="methodValue31">${icon(current)}${esc(current.label)}</span><svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>
  <div class="methodMenu31" id="${menu}" role="listbox" aria-label="Transport type" hidden>${options}</div>
 </div>`
}
function toggleMethod31(box,open,restore=false){
 const button=box.querySelector('.methodButton31'),list=box.querySelector('.methodMenu31');
 button.setAttribute('aria-expanded',String(open));list.hidden=!open;
 if(open){
  if(box.closest('#moreFilters'))box.scrollIntoView({block:'nearest',inline:'nearest'});
  list.querySelector('[aria-selected=true]').focus({preventScroll:true});
 }
 else if(restore)button.focus({preventScroll:true})
}
document.addEventListener('click',event=>{
 const box=event.target.closest('.methodFilter31');
 for(const other of document.querySelectorAll('.methodFilter31:has([aria-expanded=true])'))if(box!==other)toggleMethod31(other,false);
 if(!box)return;
 const button=event.target.closest('button');
 if(button?.matches('.methodButton31'))return toggleMethod31(box,button.getAttribute('aria-expanded')!=='true');
 if(!button?.matches('[role=option]:enabled'))return;
 const input=box.querySelector('input'),formId=input.form.id;
 input.value=button.value;
 toggleMethod31(box,false);
 input.dispatchEvent(new Event('change',{bubbles:true}));
 el(formId)?.querySelector('.methodButton31')?.focus({preventScroll:true})
});
document.addEventListener('keydown',event=>{
 const box=event.target.closest('.methodFilter31');
 if(!box)return;
 const open=!box.querySelector('.methodMenu31').hidden;
 if(event.key==='Tab'){if(open)toggleMethod31(box,false,true);return}
 if(event.key==='Escape'&&open){event.preventDefault();toggleMethod31(box,false,true);return}
 if(!['ArrowDown','ArrowUp','Home','End'].includes(event.key))return;
 event.preventDefault();
 if(!open)return toggleMethod31(box,true);
 const options=[...box.querySelectorAll('[role=option]:enabled')];
 const i=options.indexOf(event.target),last=options.length-1;
 options[event.key==='Home'?0:event.key==='End'?last:Math.min(last,Math.max(0,i+(event.key==='ArrowUp'?-1:1)))].focus()
});


let vehicleOpen56=false;
function combined56(){
 return z.area==='app'&&customer()&&['home','post'].includes(mode)&&el('site').clientWidth<=760;
}
// Keep the journey controls mounted in both states. Only the additional fields fold.
function mobileQuoteFields(v){
 const labels={'Open transport':'Open','Enclosed transport':'Enclosed','Motorhome / campers':'Motorhome/camper','Caravan / trailers':'Caravan / trailer'}
 function tile(key,value,graphic){
  const multi=key==='method',reason=why31(v,key,value)
  const checked=multi?methodNames31(v).includes(value):v.type===value
  const label=esc(labels[value]||value).replace('Motorhome/','Motorhome/<wbr>')
  return `<label class="tile pick31"${reason?' title="'+esc(reason)+'"':''}>
   <input type="${multi?'checkbox':'radio'}" name="${key}" value="${esc(value)}" aria-label="${esc(value)}"
     ${checked?'checked':''} ${reason?'disabled':''} ${multi?'':'required'}>
   <span>${graphic}<b>${label}</b>${multi?'<i>'+ic('checkPlain')+'</i>':''}</span></label>`
 }
 const field=(key,title,hint,required=true)=>`<label class="box">${title}<input name="${key}" value="${esc(v[key])}" placeholder="${hint}" autocomplete="off" ${required?'required maxlength="45"':'maxlength="12"'}></label>`
 return `<div class="mobileQuote">
  <fieldset class="methods method31" tabindex="-1" aria-describedby="guide31">
   <legend>Transport type <em>Choose one or more</em></legend>
   <div class="grid">${methods31.map(m=>tile('method',m.name,methodMarks31[m.code])).join('')}</div>
  </fieldset>
  <div id="guide31" role="status" aria-live="polite" aria-atomic="true">${guide31(v)}</div>
  <div class="sechead"><i>${ic('car')}</i><h2 tabindex="-1" id="vtitle56">Vehicle details</h2>
   <button data-a="fold56" class="fold" type="button" aria-controls="vehicle56" aria-expanded="true" aria-label="Collapse vehicle details">${ic('up')}</button>
  </div>
  <div class="grid details">
   ${field('make','Make','e.g. BMW')}${field('model','Model','e.g. 3 Series')}
   <label class="box">Condition<span class="runwrap"><select name="run" required>${options(runs31,v.run)}</select>${ic('down')}</span></label>
   ${field('reg','Registration <em>(optional)</em>','e.g. AB12 CDE',false)}
  </div>
  <fieldset class="kinds"><legend>Vehicle type</legend>
   <div class="grid">${vehicleTypes.map((type,i)=>tile('type',type,vehicles31[i])).join('')}</div>
  </fieldset>
  <div class="upload"><span class="vehicleThumb">${photo?'<img src="'+esc(photo)+'" alt="Vehicle preview">':ic('camera')}</span>
   <div><strong>Vehicle photo</strong><small>${photo?'Photo added':'Optional'}</small></div>
   ${btn('photo',photo?'Remove':ic('uploadVehicle')+'<span>Add photo</span>','add')}
  </div>
  <label class="box">Collection notes <em>(optional)</em><textarea name="notes" maxlength="450" placeholder="Access, vehicle condition or anything else that might help">${esc(v.notes)}</textarea></label>
  <button class="submit lg" type="submit">Request quotes ${ic('arrow')}</button>
  <div class="expiry">${ic('clock')}<span id="until"></span></div>
 </div>`
}
function dashboardQuote56(v){
 const address=(key,label,marker)=>`<label class="leg56 ${marker}"><span class="dot56"></span><span class="value56"><small>${label}</small><input aria-label="${label}" autocomplete="off" name="${key}" placeholder="Town, address or postcode" value="${esc(v[key])}" required pattern=".*\\S.*" maxlength="45" enterkeyhint="next" aria-controls="vehicle56"></span></label>`;
 const open=vehicleOpen56,advert=banner("dashboard");
 return `<div class="together56">
 ${advert||`<div class="phonehero" id="hero56">Welcome back, ${firstName()}<h1>Get a quote</h1></div>`}
 <div class="post merged56">
 <form class="panel" id="post" data-combined="yes">
 ${advert?'<h2 class="quoteTitle">Get a quote</h2>':''}
 <section id="journey56" aria-label="Journey details">
 ${address('from','Collect from','pick56')}${address('to','Deliver to','drop56')}
 <input type="hidden" name="date" value="${esc(v.date)}"><input type="hidden" name="end" value="${esc(v.end)}">
 <button type="button" data-a="window" class="dates56" aria-label="Collection date window" aria-labelledby="wlabel windowval" aria-haspopup="dialog">
 ${ic('cal')}<span class="value56"><small id="wlabel">Collection date window</small><span id="windowval">${windowText(v)}</span></span>${ic('down')}</button>
 <button type="button" class="btn primary full next56" data-a="expand56" aria-controls="vehicle56" aria-expanded="${open}" ${open?'hidden':''}>Request quotes ${ic('arrow')}</button>
 </section>
 <section id="vehicle56" aria-labelledby="vtitle56" ${open?'':'hidden'}>
 ${mobileQuoteFields(v)}
 </section>
 </form></div>
 <div id="liveActivity" style="display:contents">${activity56()}</div>
 </div>`
}
function alignJourney57(instant=false){
 const sc=el('scroll'), f=el('post');
 if(!f?.dataset.combined||!vehicleOpen56)return;
 const top=sc.scrollTop+f.getBoundingClientRect().top-sc.getBoundingClientRect().top-12;
 sc.scrollTo({top,behavior:instant||matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
}
function expand56(open,source='button'){
 const f=el('post');if(!f?.dataset.combined)return;
 const reveal=f.querySelector('[data-a=expand56]'),details=el('vehicle56'),wasOpen=vehicleOpen56;
 vehicleOpen56=open;details.hidden=!open;reveal.hidden=open;
 reveal.setAttribute('aria-expanded',String(open));
 if(!open){
  remember();reveal.focus({preventScroll:true});
  el('scroll').scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
  return
 }
 if(source==='button')el('vehicle56').querySelector('fieldset')?.focus({preventScroll:true});
 if(source==='date-focus')return;
 if(!wasOpen||source==='calendar'||source==='button'){
  if(source==='calendar')alignJourney57(true);
  else requestAnimationFrame(()=>{if(f.isConnected)alignJourney57()});
 }
}
document.addEventListener('focusin',e=>{
 if(!e.target.closest('#journey56')||vehicleOpen56)return;
 if(e.target.matches('input'))expand56(true,'field');
 else if(e.target.matches('.dates56'))expand56(true,'date-focus');
});
function syncDashboard56(){
 if(z.area!=='app'||!customer()||!['post','home'].includes(mode))return;
 const prev=!!el('post')?.dataset.combined;
 if(prev===combined56())return;
 remember();
 if(combined56()&&mode==='post'&&draft)vehicleOpen56=true;
 render();
 if(combined56()&&vehicleOpen56)alignJourney57(true);
}

function post(combined=false){
const v=Object.assign({from:'',to:'',date:today,end:later(today,2),method:'Open transport',type:'Car',make:'',model:'',run:'Runs & drives',notes:''},draft||{});
const inp=(k,n,cl='')=>`<label class="${cl}">${n}<span class="fieldline">${k==='from'||k==='to'?ic('pin'):''}<input name="${k}" value="${esc(v[k])}" required maxlength="45" autocomplete="off"></span></label>`;
if(!vehicleTypes.includes(v.type))v.type='Car';
if(!runs31.includes(v.run))v.run=runs31[0];
if(cd?.enabled())return cd.form(v,false);
if(combined)return dashboardQuote56(v);
const step=(i,icn,t,d)=>`<div class="step"><span>${i}</span>${ic(icn)}<div><h2>${t}</h2><p>${d}</p></div></div>`;
const vehicleFields=`<div class="two">${fields31(v)}${inp('make','Make')}${inp('model','Model')}<label class="wide">Registration (optional)<input name="reg" maxlength="12" value="${esc(v.reg)}" placeholder="e.g. AB12 CDE"></label>
<div class="spread wide photochoice">${photo?photoHtml({image:photo,car:'Vehicle'}):''}<div class="grow"><b>Vehicle photo</b><br><small>${photo?'Photo added':'Optional'}</small></div>${btn('photo',photo?'Remove':'Add photo','btn slim')}</div><label class="wide">Additional details<textarea name="notes" maxlength="450">${esc(v.notes)}</textarea></label></div>`;

return `<div class="reqtop"><h1>Get a quote</h1><p>Tell us what needs moving and receive quotes from independent transporters.</p></div>
<div class="post"><form class="panel" id="post">
<section>${step(1,'pin','<span class="desktop">Collection & delivery</span><span class="mobile">Journey details</span>','Where is your vehicle going?')}
<div class="two">${inp('from','Collection','mobwide')}${inp('to','Delivery','mobwide')}
<div class="mobwide datefield"><span id="wlabel">Collection date window</span><input type="hidden" name="date" value="${v.date}"><input type="hidden" name="end" value="${v.end}">
<button class="datebox" type="button" data-a="window" aria-labelledby="wlabel windowval" aria-haspopup="dialog"><span id="windowval">${windowText(v)}</span>${ic('cal')}</button><small id="until"></small></div>
</div></section>
<hr class="rule"><section>
${step(2,'car','Vehicle details','Help transporters give an accurate quote.')}${vehicleFields}
<button class="btn primary full lg mt">Request quotes ${ic('arrow')}</button></section>
</form><aside class="stack"><div class="panel"><div class="sideart"></div><h2>What happens next?</h2>${[['Receive quotes','Transporters can send you a price as soon as your request goes live.'],['Compare prices','See each quote in Messages with the transporter’s photo and name.'],['Arrange your move','Reply to discuss collection and delivery. Your request stays live through the last date you choose.']].map(([a,b],i)=>`<div class="steps"><span class="number">${i+1}</span><div><b>${a}</b><p>${b}</p></div></div>`).join('')}</div>${note('Private conversations','You can reply to more than one quote. Each transporter only sees your conversation with them.','lock')}</aside></div>`
}

let quoteTextsAvailable=false
let members={},people={},directory={},me=null,ratings={},signedIn=false;

const money=x=>'£'+Number(x).toLocaleString('en-GB',{minimumFractionDigits:x%1?2:0,maximumFractionDigits:2});

let user,driver,mode,phone=false,today,jobs,quotes,seq,focusId,thread,folder,jobFilter,filter,filterOpen,query,voice,oldFocus,photo,toastTimer,playing,draft,typed;
const orig=()=>({type:'All vehicle types',method:'Any transport type',near:'',within:'25 miles',sort:'Soonest first'});
const customer=()=>me?me.role==='CUSTOMER':signup.role!=='driver';
const roleName=()=>customer()?'Customer':'Transporter';
const route=j=>j.scrap?'Scrap · '+esc(j.from):esc(j.from)+' → '+esc(j.to);
const jobOf=q=>jobs.find(j=>j.id===q.job);
const isLive=j=>!!j&&!j.hiddenByAdmin&&!j.withdrawn&&j.end>=today;
const openJobs=()=>jobs.filter(isLive);
const byJob=(j,id=user)=>quotes.find(q=>q.job===j.id&&q.owner===id);
const connection=q=>q.connected;
const pending=()=>quotes.filter(q=>q.owner===user&&!connection(q)&&isLive(jobOf(q)));
const inbox=()=>quotes.filter(q=>!hiddenChat(q)&&(customer()?true:q.owner===user&&connection(q))&&(isLive(jobOf(q))||connection(q))).sort((a,b)=>b.sent.localeCompare(a.sent)||b.last-a.last);
const unread=()=>inbox().filter(q=>q.unread===user).length;
const day=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).replace(',','');
const later=(s,n)=>new Date(Date.parse(s+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);
const windowText=j=>day(j.date)+(j.end===j.date?'':' – '+day(j.end))+(j.hours?' · '+esc(j.hours):'');
const spanLabel=(j,listing=false)=>`<span class="spanlabel">${listing?listingArt('calendar'):ic('cal')}${desktop?.enabled()?windowText(j).replace(/(\w{3}) (\d{1,2}) (\w{3})/g,'$1&nbsp;$2&nbsp;$3'):windowText(j)}</span>`;
const unusedPeriodSummary=j=>j.date&&j.end&&j.end>=j.date?note(windowText(j),'Your advert stays live through '+day(j.end)+', even after you reply to a quote.','cal'):note('Choose a valid collection window','The latest date must be on or after the earliest date.','cal','warm');

Object.assign(paths,{
 recycle:'M7.7 6.4 10.2 2a2 2 0 0 1 3.5 0l3.1 5.4m-4.1-1 4.3 1.3 1.1-4.3M19 11l2.7 4.6a2 2 0 0 1-1.8 3h-6.1m2.9-3-3 3 3 3M9.6 18.6H4a2 2 0 0 1-1.7-3L5.4 10m1 4-1-4.1-4.2 1.2',
 uploadVehicle:'M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
 checkPlain:'m5 12 4 4L19 6',
 shieldTick:'M12 2 3 6v5.2C3 16 7 20 12 22c5-2 9-6 9-10.8V6ZM8 11.5l2.8 2.8 5.3-5.3',
 backArrow:'M19 12H4m6-6-6 6 6 6',enter:'M14 12H2m7-5 5 5-5 5M14 4h5q2 0 2 2v12q0 2-2 2h-5',
 keyTag:'M16 3a5 5 0 0 0-4.8 6.3L3 17.5V21h4v-3h3v-2.5l4-3A5 5 0 1 0 16 3M17 7h.1',
});

const stars=n=>`<span class="ratingStars" aria-label="${n} out of 5 stars">${'★'.repeat(n)}<i>${'★'.repeat(5-n)}</i></span>`;
function chatIdentity(dest,q){
 if(!customer())return conversationFace(q,'smallpf')+'<div class="grow"><h3>'+people[dest]+'</h3><small>Customer</small></div>';
 return `<button type="button" class="transporterHead grow" data-a="profile:${q.id}" aria-label="View ${people[dest]} profile and reviews">${face(dest,'smallpf')}<span><b>${people[dest]} ${ic('right')}</b><small>${profileReviews26(dest).length?'<span class="star">★</span> '+rating26(dest):'New transporter'}<em>View profile</em></small></span></button>`
}
let returnFromProfile=null;
function viewProfile(q){
 if(!customer()||!q||!inbox().includes(q))return;
 returnFromProfile={q:q.id,scroll:el('log')?.scrollTop||0,list:mailList()?.scrollTop||inboxY};
 mode='profile';focusId=q.id;thread=true;render()
}
function chatReturn(){
 if(cd?.enabled()&&cd.backToQuotes())return;
 const state=returnFromProfile;mode='inbox';focusId=state?.q||focusId;thread=true;render();
 if(state){inboxY=state.list;const list=mailList();if(list)list.scrollTop=state.list;const log=el('log');if(log)log.scrollTop=state.scroll}
}
function profile(){
 const q=quotes.find(q=>q.id===focusId),id=q.owner,[town,bio]=directory[id],rr=profileReviews26(id),rating=rr.length?rating26(id).split(' · '):['','No reviews yet'];
 return `<div class="profilePage">
 ${btn('chatReturn','Back to conversation','goBack','backArrow')}
 <div class="profileLayout">
 <div class="publicIntro panel">
 <div class="transportCover">${members[id].truck?imgTag(members[id].truck):''}</div>
 <div class="introContent">
 <div class="profilePortrait">${face(id)}${btn('chatReturn','Message','btn primary slim','chat')}</div>
 <h1>${members[id].logo?imgTag(members[id].logo):''}${people[id]}</h1>
 <div class="rateSummary">${rr.length?'<span class="star">★</span> <b>'+rating[0]+'</b><span>·</span>'+btn('readReviews',rating[1],'readReviews'):'New transporter'}</div>
 <div class="townLine">${ic('pin')} ${town}</div>
 <p>${bio}</p>
 </div>
 </div>
 <div class="publicReviews" id="reviewSection"><div class="spread"><h2>Customer reviews</h2>${rr.length?'<small>Most recent</small>':''}</div>
 ${rr.map(([name,car,date,n,copy])=>`<article class="panel reviewCard"><div class="spread"><div class="flex"><span class="initials">${name[0]}</span><div><b>${name}</b><small>${car}</small></div></div><div class="endDate">${stars(n)}<small>${date}</small></div></div><p>${esc(copy)}</p></article>`).join('')||'<div class="panel reviewCard"><p>This transporter hasn’t received a review yet.</p></div>'}

 </div></div></div>`
}

let signup={},details64=Object.create(null);
const inSignup=()=>['join','login62','verify','verified'].includes(mode);
const joinSide=()=>signup.role==='driver'?'Transporter':'Customer';
const side62=()=>signup.role||(customer()?'customer':'driver');
function showAccess(role='customer',login=false){
 if(guest?.active)leaveGuest()
 if(me)return enter();
  const isDriver=role==='driver';
  z.area='app';z.page='app';z.history=[];
  signup={role,name:'',email:'',phone:'',terms:false,sent:0,passed:false};
  jump(login?'login62':'join')
}
function beginSignup(role){showAccess(role)}
function exitSignup(){go26('start')}
function guestHeader(){
 const isLogin=mode==='login62';
 el('site').classList.add('guestMode','access62');
 el('foot').innerHTML='';
 el('heading').innerHTML='<div class="header62"><button type="button" class="word29" data-a="z:start" aria-label="MoveAMotor home"></button>'+
 '<nav aria-label="Main navigation">'+nav29.map(([k,n])=>btn('z:'+k,n)).join('')+'</nav>'+
 '<div class="headActions62">'+btn('sign62','Log in')+btn('m29:go:move','Get a Quote '+arrow35,'cta29')+'</div>'+
 btn(isLogin?'join62':'sign62',isLogin?'Sign up':'Sign in','alt62')+'</div>';
}
function photo62(isD,login){
 const title=isD?(login?'Find your next job':'Join our<br>transporter network'):(login?'Welcome back to<br>MoveAMotor':'Move or scrap<br>your vehicle');
 const features=isD?['Find jobs near your collection area','Send quotes for vehicle transport','Make offers on scrap vehicles','Arrange collections in messages']:['Request quotes for vehicle transport','Get offers for your scrap vehicle','Compare prices and transporter reviews','Message transporters directly'];
 const shield='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6Z m-5 10 3 3 6-6"/></svg>';
 return '<section class="photo62 '+(isD?'tr':'cu')+(login?'In':'Up')+'"><div><h2>'+title+'</h2><ul>'+features.map(line=>'<li>'+shield+line+'</li>').join('')+'</ul><p>'+(isD?'Free to join. No subscription or commission.':'Free quotes and scrap offers across the UK.')+'</p></div></section>'
}
function registration(){
 const isD=signup.role==='driver',login=mode==='login62',r=joinSide();
 const title=login?r+' login':isD?'Join as a transporter':'Create a customer account';
 const intro=login?(isD?'Sign in to manage your quotes, scrap offers and messages.':'Sign in to manage your requests, quotes and messages.'):(isD?'Quote on jobs and bid on scrap vehicles.':'Get transport quotes or sell a vehicle for scrap.');
 const sw='<div class="switch62" role="group" aria-label="Account type">'+['Customer','Transporter'].map((label,i)=>'<button type="button" aria-pressed="'+(isD===!!i)+'" data-a="a62:'+(i+(login?2:0))+'">'+label+'</button>').join('')+'</div>';
 const nameLabel=isD?'Name / business name':'Full name';
 const content='<div class="authTitle62">'+btn('z:start','← Back to MoveAMotor','back62')+'<div class="kicker62">'+(login?'Secure account access':'Create account')+'</div><h1>'+title+'</h1><p>'+intro+'</p></div>'+sw;
 const hints='<div class="hint62">'+ic(quoteTextsAvailable?'shieldTick':'mail')+'<span>All fields are required. '+(quoteTextsAvailable?'Verify your mobile next. Confirm your backup email later.':'Verify your email next.')+'</span></div>';
 return '<div class="layout62 '+(login?'signin62':'signup62')+'"><section class="panel62">'+content+
 '<form id="'+(login?'loginForm62':'registerForm')+'" class="form62" autocomplete="off" novalidate>'+
 (login?'':hints+
 '<div class="f62"><label for="name62">'+nameLabel+'</label><input id="name62" type="text" name="display" autocomplete="off" placeholder="'+(isD?'Your name or business name':'Your full name')+'" required maxlength="56" value="'+esc(signup.name)+'" aria-describedby="warnName62"><small id="warnName62"></small></div>')+
 '<div class="f62"><label for="mail62">'+(login?'Email or verified mobile':'Email address')+'</label><input id="mail62" type="'+(login?'text':'email')+'" name="email" autocomplete="'+(login?'username':'email')+'"  autocapitalize="none" spellcheck="false" required maxlength="125" placeholder="'+(login?'Email or UK mobile':'you@example.com')+'" value="'+esc(signup.email)+'" aria-describedby="warnMail62"><small id="warnMail62"></small></div>'+
 (login?'':'<div class="f62"><label for="tel62">'+(quoteTextsAvailable?'UK mobile number':'Contact number')+'</label><input name="phone" type="tel" inputmode="tel" id="tel62" autocomplete="tel" placeholder="Your contact number" maxlength="30" required value="'+esc(signup.phone||'')+'" aria-describedby="warnPhone62"><small id="warnPhone62"></small></div>')+
 (!login&&isD?`<div class="regMsg">${ic('chat')}<span>We’ll text you about new jobs, scrap vehicles and service updates. Turn these off in Account. <button type="button" data-a="joinTexts" aria-pressed="${signup.serviceTexts===false}">${signup.serviceTexts===false?'Texts off · Turn on':'Turn off now'}</button></span></div>`:'')+
 (!login&&!isD&&quoteTextsAvailable?'<p class="legal62 quoteTextHint">We’ll text your verified UK mobile about new transport quotes and scrap offers. Turn this off in Account.</p>':'')+
 '<div class="f62"><div class="pr62"><label for="pwd62">Password</label>'+(login?btn('forgot62','Forgot password?','link62'):'')+'</div><div class="pw62"><input id="pwd62" name="password" type="password" required '+(login?'':'minlength="8" ')+'autocomplete="'+(login?'current-password':'new-password')+'" placeholder="'+(login?'Your password':'Minimum 8 characters')+'" aria-describedby="warnPass62"><button type="button" data-a="toggle62" aria-label="Show password">Show</button></div><small id="warnPass62"></small></div>'+
 (isD&&!login?'<div class="f62"><label class="decl62"><input name="agree" id="terms62" type="checkbox" required '+(signup.terms?'checked':'')+' aria-describedby="warnTerms62"><span>I confirm I hold and will maintain the licences and insurance needed for each job I accept, including cover for the customer’s vehicle while I drive or carry it.</span></label><small id="warnTerms62"></small></div>':'')+
 (!login&&quoteTextsAvailable?'<label class="smsFallback"><input name="useEmail" type="checkbox" '+(signup.useEmail?'checked':'')+'> Use email verification instead</label>':'')+
 (login?'':'<p class="legal62">By creating an account, you agree to our '+text26('terms','Terms & Conditions')+'. Read our '+text26('privacy','Privacy Policy')+'.</p>')+
 '<button type="submit" class="submit62">'+(login?'Sign in securely':'Create '+r.toLowerCase()+' account')+'</button></form>'+
 '<div class="other62"><span>'+(login?'New to MoveAMotor?':'Already registered?')+'</span></div>'+
 btn(login?'join62':'sign62',(login?'Create '+r.toLowerCase()+' account':'Sign in')+' '+arrow35,'altAction62')+
 '</section>'+photo62(isD,login)+'</div>'+footer29().replace("m29:how","z:how")
}
function invalid62(input){
 const name=input.name,value=input.value.trim();
 if(name==='display'&&!value)return 'Enter your '+(signup.role==='driver'?'name or business name.':'full name.');
 if(name==='email'&&mode==='login62'&&!value)return 'Enter your email or verified mobile.';
 if(name==='email'&&(!value||input.validity.typeMismatch))return 'Enter a valid email address.';
 if(name==='phone'){
  const digits=value.replace(/\D/g,'');
  if(!value)return 'Enter your contact number.';
  if(!/^\+?[\d ()\-]+$/.test(value)||digits.length<7||digits.length>15)return 'Enter a valid contact number, including the area code.';
 }
 if(name==='password'&&!value)return 'Enter your password.';
 if(name==='password'&&mode==='join'&&input.value.length<8)return 'Use at least 8 characters.';
 if(name==='agree'&&!input.checked)return 'Confirm your licences and insurance to continue.';
 return ''
}
function check62(inp){
 const err=invalid62(inp);
 el(inp.getAttribute('aria-describedby')).textContent=err;
 inp.setAttribute('aria-invalid',String(!!err));return !err
}

function action62(a,b){
 if(a.startsWith('a62:')){const which=+a.split(':')[1];return showAccess(which%2?'driver':'customer',which>=2)}
 if(a==='toggle62'){const p=el('pwd62'),show=p.type==='password';p.type=show?'text':'password';b.textContent=show?'Hide':'Show';b.setAttribute('aria-label',b.textContent+' password');return}
 if(a==='sign62'||a==='join62')return showAccess(side62(),a==='sign62');

 if(a==='forgot62')return recoveryDialog()

}
document.addEventListener('input',ev=>{const i=ev.target;if(i.closest('.form62')&&i.matches('input[aria-invalid="true"]'))check62(i)});

function checkEmail(){
 const sms=signup.channel==='sms'
 return `<section class="authWrap verifyWrap">
 <div class="panel verifyPanel">
 <div class="authMark">${ic(sms?'shieldTick':'mail')}<span>${ic('shieldTick')}</span></div>
 <div class="kind">${joinSide()} sign-up</div>
 <h1>Verify your ${sms?'mobile':'email'}</h1>
 ${signup.fallback?'<p>Text verification is unavailable. We sent a code to your email so you can continue.</p>':''}
 <p>Enter the six-digit code sent to<br><b>${esc(sms?signup.phone:signup.email)}</b></p>
 ${btn('fixEmail',sms?'Change number or use email':'Change email','text')}
 <form id="codeForm">
 <label for="inputCode">Verification code</label>
 <div class="otpWrap">
 <div id="digits" aria-hidden="true">${'<span></span>'.repeat(6)}</div>
 <input id="inputCode" aria-label="Verification code" inputmode="numeric" type="text" autocomplete="one-time-code" maxlength="6" required pattern="[0-9]{6}" name="code">
 </div>
 <div class="otpStatus" id="codeWarn" aria-live="polite">${signup.sent>1?'A new code is ready. Use the latest one.':''}</div>
 <button class="btn primary full lg" id="checkCode">Verify ${sms?'mobile':'email'} ${ic('arrow')}</button>
 </form>
 <div class="again">Didn’t receive it? ${btn('resend','Resend code','text')}</div>
 </div>

 </section>`
}
function paintCode(){
 const f=el('inputCode');if(!f)return;
 f.value=f.value.replace(/[^0-9]/g,'').slice(0,6);
 el('digits').querySelectorAll('span').forEach((s,i)=>{s.textContent=f.value[i]||'';s.classList.toggle('next',i===f.value.length)});
 el('codeWarn').textContent='';el('codeWarn').classList.remove('err')
}

function verified(){
 const t=signup.role==='driver';
 return `<div class="authWrap verifyWrap"><section class="panel verifyPanel"><div class="authMark isGood">${ic('checkPlain')}</div><div class="kind">${joinSide()} sign-up</div><h1>${signup.channel==='sms'?'Mobile':'Email'} verified</h1>
 <p><b>${esc(signup.channel==='sms'?signup.phone:signup.email)}</b></p>${signup.channel==='sms'?'<p>We’ve sent a backup code to your email. Confirm it in Account for another way to recover your password.</p>':''}<p>Your ${joinSide().toLowerCase()} account is ready. ${t?'You can now send quotes, make offers and message customers for free.':'You can now request quotes or sell a vehicle for scrap.'}</p>
 ${btn('finishJoin',t?'Browse jobs':'Get quote','btn primary lg mt full','arrow')}</section></div>`
}

let scrapDraft=null,scrapPic='blank',scrapImage='',scrapError='';
const scrapLive=()=>jobs.filter(j=>j.scrap&&isLive(j));
const scrapOnly=j=>!!j?.scrap;

function scrapVehicle(j){
 if(desktop?.enabled()&&mode==='scrap'&&j.image)return listingPhoto(j);
 if(j.image)return `<div class="photo customScrap"><img alt="${esc(j.car)}" src="${j.image}"></div>`;
 // The empty upload control is separate from a saved listing.
 if(j.id==null)return `<div class="photo blank" aria-hidden="true">${ic('car')}</div>`
 return photoHtml(j)
}
function rememberScrap(){
 const form=el('post');if(form?.dataset.scrap==='yes')scrapDraft=formdata(form)
}
function v5Certificate(yes){
 const color=yes?'#08754f':'#ad5605'
 return '<svg class="logIcon" viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+
  '<rect x="3.5" y="2.8" width="50" height="57" rx="6" fill="#f7fbff" stroke="#214366" stroke-width="3.4"/>'+
  '<path d="M5.2 12.3V9q0-4.5 4.5-4.5h37.6q4.5 0 4.5 4.5v3.3Z" fill="#ef4244"/><path d="M11.5 8.6h17" stroke="#fff" stroke-width="3.1" stroke-linecap="round"/>'+
  '<g transform="translate(0.2 -.4) scale(.94 .86)"><path d="M11 31l4-3 3-8q1-2 3-2h14q2 0 3 2l3 8 4 3v10h-6v-3H17v3h-6Z" fill="#14375f" stroke-linejoin="round" stroke="#14375f" stroke-width="1.6"/>'+
  '<path d="M19 27l2.5-5h13l2.5 5Z" fill="#c3eaff"/><path d="M15 33h4m18 0h4" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>'+
  '</g><path d="M12 44h11m-11 7h9" stroke="#6784a4" stroke-width="4.6" stroke-linecap="round"/>'+
  '<circle cx="47" cy="48" r="17.5" fill="#fff"/><circle cx="47" cy="48" r="15.65" fill="'+color+'"/>'+
  '<path d="'+(yes?'M39 48l5.5 5.6L55.4 42':'M39.8 48h14.4')+'" fill="none" stroke="white" stroke-linecap="round" stroke-linejoin="round" stroke-width="5.5"/></svg>'
}
function v5Tag(j,listing=false){
 const has=j.v5==='yes'
 const label=has?'V5C logbook available':'No V5C logbook'
 return `<span class="bookTag ${has?'hasBook':'noBook'}">${v5Certificate(has)}${listing?'<span>'+label+'</span>':label}</span>`
}
function scrapForm(){
 if(scrapDraft?.date<today)scrapDraft=null;
const v=Object.assign({from:'',date:today,end:later(today,2),make:'',model:'',type:'Car',run:'Non-runner',keys:'Keys available',notes:''},scrapDraft||{});
 if(cd?.enabled())return cd.form(v,true);
 const opt=(key,label,list,empty=false)=>`<label class="sfField"><span>${label}</span><span class="sfSelect"><select name="${key}" ${empty?'required':''}>${empty?'<option value="" disabled '+(!v[key]?'selected':'')+'>Select</option>':''}${list.map(item=>{const [val,text]=Array.isArray(item)?item:[item,item];return `<option value="${esc(val)}" ${v[key]===val?'selected':''}>${esc(text)}</option>`}).join('')}</select>${ic('down')}</span></label>`;
 const heading=(id,icon,title)=>`<div class="sfHead"><span>${ic(icon)}</span><h2 id="${id}">${title}</h2></div>`;
 return `<div class="scrapWrap sellerOffer">
 <div class="scrapIntro"><div><h1>Scrap vehicle</h1><p>Get offers from transporters who buy and collect your vehicle.</p></div></div>
 <div class="scrapColumns"><form class="sfForm" id="post" data-scrap="yes">
 <section class="panel sfCard" aria-labelledby="sfVehicle">
 ${heading('sfVehicle','car','Vehicle details')}
 <div class="sfPhoto">${scrapVehicle({pic:scrapPic,car:'Vehicle for scrap',image:scrapImage})}<div><b>Vehicle photo</b><small>${scrapImage?'Photo added':scrapPic==='blank'?'Optional':'Example photo'}</small></div>${btn('scrapImage',scrapPic==='blank'?'Add':'Change','sfPhotoAction','camera')}</div>
 <div class="sfGrid">
 <label class="sfField"><span>Make</span><input name="make" required maxlength="40" placeholder="e.g. Ford" value="${esc(v.make)}"></label>
 <label class="sfField"><span>Model</span><input name="model" required maxlength="55" placeholder="e.g. Transit" value="${esc(v.model)}"></label>
 ${opt('type','Vehicle type',vehicleTypes)}
 ${opt('run','Condition',['Non-runner','Runs & drives','Accident damage','Missing parts'])}
 ${opt('v5','V5C logbook',[['yes','Yes'],['no','No']],true)}
 ${opt('keys','Keys available',[['Keys available','Yes'],['No keys','No']])}
 <label class="sfField sfWide"><span>Registration number <em>(optional)</em></span><input name="reg" maxlength="12" value="${esc(v.reg)}" placeholder="e.g. AB12 CDE" autocapitalize="characters" autocomplete="off" spellcheck="false"></label>
 </div>
 </section>
 <section class="panel sfCard" aria-labelledby="sfCollection">
 ${heading('sfCollection','pin','Collection details')}
 <div class="sfGrid sfPlace">
 <label class="sfField"><span>Collection location</span><span class="sfIconInput">${ic('pin')}<input name="from" required maxlength="75" placeholder="Town, city or postcode" value="${esc(v.from)}"></span></label>
 <div class="sfField"><span id="wlabel">Collection date window</span><input type="hidden" name="date" value="${v.date}"><input type="hidden" name="end" value="${v.end}">
 <button class="sfDate" type="button" data-a="window" aria-labelledby="wlabel windowval" aria-describedby="until" aria-haspopup="dialog">${ic('cal')}<span id="windowval">${windowText(v)}</span>${ic('down')}</button><small id="until"></small></div>
 <label class="sfField sfWide"><span>Collection notes <em>(optional)</em></span><textarea name="notes" maxlength="500" rows="3" placeholder="Can the vehicle roll and steer? Is there space for a recovery truck?">${esc(v.notes)}</textarea></label>
 </div>
 <div class="sfTerms">${ic('ok')}<span><b>You keep the full offer.</b> No collection fee. ${text26('terms','Check the scrap sale rules')}.<br>Use a lawful payment method. No cash for vehicles scrapped in England or Wales.</span></div>
 <button class="btn primary full lg sfSubmit">Get scrap offers ${ic('arrow')}</button>
 </section>
 </form>
<aside class="panel scrapExplain desktop"><div class="sideart"></div><h2>How it works</h2>
 ${[['List your vehicle','Tell buyers about your vehicle and choose a collection window.'],['Compare purchase offers','Go to Requests and select View offers to compare prices and read reviews.'],['Arrange the sale','Reply to the buyer to agree payment and collection directly. There’s no collection fee.']].map(([a,b],i)=>`<div class="steps"><span class="number">${i+1}</span><div><b>${a}</b><p>${b}</p></div></div>`).join('')}</aside></div>${banner('scrap')}</div>`
}

function scrapBadge(){
 return `<span class="photoScrapBadge">${ic('recycle')} Scrap</span>`
}
// MoveAMotor pin for listing addresses and scrap collection maps.
const brandPin='<svg viewBox="0 0 56 75" aria-hidden="true"><path fill="#ff6414" d="M28 1C12.5 1 1 12.7 1 27.6c0 20 27 46.4 27 46.4s27-26.4 27-46.4C55 12.7 43.5 1 28 1Z" /><circle cx="28" cy="27" r="18" fill="white" /><circle cx="28" cy="27" r="13" fill="#0c2545" /><path d="M18 25c1-6 7-9 13-7" fill="none" stroke="#527393" stroke-width="3" stroke-linecap="round" /></svg>'
const collectionPin=brandPin.replace('<svg ', '<svg class="collectionPin" ')
const conditionArt={
 'Non-runner':`<g stroke="#994708" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">
  <path d="M23 8h17m-8 1v9M4 24v20m1-10h8" fill="none"/>
  <path d="M10 23h8l5-7h19l6 7v6h6v-6h6v24h-6v-6h-6v11H26l-8-8h-8Z" fill="#ffae21"/>
  <path d="M14 27h6l5-7h15" stroke="#ffdf74" stroke-width="3" fill="none"/>
  <path d="m32 26v9.8m0 7v.1" stroke="#6d3505" stroke-width="5.7"/>
 </g>`,
 'Runs & drives':`<path d="M9 37v12q0 4 4 4h3q4 0 4-4v-6h22v6h11V37" fill="#10385a"/>
  <path d="M8 28l6-14q1.7-4 6-4h21q5 0 6.5 4l5.5 14 3 3v12H5V32Z" stroke="#08634f" stroke-width="3" stroke-linejoin="round" fill="#20af78"/>
  <path d="m14 26 5-11h23l5 11Z" fill="#dffaff" stroke="#0c6e65" stroke-linejoin="round" stroke-width="2"/>
  <path d="M10 22H5m46 0h5" stroke="#07574a" stroke-width="4" stroke-linecap="round"/>
  <path d="M12 34h6m22 0h6" stroke="#fff8da" stroke-width="5" stroke-linecap="round"/>
  <path d="M24 38h12" stroke="#09493c" stroke-width="4" stroke-linecap="round"/>
  <circle cx="47" cy="46.5" r="16" fill="#05845a" stroke="#fff" stroke-width="3"/>
  <path d="m40 46 5 5 9-10" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`,
 'Accident damage':`<g stroke-linejoin="round">
  <path d="M4 45V31l6-4 5-10h14l8 12 10 2 4 6-3 8Z" fill="#ef4547" stroke="#99293a" stroke-width="3"/>
  <path d="M13 28l5-8h9l6 9Z" fill="#d5f4ff" stroke="#8c2837" stroke-width="2"/>
  <path d="M5 36h6" stroke="white" stroke-width="3"/>
  <circle cx="14" cy="45" r="8" fill="#172e49"/><circle cx="14" cy="45" r="3.7" fill="#cee1ef"/>
  <circle cx="38" cy="45" r="8" fill="#172e49"/><circle cx="38" cy="45" r="3.7" fill="#cee1ef"/>
  <path d="m42 5 7 10 11-6-4 12 6 7-11-1-6 10-3-11-11-6 10-2Z" fill="#ffcf36" stroke="#be550a" stroke-width="2.7"/>
 </g>`,
 'Missing parts':`<path d="m21 7 2-5h11l2 7 5 3 7-3 7 8-4 6 2 6 6 3-2 10-8 1-5 6-1 7-12 1-4-6-6-1-6 4-8-8 3-7-2-5-6-3 1-11 7-1 4-6-1-6 5-3Z" fill="#83a9cd" stroke="#203f63" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="29.5" cy="28.5" r="11" fill="white" stroke="#244a6e" stroke-width="4"/>
  <circle cx="46" cy="46" r="16" fill="#cf560f" stroke="white" stroke-width="3"/>
  <path d="M39 46h14" stroke="white" stroke-width="5" stroke-linecap="round"/>`
}
const scrapKeyIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 11.8a6 6 0 1 0-1.8-1.9L2.5 18.8v2.7H6l1.1-1.2v-2.4h2.5v-2.5h2.1Z" fill="#ffdb78" stroke="#a86b0b" stroke-width="1.75" stroke-linejoin="round"/><circle cx="17" cy="6.7" r="1.7" fill="#fff" stroke="#b0730e" stroke-width="1.2"/></svg>'
const scrapNoteIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h12a2 2 0 0 1 2 2v9l-5 5H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm8 16v-6h6M8 8h8m-8 4h4"/></svg>'
function scrapStatus(j){
 const keys=j.keys?'<span class="scrapDetail scrapKeys"><i aria-hidden="true">'+scrapKeyIcon+'</i>'+esc(j.keys)+'</span>':''
 return `<div class="scrapCondition">${listingCondition(j)}${keys}</div>${v5Tag(j,true)}`
}
function scrapCard(j){
 const title='<h2 class="scrapDetail"><i aria-hidden="true">'+vehicleMark(j)+'</i>'+esc(j.car)+'</h2>'
 const near=filter.near?pill(Math.round(dist(j))+' mi away','','pin'):''
 const notes=j.notes?'<p class="scrapDetail scrapNotes"><i aria-hidden="true">'+scrapNoteIcon+'</i>'+esc(j.notes)+'</p>':''
 return `<article class="scrapCard panel"><div class="scrapPic">${scrapVehicle(j)}${mapButton(j)}${scrapBadge()}</div>
 <div class="scrapDescription">
 <div class="spread">${title}${near}</div>
 <div class="scrapDetail scrapLocation"><i aria-hidden="true">${brandPin}</i>${esc(j.from)}</div>
 <div class="scrapDetail scrapDate"><i aria-hidden="true">${listingArt('calendar')}</i>${windowText(j)}</div>
 ${scrapStatus(j)}${notes}</div>
 <div class="scrapCTAs">${jobAction(j)}</div></article>`
}
function scrapFeed(){
 const list=scrapLive().filter(j=>dist(j)<=parseInt(filter.within)&&(filter.type.startsWith('All')||j.type===filter.type));
 list.sort((a,b)=>filter.sort==='Nearest collection'?dist(a)-dist(b):filter.sort==='Newest request'?b.created-a.created:a.date.localeCompare(b.date));
 const count=list.length+' '+(list.length===1?'vehicle':'vehicles');
 const heading=desktop?.enabled()?desktopListing(list.length,true):`<div class="scrapIntro"><div><h1>Scrap vehicles</h1><p>Make an offer to buy a vehicle, then collect it from the seller.</p></div></div>
 ${collectionSearch()}
 <div class="scrapSort"><b>${count}${filter.near?' near '+esc(filter.near):' available'}</b><select id="msort" aria-label="Sort scrap vehicles">${options(sortTypes,filter.sort)}</select></div>`;
 return `<section class="scrapWrap">${heading}

 <div class="stack">${list.map(j=>scrapCard(j)).join('')||(filter.near?empty('No nearby vehicles','Try a wider area or a nearby postcode.','clear','Reset filters'):empty('No live scrap listings','New vehicles for scrap will appear here.'))}</div></section>`
}
// New mobile quotes and scrap offers use one optional message field.
// Its recording belongs to this form only, never to the chat recorder.
let bidNote=null
function bidMessage(label){
 const button=(kind,title,icon)=>`<button type="button" class="vnAction vn${kind}" aria-label="${title}" title="${title}">${icon}</button>`
 const svg=body=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>'
 const mic=svg('<rect x="8.5" y="2" width="7" height="13" rx="3.5"/><path d="M5 10.5v1a7 7 0 0 0 14 0v-1M12 18.5v3.25M9 21.75h6"/>')
 const stop=svg('<rect x="5" y="5" width="14" height="14" rx="2.25" fill="currentColor" stroke="none"/>')
 const play=svg('<path stroke="none" fill="currentColor" d="M6 4.8Q6 2.8 8 3.9L20 11q1.5 1 0 2L8 20.1Q6 21.2 6 19.2Z"/>')
 const remove=svg('<path d="M3.5 6h17M9 6V3h6v3M5 6l1 14q0 1 1.5 1h9Q18 21 18 20L19 6M10 10v7m4-7v7"/>')
 const bars=[5,10,14,10,18,26,11,17,10,6,13,22,31,23,15,18,9,6,9,16,22,15,9,13,25,33,24,15,21,9,12,8,17,25,16,12,6,10,15,9,5]
 const wave='<span class="vnWave" aria-hidden="true">'+bars.map((h,i)=>`<i style="--h:${h}px;--lag:-${i*97%900}ms"></i>`).join('')+'</span>'
 const time='<time class="vnTime">0:00</time>'
 return `<div class="vnField"><label for="messageText">${label}</label>
 <div class="vnInput"><textarea id="messageText" name="msg" maxlength="500" placeholder="Type a message or tap the mic"></textarea>${button('Mic','Record voice note',mic)}</div>
 <div class="vnBar spread vnPending" hidden><span role="status">Starting microphone…</span>${button('Cancel','Cancel microphone request',ic('close'))}</div>
 <div class="vnBar live" hidden>${time}${wave}<span class="vnSlide" hidden>${svg('<path d="m15 6-6 6 6 6"/>')}Slide left to cancel</span>${button('Stop','Stop recording',stop)}</div>
 <div class="vnBar ready" hidden>${button('Play','Play voice note',play)}${wave}${time}${button('Remove','Delete voice note',remove)}</div>
 <audio preload="metadata" hidden></audio></div>`
}

function mountBidNote(quote=null){
 const form=el('bid'),find=selector=>form.querySelector(selector)
 const text=find('.vnInput'),area=find('textarea'),live=find('.vnBar.live'),ready=find('.vnBar.ready')
 const pending=find('.vnPending'),cancel=find('.vnCancel')
 const mic=find('.vnMic'),stop=find('.vnStop'),play=find('.vnPlay'),remove=find('.vnRemove')
 const submit=find('button.primary'),audio=find('.vnField audio'),playIcon=play.innerHTML
 const bars=ready.querySelectorAll('i'),time=live.querySelector('time')
 const clock=n=>'0:'+String(Math.min(45,Math.max(0,n))).padStart(2,'0')
 const field=find('.vnField'),slide=find('.vnSlide'),tools=window.voiceNoteTools
 let state='type',stream,device,started,interval,deadline,duration=0,payload=''
 // Keep a saved note separate from the draft so cancelling a take restores it.
 let saved=quote?.voice||''
 if(quote)area.value=quote.msg??''
 let take=null,lastPress=-Infinity
 mic.title='Tap once to record or hold and release to attach. Slide left to cancel.'
 mic.setAttribute('aria-description',mic.title)
 tools?.guardControls(field)
 const focus=b=>b.focus({preventScroll:true})
 function show(next){
  state=next
  // Keep the actual mic mounted and enabled until we receive the pointer release.
  const holding=next==='live'&&take?.pointer!=null
  field.dataset.mode=holding?'hold':next
  const waiting=next==='permission'&&take?.pointer==null
  pending.hidden=!waiting
  text.hidden=waiting||(!holding&&!['type','permission'].includes(next))
  live.hidden=!['live','encoding'].includes(next)
  ready.hidden=next!=='ready'&&!(saved&&next==='type')
  // Preserve the written part of an edited quote when replacing its audio.
  area.disabled=next!=='type'&&!(quote&&next==='ready')
  mic.disabled=next!=='type'&&take?.pointer==null
  slide.hidden=!holding
  stop.hidden=holding
  stop.disabled=next!=='live'||holding
  submit.disabled=!['type','ready'].includes(next)
 }
 function release(){
  clearTimeout(deadline);clearInterval(interval)
  if(device){
   device.onstop=device.ondataavailable=device.onerror=null
   if(device.state!=='inactive')try{device.stop()}catch{}
   device=null
  }
  stream?.getTracks().forEach(t=>t.stop());stream=null
 }
 function reset(){
  release()
  take=null
  payload=''
  duration=0
  audio.pause()
  if(saved){
   audio.src=saved
   playing(false)
   progress()
  }else if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load()}
  show('type')
 }
 function fail(message){
  if(bidNote!==session)return
  reset();focus(mic);toast(message)
 }
 function finish(){
  if(state!=='live')return
  duration=Math.max(.1,(performance.now()-started)/1000)
  take.pointer=null
  show('encoding')
  clearInterval(interval);clearTimeout(deadline)
  deadline=setTimeout(()=>fail('Recording timed out. Please try again.'),8000)
  try{if(device.state==='recording')device.stop()}catch{fail('Recording interrupted. Please try again.')}
 }
 function progress(){
  const length=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:duration
  const pos=audio.ended?0:audio.currentTime
  ready.querySelector('time').textContent=length?clock(Math.ceil(length-pos)):pos?clock(Math.floor(pos)):'–:––'
  bars.forEach((bar,i)=>bar.classList.toggle('played',length>0&&i<bars.length*pos/length))
 }
 function playing(on){
  play.title=on?'Pause voice note':'Play voice note'
  play.setAttribute('aria-label',play.title)
  play.innerHTML=on?'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" rx="1" width="4" height="16"/><rect x="14" y="4" rx="1" width="4" height="16"/></svg>':playIcon
 }
 async function encode(attempt){
  if(take!==attempt)return
  if(state!=='encoding')return fail('Recording stopped unexpectedly. Please try again.')
  stream?.getTracks().forEach(track=>track.stop())
  try{
   const data=await tools.asAudio(attempt.chunks)
   if(take!==attempt)return
   release()
   take=null;payload=data;audio.src=data
   show('ready');playing(false);progress();focus(play)
  }catch(e){if(take===attempt)fail(e.message)}
 }
 async function start(event){
  if(busy||state!=='type'||document.hidden||bidNote!==session)return
  if(!tools||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return fail('Recording is unavailable in this browser. You can still type a message.')
  stopAudio()
  const attempt=take={pointer:event?.pointerId,x:event?.clientX,pressed:event?.timeStamp,chunks:[]}
  if(event)try{mic.setPointerCapture(attempt.pointer)}catch{return fail('Please tap the microphone again.')}
  show('permission')
  deadline=setTimeout(()=>fail('Microphone access timed out. Please try again.'),15000)
  try{
   const input=await navigator.mediaDevices.getUserMedia({audio:true})
   // Never revive a cancelled press, even if another take is already waiting.
   if(take!==attempt||bidNote!==session||!form.isConnected||document.hidden){
    input.getTracks().forEach(track=>track.stop())
    if(take===attempt)reset()
    return
   }
   clearTimeout(deadline)
   stream=input
   const r=device=tools.recorderFor(stream)
   r.ondataavailable=e=>{if(take===attempt&&e.data.size)attempt.chunks.push(e.data)}
   r.onerror=()=>{if(take===attempt)fail('Recording stopped unexpectedly. Please try again.')}
   r.onstop=()=>encode(attempt)
   for(const track of stream.getAudioTracks())track.onended=()=>{
    if(take===attempt&&state==='live')fail('Microphone disconnected. Please try again.')
   }
   r.start()
   started=performance.now();time.textContent=clock(0)
   show('live')
   if(attempt.pointer==null)focus(stop)
   interval=setInterval(()=>{time.textContent=clock(Math.floor((performance.now()-started)/1000))},200)
   deadline=setTimeout(finish,tools.limit)
  }catch(e){
   if(take===attempt)fail(e.name==='NotAllowedError'?'Allow microphone access to record, or type a message.':'Microphone unavailable. You can still type a message.')
  }
 }
 function drag(event){
  if(take?.pointer!==event.pointerId)return
  if(take.x-event.clientX>=Math.min(74,field.clientWidth*.21))fail('Voice note discarded.')
 }
 function lift(event){
  lastPress=performance.now()
  drag(event)
  if(take?.pointer!==event.pointerId)return
  take.pointer=null
  if(state==='live'&&tools.isRecordingHold(take.pressed,event.timeStamp,started,150))return finish()
  // A tap or a release before usable audio is ready stays hands-free.
  show(state)
  focus(state==='live'?stop:cancel)
 }
 function lost(event){
  if(take?.pointer===event.pointerId)fail('Voice note discarded.')
 }
 function background(){
  if(!document.hidden)return
  audio.pause()
  if(state==='permission'||take?.pointer!=null)reset()
  else if(state==='live')finish()
 }
 const session={
  form,
  keepVoice:()=>!!saved&&!payload,
  value(){
   if(!['type','ready'].includes(state))throw Error('Finish recording before sending.')
   audio.pause()
   return payload
  },
  dispose(){
   bidNote=null
   saved=''
   document.removeEventListener('visibilitychange',background)
   reset()
  }
 }
 bidNote=session
 mic.oncontextmenu=e=>e.preventDefault()
 mic.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary||state!=='type')return
  e.preventDefault()
  lastPress=performance.now()
  start(e)
 }
 mic.onpointermove=drag
 mic.onpointerup=lift
 mic.onpointercancel=mic.onlostpointercapture=lost
 mic.onclick=e=>{
  // A keyboard or assistive click has no preceding pointer gesture.
  if(e.detail===0&&!e.pointerType&&performance.now()-lastPress>300)start()
 }
 cancel.onclick=()=>{
  if(state==='permission'){reset();focus(mic)}
 }
 stop.onclick=finish
 remove.onclick=()=>{
  if(busy)return
  if(state==='type')saved=''
  reset();focus(mic)
 }
 play.onclick=async()=>{
  if(busy)return
  if(!audio.paused)return audio.pause()
  try{await audio.play()}catch(e){
   if((state==='ready'||saved)&&e.name!=='AbortError')toast('Unable to play this recording. Please try again.')
  }
 }
 audio.onplaying=()=>playing(true)
 audio.onpause=()=>playing(false)
 audio.ontimeupdate=audio.ondurationchange=audio.onloadedmetadata=progress
 audio.onended=()=>{playing(false);progress()}
 if(saved)reset()
 document.addEventListener('visibilitychange',background)
}

function scrapBid(j,q){
 const editing=!!q;
 const wide=desktop?.enabled();
 modal(editing?'Edit purchase offer':'Offer to buy',`<form class="stack" id="bid" data-id="${j.id}" data-edit="${q?.id||''}">
 <div class="bidtitle buytitle">${thumb(j)}<div><h3>${esc(j.car)}</h3><p>${esc(j.from)}</p>${spanLabel(j)}${v5Tag(j)}</div></div>
 <label>Your offer for the vehicle<div class="priceinput"><span>£</span><input class="large" name="amount" type="number" inputmode="decimal" min="0.01" max="99999" step=".01" required value="${q?.price??''}"></div>
 ${(editing||wide)?'<small class="offerHelp">You pay the seller and collect the vehicle. Follow local licensing and payment rules. No cash for vehicles scrapped in England or Wales.</small>':''}</label>
 ${wide?`<label>Message (optional)<textarea name="msg" maxlength="500">${esc(q?.msg??'')}</textarea></label>`:bidMessage('Message (optional)')}
 ${wide?`<div>${recorderUI(q)}</div>`:''}
 <div class="priceTotal"><div><span>Seller receives</span><strong id="sellerGets" aria-live="polite">${money(q?.price??0)}</strong></div><small>${ic('ok')} No collection fee</small></div>
 ${editing?'<small>Current offer · '+money(q.price)+' · Updates appear in the same conversation.</small>':''}
 <button class="btn primary lg">${editing?'Update offer':'Send offer'} ${ic(editing?'ok':'send')}</button></form>`)
 if(!wide)mountBidNote(q)
}
const scrapPrice=q=>customer()?'You receive':'You pay';
const scrapChat=(q,j)=>`<div class="explain offerNotice">${ic('recycle')}<span><b>${scrapPrice(q)} ${money(q.price)}</b> · No collection fee. Agree a lawful payment method and collection directly.</span></div>`;

paths.home32='M3.1 10.35 10.5 3.7Q12 2.32 13.5 3.7L20.9 10.35Q21.65 11 21.65 12V19Q21.65 21.15 19.5 21.15H15.35V15.05Q15.35 14 14.3 14H9.7Q8.65 14 8.65 15.05V21.15H4.5Q2.35 21.15 2.35 19V12Q2.35 11 3.1 10.35Z';
// The mobile header uses the same inbox permissions and photo picker as the account pages.
function notificationRow(q){
 const job=jobOf(q),last=historyFor(q).at(-1)
 const label=paused(q)?'Messaging unavailable':!connection(q)?
  (job.scrap?'Scrap offer':q.revised?'Updated quote':'New quote'):
  last?.voice?'Voice note':last?.picture?'Photo':'New message'
 return btn('open:'+q.id,conversationFace(q)+
  `<span class="updateinfo"><strong>${people[peer(q)]}</strong><small>${label} · ${esc(job.car)}</small></span>
   <span class="meta">${latest(q)}<b>${money(q.price)}</b></span>`,'update')
}
function mobileMenuContent(profile){
 const close=icon('closeHeader','close',profile?'Close account menu':'Close notifications','dismiss')
 if(profile){
  const item=(action,symbol,label)=>btn(action,ic(symbol)+'<span>'+label+'</span>'+ic('right'),'menuAction')
  return `<div class="person">${accountPicture()}<div><strong>${people[user]}</strong><small>${roleName()} account</small></div>${close}</div>
   ${item('account','user','Manage account')}
   ${item('supportD','help','Help & support')}
   ${btn('profilepane:signout',ic('exit')+'<span>Sign out</span>','menuAction signOut')}`
 }
 const entries=inbox().filter(q=>q.unread===user)
 return `<div class="poptitle"><h2>Notifications</h2>${entries.length?'<span>'+entries.length+' new</span>':''}${close}</div>
  <div class="updates">${entries.length?entries.map(notificationRow).join(''):'<p>You’re up to date.</p>'}</div>
  ${btn('inbox','View all messages'+ic('arrow'),'viewall')}`
}
function closeMobileMenu(restore=false){
 const menu=el('mobileHeaderMenu')
 if(!menu)return
 const trigger=el('heading').querySelector('[aria-controls="mobileHeaderMenu"]')
 menu.remove()
 el('menuShade')?.remove()
 if(el('overlay').hidden){el('foot').inert=false;el('scroll').inert=false}
 if(trigger){
  trigger.setAttribute('aria-expanded','false')
  trigger.removeAttribute('aria-controls')
  if(restore)trigger.focus({preventScroll:true})
 }
}
function toggleMobileMenu(trigger){
 const active=trigger.getAttribute('aria-expanded')==='true'
 closeMobileMenu()
 if(active)return
 const profile=trigger.classList.contains('start')
 trigger.setAttribute('aria-expanded','true')
 trigger.setAttribute('aria-controls','mobileHeaderMenu')
 el('site').insertAdjacentHTML('beforeend',`<div id="menuShade" data-a="closeHeader" aria-hidden="true"></div>
  <section id="mobileHeaderMenu" class="${profile?'profileMenu':'notificationsMenu'}" aria-label="${profile?'Account menu':'Notifications'}">
   ${mobileMenuContent(profile)}
  </section>`)
 el('foot').inert=true;el('scroll').inert=true
 el('mobileHeaderMenu').querySelector('.dismiss').focus({preventScroll:true})
}
function syncMobileHeader(){
 const mobile=el('site').clientWidth<=760
 if(!mobile)closeMobileMenu()
 for(const button of el('heading').querySelectorAll('.alertBell,.start[data-a=account]')){
  if(!mobile)button.removeAttribute('aria-expanded')
  else if(!button.hasAttribute('aria-expanded'))button.setAttribute('aria-expanded','false')
 }
}
function nav(){if(inSignup())return guestHeader();
const c=customer(),u=unread(),tabs=c?[['home','Dashboard','home'],['mine','Requests','doc'],['inbox','Messages','chat'],['account','Account','user']]:[['jobs','Jobs','search'],['quotes','Quotes','doc'],['inbox','Messages','chat'],['account','Account','user']];
const scrapTab=['scrap','Scrap','recycle'];
const transportTab=['post','Transport','carCarrier'];
const mobileTabs=c?[['home','Get a quote','carCarrier'],tabs[1],tabs[2],scrapTab,tabs[3]]:[...tabs.slice(0,3),scrapTab,tabs[3]];
tabs.splice(2,0,scrapTab);
if(c)tabs.splice(1,0,transportTab);
function link([k,t,i],bottom=false){
if(c&&!bottom&&k==='post')t='Get a quote';
if(c&&!bottom&&k==='mine')t='My requests';
if(c&&!bottom&&k==='scrap')t='Scrap vehicle';
if(!c&&!bottom){
 if(k==='jobs')t='Available jobs';
 if(k==='quotes')t='My quotes';
 if(k==='scrap')t='Scrap vehicles';
}

if(c&&bottom&&k==='mine')i='r2';
if(bottom&&k==='inbox')i='newMessages';
if(bottom&&k==='quotes')i='newQuotes';
const count=k==='inbox'?u:(c&&bottom&&k==='mine'?openJobs().length:0);
const active=mode===k||(mode==='profile'&&k==='inbox')||(c&&bottom&&k==='home'&&mode==='post');
const symbol=bottom?ic(i):'';
return `<button type="button" data-a="${k}"${active?' class="on" aria-current="page"':''}>${symbol}${t}${count?`<span class="${bottom?'badge':'numbertag'}">${count}</span>`:''}</button>`
}
el('heading').innerHTML=icon(c?'home':'jobs','','MoveAMotor home','brand')+`<nav class="links" aria-label="${c?'Customer':'Transporter'} navigation">${tabs.map(x=>link(x)).join('')}</nav><div class="flex"><button class="alertBell" type="button" aria-label="Notifications" data-a="alerts">${ic('bell')}${u?'<span>'+u+'</span>':''}</button>${btn('account',face(user,'smallpf')+`<span class="profileName"><b>${people[user]}</b><br><small>${roleName()}</small></span>`,'start')}</div>`;
if(c||el('site').clientWidth<=760){
 const accountButton=el('heading').querySelector('button.start[data-a=account]');
 accountButton.setAttribute('aria-label','Open your account');
 accountButton.title='Your account';
 if(mode==='account')accountButton.setAttribute('aria-current','page');
}
el('foot').innerHTML=mobileTabs.map(x=>link(x,true)).join('');
if(desktop?.enabled())el('heading').innerHTML=desktop.top();
if(cd?.enabled())el('heading').innerHTML=cd.top();
else if(!desktop?.enabled())syncMobileHeader();
}
function hero(){
let c=customer();return `<section class="hero ${c?'customer':''}"><div><div class="eyebrow">${c?'Customer account':'Transporter account'}</div><h1>${c?'Welcome back, '+firstName()+'.':'Your delivery workspace'}</h1><p>${c?'Get quotes for your vehicle transport. Compare prices and reply in Messages.':'It’s free to quote on jobs. When a customer replies, arrange collection and delivery in Messages.'}</p>${c?btn('post','Get quotes'+ic('arrow'),'btn primary'):btn('quotes','My quotes','btn glass','doc')+' '+btn('inbox','Messages','btn glass','chat')}</div></section>`
}
function listingDetails(j,title=esc(j.car)){
 const destination=j.scrap?'':`<div class="stopPair">${ic('arrow')}<bdi>${esc(j.to)}</bdi></div>`
 return `<div class="routeinfo"><h3><i class="modelMark" aria-hidden="true">${vehicleMark(j)}</i>${title}</h3>
 <div class="addresses"><div class="stopPair">${brandPin}<bdi>${esc(j.from)}</bdi></div>${destination}</div></div>${j.scrap?scrapStatus(j):transportStatus(j)}`
}
Object.assign(paths,{
 quoteSliders:'M4 7h5m4 0h7M4 17h10m4 0h2M13 7a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 1 1 4.4 0M18 17a2.2 2.2 0 1 1-4.4 0 2.2 2.2 0 1 1 4.4 0',
 quoteTick:'m5 12 4.5 4.5L19 7',
 jobChat:'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Z M8 9h8 M8 13h5',
 jobLock:'M7 10V7a5 5 0 0 1 10 0v3 M6 10h12q2 0 2 2v8q0 2-2 2H6q-2 0-2-2v-8q0-2 2-2M12 15v2'
})
function jobAction(j){
 const q=byJob(j),scrap=j.scrap,restricted=z.restricted[user]
 const link=(a,label,symbol)=>`<button type="button" data-a="${esc(a)}" class="jobLink" aria-label="${esc(label)} · ${esc(j.car)}">${ic(symbol)}<span>${esc(label)}</span>${ic('right')}</button>`
 if(restricted&&!q)return link(scrap?'z:limit:scrap':'z:limit',scrap?'Offers restricted':'Quoting restricted','jobLock')
 if(j.barred||q&&paused(q))return link(scrap?'z:noContact:scrap':'z:noContact','Contact unavailable','ban')
 if(!q)return scrap?btn('bid:'+j.id,'Send offer','btn primary'):btn('bid:'+j.id,'Send quote','btn primary sendbid')
 if(connection(q)){
  if(hiddenChat(q))return link('z:noContact:deleted','Contact unavailable','ban')
  return link('open:'+q.id,'In messages','jobChat')
 }
 if(desktop?.enabled()&&!restricted)return scrap?btn('editQuote:'+q.id,'Edit offer · '+money(q.price),'btn','edit'):btn('editQuote:'+q.id,'Edit quote · '+money(q.price),'btn editQuote')
 return link('viewQuote:'+q.id,(scrap?'Offer sent · ':'Quote sent · ')+money(q.price),'ok')
}
// Shared listing artwork for Available jobs and Scrap vehicles.
function listingArt(file){
 return '<img class="listingArt" src="/market/vehicles/'+file+'.svg" alt="" draggable="false">'
}
function listingCondition(j){
 const name=j.run==='Non-running'?'Non-runner':j.run
 if(Object.hasOwn(conditionArt,name)){
  return '<span class="jobCondition"><svg viewBox="0 0 64 64" aria-hidden="true">'+conditionArt[name]+'</svg>'+esc(j.run)+'</span>'
 }
 const positive=j.run==='Towable'
 const mark=positive
  ? '<circle cx="12" cy="12" r="9.4" stroke="#119264" stroke-width="1.8" fill="#e4f7ee"/><path d="m7.5 12.2 3.1 3.2 6-6.6" stroke="#08895e" stroke-width="2.3"/>'
  : '<path d="M10 4a2.28 2.28 0 0 1 4 0l8 14a2 2 0 0 1-1.8 3H3.8A2 2 0 0 1 2 18Z" stroke="#d67912" stroke-width="1.9" fill="#fff3dc"/><path d="M12 9v5m0 3v.2" stroke="#b45700" stroke-width="2.3"/>'
 return '<span class="jobCondition"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">'+mark+'</svg>'+esc(j.run)+'</span>'
}
function listingMethods(j){
 const names=methodNames31(j)
 const symbols={DRIVEN:'steering',ANY:'any',ENCLOSED:'enclosed',OPEN:'open'}
 return names.map((name,index)=>{
  const symbol=symbols[methods31.find(m=>m.name===name)?.code]||'any'
  return '<span class="jobMethod">'+(index?'or ':'')+listingArt(symbol)+esc(name)+'</span>'
 }).join(' ')
}
function transportStatus(j){
 return `<div class="jobmeta">${listingCondition(j)}${listingMethods(j)}</div>`
}
function job(j){
const action=jobAction(j),ending=j.end===today;
return `<article class="job newrow">${thumb(j,true)}<div class="jobinfo">${listingDetails(j)}</div><div class="jobperiod"><small>Collection window</small>${spanLabel(j,true)}${ending?'<small class="ending">Last day</small>':''}</div><div class="jobcta">${action}</div></article>`;
}
const radii=[10,25,50,75,100,150,200].map(m=>m+' miles');
const towns=[['Belfast','BT1',54.597,-5.93],['Bedford','MK40',52.136,-.467],['Port Talbot','SA13',51.598,-3.782],['Beckton','E6',51.515,.062],['Cardiff','CF10',51.481,-3.179],['Edinburgh','EH1',55.95,-3.19],['Glasgow','G1',55.86,-4.25],['Leeds','LS1',53.8,-1.55],['Liverpool','L1',53.405,-2.98],['Newcastle upon Tyne','NE1',54.978,-1.615],['Basingstoke','RG21',51.266,-1.087],['Reading','RG1',51.455,-.971],['Oxford','OX1',51.753,-1.259],['Swindon','SN1',51.557,-1.78],['Newbury','RG14',51.402,-1.323],['London','SW1A',51.5,-.14],['Southampton','SO14',50.91,-1.403],['Birmingham','B1',52.48,-1.905],['Winchester','SO23',51.06,-1.313],['Slough','SL1',51.51,-.59],['Bristol','BS1',51.454,-2.588],['Guildford','GU1',51.236,-.57],['Manchester','M1',53.48,-2.24],['Portsmouth','PO1',50.799,-1.089]];
const norm=s=>s.trim().toLowerCase().replaceAll(' ','');
const originTown=s=>{
let t=norm(s);if(!t)return;

return located.get(t)||towns.find(a=>norm(a[0])===t||norm(a[1])===t)||towns.slice().sort((a,b)=>b[1].length-a[1].length).find(a=>t.startsWith(norm(a[1]))||t.includes(norm(a[0])))||towns.find(a=>t.length>=3&&norm(a[0]).startsWith(t))
};
function dist(j){
let t=norm(filter.near);if(!t||norm(j.from).includes(t))return 0;
let x=originTown(filter.near),y=originTown(j.from);if(!x||!y)return Infinity;
const r=Math.PI/180;return 7918*Math.asin(Math.sqrt(Math.sin((x[2]-y[2])*r/2)**2+Math.cos(x[2]*r)*Math.cos(y[2]*r)*Math.sin((x[3]-y[3])*r/2)**2))
}
const sortTypes=['Soonest first','Nearest collection','Newest request'];
function collectionSearch(){
 const locations = 'places';
 return `<form id="nearby" class="panel scrapSearch jobSearch">
 <label>Collection near<div>${ic('pin')}<input id="origin" list="${locations}" name="near" value="${esc(filter.near)}" placeholder="Town or postcode" maxlength="60" autocomplete="off"></div></label>
 <datalist id="${locations}">${towns.map(([s,p])=>'<option value="'+esc(s)+'">'+esc(p)+'</option>').join('')}</datalist>
 <label>Within<select name="within">${options(radii,filter.within)}</select></label>
 <button aria-label="Find jobs" class="btn primary" type="submit">${ic('search')}<span>Find jobs</span></button>
 <div class="locationLinks">
 <button type="button" class="ddNearbyLocate" data-a="locate"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m3 10 18-7-7 18-3-8z"/></svg>Use my location</button>
 <button type="button" data-a="removeOrigin" class="clearNear" id="clearNear" ${filter.near?'':'hidden'}>Clear location</button>
 </div></form>`
}
function nearby(n){
const sel=(key,name,list)=>`<label>${name}<select name="${key}">${options(list,filter[key])}</select></label>`;
const types=filters31();
const count=n+' '+(n===1?'job':'jobs')+(filter.near?' within '+filter.within:' available');
const active=Number(filter.type!==orig().type)+Number(filter.method!==orig().method);
const summary=`<strong>${count}</strong>${filter.near?'<span>of '+esc(filter.near)+(usingGPS?' · Current location':'')+'</span>':''}`;
return `${collectionSearch()}
<section class="mobile ddNearbyJobs"><div class="ddNearbyResults">${summary}</div>
<div class="ddNearbyToolbar"><select id="msort" aria-label="Sort jobs">${options(sortTypes,filter.sort)}</select>${btn('toggleFilters',filterOpen?'Hide filters':'Filters'+(active?' · '+active:''),'','filter')}</div>
${filterOpen?`<form id="moreFilters" class="stack">${filters31(false,'mobileTransportList31')}<div class="spread">${btn('clear','Clear filters','text')}<button class="btn primary">Apply filters</button></div></form>`:''}</section>
<form id="filters" class="desktop jobFilterRow"><div class="jobFilterSummary">${summary}${active||filter.near||filter.sort!==orig().sort?btn('clear','Clear filters','text'):''}</div>${types}${sel('sort','Sort by',sortTypes)}</form>`
}
function syncOrigin(t){
 usingGPS=false;
 if(el('clearNear'))el('clearNear').hidden=!t.value&&!filter.near;
}

let pendingAlert='',activeAlert=null
function alertListings(){
 const {ids,error}=activeAlert
 const visible=ids?openJobs().filter(j=>ids.includes(j.id)&&!j.barred):[]
 const status=error?'We couldn’t load this alert. Open the link again to retry.':ids?'These listings are no longer available.':'Loading listings…'
 return `<div class="stack"><section class="alertResult"><h1>Your job alert</h1>
 <p>Only listings that are still available are shown.</p>
 <div>${btn('jobs','All available jobs','btn navy')}${me.messages?.serviceTexts?btn('changeAlert:serviceTexts','Stop service texts','btn'):'<span>Service texts are off.</span>'}</div></section>
 ${visible.map(j=>j.scrap?scrapCard(j):job(j)).join('')||`<p role="status">${status}</p>`}</div>`
}
async function loadJobAlert(id){
 const state=activeAlert={id,ids:null}
 jump('jobs',0,false,true)
 try{state.ids=(await request(apiPath+'?alert='+encodeURIComponent(id))).ids}
 catch{state.error=true}
 if(activeAlert===state&&mode==='jobs'&&me?.role==='TRANSPORTER')render(true,true)
}
function listings(){
if(activeAlert)return alertListings()
let results=openJobs().filter(j=>!j.scrap&&dist(j)<=parseInt(filter.within)&&(filter.type.startsWith('All')||j.type===filter.type)&&(matchesMethod31(j,filter.method)));
results.sort((a,b)=>filter.sort==='Nearest collection'?dist(a)-dist(b):filter.sort==='Newest request'?b.created-a.created:a.date.localeCompare(b.date));
let miss=filter.near&&!originTown(filter.near)&&!jobs.some(j=>norm(j.from).includes(norm(filter.near)));
const heading=desktop?.enabled()?desktopListing(results.length):`<div class="mobile introJobs"><div><p>Ready for your next move?</p><h1>Available jobs</h1></div>${offersButton()}</div><div class="title desktop"><h1>Available jobs</h1>${offersButton()}</div>${nearby(results.length)}`;
return `${heading}
<div class="stack">${results.map((j,index)=>job(j).replace('<div class="jobinfo">','<div class="jobinfo">'+(filter.near?pill(Math.round(dist(j))+' mi from '+esc(filter.near),'','pin'):''))+(index===0?banner('jobs'):'')).join('')||
(openJobs().some(j=>!j.scrap)?empty('No jobs match your search',miss?'Check the location or try a nearby postcode.':'Try a wider radius or clear your filters.','clear','Clear filters'):empty('No live jobs','New requests will appear here.'))}</div>`
}
let lastWithdrawal=null;
function ownPending(q){
 return z.area==='app'&&mode==='quotes'&&!customer()&&q&&q.owner===user&&!connection(q)&&isLive(jobOf(q))&&byJob(jobOf(q))===q
}
function askWithdraw(q){
 if(!ownPending(q))return;
 const j=jobOf(q),noun=j.scrap?'offer':'quote';
 modal('Delete '+noun+'?',`<div class="delBody">
 <div class="delItem">${j.scrap?scrapVehicle(j):photoHtml(j)}<div><h3>${esc(j.car)} <span>${money(q.price)}</span></h3><div>${route(j)}</div><small>${windowText(j)}</small></div></div>
 <p id="q27desc">This removes your ${noun} from Quotes and the customer’s Messages. They won’t be able to reply to it.</p>
 <div class="delInfo">${ic('info')}<span>The ${j.scrap?'listing':'job'} stays live. You can send a new ${noun} from ${j.scrap?'Scrap':'Jobs'} while it’s open.</span></div>
 <div class="actionsRow">${btn('close','Cancel','btn')}${btn('withdraw:'+q.id,'Delete '+noun,'btn dangerFill','bin')}</div></div>`);
 el('dialog').classList.add('delDialog','q27dialog');
 el('dialog').querySelector('.actionsRow button').focus({preventScroll:true})
}

// Transporter quotes share the same three categories as the desktop tabs.
const quoteKinds={all:'All',transport:'Transport quotes',scrap:'Scrap offers'}
let quoteKind='all'
function quoteHeading(){
 const label=quoteKinds[quoteKind]
 return `<div class="title quoteHeading"><h1>My quotes</h1>
 <div class="quoteChooser"><button id="quoteSelect" type="button" data-a="quoteMenu" data-chosen="${quoteKind}" aria-label="Filter my quotes, ${label}" aria-haspopup="menu" aria-expanded="false" aria-controls="quoteMenu">
 ${ic('quoteSliders')}<span>${label}</span>${ic('down')}</button>
 <div id="quoteMenu" role="menu" aria-label="Filter my quotes" hidden>
 ${Object.entries(quoteKinds).map(([value,name])=>`<button type="button" role="menuitemradio" aria-checked="${quoteKind===value}" tabindex="-1" data-a="quoteKind:${value}"><span>${name}</span>${ic('quoteTick')}</button>`).join('')}
 </div></div></div>`
}
function toggleQuoteMenu(open,restore=false){
 const menu=el('quoteMenu'),trigger=el('quoteSelect')
 if(!menu||!trigger)return
 menu.hidden=!open
 trigger.setAttribute('aria-expanded',String(open))
 if(open)menu.querySelector('[aria-checked=true]').focus({preventScroll:true})
 else if(restore)trigger.focus({preventScroll:true})
}
function dismissQuoteMenu(e){
 if(el('quoteMenu')?.hidden===false&&!e.target.closest('.quoteChooser'))toggleQuoteMenu(false)
}
document.addEventListener('focusin',dismissQuoteMenu)
document.addEventListener('pointerdown',dismissQuoteMenu)
document.addEventListener('keydown',e=>{
 if(!e.target.closest('.quoteChooser'))return
 const menu=el('quoteMenu')
 if(e.key==='Escape'&&!menu.hidden){e.preventDefault();toggleQuoteMenu(false,true);return}
 if(e.key==='Tab'){if(!menu.hidden)toggleQuoteMenu(false,true);return}
 const items=Array.from(menu.children),index=items.indexOf(e.target),n=items.length
 const key=e.key.length===1?e.key.toLowerCase():e.key
 const next={ArrowDown:(index+1)%n,ArrowUp:index<0?n-1:(index+n-1)%n,Home:0,End:n-1,a:0,t:1,s:2}[key]
 if(next===undefined)return
 e.preventDefault()
 if(menu.hidden)toggleQuoteMenu(true)
 items[next].focus({preventScroll:true})
})
function emptyQuotes(wide){
 if(!wide&&quoteKind==='scrap')return empty('No scrap offers awaiting a reply','Your offers for scrap vehicles will appear here.','scrap','Browse scrap vehicles')
 if(!wide&&quoteKind==='transport')return empty('No transport quotes awaiting a reply','Your quotes for transport jobs will appear here.','jobs','Browse jobs')
 return empty('No quotes awaiting a reply','New quotes and scrap offers appear here until the customer replies or the listing closes.','jobs','Browse jobs')
}
function quotePage(){
const wide=desktop?.enabled(),p=pending().filter(q=>{
 const scrap=jobOf(q).scrap
 return wide?desktop.matchQuote(scrap):quoteKind==='all'||quoteKind===(scrap?'scrap':'transport')
}).sort((a,b)=>b.last-a.last);
const heading=wide?desktop.quotesHeading():quoteHeading();
return `${heading}<div class="stack">${p.length?`${wide?'':'<p>When a customer replies, the conversation moves to Messages.</p>'}${p.map(q=>{let j=jobOf(q);return `<article class="panel quoteItem${!wide?' mobileQuoteItem':''}${focusId===q.id?' landing':''}">${thumb(j,true)}
 <div class="quoteDetails">${listingDetails(j)}</div>
 <div class="jobperiod"><small>Collection window</small>${spanLabel(j,true)}</div><div class="offered"><div class="q27price"><span class="money">${money(q.price)}</span><small>${j.scrap?'You pay · ':''}${q.revised?'Updated · ':''}Awaiting reply</small></div><div class="q27actions">${paused(q)?pill('Unavailable','','ban'):editControl(q)}<button class="delRequest" type="button" data-a="askWithdraw:${q.id}" aria-label="Delete ${j.scrap?'offer':'quote'} for ${esc(j.car)}">${ic('bin')} Delete</button></div></div><div class="quotefine">${q.msg?esc(q.msg):'Quote sent'} ${q.voice?`<div class="cvEntry cvMine">${voiceRow(q.owner,q.voice)}</div>`:''}</div></article>`}).join('')}`:emptyQuotes(wide)}</div>`
}

const deleteControl=j=>`<button type="button" data-a="askDelete:${j.id}" class="delRequest" aria-label="Delete ${esc(j.car)} ${j.scrap?'listing':'request'}">${ic('bin')} Delete</button>`;
function myJobs(){
 const live=openJobs();
 const recent=mobileHome36()&&live.find(j=>j.id===publishedRequest)
 if(recent)live.unshift(...live.splice(live.indexOf(recent),1))
 const renderItem=j=>{
  const n=inbox().filter(q=>q.job===j.id).length;
  const action=n?btn('filterjob:'+j.id,(j.scrap?'View offers · ':'View quotes · ')+n,'btn slim editQuote','chat'):pill(j.scrap?'Awaiting offers':'Awaiting quotes','peach');
  return (j===recent?publishedBanner(j):'')+`<section class="panel minejob requestListing">${thumb(j,false,true)}
  <div class="quoteDetails">${listingDetails(j)}</div>
  <div class="jobperiod">${spanLabel(j,true)}</div>${j===recent?publishedDetails(j):''}<div class="q27actions">${action}${deleteControl(j)}</div></section>`
 };
 return `<div class="requestIntro"><div class="title requestTitle"><h1 tabindex="-1">My requests</h1>${btn('post','Get quotes','btn primary slim','plus')}</div><p>Compare transport quotes and scrap offers for each vehicle.</p></div><div class="stack">${live.length?live.map(renderItem).join('')+note('Requests stay live until the last collection date','You can delete a request sooner if you’ve found a transporter.','cal'):empty('No active requests','New requests will appear here when you ask for quotes or scrap offers.','post','Get quotes')}${offersFor(false)}</div>`
}
function askDelete(j){
 if(!customer()||!isLive(j))return;
 const noun=j.scrap?'listing':'request', type=j.scrap?'offers':'quotes';
 const hasPending=quotes.some(q=>q.job===j.id&&!connection(q)&&!hiddenChat(q));
 const details=j.scrap?'This removes your listing from Scrap and Requests.':'This removes your request from available jobs.';
 const ending=hasPending?' Unanswered '+type+' will disappear.':' You’ll stop receiving '+type+'.';
 modal('Delete '+noun+'?',`<div class="delBody">
  <div class="delItem">${j.scrap?scrapVehicle(j):photoHtml(j)}<div><h3>${esc(j.car)}</h3><div>${route(j)}</div><small>${windowText(j)}</small></div></div>
  <p>${details}${ending}</p>
  <div class="delInfo">${ic('chat')}<span>Chats stay in Messages. Deleting this does not cancel an agreement. Contact the other party if plans change.</span></div>
  <div class="actionsRow">${btn('close','Cancel','btn')}${btn('confirmDelete:'+j.id,'Delete '+noun,'btn dangerFill','bin')}</div></div>`);
 el('dialog').classList.add('delDialog');
 el('dialog').querySelector('.actionsRow button').focus({preventScroll:true})
}

Object.assign(paths,{pencil:'m15 4 5 5M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1Z',shield:'m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6ZM8 12l3 3 5-6',mail:'M3 5h18v14H3zM3 6l9 7 9-7',warning:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v7m0 4h.01',camera:'M8 5 9.5 3h5L16 5h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17h.01',exit:'M10 3H4v18h6M9 12h13m-5-5 5 5-5 5',bin:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',business:'M2 22h20M4 22V3h10v19M14 10h6v12M8 7h2M8 11h2M8 15h2M8 22v-3h2v3',card:'M2 5h20v14H2zM2 9h20M6 15h4'});
function home(){
const field=(n,t,c)=>`<label class="homefield ${c}"><span class="stop"></span><span class="grow"><small>${t}</small><input name="${n}" placeholder="Start typing an address or postcode" aria-label="${t}" autocomplete="off"></span></label>`;
const advert=banner('dashboard')
return (advert||hero())+`<div class="mobile"><div class="phonehero">Welcome back, ${firstName()}<h1>Your next move,<br>simplified.</h1></div><form id="quick" class="panel quick">${field('from','Collect from','pick')}${field('to','Deliver to','drop')}<button class="btn primary lg full">Get quotes ${ic('arrow')}</button></form></div>${activity56()}`
}
function activity56(){
return `<div class="title activityTitle"><h2>Your activity</h2></div><div class="homeactivity">${[['mine','doc',openJobs().length,'Requests'],['inbox','chat',inbox().length,'Messages']].map(([k,i,n,l])=>btn(k,ic(i)+`<span class="grow"><b>${n}</b><small>${l}</small></span>${ic('right')}`,'listbtn')).join('')}</div>
<div class="title activityTitle"><h2>Recent requests</h2>${btn('mine','See all','text')}</div><div class="stack">${openJobs().slice(0,2).map(j=>btn('filterjob:'+j.id,photoHtml(j)+`<div class="grow"><b>${esc(j.car)}</b><small>${route(j)}</small><small>${windowText(j)}</small></div>${ic('right')}`,'listbtn homepagejob')).join('')||empty('No live requests','Choose your collection window to get started.','post','Get quotes')}</div>`
}
const loginEmail=()=>esc(me?.email||'');
const contactPhone=()=>esc(details64[user]?.phone||'Not provided');
const displayName=()=>esc(details64[user]?.name||people[user]);
Object.assign(paths,{phoneD:'M7 3H4.7A1.7 1.7 0 0 0 3 4.7C3 13.7 10.3 21 19.3 21a1.7 1.7 0 0 0 1.7-1.7V17a1.7 1.7 0 0 0-1.4-1.7l-3.1-.7a1.6 1.6 0 0 0-1.6.5l-1.5 1.6a15 15 0 0 1-6.4-6.4L8.6 9a1.6 1.6 0 0 0 .5-1.6l-.6-3A1.7 1.7 0 0 0 7 3Z',officeD:'M3 21h18M5 21V4h10v17m0-12h4v12M8 8h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1'})
const emailStatus=p=>p?.verified?`<span class="okD">${ic('checkPlain')} Verified</span>`:'Unverified'
function trAccount(){
 const who=members[user],biz=me.business||{},limited=!!z.restricted[user]
 const val=x=>esc(String(x??'').trim()||'Not provided')
 const info=(key,value)=>`<div><dt>${key}</dt><dd>${value}</dd></div>`
 const heading=(i,k,h)=>`<header><span>${ic(i)}</span><div><h2>${k}</h2><p>${h}</p></div></header>`
 const pref=(k,i,title,value)=>btn('profilepane:'+k,ic(i)+'<span><strong>'+title+'</strong><small>'+value+'</small></span>'+ic('right'),'optionD')
 const media=(kind,name,sub,picture)=>`<div class="mediaSlot"><div class="imageD ${kind}">${picture?imgTag(picture):ic(kind==='truck'?'carCarrier':kind==='avatar'?'user':'officeD')}</div><div><b>${name}</b><small>${sub}</small>${btn('imageD:'+kind,picture?'Change photo':'Add photo','text')}</div></div>`
 const ok=s=>`<span class="okD">${ic('checkPlain')} ${s}</span>`
 return `<div class="transporterDesk">
 <header class="headingD"><div><div class="rowTitleD"><h1>Your account information</h1><span class="statusD ${limited?'warnD':''}">${limited?'Restricted':'Active account'}</span></div><p>Manage your personal details, business profile and account settings.</p></div>${btn('editD','Edit account details','btn primary','pencil')}</header>
 <div class="pairD">
 <section>${heading('user','Personal details','Your private account and contact information')}
 <div class="whoD">${face(user)}<div><h3>${esc(me.name)}</h3><small>Transporter</small></div>${emailStatus(who)}</div>
 <dl>${info('Email address',esc(me.email))}${info('Mobile number',val(me.phone))}${info('Member since',me.joined?new Date(me.joined).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/London'}):'—')}${info('Quoting access',limited?'Restricted':me.declared?ok('Can quote'):'Declaration required')}</dl>
 <div class="hintD">${ic('lock')} Your login email and mobile number are private.</div></section>
 <section>${heading('officeD','Transporter business','Your business and service information')}
 <dl>${info('Business name',val(biz.company))}${info('Company number',val(biz.number))}${info('Business address',val(biz.address))}${info('Years operating',val(biz.years))}${info('Website',val(biz.web))}${info('Insurance and licences',me.declared?ok('Declared'):'Not declared')}</dl>
 <div class="businessD">${btn('manageD',ic('shield')+'Manage business and declaration'+ic('right'),'btn')}</div></section>
 </div>
 <section class="mediaD"><h2>${ic('picture')} Profile photos</h2><div class="threeD">
 ${media('logo','Business logo','Your company branding',biz.logo)}
 ${media('avatar','Your photo','Your profile picture',who?.photo)}
 ${media('truck','Transport vehicle','Your truck or trailer',biz.truck)}
 </div></section>
 <div class="pairD belowD"><section><h2>${ic('lock')} Login & security</h2>
 ${pref('email','mail','Change email',esc(me.email))}${pref('password','keyTag','Change password','Update your sign-in password')}</section>
 <section><h2>${ic('bell')} Preferences & support</h2>
 ${pref('alerts','bell','Messages &amp; alerts','Service messages and marketing')}${btn('supportD',ic('help')+'<span><strong>Help & support</strong><small>View enquiries and get help</small></span>'+ic('right'),'optionD')}</section></div>
 <div class="footD">${btn('profilepane:signout','Sign out','btn','exit')}<div>${btn('z:terms','Terms & Conditions','text')}${btn('z:privacy','Privacy Policy','text')}${btn('profilepane:delete','Delete account','text warnD')}</div></div>
 </div>`
}
function accountEditor(){
 const m=members[user],biz=me.business||{}
 const item=(key,label,v,n,type='text',extra='')=>fieldInput(key,label,v||'',type,'maxlength="'+n+'" '+extra)
 modal('Edit account details',liveForm('desktopProfile',`<div class="two">
 ${item('name','Full name',me.name,56,'text','required minlength="2"')}${item('phone','Mobile number',me.phone,30,'tel',me.phone?'required':'')}
 ${item('business','Business name',biz.company,80)}${item('companyNumber','Company number',biz.number,40)}
 ${item('businessAddress','Business address',biz.address,280)}${item('yearsOperating','Years operating',String(biz.years??''),3,'text','inputmode="numeric" pattern="[0-9]{0,3}"')}
 ${item('website','Website',biz.web,200)}${item('town','Town or service area',m.town,75)}</div>
 <label>About your business<textarea name="bio" maxlength="600">${esc(m.bio)}</textarea></label>`))
}
function adminProfile(id){
 const p=members[id],transporter=p.role==='TRANSPORTER',limited=!!z.restricted[id]
 const field=(i,k,v)=>`<div class="rowD"><span>${ic(i)}${k}</span><b>${v}</b></div>`
 const access=limited?'Restricted':transporter?(p.declared?'Can quote and send offers':'Browse only'):'Can post requests'
 modal(transporter?'Transporter account':'Customer account',`<div class="adminDetailsD">
 <div class="adminID">${face(id)}<div><h3>${esc(p.name)}</h3><small>${transporter?'Transporter':'Customer'}</small></div><span class="statusD ${limited?'warnD':''}">${limited?'Restricted':'Active'}</span></div>
 <div id="privateContact" aria-live="polite">Loading contact details…</div>
 ${field('shield','Email status',emailStatus(p))}
 ${transporter?field('doc','Insurance declaration',p.declared?'Declared':'Required before quoting')+field('doc','Declaration version',esc(p.version||'—')):''}
 ${field('lock','Access',access)}
 ${limited?note('Reason for restriction',esc(z.restricted[id]),'flag'):''}
 ${transporter?'<p>The transporter confirms their own cover. A declaration does not verify an insurance policy or identity.</p>':''}
 <div class="adminEnd">${act26('ask:person:'+id,limited?'Restore access':transporter?'Restrict quoting':'Restrict posting',limited?'primary':'danger')}${btn('close','Back to users','btn')}</div></div>`)
 el('dialog').classList.add('contactD')
 const box=el('privateContact')
 request(apiPath+'?contact='+encodeURIComponent(id)).then(person=>{
  if(!box?.isConnected)return
  box.innerHTML=field('user','Full name',esc(person.name))+field('mail','Email address',esc(person.email))+field('phoneD','Mobile number',person.phone?esc(person.phone):'<span class="missingD">Not provided</span>')
 }).catch(()=>{if(box?.isConnected)box.innerHTML='Could not load contact details. '+btn('z:person:'+id,'Try again','text')})
}
function neutralPane(){
 const waiting=!inbox().length,c=customer()
 return `<section class="talkpane neutralPane"><div><span>${ic('newMessages')}</span><h2>${waiting?'Your conversations':'No conversation selected'}</h2><p>${waiting?(c?'When a transporter sends a quote or scrap offer, you’ll see it here.':'When a customer replies to a quote or scrap offer, you’ll see the conversation here.'):'Choose a different folder or clear your search to see more messages.'}</p>${waiting?(c?btn('mine','My requests','btn primary'):btn('quotes','My quotes','btn primary')):btn('showall','Show all messages','btn')}</div></section>`
}

// Keep the draft inside this dialog. Closing it discards the selection.
function accountPicture(){
 return '<button type="button" class="displayPhoto" data-a="profilepane:photo" aria-haspopup="dialog" aria-label="'+(facePhoto(user)?'Change':'Add')+' your photo">'+
  face(user)+'<span class="cameraBadge" aria-hidden="true">'+ic('camera')+'</span></button>'
}
function mobilePhotoPicker(){
 const owner=user,personal=customer(),existing=facePhoto(owner)
 modal('Your photo',`<div id="mobilePortrait">
  <div class="portraitPreview" role="img" aria-label="Profile photo preview"></div>
  <p class="hint" id="portraitHint" role="status"></p>
  <div class="choices">
   <button type="button" id="choosePortrait">${ic('picture')}Choose photo</button>
   <button type="button" id="takePortrait">${ic('camera')}Take photo</button>
  </div>
  <input id="portraitLibrary" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif" hidden>
  <input id="portraitCamera" type="file" accept="image/*" capture="user" hidden>
  <button type="button" class="removePhoto">${ic('bin')}Remove photo</button>
  <div class="sheetActions"><button type="button" class="cancelPhoto">Cancel</button><button type="button" class="confirmPhoto" disabled>Save photo</button></div>
 </div>`)
 const root=el('mobilePortrait'),find=selector=>root.querySelector(selector)
 const stage=find('.portraitPreview'),hint=find('.hint'),choices=find('.choices')
 const save=find('.confirmPhoto'),remove=find('.removePhoto'),cancel=find('.cancelPhoto')
 let pending=null,removing=false,working=false
 function draw(message=''){
  const src=pending||existing
  if(src)stage.innerHTML='<img alt="" src="'+esc(src)+'">'
  else stage.textContent=(members[owner]?.name||'M').charAt(0).toUpperCase()
  hint.textContent=message||(removing?'Remove this photo from your profile?':pending?'Preview your picture before saving.':'Choose a JPG, PNG or WebP up to 16 MB.')
  if(personal&&!removing&&!message)hint.textContent+=' When you reply to a quote or offer, that transporter can see your current photo in Messages.'
  hint.classList.toggle('error',!!message)
  choices.hidden=removing
  remove.hidden=!existing||removing||!!pending
  save.disabled=!pending&&!removing
  save.classList.toggle('removing',removing)
  save.textContent=removing?'Remove photo':'Save photo'
 }
 function lock(value){
  working=value
  for(const button of root.querySelectorAll('button'))button.disabled=value
 }
 function connect(button,input){
  button.onclick=()=>input.click()
  input.onchange=async()=>{
   const file=input.files?.[0]
   input.value=''
   if(!file||working)return
   lock(true)
   hint.textContent='Preparing photo…'
   try{
    const image=await photoData(file)
    if(!root.isConnected)return
    pending=image
    lock(false);draw()
   }catch(err){
    lock(false)
    draw(err.name==='EncodingError'?'This picture could not be opened. Try a JPG or PNG.':err.message)
   }
  }
 }
 connect(el('choosePortrait'),el('portraitLibrary'))
 connect(el('takePortrait'),el('portraitCamera'))
 remove.onclick=()=>{removing=true;draw();cancel.focus({preventScroll:true})}
 cancel.onclick=()=>{
  if(!removing)return closeModal()
  removing=false;draw();remove.focus({preventScroll:true})
 }
 save.onclick=()=>act(async()=>{
  if(working||(!pending&&!removing)||me?.id!==owner)return
  lock(true)
  save.textContent=removing?'Removing…':'Saving…'
  try{
   if(personal)await send('customerPortrait',{image:removing?null:pending})
   else if(removing)await send('removeProfilePhoto',{slot:'avatar'})
   else await send('profile',{slot:'avatar',image:pending})
   await refresh()
   if(me?.id!==owner)return
   render(true,!root.isConnected&&!el('overlay').hidden)
   if(mode==='account')document.querySelector('.idaccount .displayPhoto')?.focus({preventScroll:true})
   toast(removing?'Photo removed.':'Photo saved.')
  }catch(err){
   if(!root.isConnected)throw err
   lock(false);draw(err.message)
  }
 })
 el('dialog').classList.add('mobilePhotoDialog')
 draw()
}

let smsStats=null, resetProof=null, mobileProof=null
function smsPanel(){
 const s=smsStats
 if(!s)return '<section class="block26 smsPanel"><h2>SMS usage</h2><p>Usage is unavailable. Refresh to try again.</p></section>'
 const money=n=>'£'+Number(n).toFixed(2)
 const month=new Date(s.month+'-01T00:00Z').toLocaleString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'})
 return `<section class="block26 smsPanel" aria-label="SMS usage">
  <div class="smsTop"><h2>SMS usage</h2><span class="${s.enabled?'smsOnline':''}">${s.enabled?'Sending enabled':'Sending off'}</span></div>
  <div class="smsTop"><p>${esc(month)} · Estimated spend incl. VAT</p><strong>${money(s.estimated)} <small>of ${money(s.maxCost)}</small></strong></div>
  <progress aria-label="Monthly SMS parts used" value="${s.used}" max="${s.cap}"></progress>
  <div class="smsTop"><b>${s.cap-s.used} of ${s.cap} left this month</b><small>${s.today} of ${s.daily} used today</small></div>
  <div class="smsRows">${s.rows.map(r=>r.purpose==='announcements'?`<section><h3>Announcements</h3><strong>${r.used} <small>this month</small></strong><small>${r.today} today · ${Math.max(0,Math.min(r.day-s.today,r.month-s.used))} available now</small></section>`:`<section><h3>${esc(r.label)}</h3>
   <strong>${r.used} <small>/ ${r.month} this month</small></strong>
   <progress aria-label="${esc(r.label)}" value="${r.used}" max="${r.month}"></progress>
   <small>${r.today} / ${r.day} today · ${r.month-r.used} left this month</small></section>`).join('')}</div>
  <p>${s.accepted} accepted · ${s.uncertain} unconfirmed · ${s.rejected} rejected. Attempts count towards limits. Estimated spend includes unconfirmed texts at 3.36p each. Limits reset at midnight UTC.</p>
  ${s.used>=s.cap*.8?'<b class="smsWarn">80% of the monthly allowance reached. Check the remaining limits above.</b>':''}
 </section>`
}
function contactChecks(){
 if(!me||me.role==='ADMIN')return ''
 const backup=me.backupPending?`<section><div><strong>Email not verified</strong><small>${esc(me.email)} · Confirm to use this for recovery.</small></div><div>${btn('backupPin','Enter code','btn primary')}${btn('correctMail','Correct email','btn light')}</div></section>`:''
 const mobile=quoteTextsAvailable||me.phoneVerified?`<section><div><strong>${me.phoneVerified?'Mobile verified':'Verify your mobile'}</strong>
 <small>${me.phoneVerified?esc(me.phone)+' · Use this number to sign in or reset your password.':me.quoteTexts?.savedMobile?'Verify this number to use it for sign-in and password recovery.':customer()?'Verify your UK mobile for quote and scrap alerts and account recovery.':'Add a UK mobile for sign-in and account recovery.'}</small></div>
 ${quoteTextsAvailable?btn('mobileSetup',me.phoneVerified?'Change mobile':'Verify mobile','btn light'):''}</section>`:''
 return mobile||backup?'<div class="contactChecks">'+backup+mobile+'</div>':''
}
function recoveryDialog(emailOnly=false){
 const value=el('mail62')?.value?.trim()||''
 const phone=quoteTextsAvailable&&!emailOnly
 const input=fieldInput('email',phone?'Verified mobile or email':'Verified email address',emailOnly&&!value.includes('@')?'':value,phone?'text':'email','required maxlength="125" autocomplete="username" autocapitalize="none"')
 modal('Reset your password',liveForm('recover62',input+'<small>'+(phone?'Enter your verified UK mobile for a code, or your verified email for a reset link.':'We’ll send a reset link to your verified email.')+'</small>',phone?'Continue':'Send reset link')+
 '<p class="smsHelp">Lost access to both? <a href="/contact" target="_blank" rel="noopener">Contact support</a> for help confirming ownership.</p>')
}
function backupDialog(){
 modal('Confirm backup email',liveForm('backupPin','<p>Enter the code sent to '+esc(me.email)+'. It expires in 10 minutes.</p>'+pinInput(),'Confirm email')+
 '<div class="smsActions">'+btn('backupAgain','Resend code','btn light')+btn('correctMail','Correct email','btn light')+'</div>')
}
function securityAction(a){
 switch(a){
  case 'mobileSetup':
   modal(me.phoneVerified?'Change mobile':'Verify your mobile',liveForm('mobileSetup',fieldInput('phone','UK mobile number',me.phone||'','tel','required maxlength="30" autocomplete="tel"')+passInput()+'<small>We’ll send a single-use code. Your existing sign-in details stay active until you confirm.</small>','Send text code'))
   return true
  case 'correctMail':
   modal('Correct backup email',liveForm('changeEmail',fieldInput('email','Email address',me.email,'email')+passInput(),'Send verification code'))
   return true
  case 'backupPin':backupDialog();return true
  case 'backupAgain':act(async()=>{await send('sendBackup');backupDialog();toast('New code sent. Check your email.')});return true
  case 'emailReset':recoveryDialog(true);return true
  case 'mobileReset':recoveryDialog();return true
 }
 return false
}

function quoteTextSwitch(wide=false){
 const pref=me?.quoteTexts
 if(!pref)return ''
 const description=pref.savedMobile?(pref.enabled?'We’ll text your saved UK mobile about each new transport quote or scrap offer.':'Quote and scrap texts are off. You can still see offers in Messages.'):
  !pref.mobile?'Verify a UK mobile to receive texts.':
  pref.enabled?'Get a text for each new transport quote or scrap offer.':'Quotes and offers still appear in Messages.'
 return `<button type="button" class="quoteTextSwitch ${wide?'card pad':'arow'}" data-a="toggleQuoteTexts"
   role="switch" aria-label="Quote and scrap alerts" aria-checked="${pref.enabled}">
  <span class="${wide?'symbol':'aicon'}">${ic('bell')}</span>
  <span class="grow"><strong>Quote and scrap alerts</strong><small>${description}</small></span>
  <span class="quoteTextValue">${pref.enabled?'On':'Off'}</span>
  <span class="quoteTextTrack" aria-hidden="true"></span></button>`
}
async function toggleQuoteTexts(button){
 if(!me?.quoteTexts)return
 const enabled=!me.quoteTexts.enabled
 button.disabled=true
 try{
  await send('quoteTexts',{enabled})
  await refresh()
  const stillHere=button.isConnected
  if(stillHere){
   render(true)
   el('main').querySelector('[data-a="toggleQuoteTexts"]')?.focus({preventScroll:true})
  }
  toast(!enabled?'Quote and scrap texts turned off.':(me?.quoteTexts?.mobile||me?.quoteTexts?.savedMobile)?'Quote and scrap texts turned on.':'Verify a UK mobile to receive texts.')
 }finally{button.disabled=false}
}
const tagIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h9l9 9-9 9-9-9Z"/><circle cx="8" cy="8" r="1.5"/></svg>'
function offersButton(){
 if(!me?.messages||me.messages.offersSeen)return ''
 return `<button type="button" class="callAlerts" data-a="getMarketing" aria-label="Get offers and promotions from MoveAMotor by email and text">${tagIcon}<span class="alertText">Get offers &amp; promotions<small>By email &amp; text</small></span></button>`
}
function messageControls(wide=false){
 if(!me?.messages)return ''
 const p=me.messages
 const toggle=(key,title,icon,label)=>`<button type="button" role="switch" class="switchLine" data-a="changeAlert:${key}" aria-label="${title} by ${label}" aria-checked="${key==='daily'?!!me.daily:p[key]}"><span class="ch">${ic(icon)}${label}</span><span class="slide" aria-hidden="true"></span></button>`
 const service=me.phoneVerified?'Job alerts, new scrap vehicles and updates on your quotes and bookings.':'Job alerts, new scrap vehicles and general service updates.'
 return `<div class="prefWrap">
 <section class="prefCard"><div class="kind"><div class="tile">${ic('bell')}</div><h2>Service messages</h2></div><p>${service}</p>
 ${toggle('serviceTexts','Service messages','chat','Text message')}
 ${toggle('daily','Job summaries','mail','Email summaries')}
 ${wide?btn('td:sampleMail','Preview job email','sampleJobEmail'):''}
 </section>
 <section class="prefCard"><div class="kind"><div class="tile offers">${tagIcon}</div><h2>Marketing</h2></div><p>Offers and promotions from MoveAMotor.</p>
 ${toggle('offerEmail','Marketing','mail','Email')+toggle('offerSms','Marketing','chat','Text message')}</section>
 <div class="secure">${ic('lock')}<div><b>Account security</b>You’ll still receive any verification or password reset codes you request.</div></div>
 </div>`
}
async function changeAlert(setting,b){
 if(!me?.messages)return
 const enabled=setting==='offers'||(b.getAttribute('role')==='switch'&&b.getAttribute('aria-checked')!=='true')
 const inDialog=el('dialog').contains(b)
 b.disabled=true
 try{
  if(setting==='daily')await send('alerts',{daily:enabled})
  else await send('transporterAlerts',{setting,enabled})
  await refresh()
  if(!b.isConnected)return
  if(inDialog){
   b.setAttribute('aria-checked',String(setting==='daily'?me.daily:me.messages[setting]))
  }else{
   render(true,true)
   el('main').querySelector(`[data-a="changeAlert:${setting}"]`)?.focus({preventScroll:true})
  }
  const name={offers:'Offers by email and text',offerEmail:'Marketing emails',offerSms:'Marketing texts',daily:'Job emails',serviceTexts:'Service texts'}[setting]
  toast(name+' turned '+(enabled?'on.':'off.'))
 }finally{b.disabled=false}
}
function account(){
if(desktop?.enabled())return desktop.account();
const c=customer();
const group=(t,rows,extra='')=>`<section class="agroup"><h2>${t}</h2><div>${rows.map(([key,i,l,s])=>btn('profilepane:'+key,`<span class="aicon">${ic(i)}</span><span class="grow"><strong>${l}</strong><small>${s}</small></span>${ic('right')}`,'arow '+(key==='delete'?'danger':''))).join('')}${extra}</div></section>`;
const personal=[['personal','user','Personal details','Name, email and phone']];
if(!c)personal.push(['business','business','Business & photos','Your transporter profile'],['insurance','shield','Insurance declaration','Your declaration and responsibilities']);
const security=[['security','lock','Login & security','Sign-in details and password']];
if(!c)security.unshift(['alerts','bell','Messages &amp; alerts','Service messages and marketing']);
const support=[['help','help','Help & support','Quotes, scrap offers and safety'],['tickets','ticket','My support enquiries','View replies from support'],['terms','doc','Terms & Conditions','Marketplace rules'],['privacy','shield','Privacy Policy','How we use your information'],['signout','exit','Sign out','End this session on this device'],['delete','bin','Delete account','Review permanent account deletion']];
return `<div class="${c?'mobile':'transacc'}"><div class="accountIntro"><h1>Your account</h1><p>${c?'Everything in one place.':'Send quotes, make offers and chat for free.'}</p></div><div class="idaccount">${accountPicture()}<div class="grow"><strong>${displayName()}</strong><span>${roleName()} account</span><small>${z.restricted[user]?'Restricted':'Active'}</small></div>${icon('profilepane:personal','pencil','Edit personal details','orangeDisc')}</div>
${c?'':banner('business')+offersFor(true)}<div class="accountgroups">${contactChecks()}${group(c?'Your details':'Profile & business',personal)}${group('Preferences',security,quoteTextSwitch())}${group('Support & account',support)}</div></div>${c?desktopCustomer():trAccount()}`
}
function desktopCustomer(){
const status=`<span class="customerAccountStatus isActive">${z.restricted[user]?'Restricted':'Active'}</span>`;
const security=(k,i,title,help,cta)=>`<div class="customerSecurityItem"><div class="accountEditPanel"><div><strong class="customerSecurityLabel">${ic(i)}${title}</strong><p>${help}</p></div>${btn('profilepane:'+k,cta,'btn light')}</div></div>`;
return `<div class="desktop customerAccountPolish"><header class="customerAccountHeading"><div><h1>Your account</h1><p>View and maintain the details MoveAMotor currently holds for your account in one place.</p></div>${status}</header>
<div class="customerAccountColumns"><section class="customerPersonalCard"><header>${ic('user')}<div><h2>Personal details</h2><p>Your main MoveAMotor identity and login information.</p></div></header><div class="customerPersonalEditor"><div class="accountEditPanel">${btn('profilepane:personal','Edit details','btn orange','pencil')}</div></div><div class="customerPersonalRead"><div class="customerProfilePhoto">${face(user)}<div><h3>Profile photo <span>(optional)</span></h3><p>Your photo appears alongside your messages.</p><div class="customerPhotoActions">${btn('profilepane:photo','Change photo','btn light','camera')}</div></div></div>
<dl>${[['Name',displayName()],['Email address',loginEmail()],['Phone number',contactPhone()],['Account type','Customer'],['Account status',status],['Member since',new Date(me.joined).toLocaleDateString('en-GB',{month:'long',year:'numeric'})]].map(([label,v])=>`<div><dt>${label}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="customerAccountFootnote">Keep your name and contact number up to date.</p></div></section>
<section class="customerSecurityCard"><h2>${ic('shield')}Account security</h2>${security('email','mail','Login email',loginEmail(),'Change email')}${security('password','lock','Password','Update your sign-in password.','Change password')}</section></div>
${quoteTextSwitch(true)}<section class="customerAccountClose">${ic('warning')}<div class="accountEditPanel"><div><strong>Delete account</strong><p>Review permanent account deletion.</p></div>${btn('profilepane:delete','Delete account','btn light')}</div></section>${legalRow26()}${btn("profilepane:signout","Sign out","btn mt")}</div>`
}

Object.assign(paths,{
  picture:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l5-5 4 4 4-5 5 5M14 8a1.6 1.6 0 1 1-3.2 0A1.6 1.6 0 1 1 14 8Z',
  flag:'M5 22V4c5-5 9 4 15-1v11c-6 5-10-4-15 1',
  ban:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M5 5l14 14',
  expand:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  dots:'M5 12h.02M12 12h.02M19 12h.02'
});
let blocked=new Set(),removed=new Map(),reports=[],staged=null;
const stops=(id,other)=>blocked.has(id+'_'+other);
const iBlocked=q=>stops(user,peer(q));
const paused=q=>iBlocked(q)||stops(peer(q),user);
const cut=q=>removed.get(draftsKey(q))?.count||0;
const historyFor=q=>q.log.slice(cut(q));
const hiddenChat=q=>{const r=removed.get(draftsKey(q));return !!r&&q.last<=r.last};
const hasOldQuote=q=>!!removed.has(draftsKey(q))&&q.revisionIndex<=removed.get(draftsKey(q)).last;
function menuToggle(q){
 return `<div class="menuWrap"><button type="button" id="moreChat" aria-expanded="false" aria-controls="chatMenu" aria-label="Conversation options" title="Conversation options" data-a="more:${q.id}">${ic('dots')}</button>
 <div hidden id="chatMenu" class="chatMenu" role="group" aria-label="Conversation actions">
 ${btn('starChat:'+q.id,favourite(q)?'Remove from favourites':'Add to favourites','','saveStar')}
 ${btn('report:'+q.id,'Report message','','flag')}
 ${iBlocked(q)?btn('unblock:'+q.id,'Unblock user','','unlock'):btn('block:'+q.id,'Block user','','ban')}
 ${btn('deleteChat:'+q.id,'Delete conversation','redAction','bin')}
 </div></div>`
}
function toggleChatMenu(open){
 const box=el('chatMenu'),b=el('moreChat');if(!box||!b)return;
 box.hidden=!open;b.setAttribute('aria-expanded',String(open));
 if(open) {el('toast').hidden=true;box.querySelector('button').focus({preventScroll:true})}
}
document.addEventListener('pointerdown',ev=>{if(!ev.target.closest('.menuWrap'))toggleChatMenu(false)},true);
document.addEventListener('focusin',ev=>{if(!ev.target.closest('.menuWrap'))toggleChatMenu(false)},true);
function acknowledgeMenu(){if(el('chatMenu')&&!el('chatMenu').hidden){toggleChatMenu(false);el('moreChat').focus({preventScroll:true})}}
const menuKeys=['starChat','report','block','unblock','deleteChat'];
function messageAction(k,q,b){
 if(!q||!inbox().includes(q))return;
 if(k==='more'){toggleChatMenu(el('chatMenu').hidden);return}
 if(menuKeys.includes(k))acknowledgeMenu();
 if(k==='picture')return pickImage(q);

 if(k==='viewImage')return enlarge(q,Number(b.dataset.index));
 if(k==='starChat')return starConversation(q);
 if(k==='report')return reportMessage(q);
 if(k==='block'||k==='unblock')return blockDialog(q);
 if(k==='deleteChat')return deleteDialog(q);
 if(k==='changeBlock')return changeBlock(q);
 if(k==='removeThread')return removeThread(q);
}
// Use local calendar days in the UK, including during the change to and from BST.
const chatCalendar=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Europe/London'})
const chatClock=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Europe/London'})
const chatLongDay=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'Europe/London'})
function voiceRow(sender,src,customerPhoto){
 const own=sender===user
 const photo=own||customer()?facePhoto(sender):customerPhoto
 const initial=esc((members[sender]?.name||'M').trim().charAt(0).toUpperCase())
 const avatar='<span class="pf liveAvatar cvAvatar" role="img" aria-label="'+(people[sender]||'Member')+'">'+initial+(photo?'<img class="liveImage" alt="" src="'+esc(photo)+'">':'')+'</span>'
 return '<div class="cvRow">'+avatar+'<div class="chatbubble cvBubble'+(own?' own':'')+'">'+voiceClip(src)+'</div></div>'
}
function messageTimeline(){
 let previous=''
 const yesterday=later(today,-1)
 return (stamp,sender,html,voice)=>{
  let divider='',sent=''
  if(Number.isFinite(stamp)){
   const date=new Date(stamp),key=chatCalendar.format(date)
   if(key!==previous){
    const relative=key===today?'Today':key===yesterday?'Yesterday':''
    const label=relative?relative+' · '+day(key):chatLongDay.format(date).replace(',','')
    divider='<div class="cvDay"><time datetime="'+key+'">'+label+'</time></div>'
    previous=key
   }
   sent='<time class="cvSent" datetime="'+date.toISOString()+'">'+chatClock.format(date)+'</time>'
  }
  const classes='cvEntry'+(sender===user?' cvMine':'')+(voice?' cvHasVoice':'')
  return divider+'<div class="'+classes+'">'+html+sent+'</div>'
 }
}
function bubble(m,index,customerPhoto){
 if(m.voice)return voiceRow(m.from,m.voice,customerPhoto)
 const photo=m.picture?`<button type="button" aria-label="View photo from ${people[m.from]}" class="chatPicture" data-index="${index}" data-a="viewImage:${focusId}">${imgTag(m.picture)}<i>${ic('expand')}</i></button>`:'';
 return `<div class="chatbubble ${m.from===user?'own':''} ${photo?'withImage':''}">${photo}${m.text?'<span>'+esc(m.text)+'</span>':''}</div>`
}
function blockedBar(q){
 return `<div class="replybox blockedBar">${ic('ban')}<div>${iBlocked(q)?'You blocked '+people[peer(q)]+'.':'Messaging is unavailable.'}</div>${iBlocked(q)?btn('unblock:'+q.id,'Unblock','text'):''}</div>`
}

function blockDialog(q){
 let dest=peer(q),is=iBlocked(q);
 modal(is?'Unblock user':'Block user',`<div class="stack safety">
 <div class="chatperson">${conversationFace(q)}<div><b>${people[dest]}</b><small>${customer()?'Transporter':'Customer'}</small></div></div>
 <p>${is?'You’ll be able to exchange messages and quotes again.':'You won’t be able to exchange messages, pictures or quotes with this person on any job. Your existing conversations will stay visible.'}</p>
 ${!is?'<small>You can unblock them later from this menu.</small>':''}
 <div class="actionsRow">${btn('close','Cancel','btn')}${btn('changeBlock:'+q.id,is?'Unblock user':'Block user',is?'btn primary':'btn dangerFill',is?'unlock':'ban')}</div></div>`)
}
function deleteDialog(q){
 modal('Delete conversation?',`<div class="stack safety"><div class="chatperson">${conversationFace(q)}<div><b>${people[peer(q)]}</b><small>${esc(jobOf(q).car)} · ${money(q.price)}</small></div></div>
 <p>This removes the conversation and its photos from your inbox only. ${people[peer(q)]} keeps their copy.</p>
 <small>Deleting a chat doesn’t change the job or block this person.</small>
 <div class="actionsRow">${btn('close','Cancel','btn')}${btn('removeThread:'+q.id,'Delete for me','btn dangerFill','bin')}</div></div>`)
}
let recovery=null;
function removeThread(q){
 const key=draftsKey(q);
 recovery={key,id:q.id,by:user,prior:removed.get(key),unread:q.unread,draft:typed[key],jobFilter,focusId,thread,voice,scroll:mailList()?.scrollTop||0};
 removed.set(key,{last:q.last,count:q.log.length});
 if(q.unread===user){q.unread=null;markRead(q)}
 typed[key]='';
 if(focusId===q.id){focusId=0;thread=false;voice=false}
 if(jobFilter&&!inbox().some(a=>a.job===jobFilter))jobFilter=0;
 render(true);toast('Conversation deleted from your inbox.','restoreThread','Undo')
}
function restoreThread(){
 if(!recovery||user!==recovery.by)return;
 const {key,id,prior}=recovery;
 if(prior)removed.set(key,prior);else removed.delete(key);
 const q=quotes.find(x=>x.id===id);
 if(q)q.unread=recovery.unread;
 typed[key]=recovery.draft||'';
 ({jobFilter,focusId,thread,voice}=recovery);
 const pos=recovery.scroll;recovery=null;render(true);
 mailList().scrollTop=pos;
 if(!thread)mailList().querySelector('[data-a="open:'+id+'"]')?.focus({preventScroll:true})
}
function reportOptions(q){
 const rows=historyFor(q).map((m,i)=>({...m,idx:i+cut(q)})).filter(m=>m.from===peer(q)).reverse();
 if(customer()&&!hasOldQuote(q))rows.push({from:q.owner,idx:-1,offer:true,text:q.msg,voice:q.voice});
 return rows
}
function reportMessage(q){
 const rows=reportOptions(q);
 if(!rows.length){modal('Report message',`<div class="stack"><p>You can report a message you’ve received. There are no received messages in this conversation.</p>${btn('close','Back to messages','btn')}</div>`);return}
 modal('Report message',`<form id="reportForm" data-id="${q.id}" class="stack safety">
 <div class="chatperson">${conversationFace(q)}<div><b>${people[peer(q)]}</b><small>${esc(jobOf(q).car)} · ${route(jobOf(q))}</small></div></div>
 <fieldset class="msgPicks"><legend>Which message?</legend><div>${rows.map((m,i)=>`<label><input required type="radio" name="entry" value="${m.idx}" ${i===0?'checked':''}>${m.picture?imgTag(m.picture):''}<span>${m.offer?'<b>Quote · '+money(q.price)+'</b>':''}${m.voice?'<b>Voice note</b>':''}${m.picture&&!m.text?'Photo':esc(m.text||'')}${m.voice?voiceClip(m.voice):''}</span></label>`).join('')}</div></fieldset>
 <label>Reason for reporting<select required name="reason"><option value="">Choose a reason</option>${options(['Spam or unwanted contact','Suspected scam','Harassment or abuse','Inappropriate content','Something else'],'')}</select></label>
 <label>More details (optional)<textarea name="detail" placeholder="What happened?" maxlength="600"></textarea></label>
 <small>MoveAMotor will receive the selected message and your report.</small>
 <div class="actionsRow">${btn('close','Cancel','btn')}<button class="btn primary">${ic('flag')} Submit report</button></div>
 </form>`)
}

function blockedList(){
 const ids=Object.keys(people).filter(id=>stops(user,id));
 return ids.length?btn('blockList','Blocked users · '+ids.length,'btn slim blockedList','ban'):''
}
function showBlocked(){
 const ids=Object.keys(people).filter(id=>stops(user,id));
 modal('Blocked users',`<div class="stack">${ids.map(id=>`<div class="chatperson">${face(id,'smallpf')}<b class="grow">${people[id]}</b>${btn('freeUser:'+id,'Unblock','text')}</div>`).join('')}<small>Unblocking allows you to exchange messages and quotes again.</small></div>`)
}
function imgTag(src){return '<img alt="Attached photo" src="'+esc(src)+'">'}

function canSend(q){return q&&inbox().includes(q)&&!paused(q)&&(customer()||connection(q))}
function fileButtons(q){
 return `<input type="file" id="fromFiles" data-id="${q.id}" hidden accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif"><input type="file" data-id="${q.id}" id="fromCamera" hidden accept="image/*" capture="environment">`
}
function pickImage(q){
 if(!canSend(q))return;
 staged=null;
 const small=el('site').clientWidth<=760;
 modal('Add a photo',`<div class="stack photoOptions">
 <div class="chatperson">${conversationFace(q,'smallpf')}<div><b>${people[peer(q)]}</b><small>${esc(jobOf(q).car)} · ${route(jobOf(q))}</small></div></div>
 <div class="photoSources">${btn('files',small?'Choose photo':'Choose from device','fileOption','picture')}${small?btn('camera','Take photo','fileOption','camera'):''}</div>

 ${fileButtons(q)}<div id="problem" role="status" hidden></div><small>You can check the photo and add a caption before sending.</small>
 </div>`)
 el('dialog').classList.add('photoSheet')
}
function stage(q,pic,caption){
 if(!canSend(q))return;
 const cap=caption??typed[draftsKey(q)]??'';
 staged={id:q.id,by:user,pic};
 modal('Send photo',`<form class="stack photoPreview" data-id="${q.id}" id="sendPhotoForm">
 <div class="chatperson">${conversationFace(q,'smallpf')}<div class="grow"><b>${people[peer(q)]}</b><small>${esc(jobOf(q).car)} · ${route(jobOf(q))}</small></div>${btn('picture:'+q.id,'Change','text')}</div>
 <div class="bigPhoto">${imgTag(pic)}</div>
 <label>Caption (optional)<textarea name="caption" id="caption" placeholder="Add a caption…" maxlength="750">${esc(cap)}</textarea></label>
 ${fileButtons(q)}<div id="problem" role="status" hidden></div>
 <div class="actionsRow">${btn('discardImage','Cancel','btn')}<button class="btn primary">${ic('send')} Send photo</button></div></form>`);
 el('dialog').classList.add('photoSheet')
}

function enlarge(q,index){
 const m=q.log[index];if(!m?.picture||index<cut(q))return;
 modal('Photo',`<div class="stack fullImage">${imgTag(m.picture)}<div><b>${people[m.from]}</b>${m.text?'<p>'+esc(m.text)+'</p>':''}</div></div>`);
 el('dialog').classList.add('imageSheet')
}

const peer=q=>customer()?q.owner:jobOf(q).client;
const draftsKey=q=>user+'_'+q.id;
const offerText=q=>money(q.price)+' for '+jobOf(q).car;
Object.assign(paths,{saveStar:'m12 2.75 2.96 6.01 6.63.96-4.8 4.67 1.14 6.61L12 17.88 6.07 21l1.14-6.61-4.8-4.67 6.63-.96L12 2.75Z'});
const favourites=new Set(),listsByUser=new Map();
let listNumber=0,inboxY=0,chipX=0,clockMinutes=0;
const favourite=q=>favourites.has(draftsKey(q));
const customLists=()=>listsByUser.get(user)||[];
const currentList=()=>customLists().find(l=>l.key===folder);

function latest(q){
 const stamp=q.sent,dt=stamp.slice(0,10),t=stamp.slice(11,16);
 const date=new Date(dt+'T12:00:00Z'),ago=Math.round((Date.parse(today)-Date.parse(dt))/86400000);
 const fmt=opts=>date.toLocaleDateString('en-GB',{...opts,timeZone:'UTC'});
 const label=ago===0?t:ago===1?'Yesterday':ago>1&&ago<7?fmt({weekday:'long'}):fmt({day:'numeric',month:'short',...(today.slice(0,4)===dt.slice(0,4)?{}:{year:'2-digit'})});
 return `<time datetime="${stamp}" title="${fmt({day:'numeric',month:'long',year:'numeric'})} at ${t}">${label}</time>`
}
function searchResults(){
 const s=query.trim().toLowerCase();
 return inbox().filter(q=>{
  if(jobFilter&&jobFilter!==q.job)return false;
  const j=jobOf(q);
  return !s||[people[peer(q)],j.car,j.from,j.to,q.price,money(q.price),hasOldQuote(q)?'':q.msg,...historyFor(q).map(m=>m.text)].join(' ').toLowerCase().includes(s)
 })
}
function visibleMail(base){
 const custom=currentList();
 return base.filter(q=>folder==='all'||(folder==='unread'?q.unread===user:folder==='star'?favourite(q):folder==='regular'?!jobOf(q).scrap:folder==='scrap'?jobOf(q).scrap:custom?.ids.includes(q.id)))
}
function chips(base){
 const count=base.filter(q=>q.unread===user).length;
 const items=[['all','All'],['unread','Unread'+(count?' '+count:'')],['star','Favourites'],['regular','Transport'],['scrap','Scrap'],...customLists().map(l=>[l.key,l.name])];
 return `<div class="filterRail" role="group" aria-label="Filter messages"><div class="folders${count?' withCount':''}" id="chips">${items.map(([id,t])=>`<button type="button" data-a="folder:${id}" aria-pressed="${folder===id}" class="${folder===id?'chosen':''}">${esc(t)}</button>`).join('')}</div>${icon('newList','plus','Create a private list','newList')}</div>`
}
function threadRow(q,sel){
 const j=jobOf(q),other=peer(q),m=historyFor(q).at(-1),isNew=q.unread===user;
 const preview=m?(m.from===user?'You · ':'')+(m.voice?'Voice note':m.picture?m.text||'Photo':m.text):(q.voice?'Voice note':q.msg||'New quote');
 const detail=paused(q)?iBlocked(q)?'Blocked':'Messaging unavailable':esc(preview);
 const media=paused(q)?'ban':m?.picture?'picture':(m?m.voice:q.voice)?'mic':'';
 const tag=j.scrap?'<small class="netValue">'+scrapPrice(q)+'</small>':connection(q)?'<span class="connected">'+ic('chat')+' Chat</span>':'<small>'+(q.revised?'Updated':'Quote')+'</small>';
 return btn('open:'+q.id,`<span class="unreadDot">${isNew?'<span class="visuallyHidden">Unread </span>':''}</span>${conversationFace(q)}<span class="rowbody"><strong>${people[other]}${favourite(q)?'<i class="savedMark" title="Favourite">'+ic('saveStar')+'</i>':''}</strong><span class="veh">${esc(j.car)} · ${route(j)}</span><span class="excerpt">${ic(media)}${detail}</span></span><span class="rowprice">${latest(q)}<b>${money(q.price)}</b>${tag}</span>`,'threadrow'+(sel?' current':'')+(isNew?' new':''))
}
function starConversation(q){
 const k=draftsKey(q),on=favourites.has(k);
 if(on)favourites.delete(k);else favourites.add(k);
 thread=true;focusId=q.id;render(true);
 toast(on?'Removed from Favourites.':'Added to Favourites.')
}
function listEditor(list){
 const all=inbox();
 if(!all.length)return modal('Private lists','<div class="stack"><p>You can create a list when you have conversations in Messages.</p>'+btn('close','Close','btn')+'</div>');
 const rows=all.map(q=>`<label class="chooseChat">${conversationFace(q,'smallpf')}<span><b>${people[peer(q)]}</b><small>${esc(jobOf(q).car)} · ${money(q.price)}</small></span><input name="included" type="checkbox" aria-label="${people[peer(q)]} · ${esc(jobOf(q).car)}" value="${q.id}" ${list?.ids.includes(q.id)?'checked':''}></label>`).join('');
 modal(list?'Edit list':'New list',`<form class="stack listBuilder" id="listForm" data-edit="${list?.key||''}">
 <label>List name<input name="label" value="${esc(list?.name||'')}" maxlength="24" required autocomplete="off" placeholder="e.g. Shortlist"></label>
 <p>Only you can see this list. Each conversation stays private.</p>
 <div class="listCheck">${rows}</div>
 <small role="alert" hidden id="listWarning"></small>
 <div class="actionsRow">${btn('close','Cancel','btn')}<button class="btn primary">${list?'Save changes':'Create list'}</button></div>
 ${list?btn('forgetList','Remove list','removeList','bin'):''}</form>`)
}
function saveList(form){
 const data=new FormData(form),name=data.get('label').trim(),ids=data.getAll('included');
 const warn=t=>{el('listWarning').textContent=t;el('listWarning').hidden=false};
 if(!name)return warn('Enter a name for your list.');
 const edit=customLists().find(l=>l.key===form.dataset.edit);
 if(['All','Unread','Favourites','Transport','Scrap',...customLists().filter(l=>l!==edit).map(l=>l.name)].some(t=>t.toLowerCase()===name.toLowerCase()))return warn('Choose a different list name.');
 if(!ids.length)return warn('Choose at least one conversation.');
 const list=edit||{key:'list'+(++listNumber)};
 Object.assign(list,{name,ids});if(!edit)listsByUser.set(user,customLists().concat(list));
 folder=list.key;query='';jobFilter=0;thread=false;focusId=0;render()
}
function keepChipInView(){
 const rail=el('chips'),selected=rail?.querySelector('.chosen');
 if(!rail||!selected||!rail.clientWidth)return;
 const r=rail.getBoundingClientRect(),s=selected.getBoundingClientRect();
 if(folder==='all'||s.left<r.left)rail.scrollLeft+=s.left-r.left;
 else if(s.right>r.right)rail.scrollLeft+=s.right-r.right+1
}
function swipeItem(q,sel){
 return '<div class="swipeSlot">'+threadRow(q,sel).replace('class="threadrow','aria-keyshortcuts="ArrowLeft Delete" class="threadrow')+
   '<button type="button" data-a="deleteChat:'+q.id+'" class="swipeDelete" disabled aria-hidden="true">'+ic('bin')+'Delete</button></div>'
}
function exposeAction(row,open){
 if(!row)return;
 if(open)hideOtherActions(row);
 row.classList.remove('moving');
 row.classList.toggle('shown',open);
 row.style.removeProperty('--slide');row.style.removeProperty('--shift');
 const del=row.querySelector('.swipeDelete');
 del.disabled=!open;
 del.setAttribute('aria-hidden',String(!open));
}
function hideOtherActions(except=null){
 for(const node of document.querySelectorAll('.swipeSlot.shown')){
  if(node!==except)exposeAction(node,false)
 }
}
function bindSwipes(panel){
 const rows=panel.querySelector('.mailrows');
 let grab=null,ignore=null;
 rows.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  ignore=null;
  const face=e.target.closest('.threadrow');
  if(!face)return;
  const row=face.closest('.swipeSlot'),width=row.querySelector('.swipeDelete').offsetWidth;
  const shift=parseFloat(getComputedStyle(row).getPropertyValue('--indent'));
  grab={face,row,width,shift,id:e.pointerId,x:e.clientX,y:e.clientY,start:e.timeStamp,was:row.classList.contains('shown'),moving:false};
 });
 rows.addEventListener('pointermove',e=>{
  const g=grab;
  if(!g||g.id!==e.pointerId)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.moving){
   if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
   if(Math.abs(dx)<Math.abs(dy)*1.15){grab=null;return}
   g.moving=true;g.row.classList.add('moving');
   g.face.setPointerCapture(e.pointerId)
  }
  const px=Math.min(g.width,Math.max(0,(g.was?g.width:0)-dx));
  g.row.style.setProperty('--slide',px+'px');
  g.row.style.setProperty('--shift',g.shift*px/g.width+'px');
 });
 const finish=e=>{
  const g=grab;
  if(!g||g.id!==e.pointerId)return;
  grab=null;
  if(!g.moving)return;
  const dist=g.x-e.clientX;
  const flip=e.type==='pointerup'&&(g.was?-dist:dist)>(e.timeStamp-g.start<235?21:g.width*.4);
  exposeAction(g.row,flip?!g.was:g.was);
  ignore=g.row;
 };
 for(const name of ['pointerup','pointercancel','lostpointercapture'])rows.addEventListener(name,finish);
 rows.addEventListener('click',e=>{
  const row=e.target.closest('.swipeSlot');if(!row)return;
  if(ignore===row&&e.detail!==0){ignore=null;e.preventDefault();e.stopPropagation();return}
  if(e.target.closest('.swipeDelete')){
   row.querySelector('.threadrow').focus({preventScroll:true});
   exposeAction(row,false);
   return
  }
  if(row.classList.contains('shown')){
   e.preventDefault();e.stopPropagation();exposeAction(row,false)
  }
 },true);
 rows.addEventListener('keydown',e=>{
  const row=e.target.closest('.swipeSlot');if(!row)return;
  if(e.key==='ArrowLeft'||e.key==='Delete'){
   e.preventDefault();e.stopPropagation();exposeAction(row,true);row.querySelector('.swipeDelete').focus({preventScroll:true});
  }else if((e.key==='ArrowRight'||e.key==='Escape')&&row.classList.contains('shown')){
   e.preventDefault();e.stopPropagation();row.querySelector('.threadrow').focus({preventScroll:true});exposeAction(row,false)
  }
 });
 panel.addEventListener('scroll',()=>{if(!grab)hideOtherActions()},{passive:true})
}
for(const name of ['pointerdown','focusin'])document.addEventListener(name,e=>{
 if(mode==='inbox')hideOtherActions(e.target.closest('.swipeSlot'))
},true);

function mailList(){
 const panel=el('mailScroll')
 return el('site').clientWidth>760?panel?.querySelector('.mailrows')||panel:panel
}
function setupPanel(keep){
 const panel=el('mailScroll'),rail=el('chips');
 if(!panel)return;
 if(!keep){inboxY=0;chipX=0}
 mailList().scrollTop=inboxY;rail.scrollLeft=chipX;bindSwipes(panel);
 keepChipInView();
 rail.addEventListener('wheel',e=>{
   if(rail.scrollWidth<=rail.clientWidth||e.deltaX||!e.deltaY||e.ctrlKey)return;
   if((rail.scrollLeft<=0&&e.deltaY<0)||(rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1&&e.deltaY>0))return;
   rail.scrollLeft+=e.deltaY;e.preventDefault()
 },{passive:false})
}
function voiceClip(v){return `<audio controls preload="none" src="${esc(v)}" style="width:100%;max-width:245px;height:44px"></audio>`}
function chatPane(q){
const j=jobOf(q),dest=peer(q),key=draftsKey(q),connected=connection(q),entry=messageTimeline();

const mine=!customer();
const shortcut=(desktop?.enabled()||cd?.enabled())&&!paused(q)?icon('starChat:'+q.id,'saveStar',favourite(q)?'Remove from favourites':'Add to favourites','tdStar'+(favourite(q)?' saved':'')):''
return `<div class="talkhead">${icon('back','','Back to messages','mobile backbtn').replace('</button>',ic('right')+'</button>')}${chatIdentity(dest,q)}${paused(q)?pill(iBlocked(q)?'Blocked':'Unavailable','','ban'):connection(q)?pill('Connected','green','ok'):pill(j.scrap?'Scrap offer':'Quote','peach',j.scrap?'recycle':'doc')}${shortcut}${menuToggle(q)}</div>
<div class="talkjob">${thumb(j,true)}<div class="grow"><b>${esc(j.car)}</b><span>${route(j)}</span>${cd?.enabled()?cd.windowLabel(j):spanLabel(j)}${j.scrap&&!cd?.enabled()?v5Tag(j):''}</div><span class="money">${money(q.price)}${cd?.enabled()?'<small>'+(j.scrap?'Scrap offer':'Transport quote')+'</small>':''}</span></div>
<div id="log" class="chatlog"><div class="priv">${ic('lock')} Private conversation</div>
${hasOldQuote(q)?'':entry(q.revisionIndex,q.owner,`<div class="introquote ${mine?'own':''}"><div class="quoteheader"><span>${ic(j.scrap?'recycle':'doc')} ${j.scrap?(mine?'Your purchase offer':cd?.enabled()?'Offer to buy':'Purchase offer'):mine?'Your quote':'Transport quote'}${q.revised?' · Updated':''}</span><b>${money(q.price)}</b></div>${q.msg?`<p>${esc(q.msg)}</p>`:''}${revisions(q)}${mine&&!connected&&!paused(q)&&isLive(j)?editControl(q):''}</div>`+(q.voice?voiceRow(q.owner,q.voice):''),q.voice)}
${(connected&&!hasOldQuote(q)?`<div class="connectednote">${ic('ok')} ${customer()?(j.scrap?'You replied to this offer':'You replied to this quote'):'Customer replied · Moved to Messages'}</div>`:'')}
${historyFor(q).map((m,i)=>entry(m.createdAt,m.from,bubble(m,i+cut(q),q.customerPhoto),m.voice)).join('')}
</div>
${paused(q)?blockedBar(q):`<div class="replybox">${j.withdrawn?'<div class="explain">This '+(j.scrap?'listing':'request')+' was deleted. You can still message each other.</div>':cd?.enabled()?'':j.scrap?scrapChat(q,j):!connected?`<div class="explain">Reply to arrange collection and delivery. Your job stays live through <b>${day(j.end)}</b>.</div>`:''}
${voice?`<div class=audiosend>${recorderUI()}${btn('cancelvoice','Discard','text')}${btn('sendvoice:'+q.id,'Send','btn primary','send')}</div>`:
`<form id="reply" data-id="${q.id}" class="replyform">${icon('picture:'+q.id,'picture','Add a photo','voiceicon photoButton')}${icon('voice','mic','Voice note','voiceicon')}<input id="compose" name="msg" value="${esc(typed[key]||'')}" placeholder="${connected||cd?.enabled()?'Write a message…':j.scrap?'Reply to this offer…':'Reply to this quote…'}" autocomplete="off" required maxlength="750" aria-label="Write a reply"><button class="btn primary" aria-label="Send reply"><span class="desktop">${connected||cd?.enabled()?'Send':'Reply'}</span>${ic('send')}</button></form>`}</div>`}`
}
function messages(){
 const base=searchResults(),list=visibleMail(base);
 const q=(thread?inbox().find(a=>a.id===focusId):null)||list.find(a=>a.id===focusId)||list[0];
 if(q)focusId=q.id;else thread=false;
 if(q?.unread===user&&folder!=='unread'&&(thread||el('site').clientWidth>760)){
  markRead(q);q.unread=null;nav()
 }
 const c=customer(),jlist=jobs.filter(j=>inbox().some(x=>x.job===j.id));
 const premium=cd?.enabled()
 const title=premium?cd.inboxHead():`<div class="mailtitle"><h1>Messages</h1>${c?`<select id="jobSelect" aria-label="Filter by request"><option value="0">All requests</option>${jlist.map(j=>`<option value="${j.id}" ${jobFilter===j.id?'selected':''}>${esc(j.car)}${j.scrap?' · Scrap':''}</option>`).join('')}</select>`:btn('quotes','Quotes','btn slim','doc')}</div>`;
 const noMail=!!jobFilter||query?empty('No matching messages','Try a different search or filter.','showall','Show all'):folder==='unread'?empty('All caught up','You have no unread messages.','showall','Show all'):folder==='star'?empty('No favourites yet','Open a conversation and choose Add to favourites from the three-dot menu.','showall','Show all'):folder!=='all'?empty('No conversations here','Try another filter.','showall','Show all'):c?empty('Waiting for quotes','New quotes will appear here, ready for you to reply.','mine','Requests'):empty('No customer replies yet','Your sent quotes stay in Quotes until the customer replies.','quotes','View Quotes');
 const active=currentList();
 return `<div class="inboxView ${thread?'reading':''}"><div class="mailgrid ${q?'':'emptygrid'}"><div id="mailScroll" class="mailpanel" role="region" aria-label="Message list">${title}
 <div class="findbox"><label class="searchline">${ic('search')}<input type="search" aria-label="Search messages" id="query" placeholder="Search messages" value="${esc(query)}" autocomplete="off"></label>${premium?cd.filters(jlist,jobFilter,folder,customLists()):chips(base)}
 ${active?'<div class="spread listSummary"><strong>'+esc(active.name)+'</strong>'+btn('editList','Edit list','text','pencil')+'</div>':''}</div>
 <div class="mailrows">${list.map(a=>swipeItem(a,a.id===q.id)).join('')||noMail}</div>
 ${blockedList()}${list.length?`<div class="mailfoot">${ic('lock')} ${c?'Only the transporter you reply to sees your message.':'Only you and the customer can see your messages.'}</div>`:''}</div>
 ${q?`<section class="talkpane">${chatPane(q)}</section>`:neutralPane()}</div></div>`
}
const editControl=q=>z.restricted[user]?btn(jobOf(q).scrap?'z:limit:scrap':'z:limit',jobOf(q).scrap?'Offers restricted':'Quoting restricted','btn slim','lock'):btn('editQuote:'+q.id,jobOf(q).scrap?'Edit offer':'Edit quote','btn slim editQuote','edit');
const revisions=q=>q.revised?`<small class="revision">${q.previous!==q.price?(jobOf(q).scrap?'Previous offer · ':'Previous quote · ')+money(q.previous):jobOf(q).scrap?'Offer details updated':'Quote details updated'}</small>`:'';
function bid(j,q=null){
if(j.barred)return;
if(!j||customer()||!isLive(j)||(!q&&byJob(j))||(q&&byJob(j)!==q))return;
if(j.scrap)return scrapBid(j,q);
const editing=!!q;
const wide=desktop?.enabled();
modal(editing?'Edit quote':'Send quote',`<form class="stack" id="bid" data-id="${j.id}" data-edit="${q?.id||''}"><div class="bidtitle">${thumb(j)}<div><h3>${esc(j.car)}</h3><p>${route(j)}</p>${spanLabel(j)}</div></div>
<p class="small">${transportMeta31(j,true)}${j.notes?'<br>'+esc(j.notes):''}</p>
<label>Your total price<div class="priceinput"><span>£</span><input class="large" name="amount" type="number" inputmode="decimal" min="1" max="99999" step=".01" required value="${q?.price??''}"></div></label>
${wide?`<label>Message with your quote (optional)<textarea name="msg" maxlength="500" placeholder="Introduce yourself and suggest a collection date.">${esc(q?.msg??'')}</textarea></label>`:bidMessage('Message with your quote (optional)')}
${wide?`<div>${recorderUI(q)}</div>`:''}
${editing?note('Current quote · '+money(q.price),'The customer will see your updated quote in the same conversation.','chat'):wide?note('Your quote goes to the customer’s Messages','It stays in your Quotes until they reply.','chat'):''}
<button class="btn primary lg">${editing?'Update quote':'Send quote'} ${ic(editing?'ok':'send')}</button>${editing?btn('close','Cancel','text'):''}</form>`)
 if(!wide)mountBidNote(q)
}

function jump(k,which=0,open=false,openingAlert=false){
if(!openingAlert&&activeAlert){
 activeAlert=null
 if(location.pathname==='/transporter')history.replaceState(null,'','/transporter')
}
if(k!=='mine')publishedRequest=''
if(k==='quotes')quoteKind='all'
if(cd?.enabled())cd.navigate(k);
mode=k;focusId=which;thread=open;filterOpen=false;query='';folder='all';jobFilter=0;voice=false;render()
}

let chatVoice
function render(keep=false,preserveDialog=false){ queueMicrotask(afterRender);
closeMobileMenu()
chatVoice?.dispose();chatVoice=null
if(z.area!=='app')return paint26(keep);
el('aside26').innerHTML='';

if(keep&&mailList()?.clientHeight){inboxY=mailList().scrollTop;chipX=el('chips').scrollLeft}
const y=keep?el('scroll').scrollTop:0;if(!preserveDialog)closeModal();el('toast').hidden=true;topBar();
if(guest?.active){
 guest.render(mode)
 el('scroll').scrollTop=y
 return
}
nav();
el('main').className=mode==='inbox'?'mailmain':'';
el('main').innerHTML=(cd?.enabled()?cd.body():null)??(combined56()?post(true):({home,post,mine:myJobs,account,inbox:messages,jobs:listings,quotes:quotePage,profile,join:registration,login62:registration,verify:checkEmail,verified,scrap:customer()?scrapForm:scrapFeed})[mode]());
if(z.restricted[user]&&['account','post','jobs','quotes','scrap','mine','home'].includes(mode))el('main').insertAdjacentHTML('afterbegin',`<div class="block26 prose26"><b>${customer()?'Posting':'Quoting'} restricted</b><p>You can still use existing conversations.</p><div>${text26('contact','Ask support for a review')}</div></div>`);
el('scroll').scrollTop=y;if(mode==='inbox')setupPanel(keep);let l=el('log');if(l){l.scrollTop=l.scrollHeight;for(let img of l.querySelectorAll('img')){img.addEventListener('load',()=>{if(l.isConnected)l.scrollTop=l.scrollHeight},{once:true})}}
if(mode==='inbox'&&el('log'))chatVoice=window.mountChatVoice?.(el('log'),el('reply'),{send:sendChatVoice,ready:()=>!busy,toast,stopAudio})
if(mode==='quotes'&&el('main').querySelector('.quotefine audio'))chatVoice=window.mountChatVoice?.(el('scroll'),null,{toast,stopAudio})
if(el('post'))updateWindow();
}
function updateWindow(){
const f=el('post'),v=formdata(f);
if(cd?.enabled())cd.summary(f,v);else if(!f.dataset.scrap)update31(f);
el('windowval').textContent=windowText(v);
if(f.dataset.combined)el('until').innerHTML='Your request stays live through <b>'+esc(day(v.end))+'</b>.';
else el('until').textContent=(f.dataset.scrap?'Your listing':'Your request')+' stays live through '+day(v.end)+'.';
}
function openWindow(f=formdata(el('post'))){
calStart=f.date||'';calEnd=f.end||'';month=(calStart||today).slice(0,7)+'-01';
modal('Collection date window','<div id="calroot"></div>');el('dialog').classList.add('calendarDialog');paintCal()
}
const fmt=(s,opts)=>new Date(s+'T12:00:00Z').toLocaleDateString('en-GB',{...opts,timeZone:'UTC'});
function paintCal(){
const first=new Date(month+'T12:00:00Z'),start=(first.getUTCDay()+6)%7,days=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
let daysHtml='';
for(let i=0;i<start;i++)daysHtml+='<span></span>';
for(let i=1;i<=days;i++){
const d=month.slice(0,8)+String(i).padStart(2,'0'),a=d===calStart,b=d===calEnd,mid=calStart&&calEnd&&d>calStart&&d<calEnd;
daysHtml+=`<div class="datecell ${mid?'middle':''} ${a&&calEnd&&!b?'leftcap':''} ${b&&!a?'rightcap':''}"><button type="button" aria-label="${fmt(d,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}" data-a="date:${d}" ${d<today?'disabled':''} aria-pressed="${!!(mid||a||b)}" class="${a||b?'chosenDate':''} ${d===today?'today':''}">${i}</button></div>`;
}
const period=calEnd?windowText({date:calStart,end:calEnd}):calStart?day(calStart)+' – Choose end date':'Choose your first date';
el('calroot').innerHTML=`<div class="calwrap"><div class="rangeview" aria-live="polite">${ic('cal')}<strong>${period}</strong></div>
<div class="monthhead"><button type="button" aria-label="Previous month" data-a="month:-1" ${month.slice(0,7)<=today.slice(0,7)?'disabled':''}>${ic('right')}</button><b>${fmt(month,{month:'long',year:'numeric'})}</b>${icon('month:1','right','Next month')}</div>
<div class="monthgrid">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>'<small>'+d+'</small>').join('')}${daysHtml}</div>
<p class="calendarhelp">${calStart&&!calEnd?'Select the final date. Choose the same date again for one day.':'Select the first and last collection dates. To change the window, start again with a new date.'}</p>
<div class="calActions">${btn('clearDays','Clear','text')}<button type="button" class="btn primary" data-a="applyDays" ${!calEnd?'disabled':''}>Apply dates ${ic('ok')}</button></div></div>`
}
function stepMonth(n){
let t=new Date(month+'T12:00:00Z');t.setUTCMonth(t.getUTCMonth()+n);month=t.toISOString().slice(0,10);paintCal();el('calroot').querySelector('[data-a="month:'+n+'"]')?.focus({preventScroll:true})
}
function selectDay(d){
if(d<today)return;
if(!calStart||calEnd){calStart=d;calEnd=''}else{calEnd=d;if(calEnd<calStart)[calStart,calEnd]=[calEnd,calStart]}
paintCal();el('calroot').querySelector('[data-a="date:'+d+'"]')?.focus({preventScroll:true})
}
function applyDays(){
if(!calStart||!calEnd||calEnd<calStart||calStart<today)return;
if(guest?.active&&mode==='guest')return guest.dates(calStart,calEnd)
const f=el('post');f.elements.date.value=calStart;f.elements.end.value=calEnd;updateWindow();remember();closeModal()
}

function handle(a,b){
if(guestControls(a))return
if(b?.matches('#heading .alertBell,#heading .start[data-a=account]')&&z.area==='app'&&me&&el('site').clientWidth<=760)return toggleMobileMenu(b)
if(el('mobileHeaderMenu')){
 const fromMenu=b?.closest('#mobileHeaderMenu')
 closeMobileMenu(!!fromMenu||a==='closeHeader')
 if(a==='closeHeader')return
 if(fromMenu){
  remember()
  if(a.startsWith('open:')){folder='all';jobFilter=0;query=''}
 }
}
if(a.startsWith('enquire:')&&web26()&&z.page==='advertise')return advertising?.enquire(a.split(':')[1])
if(a.startsWith('editPlacement:')&&admin26())return advertising?.edit(a.split(':')[1])
if(securityAction(a))return
if(a==='joinTexts'){
 signup.serviceTexts=signup.serviceTexts===false
 b.setAttribute('aria-pressed',String(!signup.serviceTexts))
 b.textContent=signup.serviceTexts?'Turn off now':'Texts off · Turn on'
 return
}
if(a==='getMarketing')return act(()=>changeAlert('offers',b))
if(a.startsWith('changeAlert:'))return act(()=>changeAlert(a.split(':')[1],b))
if(a==='toggleQuoteTexts')return act(()=>toggleQuoteTexts(b))
if(a.startsWith('cd:'))return cd?.click(a.slice(3));
if(cd?.enabled())cd.beforeAction(a)
if(a.startsWith('td:'))return desktop?.click(a.slice(3));
if(a==='account')desktop?.reset();
if(a==='quotes')desktop?.clearTab();
if(a==='quoteMenu')return toggleQuoteMenu(el('quoteMenu').hidden)
if(a.startsWith('quoteKind:')){
 const choice=a.slice(10)
 if(!Object.hasOwn(quoteKinds,choice)||mode!=='quotes'||customer())return
 if(choice===quoteKind)return toggleQuoteMenu(false,true)
 quoteKind=choice
 focusId=0
 render()
 el('quoteSelect')?.focus({preventScroll:true})
 return
}
if(a.startsWith('a62:')||['fill62','sign62','join62','toggle62','forgot62'].includes(a))return action62(a,b);
if(a==='expand56'||a==='fold56')return expand56(a==='expand56');
if(el('post')?.dataset.combined&&['filterjob','open','profile','newjob'].includes(a.split(':')[0]))remember();
if(a==='menu35')return menu35();
if(a.startsWith('m29:'))return choose29(a);
if(a.startsWith('z:'))return cmd26(a);
if(z.restricted[user]&&['bid','editQuote'].includes(a.split(':')[0]))return cmd26('z:limit');

const [k,id]=a.split(':'),j=jobs.find(x=>x.id===id),q=quotes.find(x=>x.id===id);
if(liveClick(k,id,q,j,b))return;if(k==='askWithdraw')return askWithdraw(q);

if(k==='askDelete')return askDelete(j);

if(k==='join')return beginSignup(id|| (customer()?'customer':'driver'));
if(k==='exitSignup')return exitSignup();
if(k==='fixEmail')return jump('join');

if(k==='profile')return viewProfile(q);
if(k==='chatReturn')return chatReturn();
if(k==='readReviews')return el('reviewSection')?.scrollIntoView({block:'start'});
if(k==='scrap'){
 remember();if(mode!=='scrap'){filter=orig();usingGPS=false}
 return jump(k)
}

if(k==='files')return el('fromFiles')?.click();
if(k==='camera')return el('fromCamera')?.click();
if(k==='discardImage'){staged=null;return closeModal()}
if(k==='blockList')return showBlocked();

if(k==='restoreThread')return restoreThread();
if(['more',...menuKeys,'changeBlock','removeThread','picture','viewImage'].includes(k))return messageAction(k,q,b);
if(k==='window'){if(el('post')?.dataset.combined)expand56(true,'calendar');return openWindow()}
if(k==='month')return stepMonth(Number(id))
if(k==='date')return selectDay(id)
if(k==='clearDays'){calStart='';calEnd='';return paintCal()}
if(k==='applyDays')return applyDays()
if(k==='viewQuote'){
 if(!['jobs','scrap'].includes(mode)||customer()||!pending().includes(q))return
 desktop?.clearTab()
 jump('quotes',q.id)
 const card=el('main').querySelector('.quoteItem.landing')
 if(card){
  card.tabIndex=-1
  card.focus({preventScroll:true})
  const rect=card.getBoundingClientRect(),view=el('scroll').getBoundingClientRect()
  if(rect.top<view.top||rect.bottom>view.bottom)card.scrollIntoView({block:'center'})
 }
 return
}
if(k==='editQuote'&&q)return bid(jobOf(q),q)
if(k==='profilepane')return pane(id)
if(k==='locate')return locate(false)

if(k==='removeOrigin'){usingGPS=false;filter.near='';filter.within=el('nearby').elements.within.value;return render(true)}
if(k==='alerts'){
const newNotes=inbox().filter(q=>q.unread===user);
return modal('Notifications','<div class="stack">'+(newNotes.length?newNotes.map(q=>btn('open:'+q.id,face(peer(q),'smallpf')+'<div class="grow"><b>'+people[peer(q)]+'</b><br><small>'+esc(jobOf(q).car)+' · '+(connection(q)?'New message':jobOf(q).scrap?'Scrap offer':q.revised?'Updated quote':'New quote')+'</small></div><b>'+money(q.price)+'</b>','listbtn')).join(''):note('You’re up to date','Your new messages will appear here.','bell'))+'</div>')
}

if(k==='close')return closeModal();

if(k==='vehiclePhoto'&&(desktop?.enabled()||cd?.enabled())&&j?.image)return modal(esc(j.car),`<div class="tdLargePhoto">${imgTag(j.image)}</div>`)
if(k==='bid')return bid(j);
if(k==='open'){
if(!inbox().includes(q))return
const fromJobs=mode==='jobs'||mode==='scrap'
if(mode!=='inbox'){mode='inbox';folder='all';jobFilter=0;query=''}
if(customer())driver=q.owner;
if(q.unread===user){q.unread=null;markRead(q)}
thread=true;focusId=q.id;voice=false;return render(!fromJobs)
}
if(k==='back'){thread=false;voice=false;return render(true)}
if(k==='folder'){
 const keepX=el('chips').scrollLeft;
 folder=id;thread=false;voice=false;focusId=0;render();el('chips').scrollLeft=keepX;keepChipInView();el('chips').querySelector('.chosen').focus({preventScroll:true});return
}
if(k==='newList')return listEditor();
if(k==='editList')return listEditor(currentList());
if(k==='forgetList'&&currentList())return modal('Remove list?', '<div class="stack"><p>Your conversations will stay in Messages.</p><div class="actionsRow">'+btn('editList','Cancel','btn')+btn('removeList','Remove list','btn dangerFill')+'</div></div>');
if(k==='removeList'&&currentList()){
 listsByUser.set(user,customLists().filter(t=>t.key!==folder));jump('inbox');return toast('List removed.')
}
if(k==='showall')return jump('inbox')
if(k==='filterjob'){jobFilter=j.id;mode='inbox';thread=false;folder='all';focusId=0;query='';voice=false;return render()}
if(k==='voice'||k==='cancelvoice'){voice=k==='voice';render(true);if(voice)startRecord();return}

if(k==='toggleFilters'){if(el('nearby'))Object.assign(filter,formdata(el('nearby')));filter.near=filter.near.trim();filterOpen=!filterOpen;return render(true)}
if(k==='clear'){usingGPS=false;filter=orig();return render(true)}

if(k==='help')return go26('help');
if(['home','mine','jobs','quotes','account','inbox','post'].includes(k)){
remember(); if(k==='post'&&draft&&draft.date<today)draft=null;
if((k==='home'||k==='post')&&customer()&&el('site').clientWidth<=760)vehicleOpen56=false;
if(k==='post'&&customer()&&mode==='home'&&el('quick')?.offsetWidth){
 const route=formdata(el('quick'));
 for(const key of ['from','to'])if(route[key]?.trim())draft={...draft,[key]:route[key].trim()};
}
return jump(k)
}
}
document.addEventListener('click',e=>{
const b=e.target.closest('[data-a]');if(b){e.preventDefault();handle(b.dataset.a,b)}
else if(e.target===el('overlay'))closeModal()
else if(el('mobileHeaderMenu')&&!e.target.closest('#mobileHeaderMenu'))closeMobileMenu(true)
});
document.addEventListener('input',e=>{
const t=e.target;
choose31(t);
if(cd?.enabled()&&t.form?.id==='post')cd.summary(t.form,formdata(t.form))
if(t.form?.id==='post'&&!t.form.dataset.scrap&&['make','model'].includes(t.name))t.dataset.dirty='y';
if(t.name==='amount'&&el('sellerGets')){
 const a=t.valueAsNumber;
 el('sellerGets').textContent=t.validity.valid&&a>0?money(a):'—';return
}
if(t.id==='inputCode')return paintCode();
if(t.id==='origin'){syncOrigin(t);return}
if(t.id==='compose'){
let q=quotes.find(a=>a.id===focusId);if(q)typed[draftsKey(q)]=t.value
}
if(t.id==='query'){
query=t.value;let pos=t.selectionStart;thread=false;voice=false;render(true);el('query').focus({preventScroll:true});el('query').setSelectionRange(pos,pos)
}
});
document.addEventListener('change',e=>{
const t=e.target;
if(t.id==='grFile'&&guest?.active)return act(()=>guest.photo(t))
choose31(t);
if(cd?.enabled()&&t.form?.id==='post'){cd.summary(t.form,formdata(t.form));remember();return}
if(t.form?.id==='post'&&!t.form.dataset.scrap&&t.matches('.pick31 input, .mobileQuote select[name=run]')){

 update31(t.form);remember();return
}
if(t.form?.id==='find29'){
 remember29();
 if(t.name==='kind'){
  const label=t.value==='scrap'?'Find vehicles':'Find jobs';
  el('find29').querySelector('button span').textContent=label;
  const first=document.querySelector('.start29 button');first.innerHTML=ic('search')+label
 }
 return
}
if(t.id==='fromFiles'||t.id==='fromCamera')return loadPicture(t);

if(cd?.enabled()&&t.id==='jobSelect'&&t.value.startsWith('folder:')){
 const id=t.value.slice(7)
 if(id==='new'){t.value=String(jobFilter);return listEditor()}
 jobFilter=0;folder=id;focusId=0;query='';thread=false;voice=false;return render()
}
if(t.id==='jobSelect'){jobFilter=t.value==='0'?0:t.value;thread=false;voice=false;folder='all';query='';return render()}
if(t.id==='msort'){if(el('nearby'))Object.assign(filter,formdata(el('nearby')));filter.near=filter.near.trim();filter.sort=t.value;render(true)}
else if(t.form?.id==='filters'||t.form?.id==='nearby'||t.form?.id==='moreFilters'){
if(t.tagName!=='SELECT'&&!t.matches('.methodFilter31 input'))return;
if(el('nearby'))Object.assign(filter,formdata(el('nearby')));Object.assign(filter,formdata(t.form));filter.near=filter.near.trim();
if(t.form.id==='moreFilters')filterOpen=true;
render(true)
}

});
document.addEventListener('keydown',e=>{
if(el('mobileHeaderMenu')&&e.key==='Escape'){e.preventDefault();closeMobileMenu(true);return}
if(e.target.closest('.routeDialog,.supportConfirm26'))return
if(e.key==='Enter'&&!e.isComposing&&e.target.closest('#journey56 input')){
 e.preventDefault();if(e.target.name==='from')el('post').elements.to.focus();else el('post').querySelector('.dates56').focus();
 return
}
if(el('chatMenu')&&!el('chatMenu').hidden){
 if(e.key==='Escape'){e.preventDefault();acknowledgeMenu();return}
 if(['ArrowDown','ArrowUp'].includes(e.key)){
   const items=Array.from(el('chatMenu').querySelectorAll('button'));
   e.preventDefault();items[(items.indexOf(document.activeElement)+(e.key==='ArrowDown'?1:items.length-1))%items.length].focus();return;
 }
}
if(!el('overlay').hidden){
if(e.key==='Escape'){closeModal();return}
if(e.key==='Tab'){let f=[...el('dialog').querySelectorAll('button,select,input,textarea,summary')].filter(a=>a.offsetWidth),i=f.indexOf(document.activeElement);if(i===-1||i===0&&e.shiftKey||i===f.length-1&&!e.shiftKey){e.preventDefault();f[e.shiftKey?f.length-1:0].focus()}}
}else if(e.key==='Escape'&&z.area==='app'&&mode==='profile')chatReturn();else if(e.key==='Escape'&&z.area==='app'&&thread)handle('back')
});
document.addEventListener('submit',e=>{
e.preventDefault();const f=e.target,d=formdata(f),j=jobs.find(x=>x.id===f.dataset.id);
if(f.id==='guestRequest'&&guest?.active)return act(()=>guest.next())
if(f.id==='find29')return route29(f.dataset.task);
if(!['filters','nearby','moreFilters','listForm','quick'].includes(f.id))return act(()=>submitWithProgress(f,d));

if(['filters','nearby','moreFilters'].includes(f.id)){
if(el('nearby'))Object.assign(filter,formdata(el('nearby')));Object.assign(filter,d);filter.near=filter.near.trim();filterOpen=false;findNear();return render(true)
}

if(f.id==='quick'){draft={from:d.from.trim(),to:d.to.trim()};jump('post');return}
if(f.id==='listForm')return saveList(f);

});
const shape23=(body,weight=1.95)=>'<svg class="choiceGlyph" viewBox="0 0 26 26" style="--iw:26px" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="'+weight+'" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>';
const p23=(d)=>'<path d="'+d+'"/>';
const dot23=(cx,cy,r=1.27)=>'<circle fill="currentColor" stroke="none" cx="'+cx+'" cy="'+cy+'" r="'+r+'"/>';
const m23Bubble='M9.2 3.05H16.8Q23.85 3.05 23.85 10.1V13.15Q23.85 20.2 16.8 20.2H10.5L4.4 23.4 5.18 19.24C3.2 18.1 2.15 16.13 2.15 13.15V10.1Q2.15 3.05 9.2 3.05Z';
const q23Pound='M16.1 10.3C15.56 8.95 14.47 8.5 13.17 8.5 11.15 8.5 10.36 9.88 10.66 11.56L11.15 14.43C11.51 16.68 10.68 17.67 9.35 18.33H16.47M9.05 13.28H14.42';
const m2Icon=shape23(p23(m23Bubble)+[8.2,13,17.8].map(x=>dot23(x,11.65,1.33)).join(''));
const q3Icon=shape23(p23('M6.66 2H15.16Q16.23 2 17.02 2.81L21.46 7.28Q22.05 7.87 22.05 8.97V21.22Q22.05 23.85 19.39 23.85H6.66Q4 23.85 4 21.22V4.64Q4 2 6.66 2ZM15.58 2.13V6.25Q15.58 8.2 17.53 8.2H21.8')+'<g transform="translate(-.15 1.32)" stroke-width="1.83">'+p23(q23Pound)+'</g>');

const policy26={
terms:['Terms & Conditions','These terms cover the UK MoveAMotor marketplace for vehicle transport and scrap sales.',[
['Using MoveAMotor','MoveAMotor helps customers find independent transporters and buyers for vehicles. We provide listings, quotes, offers and messaging. We do not carry, buy, take custody of or insure your vehicle. Any transport or sale agreement is between you and the other party.','You agree to these terms when you create an account. Use accurate details, verify your mobile or email and protect your login. Only act for a business or another person if you have permission. Contact support if you suspect someone else is using your account.'],
['Free access and direct payments','Customers and transporters use MoveAMotor for free. There are no subscription fees, listing fees, charges to quote or message, commissions or platform fines. We never deduct money from a price or offer.','Agree the full price, lawful payment method and timing with each other. The customer pays the transporter for transport. For a scrap sale the buyer pays the seller the agreed purchase price and collects the vehicle without a separate collection charge. Keep a written record and obtain a receipt from the party you pay.','MoveAMotor does not take, hold, release, refund or guarantee money for these arrangements. We provide no escrow, payment protection or payout service. Do not follow requests for a MoveAMotor deposit, release fee or payment code.'],
['Requests, quotes and replies','Use a collection date window. A request stays visible through its final date unless the customer removes it or we restrict it. An approximate map is a guide. Confirm the exact addresses and access before you travel.','A transporter can send or edit a quote or purchase offer. Until the customer replies, the transporter can delete it from Quotes. This withdraws it from the customer’s Messages and leaves the listing open. The customer sees it in Messages. A reply opens a conversation with that transporter and moves that quote from their Quotes tab to Messages. It does not automatically accept a price, reserve the vehicle or close other quotes. You may reply to more than one person.','Your words and actions can form a binding agreement. Confirm the parties, vehicle, price, dates, method, cancellation terms and handover in writing. Changes to a quote cannot unilaterally change an existing agreement.'],
['Customer responsibilities','Only request transport or sale if you have the right to do so. Give accurate vehicle, location and access details. Disclose faults, non-running condition, missing keys, unsafe loading conditions and other restrictions. Do not list stolen vehicles.','Check the other party’s identity, insurance, authority and suitability for the job. Share precise addresses privately when needed. Remove personal belongings and agree who may release or receive the vehicle.'],
['Transporters and insurance','Transporters act independently. At registration you must confirm you hold and will maintain the licences, insurance and permissions needed for your work. Check cover for each vehicle, its value, the route and method, including driving, loading, storage and delivery as applicable. Use safe, suitable equipment and competent drivers.','Email verification and an insurance declaration do not mean MoveAMotor has checked a person’s identity, policy or licence. Provide accurate business information and evidence of cover when reasonably requested. Stop offering work you are no longer entitled or insured to perform.','Give the full price including applicable taxes and compulsory costs. If you trade with consumers, provide your business identity, contact details, terms, complaints process and any required cancellation information before agreement. You are responsible for your staff and subcontractors.'],
['Collection, delivery and loss','Carry out the agreed service with reasonable care and skill. Do not substitute a different transport method without agreement. Protect the vehicle and keys from taking control until safe handover to the authorised recipient. Document its condition with dated photos where appropriate.','Report incidents promptly to the other party and to insurers where required. Preserve relevant evidence. Transporters remain responsible for damage or loss they cause through negligence or breach of contract, even if insurance does not cover the full amount. A handover or payment alone does not waive a valid claim.'],
['Scrap sales and the V5C','State whether the V5C logbook is available. A V5C alone does not establish ownership. Check the seller’s right to sell, the vehicle’s identity and the paperwork required before agreeing. If the logbook is missing, follow DVLA instructions. Keep proof of the transfer and notify DVLA as required.','The offer is the price the buyer pays the seller. A buyer who collects or handles a vehicle for scrap must meet the applicable dealer, waste carrier, record-keeping and licensing requirements. Use an authorised treatment facility for scrapping and obtain a certificate of destruction where applicable. A description as a purchase does not remove these duties.','Follow the rules where the vehicle is collected and scrapped. In England and Wales, payment for a vehicle being scrapped must be by bank transfer or cheque. Scottish metal dealers must use a permitted non-cash method. Check the applicable local rules, including in Northern Ireland, before handover.'],
['Changes and cancellations','Tell the other party as soon as plans change. Delete an open request to stop further quotes. Unanswered quotes disappear and existing conversations remain available. Expiry, deleting a request, blocking a user or closing an account does not cancel a separate agreement.','MoveAMotor charges no cancellation fine or missed collection fee. Any cancellation or repayment issue between the parties depends on their lawful agreement and applicable consumer rights. Contact the other party directly.'],
['Messages, photos and reviews','Use the service lawfully. Do not impersonate anyone, send spam, harass, discriminate, mislead, solicit account codes or post unlawful or unsafe content. Reviews must reflect genuine experiences. Do not buy, invent or manipulate reviews.','Share only content you own or have permission to use, including photos, logos, messages, reviews and voice notes. You retain your rights and grant MoveAMotor a non-exclusive, royalty-free licence to store, format, copy and display your content as needed to run the relevant feature, protect users and handle reports. Separate marketing use needs separate permission.','Listings and profile content are visible to their intended audiences. Private messages are for the participants. Authorised support staff may review reported material and relevant context when necessary. Contact us to report infringement. See the Privacy Policy for retention and sharing.'],
['Reports and account restrictions','Use the conversation menu to report a message or block a user. You can also contact support about listings, reviews or account access. We may hide content or restrict access proportionately where needed to investigate suspected fraud, unlawful activity, unsafe conduct or breaches.','We will explain restrictions where appropriate and safe. Ask support for a review if you think a decision is wrong. You can request deletion under Account. Lawful record retention may still apply.'],
['Complaints and consumer rights','For transport, damage, payment or sale complaints, contact the other party first where safe and keep relevant evidence. Report suspected abuse to MoveAMotor. We can investigate platform conduct and help with communication. We cannot reverse a private transfer or decide a legal claim. Contact your payment provider promptly if you suspect fraud.','Your statutory rights still apply, including consumer rights to remedies, cancellation or refunds where applicable. Nothing here limits liability that cannot lawfully be limited, including fraud, fraudulent misrepresentation or death or personal injury caused by negligence. MoveAMotor remains responsible for its own acts and omissions.'],
['Changes, earlier arrangements and law','We will give appropriate notice of material changes and state when they take effect. These terms apply prospectively. Existing bookings, money already handled, unresolved claims and obligations under earlier terms must still be dealt with under the applicable terms and law.','The law of the part of the UK where you are based applies, subject to mandatory protections and any rights you have to bring proceedings in your local courts. Contact MoveAMotor Support with questions about these terms.']
]],
privacy:['Privacy Policy','How MoveAMotor uses information when you request quotes, sell a vehicle for scrap or contact another member.',[
['Who handles your information','MoveAMotor operates the UK marketplace described here. For questions, privacy requests or complaints, contact support@moveamotor.co.uk. This notice covers the website and app. Independent transporters and buyers are responsible for how they separately handle information to fulfil your agreement.'],
['Your account and listings','We use names, email addresses, login records, contact details, roles, photos and business profiles to run accounts and verify mobiles and email addresses. We record when transporters confirm the licence and insurance declaration and which wording they accepted.','Vehicle descriptions, photos, collection areas, destinations, date windows, V5C availability, quotes and purchase offers help us match users and display requests. Do not upload a full logbook or an identity document to a listing.'],
['Messages, location and visibility','Transporters can see live listings and route information. Customers can see the profile, business name, images, ratings and reviews of transporters. Individual quotes, replies, images and voice notes are shared with the relevant participants. When you reply to a quote or offer, that transporter can see your current photo in Messages. Support staff can see information you submit for help, including a reported message and associated details, when necessary.','If you choose Use my location, your device can provide a location for the nearby search. You can use a town or postcode instead and change device permissions. Route and map providers may receive location queries, map areas and technical data needed to display results. This service does not require continuous journey tracking.'],
['Prices and private payments','We display and store quoted prices and offers as part of your conversations. MoveAMotor does not collect card or bank credentials for checkout, settlement or payouts on this service. A direct payment is between you, the other party and any payment provider you choose. Never send passwords, card security codes or one-time login codes in a chat.'],
['Purposes and lawful bases','We use information needed to provide the account, matching, quote and messaging features you request under our contract with you. This includes service notices and alerts you choose. We use proportionate security logs, reports and support records for our legitimate interests in preventing misuse, answering complaints and protecting members, balanced against your rights.','We also process records to meet legal obligations. Where consent is the basis for an optional feature, you may withdraw it for future use. We do not use private messages or uploads for advertising under these terms.'],
['Mobile and email verification','For UK mobile checks and password recovery, PureSMS receives the number and a short-lived code. We limit requests and keep SMS usage counts. Only confirmed contact details can be used to reset a password. You can verify or correct your backup email in Account.'],
['Quote and scrap alerts','We send a service text for each new transport quote or scrap offer to your verified UK mobile. For accounts created before mobile verification, we may use the UK mobile saved on your account if your email is verified and the number is unique to your account. You can turn these texts off in Account. This does not verify your number for sign-in or password recovery. Your quotes and offers remain in Messages. PureSMS receives your mobile number and a short notice with a link to sign in. We leave prices, vehicle details and routes out of the text.'],
['Transporter messages','Service texts are on by default for new and existing transporters. They cover job alerts, new scrap vehicles and service updates. Some accounts can receive general service notices on a saved UK mobile before mobile verification. This does not verify the number for account access. PureSMS receives the number and the notice. The link opens listings after sign-in.','Offers and promotions are optional. Get offers & promotions switches on both email and text. We record your choices and when you make them. Manage each channel in Account under Messages & alerts. Turning service texts off does not stop verification or password reset codes you request.'],
['App notifications','If you allow notifications, we link a device token to your signed-in session. Expo and Apple or Google deliver alerts for new messages, quotes and scrap offers. Alerts include a conversation reference so you can open the right chat. They leave out message text, names and prices. You can turn them off in your phone settings. Signing out stops new alerts for that session.'],
['Providers and transfers','We use hosting, storage, authentication, email, SMS, mapping and security services to operate the marketplace. Access is limited to what is necessary. We may disclose information when required by law or necessary to protect legal rights. Where data is transferred outside the UK, applicable safeguards or an adequacy decision are required. Contact us for details of any safeguards.'],
['Retention and account deletion','We keep account data while needed to provide the account. A listing leaves search when it expires or is removed. Deleting a conversation removes it from your inbox, not necessarily the other participant’s copy. Reports, messages and security records may be retained as necessary to investigate abuse, resolve disputes, defend claims or comply with law.','Request deletion under Account or contact support if you cannot sign in. We remove or anonymise data we no longer need. Limited records from earlier bookings, verification checks or transactions may still be needed for legal, accounting and complaint obligations. Access is restricted.'],
['Website analytics','If you allow website analytics, we use a random browser identifier for up to 30 days to estimate unique browsers. We count page views by UK day and hour, device category, traffic source and views and clicks for sponsor and affiliate placements. We use this information to improve MoveAMotor and report aggregate advertising results.','Our analytics table keeps a digest of the random ID and a random page reference for 30 days. It does not store IP addresses, account IDs, contact details, full URLs, search terms or messages. A traffic source category lasts up to 30 minutes after activity in the tab. We count registrations from account records separately. Only summary figures are shown to administrators. You can withdraw permission in Cookie settings.'],
['Google Analytics','If you choose Google Analytics, Google uses cookies to help us understand website visits, sources, approximate locations, devices, registration and progress through quote and scrap requests. We use fixed page and event names. We do not include form values, addresses, account IDs, vehicle details or private messages in those events. Google receives online identifiers, browser information and your IP address when the browser connects.','We link Analytics to our Google Ads account to compare campaign results. With permission for Google Ads measurement too, we can include the Google ad click reference. Personalised advertising is disabled for this link. We configure Analytics cookies for up to 90 days. You can decline Google Analytics independently of our own analytics and Google Ads or change your choice in Cookie settings.'],
['Security and cookies','We use technical and organisational safeguards to limit unauthorised access. Protect your login and report suspicious access. Essential cookies and similar storage support sessions, security and preferences. You can change your optional website cookie choice under Cookie settings on this page.','If you allow Google Ads measurement, Google can use advertising cookies and similar storage to link an ad click to a completed customer or transporter registration, transport request or scrap listing. Google receives online identifiers, browser and device information, your IP address and the type of action. We do not include your contact details, messages or vehicle details in these events. We disable personalised advertising for this tag.','We remember your cookie choice in this browser for 180 days. Google click cookies can last up to 90 days. You can decline or withdraw permission here at any time without losing access to the service. Withdrawal stops future measurement in this browser.'],
['Your rights and complaints','Depending on the circumstances you can ask for access, correction, erasure, restriction or portability and object to certain uses. You can withdraw consent without affecting previous lawful use. We may need to verify your identity to protect your information.','Contact support@moveamotor.co.uk to exercise your rights or complain. You can also complain to the Information Commissioner’s Office at ico.org.uk. We will explain material changes to this notice and update the date when they apply.']
]]};
const faq26=[
['What does MoveAMotor cost?','It’s free to list a vehicle, browse jobs, send quotes, make scrap offers and chat. MoveAMotor charges no subscription, commission or cancellation fine. A transporter still charges their own agreed price for transport.'],
['Does replying book a transporter?','Replying starts a conversation. It doesn’t automatically accept the quote or close your request. You can talk to several transporters. Clearly agree the price, service and dates before anyone travels.'],
['How do I pay for transport?','Agree a lawful payment method and timing directly with the transporter. Keep a written record and ask them for a receipt. MoveAMotor has no checkout or payment protection. Never pay anyone claiming to release money on our behalf.'],
['Who pays for a scrap vehicle?','The buyer pays the seller the agreed offer and collects the vehicle without a separate collection charge. Check V5C status, ownership and the rules for your location. See section 7 of the terms for licensed activity, disposal and payment restrictions.'],
['How do I delete a quote or scrap offer?','Before the customer replies, open Quotes, choose Delete and confirm. This removes your price and attached message from the customer’s inbox. You can briefly undo the deletion or send another price if the listing is still open. Existing conversations stay in Messages.'],
['How can I change a quote or an offer?','Open Quotes and choose Edit quote or Edit offer. After a customer replies you’ll find the conversation in Messages. Agree changes with them before changing any deal.'],
['Can we still message after my request expires?','Yes. Existing chats stay open in Messages. Unanswered quotes and offers disappear when the collection window ends.'],
['What happens if plans change?','A customer can delete a listing from Requests. It also expires at the end of the last collection date. Existing chats remain. If you already agreed a job or sale, contact each other directly to change or cancel it. MoveAMotor has no cancellation fines.'],
['Which transport types can I choose?','Select one or more suitable transport types, or choose Any transport for a vehicle that runs and drives. Non-running vehicles must be carried. Open transport is available for all vehicle types. Enclosed transport is available for cars, motorcycles and classic or prestige vehicles.'],
['Does MoveAMotor check insurance?','Transporters confirm their own insurance and licences at sign-up. Email verification confirms access to an email address. Ask for evidence of cover for your vehicle and the agreed service before handing over the keys.'],
['How do I report a problem?','Use the three dots in a conversation to report a specific message or block the sender. For a listing, review or account problem, contact support. If a payment looks fraudulent, contact your payment provider promptly. We can investigate misuse but cannot reverse a direct payment.'],
['What if my vehicle is damaged?','Keep dated photos, condition notes and copies of your agreement. Tell the transporter promptly and contact the relevant insurer. For unsafe conduct or a suspicious profile, contact support so we can investigate.'],
['How do I delete my account?','Open Account and choose Delete account. If you cannot sign in, contact support. Deleting an account does not cancel an agreement or erase records we must keep. See the Privacy Policy for details.']
];

const z={area:'web',page:'start',q:'',filter:'All',phone:false,history:[],seen:false,restricted:{},hiddenReviews:new Set(),log:[],existing:new Set(),cases:[],tickets:[]};
Object.assign(paths,{graph26:'M3 3v18h18M8 16v-4m5 4V6m5 10V9',group:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8.5 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M16 3a4 4 0 0 1 0 8M17 14q5 1 5 7',tiles:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',star26:'m12 2 3.1 6.4 7 .9-5.1 5 1.3 7L12 18l-6.3 3.3 1.3-7-5.1-5 7-.9Z',globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20',bars:'M3 6h18M3 12h18M3 18h18',undo26:'M4 10a8.5 8.5 0 1 1 1 6M4 4v6h6',ticket:'M3 4h18v16H3zM3 5l9 8 9-8'});
const rows26=[['centre','home','Control Centre'],['users','group','User management'],['drivers','shield','Transporter accounts'],['requests','car','Customer requests'],['offers','newQuotes','Quotes & offers'],['reports','flag','Reported messages'],['reviews','star26','Review moderation'],['support','newMessages','Support inbox'],['job-summary','newQuotes','Job summaries'],['announcements','mail','Announcements'],['activity','clock','Activity log'],['analytics','graph26','Website Analytics'],['advertising','globe','Advertising'],['myadmin','user','Admin account']];
const pub26={start:'Home',how:'How it works',client:'For customers',trader:'For transporters',about:'About us',help:'Help centre',advertise:'Advertise with us',contact:'Contact us',terms:'Terms & Conditions',privacy:'Privacy Policy',erase:'Delete account'};
const text26=(k,name)=>btn('z:'+k,name,'link26'), act26=(a,b,cl='')=>btn('z:'+a,b,'btn '+cl);
let rev26=[];

const admin26=()=>z.area==='admin', web26=()=>z.area==='web',role26=()=>customer()?'customer':'transporter';
const open26=()=>z.cases.filter(x=>!x.done),inbox26=()=>z.tickets.filter(x=>!x.done);
const flag26=(s,c='')=>`<span class="tag26 ${c}">${s}</span>`;
const head26=(s,link='')=>`<div class="section26"><h2>${s}</h2>${link?btn('z:'+link,'View all'+ic('right'),'see26'):''}</div>`;
const summary26=(h,p)=>`<header class="intro26"><h1>${h}</h1><p>${p}</p></header>`;
const mark26=(name,kind='blue')=>`<span class="mark26 ${kind}">${ic(name)}</span>`;
const line26=(a,b)=>`<div class="line26"><span>${a}</span><b>${b}</b></div>`;

const empty26=t=>`<p class="zero26">${t}</p>`;
const queue26=(target,i,title,info,c='blue',flag='')=>btn('z:'+target,(i.startsWith('@')?face(i.slice(1)):mark26(i,c))+`<span class="grow"><b>${title}</b><small>${info}</small></span>${flag}`+ic('right'),'row26');

const coastal35='/market/seaside.webp',logo35='/market/mobileLogo.svg';
const arrow35='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
const serviceLinks={nonRunner:'/non-running-car-transport','m29:go:move':'/get-quotes','m29:go:sell':'/scrap-my-car','m29:how':'/how-it-works','m29:login':'/login','z:signup':'/register?role=transporter'};
function publicHref(k){
 return serviceLinks[k]||(k.startsWith('z:')&&Object.keys(publicRoutes).find(path=>publicRoutes[path]===k.slice(2)))
}
function publicLink(k,html,cls=''){
 const href=publicHref(k);
 return href?'<a href="'+href+'" class="'+cls+'">'+html+'</a>':btn(k,html,cls)
}
const link35=(k,html,cls='')=>'<a href="'+(publicHref(k)||'#')+'" data-a="'+k+'" class="'+cls+'">'+html+'</a>';
function head35(){
 return '<a aria-label="MoveAMotor home" href="/" data-a="z:start"><img src="'+logo35+'" alt="MoveAMotor" width="143" height="40"></a><div>'+link35('m29:login','Sign in')+'<button type="button" data-a="menu35" aria-label="Open menu" aria-haspopup="dialog"><svg class="mpIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 5h18M3 12h18M3 19h18"/></svg></button></div>'
}
function menu35(){
 const links=[['z:start','Home','home32'],['m29:go:move','Get free quotes','carCarrier'],['m29:go:sell','Sell for scrap','recycle'],['z:how','How it works','doc'],['z:client','For customers','car'],['z:trader','For transporters','truck'],['z:about','About MoveAMotor','group'],['z:help','Help & FAQ','help'],['z:contact','Contact us','mail']];
 return modal('Explore MoveAMotor','<div class="stack">'+links.map(([k,t,i])=>btn(k,ic(i)+'<span class="grow">'+t+'</span>'+ic('right'),'row26 spread')).join('')+btn('z:join','Create an account','btn primary')+btn('z:signup','Join as a transporter','btn dark')+'</div>')
}
// Load the view and anonymous feed in parallel, including in-app navigation.
function publicJobsPanel(mobile){
 const tag=mobile?'mobile-live-jobs':'desktop-live-jobs'
 if(!customElements.get(tag)){
  const view=mobile?import('/market/mobile-jobs.js?v=1222jobs1'):import('/market/desktop-route-jobs.js?v=1222jobs1')
  Promise.all([view,import('/market/live-jobs-feed.js?v=1222jobs1')]).then(([ui,feed])=>{
   const register=mobile?ui.registerJobs:ui.registerDesktopJobs
   register({esc,ic,vehicleMarks,arrow35,watchLiveJobs:feed.watchLiveJobs})
  }).catch(()=>{
   const panel=document.querySelector(tag+'[aria-busy]')
   if(panel)panel.hidden=true
  })
 }
 const props=mobile?'':' class="bound29" role="region" aria-label="Live jobs"'
 const title=mobile?'<h2 id="liveJobsTitle"><i aria-hidden="true"></i>Live jobs</h2>':'<h2 class="djLive"><i></i>Live jobs</h2>'
 return '<'+tag+props+' aria-busy="true">'+title+'<div class="jobsWaiting" aria-hidden="true">'+
  '<span></span>'.repeat(mobile?3:5)+'</div></'+tag+'>'
}
function home35(){
 const head='A better way to<br>move your vehicle.';
 const sub='Compare delivery quotes and scrap offers.';
 const eye='VEHICLE TRANSPORT &amp; SCRAP COLLECTION';
 const get=link35('m29:go:move','Get free quotes '+arrow35,'premiumQuoteButton');
 const card=get+link35('m29:go:sell',ic('recycle')+'Sell your vehicle for scrap'+arrow35,'extra35');
 const action=link35('z:signup','Join as a transporter '+arrow35);
 return '<div class="mpOnly mpHome mpPremiumHome design35-2">'+
 '<section class="premiumHero" aria-labelledby="premium-home-title"><img class="premiumHeroPhoto" src="'+coastal35+'" width="1200" height="1200" alt="Silver SUV secured to a vehicle transporter on a British coastal road" fetchpriority="high">'+
 '<div class="premiumHeroCopy"><p class="premiumEyebrow">'+eye+'</p><h1 id="premium-home-title">'+head+'</h1><p>'+sub+'</p></div></section>'+
 '<div class="premiumQuoteCard">'+card+'</div>'+
 publicJobsPanel(true)+
 '<section class="premiumTransporter" aria-labelledby="premium-transporter-title"><div><h2 id="premium-transporter-title">Are you a transporter?</h2><p>Bid on delivery jobs and scrap vehicles.</p>'+action+'</div><img class="carrierScene" alt="" draggable="false" width="1817" height="866" src="/market/transporter-dusk.webp"></section>'+
 banner('homepage')+
 '<section class="premiumHow" aria-labelledby="premium-how-title"><h2 id="premium-how-title">How it works</h2><ol role="list">' +
 '<li><span class="stepMark" aria-hidden="true"><svg aria-hidden="true" viewBox="-1 0 41 39" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 22.4V7.7A2.7 2.7 0 0 1 13.2 5h17.6a2.7 2.7 0 0 1 2.7 2.7v25.6a2.7 2.7 0 0 1-2.7 2.7h-6" fill="#edf5fd"/><rect x="16.5" y="2" width="11" height="6" rx="2.5" fill="white"/><path d="M16 13h11m-6 5h6" stroke="#658cb2"/><path d="M3 23.5 6 18a2.4 2.4 0 0 1 2.3-1.5h7.6a2.4 2.4 0 0 1 2.3 1.5l2.9 5.5m-18 0H21l1.7 2c.7.9.8 1.3.8 2.8V33h-3v2a1.5 1.5 0 0 1-1.5 1.5h-1.2a1.5 1.5 0 0 1-1.5-1.5v-2H8v2a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 35v-2H1v-4.7c0-1.5.2-2.1.8-2.9L3 23.5Z" fill="#c0e0fa"/><path d="M3.6 23.4 6 18.2q.6-1.5 2.3-1.5h7.6q1.7 0 2.3 1.5l2.6 5.2Z" fill="white"/><path d="M5 28h2m10 0h2"/></svg><b>1</b></span><span aria-hidden="true" class="stepLine"></span><div class="stepWords"><h3>Request</h3><p>Add your vehicle and location</p></div></li>' +
 '<li><span class="stepMark" aria-hidden="true"><svg aria-hidden="true" viewBox="-1 0 41 39" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M24 16h5.5a5 5 0 0 1 5 5v7a5 5 0 0 1-1.7 3.7l.8 5-6.9-3.5h-10a5 5 0 0 1-5-5v-3" fill="#beddf7"/><path d="M7 5h15a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H11l-8 4.6L4 24a5 5 0 0 1-2-4V10a5 5 0 0 1 5-5Z" fill="#edf5fd"/><path d="M18.5 12.4c-1-3.6-7.1-3.35-6.7 1 .1 2.9 2 4.2-1 6.7H19M10.4 15h6.3" stroke-width="2.5"/></svg><b>2</b></span><span aria-hidden="true" class="stepLine"></span><div class="stepWords"><h3>Compare</h3><p>View quotes or scrap offers</p></div></li>' +
 '<li><span class="stepMark" aria-hidden="true"><svg aria-hidden="true" viewBox="-1 0 41 39" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2.2" y="6" width="31" height="29.5" rx="4" fill="#edf5fd"/><path d="M2.5 15.1H33M10 2.5v7M24.5 2.5v7"/><path d="m10.4 25 4.7 4.4L25 20" stroke-width="3.1" stroke="#166aab"/></svg><b>3</b></span><div class="stepWords"><h3>Arrange</h3><p>Agree a price and collection date</p></div></li>' +
 '</ol></section>'+
 '<footer class="premiumFooter"><div><a class="premiumFooterBrand" data-a="z:start" href="/" aria-label="MoveAMotor home"><img src="'+logo35+'" width="120" height="31" alt="MoveAMotor"></a><nav aria-label="Homepage footer">'+link35('z:about','About')+link35('z:how','How it works')+link35('z:trader','For transporters')+link35('z:help','Help')+'</nav></div><nav class="serviceLinks" aria-label="Vehicle services"><a href="/get-quotes">Transport quotes</a><a href="/scrap-my-car">Scrap my car</a><a href="/non-running-car-transport">Non-runner transport</a><a href="/for-customers">For customers</a><a href="/advertise">Advertise with us</a></nav><nav class="premiumLegal" aria-label="Legal information">'+link35('z:terms','Terms &amp; Conditions')+'<span>·</span>'+link35('z:privacy','Privacy Policy')+'</nav></footer></div>';
}

const smallPublic36=matchMedia('(max-width: 1023px)');
function mobileHome36(){return z.phone||smallPublic36.matches}
smallPublic36.addEventListener('change',()=>{
 if(web26()&&z.page==='start'&&!z.phone){remember29();paint26(false)}
 if(cd&&me?.role==='CUSTOMER'&&z.area==='app'&&el('site').classList.contains('cd')!==cd.enabled()){
  remember()
  if(el('dialog').querySelector('.cdRoot'))closeModal()
  render(true,!el('overlay').hidden)
 }
 if(me?.role==='TRANSPORTER'&&z.area==='app'&&!z.phone&&desktop&&el('site').classList.contains('td')!==desktop.enabled()){
  remember()
  const open=!el('overlay').hidden
  if(open&&el('dialog').querySelector('.tdRoot'))closeModal()
  render(true,!el('overlay').hidden)
 }
});
function topBar(){
 phone=z.phone;el('site').className=(phone?'phone ':'')+(admin26()?'admin26':web26()?(z.page==='start'?(mobileHome36()?'web26 landing29 mp36':'web26 landing29'):'web26'):customer()?'c':'');
 if(desktop?.enabled())el('site').classList.add('td');
 if(cd?.enabled())el('site').classList.add('cd');
}
function go26(page){
 if(web26()&&z.page==='start')remember29();
 if(z.area==='app'){
  remember();
  if(el('registerForm')){let d=formdata(el('registerForm'));signup.name=d.display;signup.email=d.email;signup.phone=d.phone;signup.terms=d.agree==='on'}
 }
 if(['customer','transporter','centre','start'].includes(page))z.history=[];
 else if(page!==z.page)z.history.push([z.area,z.page,el('scroll').scrollTop,z.filter,z.q]);
 z.q='';z.filter='All';z.page=page;
 if(page==='users'||page==='drivers')z.userOrder='name';
 if(page==='customer'||page==='transporter')return me?enter():showAccess(page==='customer'?'customer':'driver',true);
 if(!pub26[page]&&me?.role!=='ADMIN')return go26('start');z.area=pub26[page]?'web':'admin';render()
}
function prev26(){
 const prev=z.history.pop();if(!prev)return go26('start');
 const [area,page,y,f,q]=prev;z.area=area;z.page=page;z.filter=f;z.q=q;render();el('scroll').scrollTop=y
}
function paint26(keep){
 const sy=keep?el('scroll').scrollTop:0;closeModal();el('toast').hidden=true;topBar();
 el('aside26').innerHTML='';el('foot').innerHTML='';el('heading').innerHTML='';
 el('main').className=admin26()?'adminBody26':'webBody26';
 if(admin26()){
  adminNav26();
  el('main').innerHTML=`<div class="adminWrap26">${adminPage26()}</div>`;
  if(el('userSort26'))bindUserOrder26();
  if(el('jobSummary'))openJobSummary(el('jobSummary'));
  if(el('jobTextReach'))openJobSummary(el('jobTextReach'));
  if(el('announcements'))openAnnouncements(el('announcements'));
  if(el('siteStats'))openSiteStats(el('siteStats'));
 }
 else {publicNav26();el('main').innerHTML=publicPage26()+publicFooter26()}
 el('scroll').scrollTop=sy;paintMaps()
}
let summaryBundle
async function openJobSummary(root){
 try{
  if(!summaryBundle)summaryBundle=new Promise((resolve,reject)=>{
   const css=document.createElement('link')
   css.rel='stylesheet';css.href='/market/job-summary.css?v=1230reach1'
   const js=document.createElement('script')
   js.src='/market/job-summary.js?v=1230notices1'
   js.onload=resolve;js.onerror=reject
   document.head.append(css,js)
  })
  await summaryBundle
  if(root.isConnected&&me?.role==='ADMIN')window.openJobSummary(root,{request,esc,ic,modal,closeModal})
 }catch{
  summaryBundle=null;root.textContent='Unable to load job summary details. Please refresh the page.'
 }
}
let announcementBundle
async function openAnnouncements(root){
 try{
  if(!announcementBundle)announcementBundle=new Promise((resolve,reject)=>{
   const css=document.createElement('link')
   css.rel='stylesheet';css.href='/market/announcements.css?v=1224a1'
   const js=document.createElement('script')
   js.src='/market/announcements.js?v=1230notices1'
   js.onload=resolve;js.onerror=reject
   document.head.append(css,js)
  })
  await announcementBundle
  if(root.isConnected&&me?.role==='ADMIN')window.openMoveAnnouncements(root,{request,esc,ic,modal,closeModal,updateUsage:s=>{smsStats=s}})
 }catch{
  announcementBundle=null;root.textContent='Unable to open announcements. Please refresh the page.'
 }
}
let statsBundle
async function openSiteStats(root){
 try{
  if(!statsBundle)statsBundle=new Promise((resolve,reject)=>{
    const css=document.createElement('link')
    css.rel='stylesheet';css.href='/market/report.css?v=1215stats1'
    const js=document.createElement('script')
    js.src='/market/report.js?v=1215stats1'
    js.onload=resolve;js.onerror=reject
    document.head.append(css,js)
  })
  await statsBundle
  if(root.isConnected&&me?.role==='ADMIN')window.showSiteReport(root,esc)
 }catch{
  statsBundle=null;root.textContent='Unable to open analytics. Refresh the page to try again.'
 }
}
function adminNav26(){
 let p=z.page;const md=inbox26().length,notes=z.seen?0:open26().length;
 const brand=`<button type="button" class="invLogo26" aria-label="MoveAMotor Control Centre" data-a="z:centre"></button>`;
 const nav=([k,i,l])=>btn('z:'+k,l,'sideLink26 '+(k===p?'now26':''),i);
 el('aside26').innerHTML=brand+`<nav aria-label="Administration">${rows26.slice(0,5).map(nav).join('')}<hr>${rows26.slice(5,-1).map(nav).join('')}</nav><div class="low26">${nav(['terms','doc','Terms & privacy'])}${nav(['start','globe','View website'])}${nav(['myadmin','user','Admin account'])}</div>`;
 const util=(name,action,i,n)=>`<button class="util26" data-a="z:${action}" aria-label="${name}">${ic(i)}${n?`<span>${n}</span>`:''}</button>`;
 const title=rows26.find(r=>r[0]===p)?.[2]||'More';
 el('heading').innerHTML=brand+`<div class="bread26"><b>MoveAMotor</b> &nbsp; / &nbsp; Administration${p==='centre'?'':' &nbsp; / &nbsp; '+title}</div><div class="right26"><div class="adminMail26">${util('Support messages','support','newMessages',md)}</div>${util('Notifications','notes','bell',notes)}${btn('z:myadmin','<b class="initial26">A</b><span>Administrator</span>','adminBtn26')}</div>`;
 const navTabs=[['centre','Home','home'],['users','Users','group'],['requests','Requests','r2'],['support','Messages','newMessages'],['more','More','tiles']];
 el('foot').innerHTML=navTabs.map(([k,t,i])=>btn('z:'+k,t+(k==='support'&&md?`<span class="badge">${md}</span>`:''),(k===p||k==='more'&&!navTabs.some(t=>t[0]===p))?'on':'',i)).join('');
}
const jobFlag26=j=>j.hiddenByAdmin?['Hidden','red']:j.withdrawn?['Removed','']:j.end<today?['Expired','']:['Live','green'];
function jobList26(list){
 return `<div class="tbl26"><div class="titles26"><span>Vehicle and route</span><span>Collection window</span><span>Live responses</span><span>Status</span><span></span></div>${list.map(j=>{
 const count=quotes.filter(q=>q.job===j.id&&q.active&&isLive(j)).length;
 return `<button class="jobRow26" data-a="z:job:${j.id}"><span class="vehicle26">${mapFrame(j)}<span><b>${esc(j.car)}</b><small>${route(j)}</small></span></span><span class="dates26">${windowText(j)}</span><span class="rightCount26">${count} ${j.scrap?'offer':'quote'}${count===1?'':'s'}</span>${flag26(...jobFlag26(j))}${ic('right')}</button>`}).join('')||empty26('No matching requests')}</div>`
}
const liveQ26=()=>quotes.filter(q=>q.active&&isLive(jobOf(q)));
function dashboard26(){
 const list=openJobs(),stats=[['requests','car','Transport requests',list.filter(j=>!j.scrap).length,'blue','Live transport'],['requests','recycle','Scrap listings',list.filter(j=>j.scrap).length,'green','Live scrap'],['offers','newQuotes','Quotes & offers',liveQ26().length,'orange','All'],['users','group','Registered users',z.existing.size,'purple','All']];
 const work=[...open26().map(x=>queue26('case:'+z.cases.indexOf(x),'flag','Reported message',esc(x.reason)+' · '+esc(x.car),'red')),...inbox26().map(x=>queue26('ticket:'+x.id,'newMessages','Support message',esc(x.head),'blue'))].slice(0,3);
 return summary26('Control Centre','Manage requests, accounts and marketplace safety.')+`<div class="stats26">${stats.map(([k,i,t,n,c,f])=>btn('z:filtered:'+k+':'+f,mark26(i,c)+`<span><strong>${n}</strong><small>${t}</small></span>`,'stat26')).join('')}</div>
 <div class="split26"><section class="block26">${head26('Needs attention')}${work.join('')||empty26('No open reports or support messages.')}</section>
 <section class="block26">${head26('Quick access')}${queue26('drivers','shield','Transporter accounts','Check declarations and quoting access','green')}${queue26('reviews','star26','Review moderation','Check feedback and profile reviews','orange')}</section></div>
 <div class="block26">${queue26('job-summary','newQuotes','Job summaries','Email or text transporters about selected jobs and scrap vehicles','orange')}${queue26('announcements','mail','Announcements','Send an email or text and check previous messages','blue')}</div>
 ${smsPanel()}
 <section id="jobTextReach" class="block26 jobReach" aria-label="Job text recipients"><p role="status">Checking job text recipients…</p></section>
 <section class="block26">${head26('Live requests','requests')}${jobList26(list.slice(0,5))}</section>`
}
const key26=s=>String(s).trim().toLowerCase();
const match26=(v,f=[])=>key26(v).includes(key26(z.q))&&(z.filter==='All'||f.includes(z.filter));
const userNames26=new Intl.Collator('en-GB',{sensitivity:'base',numeric:true});
const joinedDate26=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'Europe/London'});
function compareUsers26(a,b){
 const left=members[a],right=members[b];
 if(z.userOrder==='new'){
  const difference=(right.joined??-1)-(left.joined??-1);
  if(difference)return difference;
 }
 return userNames26.compare(left.name.trim(),right.name.trim())||a.localeCompare(b);
}
function joined26(timestamp){
 if(!Number.isFinite(timestamp))return '<span></span>';
 return `<time datetime="${new Date(timestamp).toISOString()}">Joined ${joinedDate26.format(timestamp)}</time>`;
}
function userOrder26(){
 const labels={name:'Name A–Z',new:'Newest first'};
 const glyph=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
 const choices=Object.entries(labels).map(([key,label])=>
  `<button type="button" role="menuitemradio" aria-checked="${key===z.userOrder}" tabindex="-1" data-order="${key}">${label}${glyph('m5 12 4.6 4.6L19 7.2')}</button>`).join('');
 return `<div id="userSort26">
  <button type="button" id="sortBy26" aria-controls="sortList26" aria-haspopup="menu" aria-expanded="false">${glyph('M8 4v16m-3.7-3.7L8 20l3.7-3.7M16 20V4m-3.7 3.7L16 4l3.7 3.7')}<span>Sort by</span> <b>${labels[z.userOrder]}</b>${glyph('m6 9 6 6 6-6')}</button>
  <div id="sortList26" role="menu" aria-label="Sort ${z.page==='drivers'?'transporters':'users'}" hidden>${choices}</div>
 </div>`;
}
function bindUserOrder26(){
 const box=el('userSort26'),trigger=el('sortBy26'),list=el('sortList26');
 const choices=[...list.querySelectorAll('button')];
 function toggle(open,focus){
  list.hidden=!open;
  trigger.setAttribute('aria-expanded',String(open));
  if(open)(focus||list.querySelector('[aria-checked="true"]')).focus({preventScroll:true});
 }
 trigger.onclick=()=>toggle(list.hidden);
 trigger.onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();toggle(true,e.key==='ArrowDown'?choices[0]:choices.at(-1));
  }
 };
 list.onkeydown=e=>{
  const i=choices.indexOf(document.activeElement),n=choices.length;
  const indices={Home:0,End:n-1,ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n};
  if(e.key==='Escape'){e.preventDefault();toggle(false);trigger.focus()}
  else if(Object.hasOwn(indices,e.key)){e.preventDefault();choices[indices[e.key]].focus()}
 };
 for(const item of choices)item.onclick=()=>{
  z.userOrder=item.dataset.order;
  for(const button of choices)button.setAttribute('aria-checked',String(button===item));
  trigger.querySelector('b').textContent=item.textContent.trim();
  toggle(false);
  el('results26').innerHTML=results26();
  trigger.focus({preventScroll:true});
 };
 box.onfocusout=e=>{if(e.relatedTarget&&!box.contains(e.relatedTarget))toggle(false)};
}
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#userSort26')&&el('sortBy26')?.getAttribute('aria-expanded')==='true'){
  el('sortBy26').setAttribute('aria-expanded','false');
  el('sortList26').hidden=true;
 }
});
function results26(){
 const p=z.page;let out='';
 const add=(action,ico,title,info,state,colour)=>{if(match26(title+' '+info,[state]))out+=queue26(action,ico,esc(title),esc(info),colour,flag26(state,colour))};
 if(p==='requests')return jobList26(jobs.filter(j=>match26([j.car,j.from,j.to].join(' '),[j.scrap?'Scrap':'Transport',jobFlag26(j)[0],isLive(j)?(j.scrap?'Live scrap':'Live transport'):''])));
 if(p==='users'||p==='drivers'){
  const ids=[...z.existing].filter(id=>p==='users'||members[id].role==='TRANSPORTER').sort(compareUsers26);
  for(const id of ids){
   const c=members[id]?.role==='CUSTOMER',f=z.restricted[id]?'Restricted':c?'Active':members[id]?.declared?'Can quote':'Declaration required';
   if(!match26(members[id].name,[c?'Customer':'Transporter',f]))continue;
   const joined=joined26(members[id].joined);
   out+=queue26('person:'+id,'@'+id,people[id],(c?'Customer':'Transporter')+(members[id]?.verified?' · Email verified':' · Email unverified')+(!c&&members[id]?.declared?' · Declaration on file':''),'blue',joined+flag26(f,z.restricted[id]?'red':f==='Declaration required'?'orange':'green'))
  }
 }else if(p==='offers'){
  for(const q of liveQ26().sort((a,b)=>b.last-a.last)){
   const j=jobOf(q);add('offer:'+q.id,'@'+q.owner,j.car+' · '+money(q.price),people[q.owner]+' · '+(j.scrap?'Purchase offer':'Transport quote'),connection(q)?'In Messages':'Awaiting reply',connection(q)?'green':'orange')
  }
 }else if(p==='reviews'){
  for(const r of rev26){const h=z.hiddenReviews.has(r.key);add('review:'+r.key,'star26',people[r.id]+' · '+r.r[3]+'/5',r.r.slice(0,3).join(' · '),h?'Hidden':'Published',h?'red':'green')}
 }else if(p==='reports'){
  z.cases.forEach((r,i)=>add('case:'+i,'flag',r.reason,r.car+' · '+people[r.by]+' · '+r.when,r.done?'Resolved':'Open',r.done?'green':'orange'))
 }else if(p==='support'){
  if(!z.tickets.length)return empty26('No support enquiries.')
  for(const t of z.tickets){
   const info=t.name+' · '+t.category+' · '+t.when,state=t.done?'Resolved':'Open'
   if(!match26(t.head+' '+info+' '+t.text,[state]))continue
   const row=queue26('ticket:'+t.id,'newMessages',esc(t.head),esc(info),'blue',supportStatus26(t))
   out+='<div class="supportEntry26">'+row+'<div class="supportTray26">'+supportDelete26(t)+'</div></div>'
  }
 }
 return out||empty26('No matching results.')
}
function adminPage26(){
 const p=z.page;
 if(p==='centre')return dashboard26();
 if(p==='job-summary')return summary26('Job summaries','Choose transport jobs, scrap vehicles or both. Send a one-off text or email, or schedule an email.')+'<section id="jobSummary" aria-label="Job summaries"><p role="status">Loading available listings…</p></section>'
 if(p==='announcements')return summary26('Announcements','Send a one-off service update by email or text.')+'<section id="announcements" aria-label="Announcements"><p role="status">Loading recipients…</p></section>'
 if(p==='analytics')return '<section id="siteStats" aria-label="Website Analytics"><p role="status">Loading website analytics…</p></section>'
 if(p==='advertising')return advertising?.admin()||empty26('Refresh to load advertising settings.')
 if(p==='more')return summary26('More','Administration and site information')+`<div class="block26">${rows26.slice(2).filter(r=>!['requests','support'].includes(r[0])).map(([k,i,l])=>queue26(k,i,l,'')).join('')}${queue26('terms','doc','Terms & privacy','')}${queue26('start','globe','View website','')}</div>`;
 if(p==='activity')return summary26('Activity log','Account and moderation actions.')+`<div class="block26">${z.log.map(x=>`<div class="row26">${mark26('clock')}<div><b>${esc(x.what)}</b><small>Administrator · ${x.when}</small></div></div>`).join('')||empty26('No changes yet.')}</div>`;
 if(p==='myadmin')return summary26('Admin account','Manage your administrator preferences and site policies.')+`<div class="split26"><div class="block26">${head26('Administrator')}<div class="box26">${line26('Access','Administrator')}${line26('Account',loginEmail())}${line26('Email',members[user]?.verified?'Verified':'Unverified')}</div>${btn('profilepane:signout','Sign out','btn')}${queue26('settings','bell','Notification preferences','Reports and support enquiries')}</div><div class="block26">${head26('Policies & activity')}${queue26('terms','doc','Terms & Conditions','Review the marketplace terms')}${queue26('privacy','lock','Privacy Policy','View data and retention details')}${queue26('activity','clock','Activity log','Review administrative actions')}</div></div>`;
 const [d,c]={
 users:['Find customers and transporters and manage access.',['Customer','Transporter','Restricted']],
 drivers:['Review insurance declarations and quoting access.',['Can quote','Declaration required','Restricted']],
 requests:['Review transport requests and scrap listings.',['Live transport','Live scrap','Transport','Scrap','Live','Hidden','Removed','Expired']],
 offers:['Prices proposed by members on live listings. A customer reply opens a conversation.',['Awaiting reply','In Messages']],
 reports:['Review the selected message and the details provided by the member.',['Open','Resolved']],
 reviews:['Check feedback and investigate inappropriate reviews.',['Published','Hidden']],
 support:['Handle enquiries about accounts, safety and arrangements between members.',['Open','Resolved']]
 }[p];
 const h=rows26.find(x=>x[0]===p)[2];
 const users=p==='users'||p==='drivers',label=p==='drivers'?'transporters':'users';
 const placeholder=users?'Search by name or business':'Search '+h.toLowerCase();
 const filters=users?`<option value="All" ${z.filter==='All'?'selected':''}>All ${label}</option>${options(c,z.filter)}`:options(['All',...c],z.filter);
 return summary26(h,d)+`<div class="tools26${users?' userTools26 '+label+'Tools26':''}">
  <label>${ic('search')}<input id="search26" placeholder="${placeholder}" aria-label="${users?'Search '+label:'Search results'}" value="${esc(z.q)}" autocomplete="off"></label>
  <select id="filter26" aria-label="Filter results">${filters}</select>
  ${users?userOrder26():''}
 </div><section class="block26${users?' userList26 '+label+'List26':''}" id="results26">${results26()}</section>`
}

function profileReviews26(id){return directory[id][2].filter((_,i)=>!z.hiddenReviews.has(id+i))}
function rating26(id){
 const rr=profileReviews26(id)
 return rr.length?(rr.reduce((n,r)=>n+r[3],0)/rr.length).toFixed(1)+' · '+rr.length+(rr.length===1?' review':' reviews'):'New transporter'
}
const supportStatus26=t=>flag26(t.done?'Resolved':'Open',t.done?'green':'orange')
function supportDelete26(t){
 return `<button type="button" class="supportDelete26" data-a="z:deleteSupport:${esc(t.id)}" aria-label="Delete enquiry about ${esc(t.head)} from ${esc(t.name)}" title="Delete enquiry">${ic('bin')}<span>Delete</span></button>`
}
function supportFeedback26(text,undo){
 toast(text,undo,'Undo',undo?7500:3500)
 el('toast').querySelector('span').className='supportFeedback26'
 el('toast').querySelector('span').insertAdjacentHTML('afterbegin',ic('ok'))
}
function confirmSupportDelete26(id){
 const t=z.tickets.find(item=>item.id===id)
 if(!t||busy||document.querySelector('.supportConfirm26'))return
 // A separate native dialog leaves an unsent reply in place on Cancel or Escape.
 const panel=document.createElement('dialog')
 panel.className='supportConfirm26'
 panel.setAttribute('aria-labelledby','deleteTitle26')
 panel.setAttribute('aria-describedby','deleteTarget26 deleteHint26')
 panel.innerHTML=`<div class="deleteHeading26"><span>${ic('bin')}</span><h2 id="deleteTitle26">Delete enquiry?</h2></div>
  <div id="deleteTarget26">${mark26('newMessages')}<div><strong>${esc(t.head)}</strong><small>${esc(t.name)} · ${esc(t.when)}</small></div></div>
  <p id="deleteHint26">This will remove the enquiry from your support inbox. No reply will be sent.</p>
  <p class="formError" role="alert" hidden></p>
  <div class="deleteActions26"><button type="button" class="btn" autofocus>Cancel</button><button type="button" class="btn dangerFill">${ic('bin')}Delete enquiry</button></div>`
 const [cancel,confirm]=panel.querySelectorAll('button')
 panel.onclose=()=>panel.remove()
 panel.oncancel=e=>{if(confirm.disabled)e.preventDefault()}
 cancel.onclick=()=>panel.close()
 panel.onclick=e=>{
  if(e.target!==panel||confirm.disabled)return
  const r=panel.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()
 }
 confirm.onclick=()=>act(async()=>{
  confirm.disabled=cancel.disabled=true
  const error=panel.querySelector('[role=alert]')
  error.hidden=true
  let result
  try{
   result=await send('deleteSupport',{id,done:t.done})
  }catch(e){
   error.textContent=e.message
   error.hidden=false
   confirm.disabled=cancel.disabled=false
   cancel.focus()
   return
  }
  panel.close()
  // Keep Undo available even if refreshing the rest of the dashboard fails.
  z.tickets=z.tickets.filter(item=>item.id!==id)
  render(true)
  supportFeedback26('Enquiry deleted','z:undoSupport:'+id+':'+result.undoId)
  el('toast').querySelector('button').focus({preventScroll:true})
  // Refresh the activity log without delaying the time-limited Undo control.
  void refresh().catch(()=>{})
 })
 el('site').append(panel)
 panel.showModal()
}
async function restoreSupport26(id,undoId){
 await send('undoSupport',{id,undoId})
 try{await refresh()}catch{return toast('Enquiry restored. Refresh the inbox to see it.')}
 render(true)
 supportFeedback26('Enquiry restored')
 document.querySelector('[data-a="z:ticket:'+id+'"]')?.focus({preventScroll:true})
}

function adminDetail26(k,id){
 const card=(t,c)=>modal(t,'<div class="stack detail26">'+c+'</div>');
 if(k==='notes'){
  z.seen=true;paint26(true);
  return card('Notifications',open26().map(x=>queue26('case:'+z.cases.indexOf(x),'flag','Reported message',esc(x.reason)+' · '+esc(x.car),'red')).join('')||empty26('No open reports.'))
 }
 if(k==='settings')return card('Notification preferences',`<form class="stack" id="settings26"><p>Choose which admin emails you’d like to receive.</p>${['New message reports','New support enquiries'].map((s,i)=>`<label class="flex"><input type="checkbox" name="n${i}" ${z.mailPrefs&&!z.mailPrefs['n'+i]?'':'checked'}>${s}</label>`).join('')}<button class="btn primary">Save preferences</button><small>Manage these email alerts at any time.</small></form>`);
 if(k==='job'){
  const j=jobs.find(j=>j.id===id),responses=quotes.filter(q=>q.job===j.id);
  return card(j.scrap?'Scrap listing':'Transport request',`${thumb(j)}<div><h3>${esc(j.car)}</h3><p>${route(j)}</p></div><div>${line26('Customer',people[j.client])}${line26('Collection',windowText(j))}${line26('Status',jobFlag26(j)[0])}${line26('Condition',esc(j.run))}${line26('Vehicle type',esc(j.type))}${line26('Method',displayMethods31(j))}${j.scrap?line26('V5C logbook',j.v5==='yes'?'Available':'Unavailable'):''}</div><p>${esc(j.notes)}</p><div><b>${j.scrap?'Purchase offers':'Transport quotes'}</b>${responses.map(q=>line26(people[q.owner]||'Former member',money(q.price)+' · '+(q.closedLabel||(!q.active?'Closed':!isLive(j)?'Listing closed':connection(q)?'In Messages':'Awaiting reply')))).join('')||'<p>No responses yet.</p>'}</div>${j.end>=today&&!j.withdrawn?act26('ask:job:'+id,j.hiddenByAdmin?'Restore listing':'Hide listing',j.hiddenByAdmin?'primary':'danger'):''}`)
 }
 if(k==='offer'){
  const q=quotes.find(q=>q.id===id),j=jobOf(q);
  return card(j.scrap?'Purchase offer':'Transport quote',`<h3>${esc(j.car)}</h3><div>${line26('Transporter',people[q.owner])}${line26('Customer',people[j.client])}${line26(j.scrap?'Offered to seller':'Quoted to customer',money(q.price))}${line26('Status',connection(q)?'In Messages':'Awaiting reply')}${q.revised?line26('Previous price',money(q.previous)):''}</div>${act26('job:'+j.id,'View request','primary')}`)
 }
 if(k==='person')return adminProfile(id)
 if(k==='review'){
  const rr=rev26.find(r=>r.key===id),hide=z.hiddenReviews.has(id);
  return card('Review moderation',`<h3>${people[rr.id]}</h3><p>${rr.r[0]} · ${rr.r[1]} · ${rr.r[2]}</p>${stars(rr.r[3])}<p class="quote26">${esc(rr.r[4])}</p><small>Use the same checks for positive and negative reviews. Record a reason if a review appears misleading or breaks the rules.</small>${act26('ask:review:'+id,hide?'Restore review':'Hide review',hide?'primary':'danger')}`)
 }
 const report=k==='case',t=report?z.cases[+id]:z.tickets.find(item=>item.id===id)
 if(!t)return toast('This enquiry is no longer available.')
 const status=report?supportStatus26(t):'<div class="supportMeta26">'+supportStatus26(t)+supportDelete26(t)+'</div>'
 const write=!report&&!t.done?`<form class="stack" id="respond26" data-ref="${id}"><label>Reply to ${esc(t.name)}<textarea name="answer" required maxlength="800" placeholder="Write a reply…"></textarea></label><button class="btn primary">Reply and resolve</button><small>Replies are also emailed to the sender.</small></form>`:'';
 return card(report?'Reported message':'Support enquiry',`${status}<h3>${esc(report?t.reason:t.head)}</h3>${report?`<div>${line26('Reported by',people[t.by])}${line26('Sender',people[t.other])}${line26('Vehicle',esc(t.car))}</div><div class="quote26">${t.attachment?(t.voice?voiceClip(fileUrl(t.attachment)):imgTag(fileUrl(t.attachment))):''}${esc(t.snippet)}</div><p>${esc(t.detail||'No further details provided.')}</p>${act26('person:'+t.other,'Review sender’s account')}`:`<p>${esc(t.name)} · ${esc(t.category)}${t.ref?' · '+esc(t.ref):''}</p><p class="quote26">${esc(t.text)}</p>`}${t.response?`<div><b>${report?'Decision':'Reply'}</b><p>${esc(t.response)}</p></div>`:''}${write}${t.done?act26('reopen:'+k+':'+id,'Reopen'):report?act26('ask:case:'+id,'Resolve report','primary'):''}`)
}
function ask26(type,id){
 const [title,what]=type==='person'?(z.restricted[id]?['Restore access','This member can use all marketplace features again.']:['Restrict '+(members[id]?.role==='CUSTOMER'?'posting':'quoting'),'This stops new '+(members[id]?.role==='CUSTOMER'?'requests and scrap listings':'quotes, offers and price changes')+'. Existing conversations remain available.']):type==='job'?(jobs.find(j=>j.id===id).hiddenByAdmin?['Restore listing','The listing returns to search if its window is still open.']:['Hide listing','This takes it out of search and stops new quotes. Existing conversations remain available.']):type==='review'?(z.hiddenReviews.has(id)?['Restore review','This review will appear on the profile again.']:['Hide review','This removes the review from the public profile.']):['Resolve report','Record the outcome of your investigation.'];
 modal(title,`<form id="decision26" class="stack" data-kind="${type}" data-ref="${id}" data-title="${title}"><p>${what}</p><label>${type==='case'?'Decision':'Reason'}<textarea name="reason" required maxlength="400" placeholder="Add a note for the admin log"></textarea></label><div class="actionsRow">${act26('cancel','Cancel')}<button class="btn primary">${title}</button></div></form>`)
}

const reviews29=[{quote:'Fantastic service from start to finish. Got quotes within minutes and my car was delivered the next day. Highly recommend MoveAMotor!',name:'Sarah M.',place:'Bristol',vehicle:'Porsche 911'},{quote:'MoveAMotor made moving my BMW straightforward from start to finish. Comparing quotes was easy, and my transporter kept me updated throughout. The car arrived safely and on time. I’d happily use the service again.',name:'Daniel Brooks',place:'Manchester',vehicle:'BMW 3 Series'},{quote:'Finding someone to deliver my Transit was much easier than ringing around for quotes. My transporter was helpful, arranged a convenient collection time and kept me informed along the way. The van arrived safely, and everything went smoothly.',name:'Priya Shah',place:'Peterborough',vehicle:'Ford Transit'}];
const flows29={
 move:{
  tab:'Move a vehicle',i:'car',h:'Vehicle transport<br><em>&amp; scrap collection</em>',
  sub:'Compare delivery quotes or get offers from transporters who buy and collect your scrap vehicle.',
  action:'Get quotes',alt:'Sell for scrap',other:'sell',
  photo:'hero-flatbed-1217.webp',photoAlt:'A silver saloon and a red hatchback on a flatbed at sunrise.',
  how:'A simpler way to move vehicles',lead:'It’s free to request quotes. You choose who to reply to.',
  steps:[['r2','Tell us the route','Add your vehicle, collection and delivery locations, and a date window.'],['newQuotes','Compare quotes','See prices in Messages. Select a transporter’s name to see their profile and reviews.'],['newMessages','Start a conversation','Reply to the quotes you like. Ask questions or share a photo or voice note.'],['carCarrier','Arrange your move','Agree the price, collection and delivery with your transporter. Pay them directly.']]
 },
 sell:{
  tab:'Sell for scrap',i:'recycle',h:'Sell your vehicle<br><em>for scrap</em>',
  sub:'Get offers from transporters who buy and collect your vehicle. Compare prices and arrange collection directly.',
  action:'Get offers',alt:'Move a vehicle',other:'move',
  photo:'hero-collection-1217.webp',photoAlt:'A driver loading a green hatchback onto a recovery truck for scrap collection.',
  how:'Get offers for your scrap vehicle',lead:'The offer is what the buyer pays you. Collection is included.',
  steps:[['car','Describe your vehicle','Add a photo, its condition and whether you have the V5C logbook.'],['cal','Choose your dates','Tell buyers where to collect the vehicle and which dates work for you.'],['newMessages','Compare offers','Review prices and buyer profiles in Messages. Reply to the buyers you like.'],['carCarrier','Arrange collection','Agree the price, collection and payment directly. Check the paperwork before handover.']]
 },
 work:{
  tab:'Find jobs',i:'carCarrier',h:'Bid on deliveries<br><em>&amp; scrap vehicles</em>',
  sub:'Search for transport jobs or scrap vehicles near you. Send quotes and offers for free, with no commission.',
  action:'Find jobs',alt:'Join for free',other:'signup',
  photo:'hero-depot-1217.webp',photoAlt:'Two transporters at a depot with an orange SUV and a silver hatchback.',
  how:'Find work that fits your route',lead:'Browse jobs and quote for free. There’s no subscription or commission.',
  steps:[['search','Search nearby','Choose a collection area and radius. Check the dates and the vehicle details.'],['newQuotes','Send your price','Quote for transport or make an offer to buy and collect a scrap vehicle.'],['doc','Manage your quotes','Edit or delete unanswered quotes and offers from Quotes.'],['newMessages','Talk to the customer','When a customer replies, the quote moves to Messages. Agree the details and payment directly.']]
 }
};
const freshHome29=()=>({tab:'move',review:0,move:{},sell:{},work:{within:"25 miles"}});
let landing29=freshHome29();
const nav29=[['how','How It Works'],['client','For Customers'],['trader','For Transporters'],['about','About Us'],['help','Help']];
function header29(){
 return '<a href="/" class="word29" aria-label="MoveAMotor home"></a>'+
 '<nav aria-label="Main navigation">'+nav29.map(([k,n])=>publicLink('z:'+k,n)).join('')+'</nav>'+
 '<div class="entry29">'+btn('m29:login','Log in','login29')+btn('m29:go:move','Get quotes','cta29')+icon('z:menu','bars','Website menu','more29')+'</div>'
}
function review29(){
 const r=reviews29[landing29.review];
 return `<div class="testimonial29"><span class="quote29" aria-hidden="true">“</span><p>${esc(r.quote)}</p><div class="rank29" aria-label="5 stars">★★★★★</div><strong>${esc(r.name)}</strong><span>${esc(r.place)}</span></div><figure><div class="reviewImg29 r29-${landing29.review}" role="img" aria-label="${esc(r.vehicle)}"></div><figcaption>${esc(r.vehicle)}</figcaption></figure>`
}
function fields29(tab){
 const v=landing29[tab];
 const location=(k,name)=>`<label><span>${name}</span><span class="box29">${ic('pin')}<input autocomplete="off" ${k==="near"?"":"required"} name="${k}" maxlength="45" value="${esc(v[k]||'')}" placeholder="Town or postcode"></span></label>`;
 const choice=(key,name,i,rows,placeholder='')=>`<label><span>${name}</span><span class="box29">${ic(i)}<select name="${key}" ${placeholder?'required':''}>${placeholder?'<option value="" '+(!v[key]?'selected':'')+' disabled>'+placeholder+'</option>':''}${rows.map(([value,label])=>'<option value="'+esc(value)+'" '+(v[key]===value?'selected':'')+'>'+esc(label)+'</option>').join('')}</select>${ic('down')}</span></label>`;
 const type=choice('type','Vehicle type','car',vehicleTypes.map(s=>[s,s]),'Select vehicle type');
 if(tab==='work')return `<div class="near29"><div><label for="town29">Collection near</label><button type="button" data-a="m29:locate"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m3 10 18-7-7 18-3-8z"/></svg>Use my location</button></div><span class="box29">${ic('pin')}<input id="town29" autocomplete="off" maxlength="45" name="near" placeholder="Town or postcode" value="${esc(v.near||'')}"></span></div>`+choice('within','Within','map',radii.map(s=>[s,s]))+choice('kind','Looking for','search',[['jobs','Transport jobs'],['scrap','Scrap vehicles']]);
 if(tab==='sell')return location('from','Collection')+type+choice('v5','V5C logbook','doc',[['yes','Yes, I have it'],['no','No, I don’t']],'Select an option');
 return location('from','Collection')+location('to','Delivery')+type
}
function copy29(tab){
 const x=flows29[tab],s=tab==='work',g=tab==='sell';
 return `<span class="country29"><i></i>UK WIDE COVERAGE</span>
 <h1>${x.h}</h1><p>${x.sub}</p>
 <div class="start29">${btn('m29:go:'+tab,s&&landing29.work.kind==='scrap'?'Find vehicles':x.action,'cta29',s?'search':g?'recycle':'newQuotes')}${btn(x.other==='signup'?'z:signup':'m29:tab:'+x.other,x.alt,'cta29 clear29',s?'user':g?'car':'recycle')}</div>
 <div class="heroFacts29">
  <div>
   <strong><span class="heroStars29" aria-hidden="true">${'<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M12 1.9 15 8.2 22.2 9.1 17 14.2 18.3 21.4 12 18 5.7 21.4 7 14.2 1.8 9.1 9 8.2Z"/></svg>'.repeat(5)}</span>4.8/5</strong>
   <span>Customer rating</span>
  </div>
  <div>
   <strong><svg class="heroCheck29" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="10" fill="#ff6b16"/><path d="m5.7 10 2.94 2.94 6.2-6.2" fill="none" stroke="white" stroke-width="2.24" stroke-linecap="round" stroke-linejoin="round"/></svg>Free to use</strong>
   <span>For customers and transporters</span>
  </div>
 </div>`
}
function form29(tab){
 const x=flows29[tab],s=tab==='work',g=tab==='sell';
 return `<form id="find29" data-task="${tab}" aria-label="${x.tab}">${fields29(tab)}<button class="cta29" type="submit">${ic(s?'search':g?'recycle':'newQuotes')}<span>${s&&landing29.work.kind==='scrap'?'Find vehicles':x.action}</span></button></form>`
}
function steps29(x){
 return `<div class="sectionhead29"><span class="eyebrow29">How MoveAMotor works</span><h2 tabindex="-1">${x.how}</h2><p>${x.lead}</p></div>
 <div class="steps29">${x.steps.map(([i,h,b],n)=>`<article><span class="num29">${n+1}</span><span class="glyph29">${ic(i)}</span><h3>${h}</h3><p>${b}</p></article>`).join('')}</div>`
}
function home29(){
 const tab=landing29.tab;
 return `<div class="home29" data-view="${tab}">
 <section class="scene29">
 ${Object.entries(flows29).map(([key,item])=>`<img class="heroPhoto29" data-photo="${key}" aria-hidden="${key!==tab}" width="3840" height="1632" alt="${esc(item.photoAlt)}" fetchpriority="${key===tab?'high':'low'}" decoding="async" src="/market/${item.photo}">`).join('')}
 <div class="signature29" aria-label="Keeping Britain Moving">Keeping<br>Britain Moving<svg viewBox="0 0 185 21" aria-hidden="true"><path d="M4 18Q81 -1 181 4Q84 3 5 21Z" fill="#ff6720"/></svg></div>
 <div class="bound29"><div class="copy29">${copy29(tab)}
 </div></div></section>
 <div class="bound29 search29">
 <div class="tabs29" role="group" aria-label="What would you like to do?">${Object.entries(flows29).map(([key,item])=>`<button type="button" data-a="m29:tab:${key}" aria-pressed="${tab===key}" aria-controls="find29">${ic(item.i)}${item.tab}</button>`).join('')}</div>
 ${form29(tab)}
 </div>
 <link rel="stylesheet" href="/market/desktop-route-jobs.css?v=1222jobs1">
 ${publicJobsPanel(false)}
 ${banner('homepage')}
 <div class="feature29 bound29" id="steps29">
 <section>${steps29(flows29[tab])}</section>
 <section aria-label="Customer reviews"><div class="sectionhead29 reviewsHead29"><div><span class="eyebrow29">Customer reviews</span><h2>What our customers say</h2></div><div>${icon('m29:review:-1','right','Previous review','prev29')}${icon('m29:review:1','right','Next review','next29')}</div></div>
 <article id="review29" aria-live="polite">${review29()}</article></section>
 </div>
 <section class="bound29 banner29"><div><span class="eyebrow29">For transporters</span><h2>Find jobs along your route</h2><p>Search by collection area, send quotes and message customers for free. No subscription or commission.</p><div>${btn('m29:jobs','Browse jobs','cta29','search')}${btn('z:signup','Join for free','cta29 clear29')}</div></div></section>
 </div>`
}
function footer29(){
 const cols=[['Customers',[['m29:go:move','Get quotes'],['m29:go:sell','Sell for scrap'],['nonRunner','Non-runner transport'],['z:join','Create an account'],['a62:2','Customer login']]],['Transporters',[['m29:jobs','Find jobs'],['m29:scrap','Browse scrap vehicles'],['z:signup','Join for free'],['a62:3','Transporter login']]],['MoveAMotor',[['m29:how','How it works'],['z:about','About us'],['z:help','Help centre'],['z:advertise','Advertise with us'],['z:contact','Contact us']]],['Policies',[['z:terms','Terms & Conditions'],['z:privacy','Privacy Policy'],['z:erase','Delete account']]]];
 return `<footer class="end29"><div class="bound29"><div class="links29"><div><a class="invLogo26" href="/" aria-label="MoveAMotor home"></a><p>MoveAMotor connects vehicle owners with independent UK transporters and scrap buyers.</p></div>${cols.map(([h,links])=>`<nav aria-label="${h}"><h3>${h}</h3>${links.map(([a,n])=>publicLink(a,n)).join('')}</nav>`).join('')}</div><div class="bottom29">© 2026 MoveAMotor. All rights reserved.</div></div></footer>`
}
function remember29(){
 const f=el('find29');if(f){
  const v=formdata(f);
  
  landing29[f.dataset.task]=v
 }
}

// The desktop photos stay mounted. Keep the current one visible until the
// selected image is decoded, even when tabs change faster than the network.
async function showPhoto29(home,tab){
 const next=home.querySelector(`[data-photo="${tab}"]`)
 if(next.complete&&!next.naturalWidth)next.src=next.src
 if(home.dataset.view===tab)return
 next.fetchPriority='high'
 try{
  if(next.decode)await next.decode()
  else if(!next.complete){
   next.addEventListener('load',()=>showPhoto29(home,tab),{once:true})
   return
  }
 }catch{return}
 if(!home.isConnected||landing29.tab!==tab||!next.naturalWidth)return
 home.querySelector('.heroPhoto29[aria-hidden="false"]').setAttribute('aria-hidden','true')
 next.setAttribute('aria-hidden','false')
 home.dataset.view=tab
}
function switchTab29(tab){
 const home=document.querySelector('.home29')
 if(!home||!Object.hasOwn(flows29,tab))return
 if(tab!==landing29.tab){
  remember29()
  landing29.tab=tab
  home.querySelector('.copy29').innerHTML=copy29(tab)
  el('find29').outerHTML=form29(tab)
  home.querySelector('#steps29 > section').innerHTML=steps29(flows29[tab])
  for(const button of home.querySelectorAll('.tabs29 button')){
   button.setAttribute('aria-pressed',String(button.dataset.a==='m29:tab:'+tab))
  }
 }
 showPhoto29(home,tab)
 home.querySelector('.tabs29 [aria-pressed="true"]').focus({preventScroll:true})
}

function choose29(a){
 const [,k,t]=a.split(':');
 if(k==='locate')return locate(true);

 if(k==='tab')return switchTab29(t)
 if(k==='go')return route29(t);
 if(k==='scrap'||k==='jobs')return route29('work',k);
 if(k==='driver')return showAccess('driver',true);
 if(k==='login')return showAccess('customer',true);

 if(k==='review'){
  landing29.review=(landing29.review+Number(t)+reviews29.length)%reviews29.length;el('review29').innerHTML=review29();return
 }
 if(k==='how'){
  el('steps29').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  el('steps29').querySelector('h2').focus({preventScroll:true})
 }
}

function publicNav26(){
 if(z.page==='start'){el('heading').innerHTML=mobileHome36()?head35():header29();return}
 el('heading').innerHTML=`<a class="invLogo26" href="/" aria-label="MoveAMotor home"></a><nav>${['how','client','trader','help','contact'].map(k=>publicLink('z:'+k,pub26[k],k===z.page?'now26':'')).join('')}</nav><div class="right26">${act26('join','Sign up','primary slim')}${icon('z:menu','bars','Website menu','menu26')}</div>`
}
function publicFooter26(){
 if(z.page==='start')return mobileHome36()?'':footer29();
 return `<footer class="foot26"><div><a class="invLogo26" href="/" aria-label="MoveAMotor home"></a><nav class="serviceLinks" aria-label="Vehicle services"><a href="/get-quotes">Transport quotes</a><a href="/scrap-my-car">Scrap my car</a><a href="/non-running-car-transport">Non-runner transport</a></nav>${['how','about','help','advertise','contact','terms','privacy','erase'].map(p=>publicLink('z:'+p,pub26[p],'link26')).join('')}</div></footer>`
}
const back26=()=>z.history.length?btn('z:back','Back','back26','backArrow'):'';
const anchors26=()=>`<div class="refs26"><b>Official guidance</b><a href="https://www.gov.uk/scrapped-and-written-off-vehicles" target="_blank" rel="noopener noreferrer">Scrapping your vehicle</a><a href="https://www.gov.uk/sold-bought-vehicle" target="_blank" rel="noopener noreferrer">DVLA transfers</a><a href="https://www.legislation.gov.uk/ukpga/1982/45/section/33A" target="_blank" rel="noopener noreferrer">Scottish metal dealers</a><a href="https://www.nidirect.gov.uk/articles/disposal-vehicle-end-its-life" target="_blank" rel="noopener noreferrer">Northern Ireland</a></div>`;
function legal26(k){
 const [title,sub,sections]=policy26[k],terms=k==='terms';
 const tabs=`<div class="docnav26">${btn('z:terms','Terms & Conditions',terms?'selected26':'')}${btn('z:privacy','Privacy Policy',terms?'':'selected26')}</div>`;
 return `<div class="paper26"><div class="docTop26">${back26()}<div class="spread"><span class="cap26">MoveAMotor legal</span>${flag26(terms?'Effective 14 December 2026':'Effective 23 December 2026','orange')}</div><h1>${title}</h1><p>${sub}</p>${tabs}${!terms&&window.MoveAMotorAds?'<button type="button" class="btn slim" data-ad-preferences>Cookie settings</button>':''}</div>
 <div class="docGrid26"><aside><h3>On this page</h3>${sections.map(([name],i)=>btn('z:read:'+i,`<span>${i+1}</span>${name}`,'index26')).join('')}</aside>
 <div class="article26"><div class="key26">${mark26(terms?'ok':'shield','green')}<div><h2>${terms?'Free for customers and transporters':'Your information'}</h2><p>${terms?'No subscriptions, commission or cancellation fines. You agree the price and pay each other directly. MoveAMotor never handles the money.':'We use your details to connect you with other members, manage your account and investigate reports. There is no payment account to set up.'}</p></div></div>
 <div class="spread summary26"><b>${terms?'Marketplace terms':'Privacy notice'}</b>${btn('z:expand','Expand all','link26')}</div>${sections.map(([name,...copy],i)=>`<details class="clause26" id="section26-${i}" ${i===(terms?1:0)?'open':''}><summary><span>${i+1}.</span>${name}${ic('down')}</summary><div>${copy.map(v=>'<p>'+v+'</p>').join('')}${terms&&i===6?anchors26():!terms&&i===8?'<a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener noreferrer">Contact the ICO</a>':''}</div></details>`).join('')}
 <div class="after26">${btn('z:contact','Contact support','btn slim','ticket')}${text26(terms?'privacy':'terms',terms?'Privacy Policy':'Terms & Conditions')}</div></div></div></div>`
}
const features26={
 start:['Vehicle transport, simplified.','Get quotes for your move or offers for a scrap vehicle. Talk directly to transporters across the UK.'],
 how:['How it works','Request a price, compare replies and agree everything directly with the other person.'],
 client:['Find a transporter','Compare transport quotes, check reviews and choose who to talk to. It’s free to request quotes.'],
 trader:['Find your next job','Browse jobs, quote for transport and make offers on scrap vehicles. No subscription or commission.'],
 about:['About MoveAMotor','We connect people who need a vehicle moved or collected for scrap with independent transporters and buyers across the UK.']
};
function publicPage26(){
 if(z.page==='start')return mobileHome36()?home35():home29();
 const p=z.page;
 if(policy26[p])return legal26(p);
 if(p==='advertise')return advertising?.page()||contact26()
 if(p==='contact')return contact26();
 if(p==='erase')return `<div class="paper26 shortPage26">${back26()}${summary26('Delete your account','You can request deletion from the website or app.')}<div class="block26 prose26"><h2>Before you leave</h2><p>Save any quotes, photos or messages you still need and contact anyone you have made an agreement with. Closing your account does not cancel an agreement.</p><p>Sign in and go to Account, then Delete account. If you cannot sign in, contact support from the email address you used to register. We may need to check your identity.</p><p>We remove or anonymise profile and account information no longer needed. Copies of conversations, reports and older records may remain where necessary. See the Privacy Policy for details.</p><div class="row">${act26('contact','Contact support','primary')}${text26('privacy','Privacy Policy')}</div></div></div>`;
 if(p==='help')return `<div class="paper26 shortPage26">${back26()}${summary26('Help centre','Answers for customers, transporters and scrap buyers.')}<div class="block26 faq26">${faq26.map(([q,a],i)=>`<details class="clause26" ${i===0?'open':''}><summary>${q}${ic('down')}</summary><div><p>${a}</p>${i===3?anchors26():''}</div></details>`).join('')}<div class="after26">${act26('contact','Contact support','primary')}${text26('terms','Terms & Conditions')}</div></div></div>`;
 const d=p==='trader',f=features26[p];
 const items=d?[['search','Find local jobs','Search by town, postcode or current location. Browse transport and scrap requests by collection date.'],['newQuotes','Send your price','Quote the total transport cost or offer a price to buy and collect a scrap vehicle. You can edit your price in Quotes.'],['newMessages','Talk directly','When a customer replies, the conversation moves to Messages. Agree the details, price and a lawful payment method together.']]:[['carCarrier','Request transport','Enter a collection window, route and vehicle details. Compare quotes in Messages.'],['recycle','Sell for scrap','Tell buyers if you have the V5C. The buyer collects and pays you the full agreed offer with no collection fee.'],['newMessages','Agree the details','Reply to anyone you like, check their details and agree a price and dates. Pay each other directly.']];
 return `<div class="paper26">${back26()}<section class="banner26 ${d?'dark26':''}"><div><h1>${f[0]}</h1><p>${f[1]}</p><div class="row">${act26(d?'jobs':'post',d?'Browse jobs':'Get quotes','primary lg')}${act26(d?'signup':'scrap',d?'Join for free':'Sell for scrap','glass lg')}</div></div></section>
 <h2 class="ht26">${d?'How to get started':'A free marketplace for vehicle transport'}</h2><div class="three26">${items.map(([i,h,b],n)=>`<section class="block26 prose26">${mark26(i,['blue','green','orange'][n])}<h3>${h}</h3><p>${b}</p></section>`).join('')}</div>
 <section class="block26 prose26 mt"><h2>${d?'Before you quote':'Before you agree'}</h2><p>${d?'Verify your email and confirm you have the required insurance and licences. Check you can lawfully collect, buy or transport each vehicle before you make an offer.':'Transporters confirm their own insurance and licences. Check cover and identity directly. Replying starts a conversation. It does not automatically book a service.'} MoveAMotor charges no commission or cancellation fine and does not handle payments.</p><div class="row">${text26('terms','Read the terms')}${text26('help','Visit the help centre')}</div></section></div>`
}
function contact26(formOnly=false){
 const form=`<form id="contact26" class="block26 prose26">
 <div class="two26"><label>Your name<input name="who" required maxlength="60" value="${esc(me?.name)}"></label><label>Email address<input name="email" required type="email" value="${loginEmail()}"></label></div>
 <div class="two26"><label>Enquiry type<select name="topic">${options(['Account access','Transport request','Quote or offer','Scrap listing','Safety concern','Review a restriction','Privacy or deletion','General enquiry'],'Transport request')}</select></label><label>Vehicle or reference (optional)<input name="ref" maxlength="70"></label></div>
 <label>Subject<input required name="subject" maxlength="100"></label><label>Message<textarea required name="message" maxlength="900" placeholder="Tell us how we can help."></textarea></label>
 <small>Do not enter payment details, passwords or security codes.</small><div class="row"><button class="btn primary">Send enquiry</button>${text26('privacy','Privacy Policy')}</div></form>`
 if(formOnly===true)return form
 return `<div class="paper26 shortPage26">${back26()}${summary26('Contact us','Ask about an account, request, quote, scrap offer or safety concern.')}${form}
 <div class="block26 prose26 mt"><h3>MoveAMotor Support</h3><p>support@moveamotor.co.uk</p><p>To report a specific message, open the conversation menu and select Report message. For a payment issue, contact the other party or your payment provider. We can investigate misuse of the marketplace.</p></div></div>`
}

function cmd26(a){
 const [,k,id,param]=a.split(':');
 if(k==='back')return prev26();

 if(k==='cancel')return closeModal();
 if(k==='menu')return modal('Website',`<div class="stack">${Object.entries(pub26).map(([key,title])=>btn('z:'+key,title+ic('right'),'row26 spread')).join('')}</div>`);
 if(k==='read'){const section=el('section26-'+id);section.open=true;section.scrollIntoView({block:'start'});section.querySelector('summary').focus({preventScroll:true});return}
 if(k==='expand'){const t=[...document.querySelectorAll('.clause26')],op=t.some(d=>!d.open);t.forEach(d=>d.open=op);syncExpand26();return}
 if(k==='join'||k==='signup')return beginSignup(k==='join'?'customer':'driver')
 if(['post','jobs','scrap'].includes(k))return route29(k==='post'?'move':k==='scrap'?'sell':'work');
 if(k==='filtered'){go26(id);z.filter=param;paint26();return}
 if(k==='deleteSupport'&&admin26())return confirmSupportDelete26(id)
 if(k==='undoSupport'&&admin26())return act(()=>restoreSupport26(id,param))
 if(k==='ask')return ask26(id,param);
 if(k==='reopen')return act(()=>decision(id,param,'Reopened',false));

 if(k==='tickets'){
  const list=z.tickets.filter(t=>t.by===user);
  return modal('My support enquiries',`<div class="stack">${list.map(t=>`<div class="quote26"><b>${esc(t.head)}</b><p>${esc(t.text)}</p>${t.response?`<b>MoveAMotor Support</b><p>${esc(t.response)}</p>`:''}${flag26(t.done?'Resolved':'Open',t.done?'green':'orange')}</div>`).join('')||'<p>You have no support enquiries.</p>'}${act26('contact','Contact support','primary')}</div>`)
 }
 if(k==='limit')return modal('Account access',`<div class="stack"><p>${id==='scrap'?'You can’t send new offers from this account at the moment.':(customer()?'Posting':'Quoting')+' is currently restricted on this account.'} Contact support to request a review.</p>${act26('contact:review','Contact support','primary')}</div>`);
 if(k==='noContact'){
  const explanation=id==='deleted'?'You deleted this conversation. It will appear in Messages again if the customer replies.':id==='scrap'?'You can’t send an offer or message for this vehicle. If you think there’s been a mistake, contact support.':'You can’t send a quote or message for this job. If you think there’s been a mistake, contact support.'
  return modal('Contact unavailable',`<div class="stack"><p>${explanation}</p>${act26('contact:access','Contact support','primary')}</div>`)
 }
 if(k==='contact'&&(id==='access'||id==='review')){
  go26('contact')
  el('contact26').elements.topic.value=id==='review'?'Review a restriction':'Account access'
  return
 }
 if(['case','ticket','review','offer','job','person','notes','settings'].includes(k)&&admin26())return adminDetail26(k,id);
 return go26(k)
}

function syncExpand26(){let s=document.querySelector('[data-a="z:expand"]');if(s)s.textContent=document.querySelector('.clause26:not([open])')?'Expand all':'Collapse all'}
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('clause26'))syncExpand26()},true);
document.addEventListener('input',e=>{if(e.target.id==='search26'){z.q=e.target.value;el('results26').innerHTML=results26();paintMaps()}});
document.addEventListener('change',e=>{if(e.target.id==='filter26'){z.filter=e.target.value;el('results26').innerHTML=results26();paintMaps()}});
const legalRow26=()=>`<div class="linksLegal26">${text26('help','Help & support')}${text26('tickets','My support enquiries')}${text26('terms','Terms & Conditions')}${text26('privacy','Privacy Policy')}${text26('erase','Deletion guide')}</div>`;

function positionVehicles31(){
 const panel=document.querySelector('.choiceBox31')?.closest('section'),scroll=el('scroll');
 if(!panel||!panel.offsetWidth||(mode!=='post'&&!combined56())||z.area!=='app')return;
 const shift=panel.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
 scroll.scrollTop+=shift-(el('site').clientWidth>760?22:10);
}
new ResizeObserver(()=>{
 if(z.area==='app'&&me&&!desktop?.enabled()&&!cd?.enabled())syncMobileHeader()
 else closeMobileMenu()
 syncDashboard56()
}).observe(el('site'));



// Keep the head in step with navigation that stays in the marketplace.
const publicInfo=JSON.parse(el('publicInfo')?.textContent||'null');
function updatePublicHead(){
 if(!publicInfo)return;
 const path=location.pathname;
 const page=web26()&&Object.hasOwn(publicInfo.pages,path)?publicInfo.pages[path]:null;
 const title=page?.title||'MoveAMotor | Your account';
 const description=page?.description||'Manage your UK transport quotes and scrap offers.';
 const url=page?publicInfo.origin+(path==='/'?'':path):'';
 document.title=title;
 function set(selector,tag,attrs,value){
  const previous=document.head.querySelector(selector);
  if(!value){previous?.remove();return}
  const node=previous||document.createElement(tag);
  for(const [key,v] of Object.entries(attrs))if(node.getAttribute(key)!==v)node.setAttribute(key,v);
  if(!previous)document.head.append(node)
 }
 function meta(name,value){
  const attr=name.startsWith('og:')?'property':'name';
  set('meta['+attr+'="'+name+'"]','meta',{[attr]:name,content:value},value)
 }
 meta('description',description);meta('og:title',title);meta('og:description',description);meta('og:url',url);
 meta('robots',page&&publicInfo.production?'index,follow,max-image-preview:large':'noindex,nofollow');
 set('link[rel=canonical]','link',{rel:'canonical',href:url},url);
 const schema=el('homeSchema');
 if(!page||path!=='/')schema?.remove();
 else if(!schema){
  const ld=document.createElement('script');ld.id='homeSchema';ld.type='application/ld+json';
  ld.textContent=JSON.stringify(publicInfo.home);document.head.append(ld)
 }
}
let serviceIntent='';
const publicRoutes={'/':'start','/terms':'terms','/privacy':'privacy','/help':'help','/advertise':'advertise','/contact':'contact','/about':'about','/for-customers':'client','/for-transporters':'trader','/how-it-works':'how','/delete-account':'erase'}
const apiPath='/api/market',firstName=()=>esc(me?.name.split(' ')[0]||''),fileUrl=id=>apiPath+'?file='+encodeURIComponent(id)
let nextMode='',busy=false,reading={},savedSettings='',recorded='',recordSession,refreshSeq=0
async function request(url,data,method='POST',signal){
 const opt={cache:'no-store',credentials:'same-origin',signal}
 if(data)Object.assign(opt,{method,headers:{'content-type':'application/json','x-moveamotor':'web'},body:JSON.stringify(data)})
 const res=await fetch(url,opt),r=await res.json().catch(()=>null)
 if(!res.ok||!r)throw Error(r?.error||'Please refresh and try again.')
 return r
}
const send=(action,d={})=>request(apiPath,{...d,action})
function errorNotice(e){
 let box=!el('overlay').hidden?el('dialog').querySelector('form'):el('main').querySelector('form')
 const msg=e.message||'Please refresh and try again.'
 if(box){
  let label=box.querySelector('.formError')
  if(!label){label=document.createElement('p');label.className='formError';label.role='alert';box.append(label)}
  label.textContent=msg;label.scrollIntoView({block:'nearest'})
 }
 toast(msg)
}
async function act(work){
 if(busy)return
 busy=true
 const form=document.activeElement?.closest('form'),buttons=[...(form?.querySelectorAll('button:not([type=button])')||[])].filter(b=>!b.disabled)
 buttons.forEach(b=>b.disabled=true)
 try{await work()}catch(e){errorNotice(e)}finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}
const advertising=window.createMarketAdvertising?.({esc,modal,send,refresh,render,toast})
const banner=key=>advertising?.banner(key)||''
const offersFor=trade=>advertising?.offers(trade)||''
// Compare the server representation before the view formats dates and flags.
let marketVersion=''
function versionOf(s){
 return JSON.stringify([s.today,s.jobs,s.quotes,s.blocks,s.settings,s.me?.messages,s.members,s.live?.topic])
}
function hydrate(s){
 nativeBinding=s.live?.topic||''
 inboxUpdates.configure(s)
 marketVersion=versionOf(s)
 advertising?.hydrate(s)
 today=s.today
 smsStats=s.smsUsage||null
 if(me&&me.id!==s.me?.id)clearMapMemory()
 me=s.me
 quoteTextsAvailable=!!(s.quoteTextsAvailable||me?.quoteTexts)
 if(!me)return
 user=me.id
 details64[user]=me
 members=Object.fromEntries(s.members.map(m=>[m.id,m]))
 people=Object.fromEntries(s.members.map(m=>[m.id,esc(m.name)]))
 z.existing=new Set(s.members.filter(m=>m.role!=='ADMIN').map(m=>m.id))
 z.restricted=Object.fromEntries(s.members.filter(m=>m.restricted).map(m=>[m.id,s.audit.find(a=>a.what.startsWith('person restricted · '+m.id))?.what||'Restricted']))
 directory=Object.fromEntries(s.members.map(m=>[m.id,[esc(m.town||'United Kingdom'),esc(m.bio||''),[]]]))
 z.hiddenReviews.clear();rev26=[]
 for(const r of s.reviews){
  const group=directory[r.owner]?.[2];if(!group)continue
  const row=r.row.map((s,i)=>i<3?esc(s):s),index=group.length
  group.push(row)
  if(!r.visible){z.hiddenReviews.add(r.owner+index);z.hiddenReviews.add(r.id)}
  rev26.push({id:r.owner,r:row,i:index,key:r.id})
 }
 z.cases=s.tickets.filter(t=>t.kind==='report')
 z.tickets=s.tickets.filter(t=>t.kind==='support')
 z.log=s.audit
 prefs[user]=me.daily?'Job summaries':'Off'
 blocked=new Set(s.blocks.map(pair=>pair.join('_')))
 jobs=s.jobs;quotes=s.quotes
 const p=s.settings||{}
 reading=p.read||{}
 removed=new Map((p.removed||[]).map(([key,v])=>[user+'_'+key,v]))
 favourites.clear();(p.favourites||[]).forEach(id=>favourites.add(user+'_'+id))
 listsByUser.set(user,p.lists||[])
 listNumber=Math.max(0,...customLists().map(l=>Number(l.key.slice(4))))
 z.mailPrefs=p.alerts||{n0:true,n1:true}
 for(const q of quotes){
  q.unread=q.incoming&&q.last>(reading[q.id]||0)?user:null
  q.sent=new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'}).format(new Date(q.last)).replace(' ','T')
 }
 savedSettings=settingsValue()
}
function settingsValue(){
 return JSON.stringify({read:reading,removed:[...removed].map(([k,v])=>[k.slice(user.length+1),v]),favourites:[...favourites].map(k=>k.slice(user.length+1)),lists:customLists(),alerts:z.mailPrefs})
}
let saveQueue=Promise.resolve()
function saveSettings(){
 if(!me)return
 const value=settingsValue()
 if(value===savedSettings)return
 savedSettings=value
 saveQueue=saveQueue.then(()=>send('settings',{settings:JSON.parse(value)})).catch(()=>{savedSettings='';toast('Unable to save your inbox preferences. Please refresh.')})
}
function markRead(q){reading[q.id]=q.last;saveSettings()}
async function refresh(){
 const n=++refreshSeq
 await saveQueue
 const s=await request(apiPath)
 if(n!==refreshSeq)return
 if(me&&me.id!==s.me?.id){location.replace('/login');return}
 hydrate(s)
}
function enter(k){
 if(!me)return showAccess()
 if(me.role==='ADMIN')return go26(location.hash==='#job-summary'||k==='job-summary'?'job-summary':location.hash==='#announcements'?'announcements':location.hash==='#analytics'||k==='analytics'?'analytics':'centre')
 z.area='app';z.page='app';z.history=[]
 const target=pushTarget()
 if(target)return showPushedChat(target)
 if(!customer()&&pendingAlert){
  const key=pendingAlert
  pendingAlert=''
  return loadJobAlert(key)
 }
 const screens=customer()?['home','mine','account','post','scrap','inbox']:['jobs','quotes','inbox','account','scrap']
 if(!customer()&&k==='email-preferences'){
  jump('account')
  return desktop?.enabled()?desktop.click('alerts'):pane('alerts')
 }
 jump(screens.includes(k)?k:screens[0])
 if(!customer()&&filter.near)findNear()
}
// Only mobile guests entering through the public customer actions start here.
let publishedRequest=''
function leaveGuest(){
 guest?.reset()
 pendingJoin=null;signup={};nextMode=''
}
function showGuest(screen,keep=false){
 z.area='app';z.page='app';z.history=[]
 if(screen==='guest')pendingJoin=null
 if(screen==='login62'||screen==='join'){
  const form=el('registerForm')||el('loginForm62')
  if(form){
   const fields=formdata(form)
   signup.email=fields.email; signup.name=fields.display??signup.name; signup.phone=fields.phone??signup.phone
  }
  pendingJoin=null
 }
 mode=screen;thread=false;focusId=0
 render(keep)
}
async function openPublished(result,scrap){
 publishedRequest=result.jobId||''
 try{window.MoveAMotorAds?.complete(scrap?'scrap':'transport')}catch{}
 leaveGuest()
 navigating=true
 if(result.signedIn===false){
  nextMode='mine';showAccess('customer',true)
  return toast('Your advert is live. Sign in to view it.')
 }
 // Never offer to submit again if only the snapshot failed after a commit.
 try{await refresh()}catch{return location.replace('/customer/requests')}
 if(!me)return location.replace('/customer/requests')
 enter('mine')
}
const guest=window.createMobileRequest?.({
 esc,ic,vehicleTypes,vehicles31,methods31,methodMarks31,why31,fits31,windowText,day,
 today:()=>today,modal,closeModal,photoData,openWindow,show:showGuest,
 leave(){leaveGuest();navigating=true;return me?enter('mine'):go26('start')},
 signedIn:()=>me,registration,checkEmail,
 async post(data){
  if(!me||!customer())throw Error('Please sign in as a customer.')
  const result=await send('post',data)
  return openPublished(result,data.scrap)
 }
})
function startGuest(scrap){
 serviceIntent='';pendingJoin=null
 signup={role:'customer',name:'',email:'',phone:'',sent:0}
 nextMode=scrap?'scrap':'post'
 guest.start(scrap)
}
function guestControls(a){
 if(!guest?.active)return false
 if(busy&&['gr:','fixEmail','resend'].some(prefix=>a.startsWith(prefix)))return true
 if(a.startsWith('gr:')){
  const [,code,num]=a.split(':')
  act(()=>guest.click(code,num,mode))
  return true
 }
 if(a==='fixEmail'||(a==='resend'&&!pendingJoin)){
  showGuest('join')
  if(a==='resend')toast('Confirm your account details to request a new code.')
  return true
 }
 return false
}
function publishedBanner(j){
 return '<div class="guestPublished" role="status">'+ic('ok')+'<div><b>Your advert is live</b><p>'+
  (j.scrap?'Offers':'Quotes')+' will appear in Messages.</p></div></div>'
}
function publishedDetails(j){
 const details=[j.type,j.run,j.scrap?j.keys:methodText31(j)].filter(Boolean)
 return '<details class="grPublishedDetails"><summary>Advert details</summary><p>'+
   esc(details.join(' · '))+'</p>'+(j.notes?'<p>'+esc(j.notes)+'</p>':'')+'</details>'
}

function route29(tab,kind){
 serviceIntent='';
 remember29()
 if(!me&&guest&&web26()&&z.page==='start'&&mobileHome36()&&['move','sell'].includes(tab))return startGuest(tab==='sell')
 const v=landing29[tab]
 nextMode=tab==='sell'?'scrap':tab==='work'?kind||v.kind||'jobs':'post'
 if(tab==='work')filter={...orig(),near:(v.near||'').trim(),within:v.within||'25 miles'}
 else if(tab==='sell')scrapDraft={from:v.from||'',type:v.type||'Car',v5:v.v5||''}
 else draft={from:v.from||'',to:v.to||'',type:v.type||'Car'}
 if(me)return enter(nextMode)
 showAccess(tab==='work'?'driver':'customer',false)
}
function outside(){
 activeAlert=null;pendingAlert=''
 mode='';user='';me=null;today=new Date().toISOString().slice(0,10)
 jobs=[];quotes=[];folder='all';query='';filter=orig();draft=null;typed={};photo='';voice=false;thread=false;jobFilter=0
}
function routeIn(){
 if(guest&&history.state?.guestRequest&&!me&&mobileHome36()){
  const saved=guest.restore(history.state)
  if(saved){
   signup={role:'customer',name:'',email:'',phone:'',sent:0,...saved.auth}
   nextMode=guest.scrap?'scrap':'post'
   return showGuest(saved.screen)
  }
 }
 if(guest?.active)leaveGuest()
 if(me&&history.state?.guestRequest)return enter('mine')
 desktop?.reset(history.state?.section)
 cd?.restore(history.state)
 const path=location.pathname.replace(/\/+$/,'')||'/'
 const params=new URLSearchParams(location.search)
 pendingAlert=path==='/transporter'&&/^[a-f0-9-]{36}$/i.test(params.get('a')||'')?params.get('a'):''
 const intent=params.get('request');
 serviceIntent=['/register','/login','/get-quotes','/scrap'].includes(path)&&['quote','non-running','scrap'].includes(intent)?intent:'';
 const role=(params.get('role')||'').toLowerCase()==='transporter'||path.startsWith('/transporter')?'driver':'customer'
 if(path==='/reset-password'||path==='/forgot-password'){
  if(me)go26('start');else showAccess(role,true)
  if(path==='/forgot-password')return me?enter('account'):action62('forgot62')
  return modal('Choose a new password',`<form id="newPass" class="stack"><label>New password<input name="password" type="password" autocomplete="new-password" required minlength="8"></label><button class="btn primary">Save password</button></form>`)
 }
 if(publicRoutes[path]&&(path!=='/'||!me))return go26(publicRoutes[path])
 nextMode=path==='/admin'&&location.hash==='#job-summary'?'job-summary':path==='/account'&&location.hash==='#email-preferences'?'email-preferences':path==='/admin'&&location.hash==='#analytics'?'analytics':path.includes('messages')?'inbox':path.includes('scrap')?'scrap':path.includes('account')?'account':path.includes('requests')?'mine':path.includes('get-quote')?'post':path.startsWith('/transporter/quotes')?'quotes':''
 if(serviceIntent){
  nextMode=serviceIntent==='scrap'?'scrap':'post';
  if(serviceIntent==='non-running'){
   const methods=(draft?.methods||[]).filter(v=>v==='Open transport'||v==='Enclosed transport');
   if(!methods.length)methods.push('Open transport');
   draft={...draft,run:'Non-running',method:methods[0],methods}
  }
 }
 if(me)return enter(nextMode)
 showAccess(role,!['/register','/get-quotes','/signup','/scrap'].includes(path))
}
function afterRender(){
 appView()
 inboxUpdates.view()
 const p=location.pathname
 if(p!=='/reset-password'&&p!=='/forgot-password'&&typeof history!=='undefined'){
   let url=web26()?Object.keys(publicRoutes).find(path=>publicRoutes[path]===z.page):admin26()?'/admin':inSignup()?(mode==='login62'?'/login':'/register'):({mine:'/customer/requests',home:'/customer',post:'/get-quotes',inbox:'/messages',profile:'/messages',account:'/account',jobs:'/transporter',quotes:'/transporter/quotes',scrap:'/scrap'})[mode]
   if(mode==='jobs'&&activeAlert&&url==='/transporter')url+='?a='+activeAlert.id
   if(guest?.active){guest.address(mode,signup);url=''}
   if(serviceIntent&&inSignup()&&!web26())url+='?request='+serviceIntent;
   else if(!inSignup())serviceIntent='';
   if(url&&p+location.search!==url&&(p!==url||serviceIntent)){if(navigating)history.replaceState(null,'',url);else history.pushState(null,'',url)}
   if(admin26()){
    const section=['analytics','announcements','job-summary'].includes(z.page)?'#'+z.page:''
    if(location.hash!==section)history.replaceState(null,'','/admin'+section)
   }
   navigating=false
   desktop?.rememberPage()
   cd?.rememberPage()
 }
 updatePublicHead()
 if(guest?.active&&mode==='guest')document.title=(guest.scrap?'Sell for scrap':'Get transport quotes')+' | MoveAMotor'
 try{
   const excluded=admin26()||me?.role==='ADMIN'||['/reset-password','/forgot-password'].includes(location.pathname)
   const name=web26()?z.page:mode==='guest'?(guest.scrap?'scrap':'post'):inSignup()?(mode==='login62'?'login':'register'):
     mode==='scrap'&&!customer()?'buy':mode==='account'&&!customer()?'business':
     combined56()?'home':['home','post','mine','jobs','quotes','inbox','profile','account','scrap'].includes(mode)?mode:'other'
   if(excluded)document.getElementById('mamAdChoice')?.remove()
   window.MoveAMotorUsage?.route(excluded?'':name,excluded)
   const internal=/(@.*(example[.](test|com|org)|[.]invalid|[.]test)$|(^|[+._-])(demo|qa|test|reviewer|apple-review|play-review)[.+_-])/i.test(me?.email||'')
   window.MoveAMotorAds?.route?.(name,excluded||internal)
 }catch{}
 saveSettings()
 paintMaps()
 if(web26()&&me)document.querySelectorAll('[data-a="m29:login"]').forEach(b=>b.textContent='My account')
}
// Keep customer portraits tied to this conversation, never the general member directory.
function conversationFace(q,size=''){
 const id=peer(q)
 return customer()?face(id,size):face(id,size,q.customerPhoto||null)
}
function facePhoto(id){
 return me?.role==='CUSTOMER'&&id===me.id?me.portrait:members[id]?.photo
}
function face(id,size='',src=facePhoto(id)){
 const initial=esc((members[id]?.name||'M').trim().charAt(0).toUpperCase())
 return `<span class="pf liveAvatar ${size}" role="img" aria-label="${people[id]||'Member'}">${src?'<img class="liveImage" alt="" data-initial="'+initial+'" src="'+esc(src)+'">':initial}</span>`
}
document.addEventListener('error',event=>{
 const img=event.target
 if(img instanceof HTMLImageElement&&img.matches('.liveAvatar > img[data-initial]'))img.replaceWith(img.dataset.initial)
},true)
// Shared by listing cards, conversations, quote dialogs and customer desktop.
const vehicleMarks={
 Car:'🚗',
 Van:'van.svg',
 Motorcycle:'🏍️',
 'Classic / prestige':'classic.svg',
 'Motorhome / campers':'camper.svg',
 'Caravan / trailers':'caravan.svg',
 'Plant / farm':'🚜',
 'Other vehicles':'🚛'
}
function vehicleMark(j){
 const category=vehicleTypeCategory(j.type)
 // SUVs share the Car category. Use the car icon unless the listing identifies an SUV.
 const suv=/^(suv|4x4)$/i.test(j.type)||(category==='Car'&&/\b(suv|4x4|land rover|range rover|evoque)\b/i.test(j.car))
 const icon=suv?'🚙':vehicleMarks[category]||vehicleMarks['Other vehicles']
 return icon.endsWith('.svg')?`<img src="/market/vehicles/${icon}" alt="" draggable="false">`:icon
}
function vehiclePlaceholder(j){
 const mark=vehicleMark(j)
 return `<span class="photo vehicleFallback" role="img" aria-label="${esc(j.car||vehicleTypeCategory(j.type)||'Vehicle')}, no photo uploaded"><span class="vehicleSymbol" aria-hidden="true">${mark}</span></span>`
}
function photoHtml(j){
 if(!j.image)return vehiclePlaceholder(j)
 return `<div class="photo customScrap" aria-label="${esc(j.car)}">${imgTag(j.image)}</div>`
}
function mapFrame(j,large=false){
 return `<span class="routeCanvas ${large?'routeLarge':''}" data-map="${esc(j.id)}" role="img" aria-label="Loading area map">${j.scrap?brandPin:ic('pin')}</span>`
}
function mapButton(j){
 return `<button type="button" class="map mapTap" data-a="road:${esc(j.id)}" aria-label="Enlarge ${j.scrap?'collection':'route'} map for ${esc(j.car)}">${mapFrame(j)}<i>${ic('expand')}</i></button>`
}
function listingPhoto(j){
 if(!(desktop?.enabled()||cd?.enabled())||!j.image||!el('overlay').hidden)return photoHtml(j)
 return `<button type="button" class="photo customScrap tdVehicle" data-a="vehiclePhoto:${esc(j.id)}" aria-label="Enlarge photo of ${esc(j.car)}">${imgTag(j.image)}</button>`
}
function thumb(j,zoom=false,showBadge=me?.role==='TRANSPORTER'){
 const scrap=j.scrap&&showBadge
 return `<div class="thumb">${zoom?listingPhoto(j):photoHtml(j)}${mapButton(j)}${scrap?scrapBadge():''}</div>`
}
const geoCache=new Map(),located=new Map()
// Keep a bounded set of public area centres across reloads in this tab.
// Full postcodes, device locations, addresses and job data stay out of storage.
const areaKey='moveamotor:area-centres:v1',areaTTL=6*60*60*1000
const areaCentres=new Map(),mapLayers=new Map()
function publicTerm(term){
 return /^[a-z]{1,2}\d[a-z\d]?$/i.test(term)||
  (/^[\p{L}][\p{L} .’'-]{1,69}$/u.test(term)&&term.toLowerCase()!=='current location')
}
function validCentre(lat,lon){
 return Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=49&&lat<=61&&lon>=-9&&lon<=2
}
try{
 const saved=JSON.parse(sessionStorage.getItem(areaKey)||'[]')
 if(Array.isArray(saved))for(const row of saved.slice(-96)){
  if(!Array.isArray(row))continue
  const [name,lat,lon,time]=row
  if(typeof name==='string'&&publicTerm(name)&&validCentre(lat,lon)&&Number.isFinite(time)&&time<=Date.now()&&Date.now()-time<areaTTL){
   areaCentres.set(norm(name),row)
  }
 }
}catch{/* Browsing with storage disabled still uses the in-memory caches. */}
let areaSave
function saveCentre(term,lat,lon,town){
 if(!publicTerm(term)||!validCentre(lat,lon))return
 areaCentres.set(norm(term),[term,lat,lon,Date.now(),town])
 if(areaCentres.size>96)areaCentres.delete(areaCentres.keys().next().value)
 clearTimeout(areaSave)
 areaSave=setTimeout(()=>{
  try{sessionStorage.setItem(areaKey,JSON.stringify([...areaCentres.values()]))}catch{}
 },150)
}
function clearMapMemory(){
 clearTimeout(areaSave)
 geoCache.clear();located.clear();mapLayers.clear();areaCentres.clear()
 try{sessionStorage.removeItem(areaKey)}catch{}
}
function locationTerms(raw){
 const value=raw.trim().replace(/,\s*(?:UK|United Kingdom|Great Britain|England|Scotland|Wales|Northern Ireland)\s*$/i,'')
 const code=value.match(/\b(?:GIR\s*0AA|[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2})\b/i)?.[0]||value.match(/\b[A-Z]{1,2}\d[A-Z\d]?$/i)?.[0]
 const names=value.replace(code||'','').split(',').map(p=>p.trim()).filter(t=>/^[\p{L}][\p{L} .’'-]{1,69}$/u.test(t)&&!/(?:\s(?:road|lane|street|close|avenue|drive|house|way|park|court|rd|st)|^uk)$/i.test(t))
 return [...new Set([...(code?[code.toUpperCase().replace(/\s/g,'')]:[]),...names.slice(-2)])]
}
async function coordinates(value){
 const key=norm(value||'')
 if(!key)return
 if(located.has(key))return located.get(key)
 for(const term of locationTerms(value)){
  const token=norm(term)
  let point=towns.find(t=>norm(t[0])===token||norm(t[1])===token)
  if(!point){
   const saved=areaCentres.get(token)
   if(saved&&Date.now()-saved[3]<areaTTL&&(saved[4]||!/[0-9]/.test(term))){
    const label=typeof saved[4]==='string'&&publicTerm(saved[4])?saved[4]:term
    point=[label,'',saved[1],saved[2]]
   }
  }
  if(!point){
   if(!geoCache.has(token)){
    const task=request(apiPath+'?near='+encodeURIComponent(term)).then(p=>{
     if(geoCache.get(token)!==task)return
     if(!Number.isFinite(p.lat)||!Number.isFinite(p.lon))throw Error()
     const label=typeof p.town==='string'&&publicTerm(p.town)?p.town:term
     saveCentre(term,p.lat,p.lon,label)
     return [label,'',p.lat,p.lon]
    }).catch(()=>{
     if(geoCache.get(token)===task)geoCache.delete(token)
    })
    geoCache.set(token,task)
   }
   point=await geoCache.get(token)
  }
  if(point){located.set(key,point);return point}
 }
}
// District or town for job thumbnails and all scrap pins, including enlarged scrap maps.
function listingArea(value){
 const terms=locationTerms(value||'')
 const code=terms[0]?.match(/^(GIR|[A-Z]{1,2}\d[A-Z\d]?)(?:\d[A-Z]{2})?$/i)
 return code?code[1].toUpperCase():terms.join(', ')
}
function enlargeMap(j){
 const pop=document.createElement('dialog')
 pop.className='routeDialog'
 pop.setAttribute('aria-labelledby','routeTitle')
 pop.innerHTML=`<header class="spread"><h2 id="routeTitle">${j.scrap?'Collection area':'Approximate route'}</h2><button type="button" aria-label="Close map">${ic('close')}</button></header>
  <div class="routeLabel">${j.scrap?brandPin:'<b>A</b>'}${esc(j.scrap?listingArea(j.from)||'Collection area unavailable':j.from)}</div>${j.scrap?'':`<div class="routeLabel destination"><b>B</b>${esc(j.to)}</div>`}
  ${mapFrame(j,true)}
  <p>${j.scrap?'Approximate collection area.':'The dotted line connects the two areas and does not follow roads.'}</p>
  <div class="routeCredits"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> · <a href="https://postcodes.io/docs/licences/" target="_blank" rel="noreferrer">Location data credits</a></div>`
 pop.querySelector('button').onclick=()=>pop.close()
 pop.onclick=e=>{if(e.target===pop)pop.close()}
 pop.onclose=()=>{pop.remove();paintMaps()}
 el('site').append(pop);pop.showModal();paintMaps()
}
function drawArea(target,j,a,b){
 const w=target.clientWidth,h=target.clientHeight
 if(!w||!h||!target.isConnected)return
 const large=target.classList.contains('routeLarge')
 const label=j.scrap?'Collection map':'Route map'
 const compact=w<100||h<74
 function fallback(){
  target.classList.add('routeFallback')
  target.setAttribute('aria-label',label+' unavailable')
  target.innerHTML=(j.scrap?brandPin:ic('pin'))+'<span>'+(compact?'Map':large?'Map unavailable. Check the locations above or try again.':'View area')+'</span>'
 }
 if(!a||!b)return fallback()
 const project=p=>[(p[3]+180)/360,(1-Math.asinh(Math.tan(p[2]*Math.PI/180))/Math.PI)/2]
 const [x,y]=project(a),[u,v]=project(b)
 const margin=large?58:compact?12:22,credit=j.scrap?0:compact?9:14
 const fit=Math.min(Math.max(6,w-2*margin)/Math.abs(u-x),Math.max(6,h-credit-2*margin)/Math.abs(v-y))
 const zoom=Math.max(3,Math.min(large?13:11,Math.floor(Math.log2(fit/256))))
 const scale=256*2**zoom,ox=Math.round((x+u)*scale/2-w/2),oy=Math.round((y+v)*scale/2-(h-credit)/2)
 const ax=x*scale-ox,ay=y*scale-oy,bx=u*scale-ox,by=v*scale-oy
 const together=Math.hypot(bx-ax,by-ay)<(large?31:compact?13:19)
 const pin=(px,py,s)=>`<span class="areaPoint ${s==='B'?'endPoint':''}" style="left:${px}px;top:${py}px">${s}</span>`
 const path=`<svg aria-hidden="true" class="routeLine" viewBox="0 0 ${w} ${h}"><path d="M${ax} ${ay}L${bx} ${by}" stroke="white" stroke-width="${large?6:4}"/><path d="M${ax} ${ay}L${bx} ${by}" stroke="#0a438c" stroke-width="${large?4:2.5}" stroke-linecap="round" stroke-dasharray="${large?'6 7':'3 4'}"/></svg>`
 target.classList.remove('routeFallback')
 target.classList.toggle('miniMap',compact)
 target.setAttribute('aria-label','Loading '+label.toLowerCase())
 target.innerHTML=`<span class="areaTiles"></span>${j.scrap?collectionPin:together?pin(w/2,(h-credit)/2,'A/B'):path+pin(ax,ay,'A')+pin(bx,by,'B')}<span class="osmCredit">© OpenStreetMap</span>`
 const layer=target.firstElementChild
 // Only reuse the tile layer for this exact crop. Draw the current pins,
 // line and attribution above it every time, even if two jobs share a map.
 const key=[zoom,ox,oy,w,h].join('/')
 const saved=!large&&mapLayers.get(key)
 if(saved&&!saved.isConnected){
  mapLayers.delete(key)
  layer.replaceWith(saved)
  mapLayers.set(key,saved)
  target.setAttribute('aria-label',label+' loaded')
  return
 }
 let pending=0,failed=false
 function ready(error){
  failed=failed||error
  if(--pending||!layer.isConnected)return
  if(failed)return fallback()
  if(!large){
   mapLayers.delete(key)
   mapLayers.set(key,layer)
   if(mapLayers.size>16)mapLayers.delete(mapLayers.keys().next().value)
  }
  target.setAttribute('aria-label',label+' loaded')
 }
 for(let ix=Math.floor(ox/256);ix*256<ox+w;ix++){
  for(let iy=Math.floor(oy/256);iy*256<oy+h;iy++){
   const img=new Image()
   pending++;img.alt='';img.decoding='async';img.referrerPolicy='strict-origin-when-cross-origin'
   img.style.left=ix*256-ox+'px';img.style.top=iy*256-oy+'px'
   img.onload=img.onerror=e=>{
    img.onload=img.onerror=null
    ready(e.type==='error')
   }
   img.src=`https://tile.openstreetmap.org/${zoom}/${ix}/${iy}.png`
   layer.append(img)
  }
 }
 if(large){
  const coords=p=>p.slice(2).map(n=>n.toFixed(3)).join(',')
  const url=j.scrap?'https://www.openstreetmap.org/#map=12/'+coords(a).replace(',','/'):'https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route='+coords(a)+';'+coords(b)
  const pop=target.closest('dialog')
  pop.querySelector('.routeExternal')?.remove()
  pop.querySelector('.routeCredits').insertAdjacentHTML('beforebegin',`<a class="btn primary routeExternal" href="${url}" target="_blank" rel="noreferrer">${j.scrap?'Explore collection area':'View road directions'}</a>`)
 }
}
const mapSizes=new ResizeObserver(entries=>{
 for(const {target} of entries)target.redrawMap?.()
})
// Use the public Live jobs artwork for the rectangular card only. The
// enlarged map keeps its detailed tiles and independent directions link.
async function listingCentre(raw){
 const area=listingArea(raw)
 const point=await coordinates(area)
 if(point)return point
 // A district may be unavailable while a named town can still be resolved.
 if(/^[A-Z]{1,2}\d[A-Z\d]?$/i.test(area)){
  const names=locationTerms(raw).slice(1)
  if(names.length)return coordinates(names.join(', '))
 }
}
let labelMeasure
function drawJobTowns(target,a,b){
 if(!a||!b){
  target.classList.add('routeFallback')
  target.setAttribute('aria-label','Route map unavailable')
  target.innerHTML=ic('pin')+'<span>View route</span>'
  return
 }
 const width=target.clientWidth,height=target.clientHeight
 if(!width||!height)return
 // Use one scale for both axes so the map and pin positions stay aligned.
 const w=180,h=Math.round(w*height/width),size=width>=166?14:width>=120?16:17
 const project=point=>[(point[3]+13)*59,(63-point[2])*100]
 const [x,y]=project(a),[u,v]=project(b)
 const distance=Math.hypot(u-x,v-y)
 const tall=Math.abs(v-y)>Math.abs(u-x)
 const spread=tall?h*.41:w*.53
 const scale=Math.min(2,spread/(distance||1),Math.max(10,h-2*(size+26))/(Math.abs(v-y)||1))
 const left=w/2-(x+u)*scale/2,top=h/2+2-(y+v)*scale/2
 const near=distance*scale<27
 const points=near?[[w/2,h/2],[w/2,h/2]]:[[x,y],[u,v]].map(([cx,cy])=>[cx*scale+left,cy*scale+top])
 const path='M'+points[0].join(' ')+'L'+points[1].join(' ')
 const route=near?'':'<path d="'+path+'" stroke="white" stroke-width="5"/><path d="'+path+'" stroke="#164981" stroke-width="2.5" stroke-dasharray="3 5" stroke-linecap="round"/>'
 const aboveFirst=points[0][1]<points[1][1]-0.5
 const content=points.map(([px,py],i)=>{
  const title=(i?b:a)[0]
  if(near&&i&&norm(a[0])===norm(b[0]))return ''
  const marker=near&&i?'':'<g transform="translate('+px+' '+py+')"><path d="M0 13Q-10 3-10-2A10 10 0 1 1 10-2Q10 3 0 13Z" stroke="white" stroke-width="2" fill="'+(i?'#f97316':'#105292')+'"/><text y="2" fill="white" font-size="'+(near?8:11)+'">'+(near?'A/B':i?'B':'A')+'</text></g>'
  const above=i?!aboveFirst:aboveFirst
  const ly=py+(above?-20:15+size)
  // Reserve the top right corner for the enlarge button. Long names
  // remain in full in the adjacent route text and in the map dialog.
  const edge=ly-size<28*w/width?w-29*w/width:w
  const label=title.length>23?title.slice(0,22)+'…':title
  labelMeasure??=document.createElement('canvas').getContext('2d')
  if(labelMeasure)labelMeasure.font='bold '+size+'px Arial'
  const measured=labelMeasure?.measureText(label).width||label.length*size*.6
  const span=Math.min(measured,edge-10)
  const lx=Math.max(5+span/2,Math.min(edge-5-span/2,tall?w/2:px))
  const fit=measured>span?' textLength="'+span+'" lengthAdjust="spacingAndGlyphs"':''
  return marker+'<text x="'+lx+'" y="'+ly+'" font-size="'+size+'"'+fit+' fill="#102d4c" stroke="white" stroke-width="4" paint-order="stroke" stroke-linejoin="round">'+esc(label)+'</text>'
 }).join('')
 target.classList.add('jobTowns')
 target.setAttribute('aria-label','Route map loaded')
 target.innerHTML='<img class="townBase" src="/market/job-areas.svg" alt="" draggable="false" style="width:'+100*1121*scale/w+'%;left:'+100*left/w+'%;top:'+100*top/h+'%">'+
  '<svg aria-hidden="true" viewBox="0 0 '+w+' '+h+'" font-family="Arial,sans-serif" font-weight="700" text-anchor="middle">'+route+content+'</svg>'
}
// Scrap thumbnails have one collection point. Use the same local map as
// Available jobs and keep the detailed map for the enlarged view.
function drawScrapTown(target,point){
 if(!point){
  target.classList.add('routeFallback')
  target.setAttribute('aria-label','Collection map unavailable')
  target.innerHTML=brandPin+'<span>View area</span>'
  return
 }
 const [name,,lat,lon]=point
 const label=publicTerm(name)&&!/[0-9]/.test(name)?name:'Collection area'
 const x=(lon+13)*59,y=(63-lat)*100,scale=1.13
 target.classList.add('scrapTown')
 target.setAttribute('aria-label','Collection area: '+label)
 target.innerHTML='<img class="townBase" alt="" draggable="false" src="/market/job-areas.svg" style="width:'+1121*scale+'%;left:'+(50-x*scale)+'%;top:calc(52% - '+y*scale+'cqw)">'+
  collectionPin+'<b>'+esc(label)+'</b>'
}
const listingCards='.newrow,.scrapCard,.quoteItem,.requestListing'
async function showMap(target){
 if(!target.isConnected||target.preparingMap)return
 if(target.redrawMap){mapSizes.observe(target);return}
 const j=jobs.find(x=>x.id===target.dataset.map)
 if(!j)return
 target.preparingMap=true
 try{
  const preview=target.closest(listingCards)
  if(j.scrap&&preview){
   const point=await listingCentre(j.from)
   if(target.isConnected)drawScrapTown(target,point)
   return
  }
  const locate=preview?listingCentre:coordinates
  const [a,b]=j.scrap?[await coordinates(listingArea(j.from))]:await Promise.all([locate(j.from),locate(j.to)])
  if(!target.isConnected)return
  let size=''
  target.redrawMap=()=>{
   const next=target.clientWidth+'x'+target.clientHeight
   if(next===size)return
   size=next
   if(preview)drawJobTowns(target,a,b)
   else drawArea(target,j,a,j.scrap?a:b)
  }
  mapSizes.observe(target)
  target.redrawMap()
 }finally{target.preparingMap=false}
}
function onMapVisible(entries,observer){
 for(const {target,isIntersecting} of entries){
  if(!isIntersecting)continue
  observer.unobserve(target)
  void showMap(target)
 }
}
// Lists scroll inside #scroll. Keep the look-ahead to about one card.
// Dialogs and other small maps retain ordinary visibility-based loading.
const listMaps=new IntersectionObserver(onMapVisible,{root:el('scroll'),rootMargin:'340px 0px'})
const watchMaps=new IntersectionObserver(onMapVisible)
function paintMaps(){
 watchMaps.disconnect();listMaps.disconnect();mapSizes.disconnect()
 // Release the old cards around retained image layers after a list re-render.
 for(const layer of mapLayers.values())if(!layer.isConnected)layer.remove()
 const scroll=el('scroll')
 const listing=mode==='jobs'||mode==='scrap'||mode==='quotes'||mode==='mine'
 let viewport,checked=0
 for(const t of document.querySelectorAll('[data-map]')){
  if(!listing||!scroll.contains(t)||!t.closest(listingCards)){
   watchMaps.observe(t)
   continue
  }
  // Start the first visible requests before the observer's first frame.
  if(checked++<4&&scroll.scrollTop===0){
   viewport??=scroll.getBoundingClientRect()
   const box=t.getBoundingClientRect()
   if(box.height&&box.top<viewport.bottom&&box.bottom>viewport.top){void showMap(t);continue}
  }
  listMaps.observe(t)
 }
}

async function findNear(){
 const near=filter.near
 if(!near)return
 await Promise.all([near,...new Set(openJobs().map(j=>j.from))].map(coordinates))
 if(filter.near===near&&['jobs','scrap'].includes(mode)&&el('overlay').hidden)render(true)
}
function locate(home){
 if(!navigator.geolocation)return toast('Enter your town or postcode instead.')
 navigator.geolocation.getCurrentPosition(({coords})=>{
   const k='Current location'
   towns.unshift([k,'',coords.latitude,coords.longitude])
   if(home){if(el('town29')){el('town29').value=k;remember29()}return}
   usingGPS=true;filter.near=k;render(true);findNear()
 },()=>toast('Location unavailable. Enter your town or postcode.'),{timeout:10000})
}

const fieldInput=(name,label,value='',type='text',extra='required')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`
const liveForm=(name,fields,submit='Save changes')=>`<form id="${name}" class="stack">${fields}<button class="btn primary">${submit}</button></form>`
const passInput=()=>fieldInput('password','Current password','','password')
const pinInput=()=>fieldInput('code','Six-digit code','','text','inputmode="numeric" maxlength="6" pattern="[0-9]{6}" autocomplete="one-time-code" required')
function pane(id){
 if(['help','privacy','terms','contact','tickets'].includes(id))return cmd26('z:'+id)
 if(!me)return
 if(id==='photo')return mobilePhotoPicker()
 const m=members[user]
 const panels={
  personal:['Personal details',liveForm('details',fieldInput('name','Name',me.name,'text','required maxlength="56" minlength="2"')+fieldInput('phone','Contact number',me.phone,'tel')+'<p>'+loginEmail()+'</p>')],
  security:['Login & security',loginEmail()+btn('profilepane:email','Change email','btn','mail')+btn('profilepane:password','Change password','btn','lock')],
  email:['Change email',liveForm('changeEmail',fieldInput('email','New email address','','email')+passInput(),'Send verification code')],
  password:['Change password',liveForm('password',fieldInput('currentPassword','Current password','','password')+fieldInput('newPassword','New password','','password','required minlength="8"')+fieldInput('confirmPassword','Confirm password','','password'))],
  business:['Business & photos',face(user)+btn('profilepane:photo','Change photo','btn','camera')+liveForm('profile',fieldInput('business','Business name',m.name)+fieldInput('town','Town or service area',m.town,'text','maxlength="75"')+`<label>About your business<textarea name="bio" maxlength="600">${esc(m.bio)}</textarea></label>`)],
  alerts:['Messages &amp; alerts','<p>Changes are saved automatically.</p>'+messageControls()],
  insurance:['Insurance declaration',me.declared?note('Declaration recorded','You’re responsible for the licences and insurance you need for each job.','shield'):liveForm('declare','<label class="flex"><input type="checkbox" name="agree" required>I confirm I hold and will maintain the licences and insurance needed for each job I accept, including cover for the customer’s vehicle while I drive or carry it.</label>','Confirm declaration')],
  signout:['Sign out',`<p>End your session on this device?</p>${btn('logout','Sign out','btn primary')}`],
  delete:['Delete account',liveForm('eraseAccount','<p>Save what you need first. Deleting your account permanently removes access and does not cancel private agreements. Remove open requests before continuing.</p>'+act26('erase','Read deletion guide')+passInput()+fieldInput('confirmation','Type DELETE to confirm','','text','required pattern="DELETE"'),'Permanently delete account')]
 }
 if(!panels[id])return
 modal(panels[id][0],'<div class="stack">'+panels[id][1]+btn('close','Back to account','btn')+'</div>')
}
let pendingJoin=null,emailChange=null
async function issue(){
 if(!pendingJoin)return jump('join')
 const draft=pendingJoin
 const r=await send('register',pendingJoin)
 if(pendingJoin!==draft)return
 signup.channel=r.channel;signup.fallback=r.fallback;signup.challenge=r.challenge;signup.sent++
 jump('verify')
}
async function submitWithProgress(f,d){
 const label=guest?.active&&({registerForm:'Sending code…',codeForm:'Verifying & publishing…'})[f.id]
 const button=label&&f.querySelector('.submit62,#checkCode')
 if(!button)return submitLive(f,d)
 const original=button.innerHTML
 button.textContent=label
 button.setAttribute('aria-busy','true')
 try{return await submitLive(f,d)}
 finally{
  button.removeAttribute('aria-busy')
  if(button.isConnected)button.innerHTML=original
 }
}
async function submitLive(f,d){
 const id=f.dataset.id,q=quotes.find(a=>a.id===id)
 if(f.id==='registerForm'||f.id==='loginForm62'){
  const errors=[...f.querySelectorAll('input[required]')].filter(i=>!check62(i))
  if(errors.length)return errors[0].focus()
  if(f.id==='loginForm62'){
   const button=f.querySelector('.submit62')
   const label=button.textContent
   button.textContent='Signing in…'
   try{
    const r=await request('/api/auth/login',{email:d.email,password:d.password})
    if(r.role==='CUSTOMER'){
     const small=el('site').clientWidth<=760
     if(!nextMode||nextMode==='home'||(small&&nextMode==='post'))warmImage(small?'intro.webp':'customer.webp')
    }
    await refresh()
    if(!me)throw Error('Please allow cookies to sign in.')
    signup={};pendingJoin=null
    if(guest?.active){
     if(customer())return showGuest('guest')
     leaveGuest();enter();return toast('Sign in as a customer to publish a request.')
    }
    return enter(nextMode)
   }finally{if(button.isConnected)button.textContent=label}
  }
  Object.assign(signup,{name:d.display.trim(),email:d.email.trim(),phone:d.phone.trim(),useEmail:!!d.useEmail,terms:!!d.agree})
  pendingJoin={...d,serviceTexts:signup.serviceTexts!==false,useEmail:!!d.useEmail,role:signup.role==='driver'?'TRANSPORTER':'CUSTOMER',agree:!!d.agree}
  return issue()
 }
 if(f.id==='codeForm'){
  const firstListing=guest?.active&&signup.role==='customer'?guest.payload():undefined
  const result=await send('verify',{code:d.code,email:signup.email,challenge:signup.challenge,firstListing})
  if(result.verified&&(pendingJoin||firstListing)){
   try{window.MoveAMotorAds?.complete(pendingJoin?.role||'CUSTOMER')}catch{}
  }
  pendingJoin=null
  if(firstListing&&result.verified&&result.jobId)return openPublished(result,firstListing.scrap)
  if(firstListing)leaveGuest()
  if(!result.signedIn){showAccess(signup.role,true);return toast('Verified. Sign in to continue.')}
  signup.passed=true;await refresh();return jump('verified')
 }
 if(f.id==='recover62'){
  const address=d.email.trim()
  if(!address.includes('@')&&quoteTextsAvailable){
   const {challenge}=await send('recoverMobile',{phone:address})
   resetProof={phone:address,challenge}
   return modal('Reset with a text code',liveForm('resetMobile','<p>If this number is verified, we’ll send a six-digit code. It expires in 10 minutes.</p>'+pinInput()+fieldInput('password','New password','','password','required minlength="8" maxlength="72" autocomplete="new-password"'),'Reset password')+
    '<p class="smsHelp">No text? Wait one minute before trying again, or use your verified email.</p><div class="smsActions">'+btn('mobileReset','Try again','btn light')+btn('emailReset','Use email','btn light')+'</div>')
  }
  await request('/api/auth/password-reset',{email:address})
  return modal('Check your email','<p>If your email is verified, we’ll send you a link to reset your password.</p>')
 }
 if(f.id==='resetMobile'){
  await send('resetMobile',{...resetProof,code:d.code,password:d.password})
  resetProof=null
  return modal('Password updated','<p>Sign in with your new password.</p><a class="btn primary" href="/login">Sign in</a>')
 }
 if(f.id==='backupPin'){
  await send('verifyBackup',{code:d.code})
  closeModal();await refresh();render(true);return toast('Backup email verified.')
 }
 if(f.id==='mobileSetup'){
  const {challenge}=await send('addMobile',d)
  mobileProof={challenge}
  return modal('Confirm your mobile',liveForm('mobilePin','<p>Enter the code sent to '+esc(d.phone)+'. It expires in 10 minutes.</p>'+pinInput(),'Verify mobile')+'<p class="smsHelp">Wait one minute before requesting another code.</p>'+btn('mobileSetup','Check number or resend','btn light'))
 }
 if(f.id==='mobilePin'){
  await send('verifyMobile',{...mobileProof,code:d.code})
  mobileProof=null;closeModal();await refresh();render(true);return toast('Mobile verified.')
 }
 if(f.id==='newPass'){
  await request('/api/auth/password-reset',{password:d.password,token:new URLSearchParams(location.search).get('token')},'PATCH')
  location.replace('/login');return
 }
 if(f.id==='changeEmail'){
  const {challenge}=await send('changeEmail',d)
  emailChange={email:d.email,challenge}
  return modal('Verify your new email',liveForm('confirmChange','<p>Enter the code sent to '+esc(d.email)+'</p>'+pinInput(),'Verify email'))
 }
 if(f.id==='confirmChange'){
  await send('verify',{...emailChange,code:d.code})
  emailChange=null;location.replace('/account');return
 }
 if(f.id==='password'){
  await request('/api/account/password',d,'PUT')
  closeModal();return toast('Your password has been updated.')
 }
 if(f.id==='eraseAccount'){
  const receipt=await request('/api/account/close',d)
  location.replace('/delete-account/receipt#'+encodeURIComponent(receipt.receiptToken));return
 }
 if(['desktopProfile','desktopBusiness','profile','alerts','declare','details'].includes(f.id)){
  await send(f.id,f.id==='alerts'?{daily:d.daily==='Job summaries'}:d)
  await refresh()
  const inline=f.hasAttribute('data-editing')
  if(inline)f.removeAttribute('data-editing')
  render(true)
  if(inline)document.querySelector('#main [data-overview="'+f.id+'"] button')?.focus({preventScroll:true})
  return toast('Saved.')
 }
 if(f.id==='advertEnquiry')return advertising?.submitEnquiry(d)
 if(f.id==='placementForm'&&admin26())return advertising?.save(f,d)
 if(f.id==='contact26'){
  await send('contact',d);if(me)await refresh()
  f.reset();return modal('Enquiry received','<p>Your enquiry is now in the MoveAMotor support inbox.</p>')
 }
 if(f.id==='post'){
  const scrap=!!f.dataset.scrap
  const desktopPost=cd?.enabled()
  if(f.dataset.combined&&el('vehicle56').hidden)return expand56(true)
  if(!scrap&&!fits31(d))throw Error('Check the vehicle, running condition and transport type.')
  if(!d.date||!d.end||d.end<d.date||d.date<today)return openWindow()
  const posted=await send('post',{...d,scrap,image:scrap?scrapImage:photo})
  if(posted.ok)window.MoveAMotorAds?.complete(scrap?'scrap':'transport')
  if(scrap){scrapImage='';scrapPic='blank';scrapDraft=null}
  else{photo='';draft=null;vehicleOpen56=false}
  await refresh()
  // A photo upload can finish after the customer has moved to a different page.
  if(!desktopPost||mode===(scrap?'scrap':'post'))jump('mine')
  else if(mode==='mine'||mode==='home')render(true)
  return toast(scrap?'Scrap listing published.':'Quote request published.')
 }
 if(f.id==='bid'){
  if(recordSession)throw Error('Finish recording before sending.')
  const inline=bidNote?.form===f?bidNote:null
  const audio=inline?inline.value():recorded
  const edit=f.dataset.edit
  const keepVoice=inline?inline.keepVoice():!f.querySelector('[name=removeVoice]')?.checked
  await send('bid',{...d,id,edit,revision:quotes.find(a=>a.id===edit)?.revisionIndex,audio,keepVoice})
  clearRecord();await refresh();desktop?.clearTab();jump('quotes');return toast(edit?'Price updated.':'Sent to the customer’s Messages.')
 }
 if(f.id==='reply'||f.id==='sendPhotoForm'){
  const picture=f.id==='sendPhotoForm'?staged?.pic:null
  return replyLive(q,{picture,text:d.msg||d.caption||''})
 }
 if(f.id==='reportForm'){
  const item=reportOptions(q).find(m=>m.idx===Number(d.entry))
  if(!item)return
  await send('report',{...d,id,message:item.id});await refresh();closeModal();return toast('Message reported to MoveAMotor.')
 }
 if(f.id==='settings26'){
  z.mailPrefs={n0:!!d.n0,n1:!!d.n1}
  saveSettings();await saveQueue;closeModal();return
 }
 if(f.id==='respond26')return decision('ticket',f.dataset.ref,d.answer,true)
 if(f.id==='decision26'){
  const {kind,ref}=f.dataset
  return decision(kind,ref,d.reason,kind==='job'?!jobs.find(j=>j.id===ref).hiddenByAdmin:kind==='person'?!z.restricted[ref]:kind==='review'?!z.hiddenReviews.has(ref):true)
 }
}
async function decision(kind,ref,reason,next){
 const id=kind==='case'?z.cases[+ref].id:ref
 const r=await send('moderate',{kind,id,reason,next})
 await refresh();render(true)
 toast(r.delivered===false?'Reply saved. Email delivery failed.':'Saved.')
}
async function sendChatVoice(form,audio,voiceKey,signal){
 const id=form.dataset.id,q=quotes.find(x=>x.id===id)
 if(!form.isConnected||focusId!==id||!canSend(q))throw Error('Messaging is unavailable in this conversation.')
 const revision=q.revisionIndex
 await request(apiPath,{action:'reply',id,revision,audio,voiceKey},'POST',signal)
 // Once acknowledged, a failed refresh must never be treated as a failed send.
 if(!form.isConnected)return
 const n=++refreshSeq
 try{
  const s=await request(apiPath,undefined,'GET',signal)
  if(!form.isConnected||n!==refreshSeq)return
  if(me?.id!==s.me?.id)return location.replace('/login')
  hydrate(s)
  focusId=id;thread=true;query='';folder='all'
  render(true)
 }catch{if(form.isConnected)toast('Voice note sent. Refresh to see it here.')}
}
async function replyLive(q,payload){
 if(!canSend(q))return
 await send('reply',{...payload,id:q.id,revision:q.revisionIndex})
 typed[draftsKey(q)]='';focusId=q.id;voice=false;thread=true;query='';folder='all'
 clearRecord();await refresh();render(true)
}
function warmImage(name){
 const image=new Image()
 image.src='/market/'+name
}
async function signOut(button){
 const label=button.textContent
 button.disabled=true
 button.textContent='Signing out…'
 if(mobileHome36())warmImage('mobileLogo.svg')
 warmImage(mobileHome36()?'seaside.webp':flows29.move.photo)
 try{
  await saveQueue
  const response=await fetch('/api/auth/logout',{method:'POST',headers:{'x-moveamotor-return':'json'}})
  if(!response.ok||!(await response.json()).signedOut)throw Error('Unable to sign out. Please try again.')
  clearMapMemory()
  location.replace('/')
 }catch(error){
  button.disabled=false
  button.textContent=label
  throw error
 }
}
function liveClick(k,id,q,j,b){
 if(k==='road'&&j){enlargeMap(j);return true}
 if(k==='editD'){accountEditor();return true}
 if(k==='imageD'){if(id==='avatar')mobilePhotoPicker();else chooseFile('newPhoto',id);return true}
 if(k==='manageD'){modal('Business and declaration','<div class="stack">'+btn('editD','Edit business details','btn','officeD')+btn('profilepane:insurance','Insurance declaration','btn','shield')+'</div>');return true}
 if(k==='supportD'){modal('Help & support','<div class="stack">'+btn('z:help','Help & support','btn','help')+btn('z:tickets','My support enquiries','btn','ticket')+btn('z:contact','Contact us','btn','mail')+'</div>');return true}
 if(k==='finishJoin'){enter(nextMode);return true}
 if(k==='resend'){act(issue);return true}
 if(k==='logout'){act(()=>signOut(b));return true}
 if(k==='bid'||k==='editQuote'){
  if(!me?.declared){pane('insurance');return true}
  clearRecord()
 }
 if(['withdraw','undoWithdraw','confirmDelete','restoreRequest'].includes(k)){
  const a={withdraw:'withdrawBid',undoWithdraw:'restoreBid',confirmDelete:'withdraw',restoreRequest:'restore'}[k]
  act(async()=>{
   await send(a,{id})
   await refresh();render(true)
   const undo=k==='withdraw'?'undoWithdraw':k==='confirmDelete'?'restoreRequest':null
   toast(undo?'Removed.':'Restored.',undo?undo+':'+id:'','Undo')
  })
  return true
 }
 if(k==='changeBlock'||k==='freeUser'){
  const undo=k==='freeUser'||iBlocked(q)
  act(async()=>{await send(undo?'unblock':'block',{id:k==='freeUser'?id:undo?peer(q):id});await refresh();render(true);toast(undo?'User unblocked.':'User blocked.')})
  return true
 }
 if(k==='photo'||k==='scrapImage'||k==='newPhoto'){
  remember()
  if(k==='photo'&&photo){photo='';render(true)}
  else if(k==='scrapImage')modal('Vehicle photo',`<div class="stack">${btn('scrapChoose','Choose a photo','btn','picture')}${scrapImage?btn('removeScrap','Remove photo','btn'):''}</div>`)
  else chooseFile(k)
  return true
 }
 if(k==='scrapChoose'){chooseFile('scrapImage');return true}
 if(k==='removeScrap'){scrapImage='';scrapPic='blank';render(true);return true}
 if(k==='record'){if(recordSession)stopRecord(recordSession);else startRecord();return true}
 if(k==='cancelvoice'||k==='close'||k==='back')clearRecord()
 if(k==='sendvoice'){
  if(!recorded||recordSession)toast('Please record and stop your voice note first.')
  else act(()=>replyLive(q,{audio:recorded}))
  return true
 }
 return false
}

function chooseFile(kind,slot='avatar'){
 const input=document.createElement('input')
 input.type='file';input.accept='image/*'
 input.onchange=()=>act(async()=>{
  const image=await photoData(input.files?.[0])
  if(kind==='newPhoto'){await send('profile',{image,slot});await refresh()}
  if(kind==='photo')photo=image
  if(kind==='scrapImage'){scrapImage=image;scrapPic='custom'}
  render(true)
 })
 input.click()
}
async function photoData(file){
 if(!file||file.size>16777216||!/^image\/(jpeg|png|webp|heic|heif|avif)$/i.test(file.type))throw Error('Choose a JPEG, PNG or WebP smaller than 16 MB.')
 const url=URL.createObjectURL(file)
 try{
  const pic=new Image();pic.src=url;await pic.decode()
  const canvas=document.createElement('canvas')
  const ratio=Math.min(1,1400/Math.max(pic.width,pic.height))
  canvas.width=Math.floor(pic.width*ratio);canvas.height=Math.floor(pic.height*ratio)
  canvas.getContext('2d').drawImage(pic,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/jpeg',.77)
 }finally{URL.revokeObjectURL(url)}
}
function loadPicture(t){
 const q=quotes.find(x=>x.id===t.dataset.id)
 if(canSend(q)&&t.files.length)act(async()=>stage(q,await photoData(t.files[0])))
}
function endRecord(s,message){
 if(recordSession!==s)return
 recordSession=null
 clearTimeout(s.timer)
 if(s.rec){
  s.rec.onstop=s.rec.onerror=s.rec.ondataavailable=null
  if(s.rec.state==='recording')try{s.rec.stop()}catch{}
 }
 s.stream?.getTracks().forEach(t=>t.stop())
 if(s.button.isConnected){
  s.button.disabled=false
  s.button.innerHTML=recorded?'Record again':s.label
  if(s.submit)s.submit.disabled=false
  if(message)toast(message)
 }
}
function clearRecord(){
 recorded=''
 if(recordSession)endRecord(recordSession)
}
function stopRecord(s){
 if(recordSession!==s||s.rec?.state!=='recording')return
 clearTimeout(s.timer)
 s.button.disabled=true
 s.button.textContent='Preparing voice note…'
 s.timer=setTimeout(()=>endRecord(s,'Recording timed out. Please try again.'),8000)
 try{s.rec.stop()}catch{endRecord(s,'Recording interrupted. Please try again.')}
}
function recorderUI(q){
 return `<div class="stack">${q?.voice?voiceClip(q.voice)+'<label class="flex"><input type="checkbox" name="removeVoice">Remove existing voice note</label>':''}<div id="recordClip"></div>${btn('record','Record voice note','btn slim','mic')}</div>`
}
async function startRecord(){
 const button=document.querySelector('[data-a=record]'),tools=window.voiceNoteTools
 if(!button||button.disabled||recordSession||document.hidden)return
 if(!tools||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return toast('Recording is unavailable in this browser.')
 const submit=button.closest('#bid,.audiosend')?.querySelector('button.primary')
 const s=recordSession={button,submit,label:button.innerHTML}
 button.disabled=true
 button.textContent='Starting microphone…'
 if(submit)submit.disabled=true
 s.timer=setTimeout(()=>endRecord(s,'Microphone access timed out. Try again.'),15000)
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(recordSession!==s){stream.getTracks().forEach(t=>t.stop());return}
  s.stream=stream
  if(!button.isConnected||document.hidden)return endRecord(s)
  clearTimeout(s.timer)
  const chunks=[],r=s.rec=tools.recorderFor(stream)
  r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  r.onerror=()=>endRecord(s,'Recording interrupted. Please try again.')
  r.onstop=async()=>{
   stream.getTracks().forEach(t=>t.stop())
   if(recordSession!==s)return
   try{
    const data=await tools.asAudio(chunks)
    if(recordSession!==s)return
    if(!button.isConnected)return endRecord(s)
    recorded=data
    el('recordClip').innerHTML=voiceClip(data)
    endRecord(s)
   }catch(e){endRecord(s,e.message)}
  }
  r.start()
  button.disabled=false
  button.textContent='Stop recording'
  s.timer=setTimeout(()=>stopRecord(s),tools.limit)
 }catch{endRecord(s,'Microphone unavailable. Check your browser permissions.')}
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden||!recordSession)return
 if(!recordSession.rec)endRecord(recordSession)
 else stopRecord(recordSession)
})
// Desktop-only views share the signed-in marketplace's actions and data.
const desktop=window.createTransporterDesktop?.({
 messageControls,offersButton,
 banner,offersFor,contactChecks,
 el,esc,act,modal,toast,refresh,send,photoData,render,jump,
 policy:policy26,faq:faq26,jobs:()=>openJobs(),
 contactForm:()=>contact26(true),
 get active(){return me?.role==='TRANSPORTER'&&z.area==='app'&&!z.phone&&!inSignup()},
 get state(){return {mode,me,member:members[user],reviews:profileReviews26(user),
  restricted:!!z.restricted[user],tickets:z.tickets.filter(t=>t.by===user),unread:unread()}}
})
function desktopListing(n,scrap=false){
 return desktop.listingHeading(n,scrap,{filter,radii,towns,sortTypes,usingGPS,types:filters31(scrap),active:Object.keys(orig()).some(k=>filter[k]!==orig()[k])})
}
// Customer desktop is a view of the same session and marketplace records.
const cd=window.createCustomerDesktop?.({
 banner,offersFor,contactChecks,quoteTextSwitch,
 el,esc,act,modal,toast,refresh,send,photoData,render,jump,remember,chooseFile,chatReturn,
 policy:policy26,faq:faq26,contactForm:()=>contact26(true),
 vehicleTypes,methods31,methodMarks31,vehicles31,runs31,why31,fits31,guide31,update31,methodNames31,methodText31,mark31,
 money,windowText,jobOf,isLive,openJobs,inbox,latest,paused,hasOldQuote,historyFor,voiceClip,
 mapButton,vehiclePlaceholder,unread,profileReviews26,listingDetails,spanLabel,scrapBadge,
 readAll(){for(const q of inbox())if(q.unread&&!paused(q)){q.unread=null;reading[q.id]=q.last}saveSettings()},
 get active(){return me?.role==='CUSTOMER'&&z.area==='app'&&!z.phone&&!inSignup()},
 get state(){return {mode,me,member:members[user],members,focusId,
  restricted:!!z.restricted[user],tickets:z.tickets.filter(t=>t.by===user),unread:unread()}},
 image:scrap=>scrap?scrapImage:photo,
 removeImage(scrap){remember();if(scrap){scrapImage='';scrapPic='blank'}else photo='';render(true)},
})
let navigating=true
window.addEventListener('popstate',()=>{
 if(guest?.active){guest.read();guest.save(mode,signup)}
 navigating=true;remember();routeIn()
})
window.addEventListener('pagehide',()=>{
 if(guest?.active){guest.read();guest.save(mode,signup)}
 chatVoice?.interrupt();bidNote?.dispose();clearRecord()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
// A socket carries only a wake-up signal. Read the actual data through the
// signed-in, role-filtered API, including after joining or returning to the app.
function startInboxUpdates(){
 let config,account,screen,socket,joined=false,stopped=false
 let heartbeat,timeout,reconnect,watchdog,timer,inflight,failures=0,dirty=false,lastStart=0
 const visible=()=>account&&!stopped&&!document.hidden&&navigator.onLine!==false
 function schedule(){
  clearTimeout(watchdog)
  if(!visible())return
  // Keep the existing jobs feed current even when no one messages us.
  const delay=mode==='inbox'?(joined?15000:3500):['jobs','quotes','mine','scrap'].includes(mode)?15000:joined?45000:15000
  watchdog=setTimeout(()=>{wake();schedule()},delay)
 }
 function wake(){
  if(!visible())return
  dirty=true
  if(!inflight&&!timer)timer=setTimeout(flush,Math.max(25,lastStart+400-Date.now()))
 }
 async function flush(){
  timer=null
  if(!dirty||!visible()||inflight)return
  if(deferInboxPaint()){
   timer=setTimeout(flush,400)
   return
  }
  dirty=false
  lastStart=Date.now()
  const controller=new AbortController()
  inflight=controller
  const limit=setTimeout(()=>controller.abort(),10000)
  try{
   if(await syncInbox(controller.signal)===false)dirty=true
  }catch{
   // Do not turn a failed background read into a failed send.
   if(visible()){dirty=true;timer=setTimeout(flush,3000)}
  }finally{
   clearTimeout(limit)
   if(inflight===controller)inflight=null
   if(dirty)wake()
  }
 }
 function disconnect(){
  clearInterval(heartbeat);clearTimeout(timeout);clearTimeout(reconnect)
  const old=socket
  socket=null;joined=false
  if(old){old.onopen=old.onclose=old.onerror=old.onmessage=null;old.close()}
 }
 function retry(){
  disconnect()
  if(!visible())return
  wake();schedule()
  const delay=Math.min(30000,1000*2**Math.min(5,failures++))
  reconnect=setTimeout(connect,delay+Math.random()*600)
 }
 function connect(){
  if(socket||!visible()||!config||!window.WebSocket)return
  const channel='realtime:'+config.topic
  let ref=1,ping=''
  try{socket=new WebSocket(config.url)}catch{return retry()}
  const ws=socket
  function push(topic,event,payload,id){
   try{ws.send(JSON.stringify({topic,event,payload,ref:id,join_ref:topic===channel?'1':null}))}
   catch{retry()}
  }
  timeout=setTimeout(retry,9000)
  ws.onclose=ws.onerror=retry
  ws.onopen=()=>push(channel,'phx_join',{config:{
   broadcast:{self:false,ack:false},presence:{enabled:false},postgres_changes:[],private:false
  }},'1')
  ws.onmessage=e=>{
   if(ws!==socket||typeof e.data!=='string')return
   let m
   try{m=JSON.parse(e.data)}catch{return}
   if(m?.topic==='phoenix'&&m.event==='phx_reply'&&m.ref===ping){ping='';clearTimeout(timeout);return}
   if(m?.topic!==channel)return
   if(m.event==='phx_error'||m.event==='phx_close'||m.payload?.status==='error')return retry()
   if(!joined&&m.event==='phx_reply'&&m.ref==='1'&&m.payload?.status==='ok'){
    clearTimeout(timeout)
    joined=true;failures=0
    heartbeat=setInterval(()=>{
     ping=String(++ref)
     timeout=setTimeout(retry,9000)
     push('phoenix','heartbeat',{},ping)
    },20000)
    schedule();wake()
   }else if(joined&&m.event==='broadcast'&&m.payload?.event==='refresh')wake()
  }
 }
 function pause(){
  disconnect()
  clearTimeout(watchdog);clearTimeout(timer);timer=null;dirty=false
  inflight?.abort()
 }
 function resume(){
  if(!visible())return pause()
  connect();schedule();wake()
 }
 document.addEventListener('visibilitychange',resume)
 window.addEventListener('offline',pause)
 window.addEventListener('online',resume)
 window.addEventListener('focus',()=>{if(visible())wake()})
 window.addEventListener('pagehide',()=>{stopped=true;pause()})
 window.addEventListener('pageshow',()=>{if(stopped){stopped=false;resume()}})
 return {
  configure(s){
   const id=['CUSTOMER','TRANSPORTER'].includes(s.me?.role)?s.me.id:null
   if(account===id&&config?.topic===s.live?.topic)return
   pause();screen=undefined;failures=0;account=id;config=id?s.live:null
   if(visible()){connect();schedule()}
  },
  view(){
   if(!account)return
   const next=z.area==='app'?mode:''
   if(next===screen)return
   if(screen!==undefined&&['home','mine','inbox','jobs','quotes','scrap'].includes(next))wake()
   screen=next
   schedule()
  }
 }
}

function deferInboxPaint(){
 const usingFilters=mode==='inbox'&&document.activeElement?.id==='query'||
  ['jobs','scrap'].includes(mode)&&!customer()&&document.activeElement?.matches('input,select,textarea')
 return usingFilters||busy||!!recordSession||!!chatVoice?.active()||!el('overlay').hidden||
  !!el('mobileHeaderMenu')||el('chatMenu')?.hidden===false||el('quoteMenu')?.hidden===false||
  Array.from(document.querySelectorAll('audio')).some(a=>!a.paused)
}

// Keep the actual input, native keyboard, selection and voice controls mounted.
// Only rebuild the conversation if the recipient is still the same.
function paintOpenChat(){
 const form=el('reply'),log=el('log')
 if(!form||!log||!el('mailScroll')||form.dataset.id!==focusId)return false
 const q=inbox().find(x=>x.id===focusId)
 if(!q||paused(q)||(!thread&&!visibleMail(searchResults()).some(x=>x.id===q.id)))return false
 const bottom=log.scrollHeight-log.scrollTop-log.clientHeight<70,top=log.scrollTop
 const listY=mailList()?.scrollTop||0,railX=el('chips')?.scrollLeft||0
 const fragment=document.createElement('template')
 fragment.innerHTML=messages()
 const find=selector=>fragment.content.querySelector(selector)
 if(find('#reply')?.dataset.id!==form.dataset.id)return false
 const panel=el('mailScroll')
 panel.replaceWith(find('#mailScroll'))
 inboxY=listY;chipX=railX
 setupPanel(true)
 const pane=log.closest('.talkpane')
 for(const selector of ['.talkhead','.talkjob']){
  pane.querySelector(selector).replaceWith(find(selector))
 }
 const box=form.parentElement
 // Introductory instructions disappear when the other party responds.
 box.querySelectorAll(':scope > :not(#reply)').forEach(node=>node.remove())
 for(const item of [...find('.replybox').children])if(item.id!=='reply')box.insertBefore(item,form)
 const fresh=find('#log')
 if(log.dataset.version!==String(q.last)||log.dataset.cut!==String(cut(q))){
  log.replaceWith(fresh)
  fresh.dataset.version=String(q.last)
  fresh.dataset.cut=String(cut(q))
  chatVoice?.replaceLog(fresh)
  fresh.scrollTop=bottom?fresh.scrollHeight:top
  if(bottom)for(const img of fresh.querySelectorAll('img'))img.addEventListener('load',()=>{
   if(fresh.isConnected&&fresh.scrollHeight-fresh.scrollTop-fresh.clientHeight<img.height+70)fresh.scrollTop=fresh.scrollHeight
  },{once:true})
 }
 nav();paintMaps()
 return true
}

function paintInbox(){
 if(z.area!=='app'||inSignup())return
 if(combined56()){
  const activity=el('liveActivity')
  if(activity)activity.innerHTML=activity56()
  nav()
  return
 }
 if(mode==='inbox'&&paintOpenChat())return
 if(!['inbox','home','jobs','quotes','mine','scrap'].includes(mode)||mode==='scrap'&&customer()){
  nav()
  return
 }
 const log=el('log'),top=log?.scrollTop
 const keep=log&&log.scrollHeight-top-log.clientHeight>=70,previous=focusId
 render(true)
 if(keep&&previous===focusId&&el('log'))el('log').scrollTop=top
}

async function syncInbox(signal){
 if(!me||me.role==='ADMIN')return
 const n=refreshSeq
 await saveQueue
 if(signal.aborted||n!==refreshSeq)return false
 const settingsAtStart=saveQueue
 const s=await request(apiPath,undefined,'GET',signal)
 if(signal.aborted||document.hidden)return
 if(n!==refreshSeq||settingsAtStart!==saveQueue||deferInboxPaint())return false
 if(me?.id!==s.me?.id)return location.replace('/login')
 if(versionOf(s)!==marketVersion){
  hydrate(s)
  paintInbox()
 }
}
// The production app asks the OS for permission. It never receives a web
// login credential. A notification supplies an ID, never a navigation URL.
const nativeInbox=window.top===window&&/MoveAMotorPush\/1\b/.test(navigator.userAgent)&&
 location.origin==='https://moveamotor.co.uk'&&window.ReactNativeWebView
let nativeBinding='',lastNativeView='',pushTimer
const targetKey='moveamotor.pendingChat'
function appView(force=false){
 if(!nativeInbox)return
 const open=mode==='inbox'&&thread&&focusId?focusId:''
 const view='mam-ready:'+(nativeBinding||'guest')+':'+open
 if(force||view!==lastNativeView){
  lastNativeView=view
  nativeInbox.postMessage(view)
 }
}
function pushTarget(){
 if(!nativeInbox)return ''
 try{
  const target=JSON.parse(sessionStorage.getItem(targetKey)||'null')
  if(target?.until>Date.now()&&/^[a-z0-9-]{8,70}$/i.test(target.id))return target.id
 }catch{}
 return ''
}
function showPushedChat(id){
 sessionStorage.removeItem(targetKey)
 const q=inbox().find(item=>item.id===id)
 if(!q||paused(q)){
  jump(customer()?'home':'jobs')
  toast('This conversation is unavailable for this account.')
  return
 }
 if(customer())driver=q.owner
 jump('inbox',q.id,true)
}
async function visitNotification(){
 const id=pushTarget()
 if(!id)return
 if(busy||recordSession||chatVoice?.active()||!el('overlay').hidden){
  clearTimeout(pushTimer)
  pushTimer=setTimeout(visitNotification,500)
  return
 }
 if(!me){
  nextMode='inbox'
  if(mode!=='login62')showAccess('customer',true)
  return
 }
 if(me.role==='ADMIN'){sessionStorage.removeItem(targetKey);return}
 remember()
 try{
  await refresh()
  if(pushTarget()!==id||!me)return
  z.area='app';z.page='app';z.history=[]
  showPushedChat(id)
 }catch{
  toast('Reconnect and try opening the notification again.')
 }
}
if(nativeInbox){
 window.addEventListener('mam-hello',()=>appView(true))
 window.addEventListener('mam-chat',e=>{
  const id=e.detail
  if(typeof id!=='string'||!/^[a-z0-9-]{8,70}$/i.test(id))return
  try{
   sessionStorage.setItem(targetKey,JSON.stringify({id,until:Date.now()+600000}))
   nativeInbox.postMessage('mam-opening:'+id)
   void visitNotification()
  }catch{toast('Open Messages to see this conversation.')}
 })
}

const inboxUpdates=startInboxUpdates()

outside()
async function boot(){
 try{
  const initial=el('initialMarket')
  if(initial){
   const data=JSON.parse(initial.textContent)
   initial.remove()
   hydrate(data)
  }else await refresh()
  routeIn()
 }catch(e){
  el('main').innerHTML='<div class="panel stack"><h1>MoveAMotor</h1><p>Could not open this page. Please refresh to try again.</p><a href="/">Reload</a></div>'
  console.error(e)
 }finally{
  document.documentElement.classList.remove('opening')
 }
}
boot()

})();
