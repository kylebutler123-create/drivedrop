'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import '../vehicle-photo.css';
import {deliveryIconMarkup,vehicleTypeIcon} from './DeliveryDesignIcon';
import {vehicleTypeDisplay} from '@/lib/vehicle-types';
import {transportTypeDisplay} from '@/lib/transport-types';

function text(el:Element|null){return (el?.textContent||'').replace(/\s+/g,' ').trim()}
function escapeHtml(value:any){return String(value??'').replace(/[&<>'\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','\"':'&quot;'}[c]||c))}
function bookingReference(value:any){const id=String(value??'').trim();return id?`DD-${id.slice(-8).toUpperCase()}`:''}
type DeliveryProgress={customerId:string;bookingId:string;status:string;statusLabel:string;eventKey:string;persistedEventKey?:string|null;highlight:boolean;confirmationRequired?:boolean;deliveredAt?:string|null};
const seenProgress=new Map<string,string>();
const persistedCancellationEvents=new Set<string>();
const lastProgressPayload=new WeakMap<HTMLElement,string>();
function syncDeliveryProgress(card:HTMLElement,markSeen=false){
 const raw=card.dataset.deliveryProgress;
 if(!raw)return;
 if(!markSeen&&lastProgressPayload.get(card)===raw)return;
 let progress:DeliveryProgress;
 try{progress=JSON.parse(raw)}catch{return}
 if(!progress||typeof progress.status!=='string'||typeof progress.statusLabel!=='string'||typeof progress.eventKey!=='string'||typeof progress.customerId!=='string'||typeof progress.bookingId!=='string')return;
 const main=card.querySelector<HTMLElement>('.customerCardSummaryMain');
 if(!main)return;
 lastProgressPayload.set(card,raw);
 const status=main.querySelector<HTMLElement>('.customerCardSummaryStatus');
 if(status&&status.textContent!==progress.statusLabel)status.textContent=progress.statusLabel;
 const confirmationRequired=progress.confirmationRequired===true;
 card.classList.toggle('requiresDeliveryConfirmation',confirmationRequired);
 let confirmation=main.querySelector<HTMLElement>('.customerDeliveryConfirmationAlert');
 if(confirmationRequired){
  const deliveredDate=progress.deliveredAt?new Date(progress.deliveredAt):null;
  const deliveredLabel=deliveredDate&&Number.isFinite(deliveredDate.getTime())?deliveredDate.toLocaleDateString('en-GB'):'Date unavailable';
  if(!confirmation){confirmation=document.createElement('span');confirmation.className='customerDeliveryConfirmationAlert';main.appendChild(confirmation)}
  const confirmationMessage=`Delivered · ${deliveredLabel} · Confirmation required`;
  if(confirmation.textContent!==confirmationMessage)confirmation.textContent=confirmationMessage;
 }else confirmation?.remove();
 const storageKey='drivedrop:delivery-progress:v1:'+JSON.stringify([progress.customerId,progress.bookingId]);
 let seen=seenProgress.get(storageKey);
 if(seen===undefined){try{seen=localStorage.getItem(storageKey)||undefined}catch{}}
 const persistedSeen=progress.persistedEventKey===progress.eventKey;
 if(markSeen&&progress.customerId&&progress.bookingId){
  const newlySeen=seen!==progress.eventKey;
  seen=progress.eventKey;seenProgress.set(storageKey,seen);
  try{localStorage.setItem(storageKey,seen)}catch{}
  if(progress.status==='CANCELLED'&&!persistedSeen){
   const persistenceKey=storageKey+'\n'+progress.eventKey;
   if(!persistedCancellationEvents.has(persistenceKey)){
    persistedCancellationEvents.add(persistenceKey);
    void fetch('/api/bookings/cancellation-seen',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({bookingId:progress.bookingId,eventKey:progress.eventKey})}).then(response=>{if(!response.ok)throw new Error('Unable to save cancelled-delivery read state')}).catch(()=>persistedCancellationEvents.delete(persistenceKey));
   }
  }
  if(newlySeen)window.dispatchEvent(new CustomEvent('drivedrop:customer-progress-seen'));
 }
 const unread=(!confirmationRequired||window.matchMedia('(min-width:1024px)').matches)&&progress.highlight===true&&!!progress.customerId&&!!progress.bookingId&&!persistedSeen&&seen!==progress.eventKey;
 card.classList.toggle('hasUnreadDeliveryProgress',unread);
 let badge=main.querySelector<HTMLElement>('.customerDeliveryProgressAlert');
 if(!unread){badge?.remove();return}
 if(!badge){badge=document.createElement('span');badge.className='customerDeliveryProgressAlert';main.appendChild(badge)}
 const message='Delivery update · '+progress.statusLabel;
 if(badge.textContent!==message)badge.textContent=message;
}

type CompletedSummary={title:string;transporter:string;registration:string;deliveredAt?:string|null;evidenceCount:number;paymentText:string;eventKey:string;persistedEventKey?:string|null};
const lastCompletedPayload=new WeakMap<HTMLElement,string>();
const persistedCompletedEvents=new Set<string>();
function completedActivityStorageKey(bookingId:string){return 'drivedrop:customer-completed-activity:v1:'+bookingId}
function completedCardActivityStorageKey(bookingId:string){return 'drivedrop:customer-completed-card-activity:v1:'+bookingId}
function syncCompletedActivity(card:HTMLElement,markSeen=false){
 const raw=card.dataset.completedSummary;
 if(!raw)return;
 const bookingId=card.dataset.bookingId;
 if(!bookingId)return;
 let summary:CompletedSummary;
 try{summary=JSON.parse(raw)}catch{return}
 if(!summary||typeof summary.eventKey!=='string'||!summary.eventKey)return;
 const cardKey=completedCardActivityStorageKey(bookingId);
 const persistedSeen=summary.persistedEventKey===summary.eventKey;
 let unread=false;
 try{
  unread=!persistedSeen&&localStorage.getItem(cardKey)===summary.eventKey;
  if(persistedSeen){localStorage.removeItem(cardKey);localStorage.removeItem(completedActivityStorageKey(bookingId))}
  if(markSeen&&unread){
   localStorage.removeItem(cardKey);
   localStorage.removeItem(completedActivityStorageKey(bookingId));
   unread=false;
   const persistenceKey=bookingId+'\n'+summary.eventKey;
   if(!persistedCompletedEvents.has(persistenceKey)){
    persistedCompletedEvents.add(persistenceKey);
    void fetch('/api/bookings/completed-seen',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({bookingId,eventKey:summary.eventKey}),keepalive:true}).then(response=>{if(!response.ok)throw new Error('Unable to save completed-delivery read state')}).catch(()=>persistedCompletedEvents.delete(persistenceKey));
   }
   window.dispatchEvent(new CustomEvent('drivedrop:customer-progress-seen'));
  }
 }catch{}
 card.classList.toggle('hasUnreadCompletedActivity',unread);
}
function syncCompletedSummary(card:HTMLElement){
 const raw=card.dataset.completedSummary;
 if(!raw)return;
 let summary:CompletedSummary;
 try{summary=JSON.parse(raw)}catch{return}
 if(!summary||typeof summary.title!=='string'||typeof summary.transporter!=='string'||typeof summary.registration!=='string'||typeof summary.paymentText!=='string'||typeof summary.eventKey!=='string'||!Number.isFinite(summary.evidenceCount))return;
 const button=card.querySelector<HTMLButtonElement>(':scope > .customerCardToggle');
 if(!button)return;
 if(lastCompletedPayload.get(card)===raw&&button.classList.contains('customerCompletedSummary')&&button.querySelector('.customerCompletedIdentity'))return;
 const reference=bookingReference(card.dataset.bookingId);
 const deliveredDate=summary.deliveredAt?new Date(summary.deliveredAt):null;
 const deliveredLabel=deliveredDate&&Number.isFinite(deliveredDate.getTime())?deliveredDate.toLocaleDateString('en-GB'):'Date unavailable';
 lastCompletedPayload.set(card,raw);
 button.classList.add('customerCompletedSummary');
 button.innerHTML=`<span class="customerCompletedIdentity"><span class="customerCardSummaryStatus">Completed</span><strong>${escapeHtml(summary.title)}</strong><small>Transporter · ${escapeHtml(summary.transporter)} · ${escapeHtml(summary.registration)}</small>${reference?`<small class="customerDeliveryReference">Delivery reference · ${escapeHtml(reference)}</small>`:''}</span><span class="customerCompletedQuick"><span><small>Delivered</small><b>${escapeHtml(deliveredLabel)}</b></span><span><small>Payment</small><b>${escapeHtml(summary.paymentText)}</b></span><span><small>Confirmation</small><b>Confirmed</b></span><span><small>Evidence</small><b>${summary.evidenceCount} item${summary.evidenceCount===1?'':'s'}</b></span></span><span class="customerCardChevron">${card.classList.contains('isCollapsed')?'+':'−'}</span>`;
}


const lastCancelledSummary=new WeakMap<HTMLElement,string>();
function syncCancelledSummary(card:HTMLElement){
 let status='';
 try{status=JSON.parse(card.dataset.deliveryProgress||'{}').status||''}catch{}
 const cancelled=status==='CANCELLED';
 card.classList.toggle('customerCancelledCompact',cancelled);
 const button=card.querySelector<HTMLButtonElement>(':scope > .customerCardToggle');
 if(!button)return;
 let summary=button.querySelector<HTMLElement>('.customerCancelledSummary');
 if(!cancelled){summary?.remove();lastCancelledSummary.delete(card);return}
 const title=text(card.querySelector('.bookingTop h2'));
 const transporter=text(card.querySelector('.bookingPartner b'))||'Not provided';
 const registration=text(card.querySelector('.customerCollapsedDeliveryIdentity>div:nth-child(2) strong'))||'Not provided';
 const date=text(card.querySelector('.customerDeliveryDate>strong'))||'To be confirmed';
 const paymentValue=text(card.querySelector('.paymentMini strong'));
 const paymentLabel=text(card.querySelector('.paymentMini span'));
 const paymentStatus=text(card.querySelector('.paymentMini small'));
 const payment=paymentValue?[(paymentLabel.toLowerCase().includes('refund')?paymentLabel:paymentStatus)||paymentLabel,paymentValue].filter(Boolean).join(' · '):'No payment recorded';
 const reference=bookingReference(card.dataset.bookingId);
 const signature=JSON.stringify([title,transporter,registration,date,payment,reference]);
 if(summary&&lastCancelledSummary.get(card)===signature)return;
 if(!summary){summary=document.createElement('span');summary.className='customerCancelledSummary';button.appendChild(summary)}
 summary.innerHTML=`<span class="customerCancelledIdentity"><span class="customerCancelledStatus">Cancelled</span><strong>${escapeHtml(title)}</strong><small>Transporter · ${escapeHtml(transporter)} · ${escapeHtml(registration)}</small><small>Delivery reference · ${escapeHtml(reference)}</small></span><span class="customerCancelledQuick"><span><small>Collection date</small><b>${escapeHtml(date)}</b></span><span><small>Payment</small><b>${escapeHtml(payment)}</b></span></span><span class="customerCancelledChevron"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></span>`;
 lastCancelledSummary.set(card,signature);
}

// Desktop-only presentation; the existing toggle retains read-state and expand behaviour.
function fullAddressMarkup(collection:unknown,delivery:unknown){
 return `<span class="customerCompactAddresses"><span class="customerCompactAddress">${deliveryIconMarkup('pin')}<span><b>Collection:</b> ${escapeHtml(collection)}</span></span><span class="customerCompactAddress">${deliveryIconMarkup('pin')}<span><b>Delivery:</b> ${escapeHtml(delivery)}</span></span></span>`;
}
const lastDesignSummary=new WeakMap<HTMLElement,string>();
function cardVehicleType(card:HTMLElement){
 const field=Array.from(card.querySelectorAll('.activeVehicleDetailsGrid>span,.customerRequestDetailsGrid>div')).find(el=>text(el.querySelector('small,span')).toLowerCase()==='vehicle type');
 return text(field?.querySelector('b')||null);
}
function compactCollectionWindow(data:any,active:boolean){
 if(!active||!data.collectionFrom||!data.collectionUntil)return '';
 return `<span class="deliveryCollectionWindow" aria-label="Collection window, UK time"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>${escapeHtml(data.collectionFrom)} – ${escapeHtml(data.collectionUntil)} <small>UK time</small></span></span>`;
}
function insertVehiclePhoto(container:HTMLElement|null,url:string|undefined){
 if(!container||!url||!url.startsWith('/api/jobs/'))return;
 const image=document.createElement('img');image.className='vehiclePhotoThumbnail';image.hidden=true;image.alt="Customer's vehicle";image.onload=()=>{image.hidden=false;container.classList.add('hasVehiclePhoto')};image.onerror=()=>{image.remove();container.classList.remove('hasVehiclePhoto')};image.src=url;container.appendChild(image);
}
function syncDesignSummary(card:HTMLElement){
 const raw=card.dataset.designSummary;
 const button=card.querySelector<HTMLButtonElement>(':scope > .customerCardToggle');
 if(!raw||!button)return;
 let summary=button.querySelector<HTMLElement>('.deliveryDesignSummary');
 const icon=vehicleTypeIcon(cardVehicleType(card));
 const signature=JSON.stringify([raw,icon]);
 if(summary&&lastDesignSummary.get(card)===signature)return;
 let data;try{data=JSON.parse(raw)}catch{return}
 if(!summary){summary=document.createElement('span');summary.className='deliveryDesignSummary';button.appendChild(summary)}
 const historyCard=card.matches('[data-completed-summary],.customerCancelledCompact');
 const transport=transportTypeDisplay(data.transportType).replace(/\s*[\p{Extended_Pictographic}\uFE0F]+/gu,'').trim();
 const details=historyCard||card.hasAttribute('data-active-summary')?`<span class="customerHistoryTransport"><span>${escapeHtml(transport)}</span><span>${escapeHtml(vehicleTypeDisplay(data.vehicleType))}</span><span>${data.running?'Runs & drives':'Non-running'}</span></span>`:'';
 summary.innerHTML=`<span class="deliveryVehicleIcon">${deliveryIconMarkup(icon)}</span><span class="deliveryDesignIdentity"><strong>${escapeHtml(data.title)}${data.registration?`<span class="desktopVehicleRegistration"> · ${escapeHtml(data.registration)}</span>`:''}</strong>${fullAddressMarkup(data.collection,data.delivery)}<small class="deliveryExpandedPartner">${escapeHtml(data.transporter)} · ${escapeHtml(data.registration)}</small><small>Delivery reference · ${escapeHtml(bookingReference(card.dataset.bookingId))}</small>${data.compactDetails?`<small class="deliveryCompactMetadata">${escapeHtml(data.compactDetails)}</small>`:''}</span>${details}<span class="deliveryHistoryDate"><small>${escapeHtml(historyCard&&data.rowDateLabel==='Cancelled'?'Cancelled on':data.rowDateLabel)}</small><span>${escapeHtml(data.rowDate)}</span>${compactCollectionWindow(data,card.hasAttribute('data-active-summary'))}</span><span class="deliveryDesignPayment"><span class="deliveryDesignStatus">${escapeHtml(card.hasAttribute('data-active-summary')&&data.status==='Confirmation required'?'Delivered':data.status)}</span><small>${escapeHtml(data.paymentLabel)}</small><strong>${escapeHtml(data.payment)}</strong></span><span class="deliveryDesignChevron">${deliveryIconMarkup('down')}</span>`;
 const mediaSlot=summary.querySelector<HTMLElement>('.deliveryVehicleIcon');
 if(mediaSlot && card.hasAttribute('data-active-summary')){
   mediaSlot.className='customerJourneySlot';
   card.dispatchEvent(new Event('journey-slot-ready'));
 } else insertVehiclePhoto(mediaSlot,data.vehiclePhoto);
 lastDesignSummary.set(card,signature);
}

const lastQuoteSummary=new WeakMap<HTMLElement,string>();
function syncQuoteSummary(card:HTMLElement){
 if(!card.classList.contains('quoteRequestCard'))return;
 const button=card.querySelector<HTMLButtonElement>(':scope > .customerCardToggle');
 if(!button)return;
 const title=text(card.querySelector('.bookingTop h2'));
 const stops=Array.from(card.querySelectorAll('.compactRoute b')).map(el=>text(el));
 const route=stops.join(' → ');
 const rawDate=text(card.querySelector('.bookingPartner')).replace(/^Requested collection\s*·\s*/, '');
 const dateParts=rawDate.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
 const date=dateParts?new Date(Date.UTC(Number(dateParts[3]),Number(dateParts[2])-1,Number(dateParts[1]))).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).replace(',',''):rawDate||'Date unavailable';
 const status=text(card.querySelector('.bookingTop .statusPill'));
 const count=Number(text(card.querySelector('.quoteCount strong')))||0;
 const countLabel=count?`${count} quote${count===1?'':'s'} received`:'Awaiting quotes';
 const icon=vehicleTypeIcon(cardVehicleType(card));
 const from=card.dataset.collectionFrom||'',until=card.dataset.collectionUntil||'';
 const window=from&&until?`${from} – ${until}`:'';
 const registration=card.dataset.registration||'',transport=(card.dataset.transportLabel||'').replace(/\s*[\p{Extended_Pictographic}\uFE0F]+/gu,'').trim(),running=card.dataset.runningLabel||'';
 const vehicleType=vehicleTypeDisplay(cardVehicleType(card));
 const signature=JSON.stringify([title,route,date,status,count,icon,window,registration,transport,vehicleType,running,card.dataset.vehiclePhoto]);
 let summary=button.querySelector<HTMLElement>('.quoteDesignSummary');
 if(summary&&lastQuoteSummary.get(card)===signature)return;
 if(!summary){summary=document.createElement('span');summary.className='quoteDesignSummary';button.appendChild(summary)}
summary.innerHTML=`<span class="quoteDesignVehicle">${deliveryIconMarkup(icon)}</span><span class="quoteDesignIdentity"><strong>${escapeHtml(title)}${registration?`<span class="quoteVehicleRegistration"> · ${escapeHtml(registration)}</span>`:''}</strong>${fullAddressMarkup(stops[0],stops[1])}</span><span class="quoteTransportDetails"><span>${escapeHtml(transport)}</span><span>${escapeHtml(vehicleType)}</span><span>${escapeHtml(running)}</span></span><span class="quoteDesignDate"><small>Requested collection</small><span>${escapeHtml(date)}</span>${window?`<span class="quoteCollectionWindow"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>${escapeHtml(window)} <small>UK time</small></span></span>`:''}</span><span class="quoteDesignCount${count?'':' isAwaiting'}">${count?`<b>${escapeHtml(String(count))}</b><span>quote${count===1?'':'s'} received</span>`:escapeHtml(countLabel)}</span><span class="quoteDesignStatus">${escapeHtml(status)}</span><span class="quoteDesignChevron">${deliveryIconMarkup('down')}</span>`;
 insertVehiclePhoto(summary.querySelector('.quoteDesignVehicle'),card.dataset.vehiclePhoto);
 lastQuoteSummary.set(card,signature);
}

function enhance(card:HTMLElement){
 if(card.dataset.customerExpandable==='true'){syncDeliveryProgress(card);syncCompletedSummary(card);syncCompletedActivity(card);syncCancelledSummary(card);syncDesignSummary(card);syncQuoteSummary(card);return}
 card.dataset.customerExpandable='true';
 card.classList.add('customerExpandableCard','isCollapsed');
 const btn=document.createElement('button');
 btn.type='button';btn.className='customerCardToggle';btn.setAttribute('aria-expanded','false');
 const status=text(card.querySelector('.statusPill'));
 const title=text(card.querySelector('.bookingTop h2, .panelHeading h2'))||'MoveAMotor card';
 const partner=text(card.querySelector('.bookingPartner, .panelHeading p'));
 const route=card.querySelector('.routeVisual');
 const routeStops=route?Array.from(route.querySelectorAll('b')).map(x=>text(x)).filter(Boolean):[];
 const paymentLabel=text(card.querySelector('.paymentMini span'));
 const paymentValue=text(card.querySelector('.paymentMini strong'));
 const quoteCount=text(card.querySelector('.quoteCount strong'));
 const kind=card.classList.contains('quoteRequestCard')?'quote':'booking';
 const reference=kind==='booking'?bookingReference(card.dataset.bookingId):'';
 const meta=routeStops.length>=2?`${routeStops[0]} → ${routeStops[1]}`:partner;
 const stat=quoteCount?`${quoteCount} quote${quoteCount==='1'?'':'s'}`:paymentValue?`${paymentLabel||'Payment'} · ${paymentValue}`:partner;
 btn.innerHTML=`<span class="customerCardSummaryMain"><span class="customerCardSummaryStatus">${status}</span><strong>${title}</strong><small>${meta}</small>${reference?`<small class="customerDeliveryReference">Delivery reference · ${escapeHtml(reference)}</small>`:''}</span><span class="customerCardSummarySide"><b>${stat||'View details'}</b><span class="customerCardChevron">+</span></span>`;
 const toggle=()=>{const collapsed=card.classList.toggle('isCollapsed');btn.setAttribute('aria-expanded',collapsed?'false':'true');const chevron=btn.querySelector('.customerCardChevron');if(chevron)chevron.textContent=collapsed?'+':'−';if(!collapsed){syncDeliveryProgress(card,true);syncCompletedActivity(card,true)}};
 btn.addEventListener('click',toggle);
 card.insertBefore(btn,card.firstChild);
 syncDeliveryProgress(card);
 syncCompletedSummary(card);
 syncCompletedActivity(card);syncCancelledSummary(card);syncDesignSummary(card);syncQuoteSummary(card);
}

export default function CustomerCardExpander(){
 const pathname=usePathname();
 useEffect(()=>{
  if(pathname!=='/customer')return;
  let frame:number|null=null;
  let openedCard:HTMLElement|null=null;
  const scan=()=>{frame=null;document.querySelectorAll<HTMLElement>('main.dashboardShell .bookingCard, main.dashboardShell .quoteRequestCard').forEach(enhance);
   let id='';
   try{id=decodeURIComponent(window.location.hash.slice(1))}catch{/* Invalid bookmark. */}
   const card=id.startsWith('payment-booking-')?document.getElementById(id):null;
   if(card!==openedCard){
    openedCard=card;
    if(card){
     const toggle=card.querySelector<HTMLButtonElement>(':scope > .customerCardToggle');
     if(toggle?.getAttribute('aria-expanded')==='false')toggle.click();
     card.scrollIntoView({block:'center'});
     toggle?.focus({preventScroll:true});
    }
   }
  };
  const schedule=()=>{if(frame===null)frame=requestAnimationFrame(scan)};
  scan();
  const observer=new MutationObserver(records=>{
   for(const record of records){if(record.type==='attributes'&&record.target instanceof HTMLElement){syncDeliveryProgress(record.target);syncCompletedSummary(record.target);syncCompletedActivity(record.target);syncCancelledSummary(record.target);syncDesignSummary(record.target);syncQuoteSummary(record.target)}else schedule()}
  });
  observer.observe(document.body,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['data-delivery-progress','data-completed-summary','data-design-summary','data-vehicle-photo']});
  window.addEventListener('hashchange',schedule);
  return()=>{window.removeEventListener('hashchange',schedule);observer.disconnect();if(frame!==null)cancelAnimationFrame(frame)};
 },[pathname]);
 return null;
}
