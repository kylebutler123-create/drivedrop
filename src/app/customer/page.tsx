'use client';
import {useSearchParams} from 'next/navigation';
import {MobileDeliveryFacts, MobileDeliveryPayment, MobileDeliveryDisclosure, MobileDeliveryEvidence} from '@/app/components/MobileDeliveryDetails';

import {MobileCustomerHome,MobileDeliverySummary} from '@/app/components/MobileTransportDesign';
import VehiclePhotoField from '@/app/components/VehiclePhotoField';
import {customerBookingView} from '@/lib/customer-payments';
import {vehiclePhotoUrl} from '@/lib/vehicle-photo';
import ReviewWindowNotice,{useReviewClock} from '../components/ReviewWindowNotice';
import {customerCanDispute} from '@/lib/payout-policy';
import {activeConfirmationForJob,type ConfirmationSelection} from '@/lib/quote-selection-state';
import '../card-activity-highlight.css';
import useDesktopCardActivity,{quoteActivityVersion} from '../components/useDesktopCardActivity';
import AvailabilityPanel,{SelectQuoteDialog,type RequestRow} from '../components/AvailabilityPanel';
import CustomerDeclineNotice from '../components/CustomerDeclineNotice';
import {hasUndismissedQuoteWarnings,isNoticeDismissed} from '@/lib/decline-notice';
import '../customer-quote-polish.css';
import '../customer-delivery-redesign.css';
import '../customer-expanded-polish.css';
import '../customer-simple-quotes.css';
import '../customer-stable-card-headers.css';
import '../customer-booking-footer.css';
import CustomerDesktopQuotes from '../components/CustomerDesktopQuotes';
import MobileCustomerQuoteCard from '../components/MobileCustomerQuoteCard';
import DeliveryDesignIcon from '@/app/components/DeliveryDesignIcon';
import CustomerQuoteRequest from '@/app/components/CustomerQuoteRequest';
import ApprovedCustomerOverview, {OverviewSummaryIcon} from '@/app/components/ApprovedCustomerOverview';import {useEffect,useLayoutEffect,useRef,useState} from 'react';import AddressAutocomplete from '@/app/components/AddressAutocomplete';import CustomerCollectionDateActions from '@/app/components/CustomerCollectionDateActions';import Link from 'next/link';import CustomerRequestActions from '@/app/components/CustomerRequestActions';import CustomerReviewForm from '@/app/components/CustomerReviewForm';import {vehicleTypes,vehicleTypeCategory,vehicleTypeDisplay} from '@/lib/vehicle-types';
import {transportTypes,transportTypeDisplay} from '@/lib/transport-types';
import {enclosedTransportCompatibilityMessage,isTransportVehicleCompatible,drivenTransportCompatibilityMessage,isTransportRunningCompatible} from '@/lib/transport-compatibility';

const label=(s:string)=>s.replaceAll('_',' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
function collectionDateLabel(value:string|null|undefined,month:'short'|'long'='short'){
 const date=value?new Date(value):null;
 return date&&Number.isFinite(date.getTime())?date.toLocaleDateString('en-GB',{day:'numeric',month,year:'numeric'}):'Date unavailable';
}
function cancellationDateValue(booking:any){
 const event=[...(booking.trackingEvents||[])].reverse().find((event:any)=>event.status==='CANCELLED');
 const value=event?.createdAt?Date.parse(event.createdAt):NaN;
 return Number.isFinite(value)?value:Number.NEGATIVE_INFINITY;
}
function quoteCollectionDateLabel(quote:any,requestedDate:string){
 return collectionDateLabel(quote?.proposedCollectionDate||requestedDate);
}
function quoteCollectionStatus(quote:any){
 switch(quote?.dateNegotiationStatus){
  case 'PROPOSED':return 'Action needed — review date';
  case 'COUNTERED':return 'Awaiting transporter';
  case 'ACCEPTED':return 'Date agreed';
  case 'DECLINED':return 'Original date kept';
  default:return 'Ready to accept';
 }
}
function customerDeliveryProgress(booking:any,customerId?:string){
 const statuses=['COLLECTION_SCHEDULED','COLLECTED','IN_TRANSIT','ARRIVING_SOON','DELIVERED','CANCELLED'];
 const events=Array.isArray(booking.trackingEvents)?booking.trackingEvents:[];
 let latest:any=null;
 for(let i=events.length-1;i>=0;i--){if(events[i].status===booking.status){latest=events[i];break}}
 const confirmationRequired=booking.status==='DELIVERED'&&!booking.customerConfirmedAt;
 return {customerId:customerId||'',bookingId:booking.id,status:booking.status,statusLabel:label(booking.status),eventKey:[booking.status,latest?.id||latest?.createdAt||''].join(':'),persistedEventKey:booking.status==='CANCELLED'&&typeof booking.customerCancellationSeenEventKey==='string'?booking.customerCancellationSeenEventKey:null,highlight:!booking.customerConfirmedAt&&statuses.includes(booking.status),confirmationRequired,deliveredAt:confirmationRequired?customerDeliveredAt(booking):null};
}
function customerDeliveredAt(booking:any){
 return booking.proofOfDelivery?.submittedAt||[...(booking.trackingEvents||[])].reverse().find((event:any)=>event.status==='DELIVERED')?.createdAt||booking.customerConfirmedAt||booking.createdAt;
}
function customerCompletedSummary(booking:any){
 const payment=booking.payment;
 const evidenceCount=(booking.evidence||[]).length;
 return {title:`${booking.job?.vehicleMake||''} ${booking.job?.vehicleModel||''}`.trim(),transporter:booking.transporter?.name||'Transporter',registration:booking.job?.registration||'No registration',deliveredAt:customerDeliveredAt(booking),evidenceCount,paymentText:payment?.refundedPence>0?(payment.status==='REFUNDED'?'Refunded':'Partial refund'):payment?.status?label(payment.status):'Payment complete',eventKey:String(booking.customerConfirmedAt||''),persistedEventKey:typeof booking.customerCompletedSeenEventKey==='string'?booking.customerCompletedSeenEventKey:null};
}
function hasUnseenCustomerProgress(booking:any,customerId?:string){
 if(typeof window==='undefined'||!customerId)return false;
 const progress=customerDeliveryProgress(booking,customerId);
 if(progress.confirmationRequired&&!window.matchMedia('(min-width:1024px)').matches)return true;
 if(!progress.highlight)return false;
 if(progress.persistedEventKey===progress.eventKey)return false;
 const storageKey='drivedrop:delivery-progress:v1:'+JSON.stringify([progress.customerId,progress.bookingId]);
 try{return localStorage.getItem(storageKey)!==progress.eventKey}catch{return true}
}
function CustomerSummaryActivity({count}:{count:number}){
 if(count<1)return null;
 return <span className="customerSummaryActivity" aria-label="New activity"/>;
}
function completedActivityStorageKey(bookingId:string){return 'drivedrop:customer-completed-activity:v1:'+bookingId}
function completedCardActivityStorageKey(bookingId:string){return 'drivedrop:customer-completed-card-activity:v1:'+bookingId}
function hasUnseenCompletedActivity(booking:any){
 if(typeof window==='undefined'||!booking?.customerConfirmedAt||typeof booking?.id!=='string')return false;
 if(booking.customerCompletedSeenEventKey===String(booking.customerConfirmedAt))return false;
 try{return localStorage.getItem(completedCardActivityStorageKey(booking.id))===String(booking.customerConfirmedAt)}catch{return false}
}
function markCompletedActivity(bookingId:string,confirmedAt:string){
 try{
  localStorage.setItem(completedActivityStorageKey(bookingId),confirmedAt);
  localStorage.setItem(completedCardActivityStorageKey(bookingId),confirmedAt);
 }catch{}
}
function CustomerDeliveryLocationMap({proof}:{proof:any}){
 const location=proof?.deliveryLocation;
 if(!proof?.submittedAt||typeof location?.latitude!=='number'||typeof location?.longitude!=='number'||!Number.isFinite(location.latitude)||!Number.isFinite(location.longitude)||Math.abs(location.latitude)>90||Math.abs(location.longitude)>180)return null;
 const {latitude,longitude}=location;
 const mapLatitude=Math.max(-85,Math.min(85,latitude));
 const bbox=[Math.max(-180,longitude-0.003),Math.max(-85,mapLatitude-0.002),Math.min(180,longitude+0.003),Math.min(85,mapLatitude+0.002)].join(',');
 const src='https://www.openstreetmap.org/export/embed.html?bbox='+encodeURIComponent(bbox)+'&layer=mapnik&marker='+encodeURIComponent(latitude+','+longitude);
 const capturedAt=location.capturedAt?new Date(location.capturedAt):null;
 const hasTime=capturedAt&&Number.isFinite(capturedAt.getTime());
 const hasAccuracy=typeof location.accuracyMeters==='number'&&Number.isFinite(location.accuracyMeters)&&location.accuracyMeters>=0;
 return <section className="customerDeliveryLocationMap" aria-label="Saved proof of delivery location" style={{flexBasis:'100%',width:'100%',minWidth:0,marginTop:12}}>
  <h3 style={{margin:'0 0 6px',fontSize:14}}>Delivery location</h3>
  <p className="muted" style={{margin:'0 0 10px',fontSize:12}}>Location recorded by the transporter with proof of delivery.</p>
  <iframe title="Saved delivery location map" src={src} loading="lazy" referrerPolicy="no-referrer" allow="geolocation 'none'" style={{display:'block',width:'100%',maxWidth:'100%',boxSizing:'border-box',height:240,border:'1px solid #dce4ed',borderRadius:12,background:'#eef2f6'}}/>
  {(hasAccuracy||hasTime)&&<p className="muted" style={{margin:'8px 0 0',fontSize:12}}>{hasAccuracy?Math.round(location.accuracyMeters)+' m accuracy':''}{hasAccuracy&&hasTime?' · ':''}{hasTime?'Captured '+capturedAt.toLocaleString('en-GB'):''}</p>}
  <small className="muted" style={{display:'block',marginTop:6}}>Saved position, not live tracking. Map: © OpenStreetMap contributors.</small>
 </section>;
}

export default function Customer(){const mobileQuery=useSearchParams().toString();const reviewNow=useReviewClock();const[availabilityRows,setAvailabilityRows]=useState<RequestRow[]>([]);const[jobs,setJobs]=useState<any[]>([]),[me,setMe]=useState<any>(),[bookings,setBookings]=useState<any[]>([]),[disputes,setDisputes]=useState<any[]>([]),[view,setViewState]=useState<'REQUEST'|'QUOTES'|'BOOKINGS'|'COMPLETED'|'CANCELLED'>('REQUEST'),[submitting,setSubmitting]=useState(false),[formMessage,setFormMessage]=useState<{type:'success'|'error',text:string}|null>(null),[newJobId,setNewJobId]=useState<string|null>(null),[disputeBookingId,setDisputeBookingId]=useState<string|null>(null),[disputeReason,setDisputeReason]=useState(''),[disputeDetails,setDisputeDetails]=useState(''),[disputeSubmitting,setDisputeSubmitting]=useState(false),[disputeMessage,setDisputeMessage]=useState<string|null>(null);const[requestNotice,setRequestNotice]=useState<string|null>(null);const[jobsLoaded,setJobsLoaded]=useState(false);const[bookingsLoaded,setBookingsLoaded]=useState(false);const[quoteRefreshNotice,setQuoteRefreshNotice]=useState<string|null>(null);const[refreshingQuotes,setRefreshingQuotes]=useState(false);const[refreshingBookings,setRefreshingBookings]=useState(false);
const[desktopOverview,setDesktopOverview]=useState(true);
const[mobileRoute,setMobileRoute]=useState<{collection:string;delivery:string}>();
const[mobileBookingId,setMobileBookingId]=useState<string|null>(null);
useEffect(()=>{window.dispatchEvent(new CustomEvent('drivedrop:mobile-view',{detail:desktopOverview?'':view}))},[view,desktopOverview]);
const setView=(next:'REQUEST'|'QUOTES'|'BOOKINGS'|'COMPLETED'|'CANCELLED')=>{setDesktopOverview(false);setViewState(next)};
function selectMobileDeliveryView(next:'BOOKINGS'|'COMPLETED'|'CANCELLED'){
 const url=new URL(window.location.href);
 if(url.searchParams.get('view')!==next.toLowerCase()||url.searchParams.has('bookingId')){
  url.searchParams.set('view',next.toLowerCase());url.searchParams.delete('bookingId');url.hash='';
  window.history.pushState(null,'',url.pathname+url.search);
 }
 deepLinkView.current=null;setMobileBookingId(null);setView(next);
 if(next==='BOOKINGS')void refreshVisibleBookings();
}
useEffect(()=>{
 const sync=()=>{
  if(window.matchMedia('(min-width:1024px)').matches)return;
  const params=new URLSearchParams(window.location.search);
  const next=(params.get('view')||'').toUpperCase();
  deepLinkView.current=null;setMobileBookingId(params.get('bookingId'));
  if(next==='BOOKINGS'||next==='COMPLETED'||next==='CANCELLED'||next==='QUOTES'||next==='REQUEST')setView(next);
  else{setViewState('REQUEST');setDesktopOverview(true)}
 };
 sync();
 if(window.matchMedia('(max-width:1023px)').matches){
  const next=new URLSearchParams(mobileQuery).get('view');
  if(next==='bookings'&&bookingsLoaded)void refreshVisibleBookings();
  else if(next==='quotes'&&jobsLoaded)void refreshVisibleQuotes();
  else if(!next&&bookingsLoaded)void load();
 }
 const navigate=()=>{sync();void load()};
 window.addEventListener('drivedrop:mobile-navigate',navigate);
 return()=>window.removeEventListener('drivedrop:mobile-navigate',navigate);
},[mobileQuery]);
const[confirmingBookingId,setConfirmingBookingId]=useState<string|null>(null);
const[bookingQuoteId,setBookingQuoteId]=useState<string|null>(null);
const[selectedVehicleType,setSelectedVehicleType]=useState<string>('');
const pendingAcceptedBookingId=useRef<string|null>(null);
const[bookingNotice,setBookingNotice]=useState<{quoteId:string;type:'error'|'success';text:string}|null>(null);
const bookingInFlight=useRef(false);
const selectingOffer=useRef(false);
const[selectingOfferId,setSelectingOfferId]=useState<string|null>(null);
const requestInFlight=useRef(false);
const[confirmationNotice,setConfirmationNotice]=useState<{type:'success'|'error',text:string}|null>(null);
const quoteRead=useDesktopCardActivity('customer-quotes',me?.id);
const requestedDateValue=(job:any)=>{const value=job.collectionDate?Date.parse(job.collectionDate):NaN;return Number.isFinite(value)?value:Number.POSITIVE_INFINITY};
const displayedQuoteRequests=quoteRead.desktop?[...jobs].sort((a,b)=>requestedDateValue(a)-requestedDateValue(b)):jobs;
const[pendingSelections,setPendingSelections]=useState<ConfirmationSelection[]>([]);
const bookingCheckInFlight=useRef(false);
const selectionRows=[...pendingSelections.filter(p=>!availabilityRows.some(row=>row.id===p.id)),...availabilityRows];
const[activityReady,setActivityReady]=useState(false);
const[activityRevision,setActivityRevision]=useState(0);
useEffect(()=>{
 setActivityReady(true);
 const refresh=()=>setActivityRevision(value=>value+1);
 window.addEventListener('drivedrop:customer-progress-seen',refresh);
 window.addEventListener('drivedrop:customer-notice-dismissed',refresh);
 window.addEventListener('storage',refresh);
 return()=>{window.removeEventListener('drivedrop:customer-notice-dismissed',refresh);window.removeEventListener('drivedrop:customer-progress-seen',refresh);window.removeEventListener('storage',refresh)};
},[]);
const confirmationInFlight=useRef(false);
const confirmedBookingIds=useRef(new Set<string>());
const deepLinkView=useRef<'QUOTES'|'BOOKINGS'|null>(null);
async function load(){
 const read=async(path:string,apply:(data:any)=>void)=>{
  try{
   const response=await fetch(path,{cache:'no-store'});
   if(!response.ok)return;
   const data=await response.json();
   apply(data);
  }catch{}
 };
 await Promise.all([
  read('/api/me',(data:any)=>{if(data&&typeof data==='object'&&!Array.isArray(data))setMe(data)}),
  read('/api/my-jobs',(data:any)=>{if(Array.isArray(data)){setJobs(data);setJobsLoaded(true)}}),
  read('/api/my-bookings',(data:any)=>{if(Array.isArray(data)){setBookings(data);setBookingsLoaded(true)}}),
  read('/api/disputes',(data:any)=>{if(Array.isArray(data))setDisputes(data)})
 ]);
}useEffect(()=>{
 load();
 const params=new URLSearchParams(window.location.search);
 setSelectedVehicleType(vehicleTypeCategory(params.get('vehicleType'))||'');
 const requestedView=params.get('view');
 setMobileBookingId(params.get('bookingId'));
 if(requestedView)setDesktopOverview(false);
 if(requestedView==='quotes'||requestedView==='bookings'){
  const next=requestedView==='quotes'?'QUOTES':'BOOKINGS';
  deepLinkView.current=next;
  setView(next);
 }else if(requestedView==='completed'){setView('COMPLETED')}else if(requestedView==='cancelled'){setView('CANCELLED')}
},[]);
// A confirmation email can be reopened after the booking moves to history.
useEffect(()=>{
 const url=new URL(window.location.href);
 const bookingId=url.searchParams.get('bookingId');
 if(!bookingId || url.hash!==`#payment-booking-${encodeURIComponent(bookingId)}`)return;
 const booking=bookings.find(row=>row.id===bookingId);
 if(!booking)return;
 const next=customerBookingView(booking.status,Boolean(booking.customerConfirmedAt));
 if(url.searchParams.get('view')===next)return;
 url.searchParams.set('view',next);
 window.history.replaceState(null,'',url.pathname+url.search+url.hash);
 deepLinkView.current=null;
 setView(next==='cancelled'?'CANCELLED':next==='completed'?'COMPLETED':'BOOKINGS');
},[bookings,mobileQuery]);
useEffect(()=>{
 const transport=document.getElementById('request-transport-type') as HTMLSelectElement|null;
 const vehicle=document.getElementById('request-vehicle-type') as HTMLSelectElement|null;
 if(!transport||!vehicle)return;
 const validateCompatibility=()=>{
  setSelectedVehicleType(vehicle.value);
  const incompatible=Boolean(transport.value&&vehicle.value&&!isTransportVehicleCompatible(transport.value,vehicle.value));
  setFormMessage(current=>incompatible?{type:'error',text:enclosedTransportCompatibilityMessage}:current?.text===enclosedTransportCompatibilityMessage?null:current);
 };
 transport.addEventListener('change',validateCompatibility);
 vehicle.addEventListener('change',validateCompatibility);
 validateCompatibility();
 return()=>{
  transport.removeEventListener('change',validateCompatibility);
  vehicle.removeEventListener('change',validateCompatibility);
 };
},[]);
useEffect(()=>{
 const targetView=deepLinkView.current;
 if(!targetView||view!==targetView)return;
 const ready=targetView==='QUOTES'?jobsLoaded:bookingsLoaded;
 if(!ready)return;
 if(targetView==='BOOKINGS'&&!window.matchMedia('(min-width:1024px)').matches){deepLinkView.current=null;return}
 const frame=requestAnimationFrame(()=>{
  const target=document.getElementById(targetView==='QUOTES'?'quote-requests':'customer-bookings');
  if(target){target.scrollIntoView({behavior:'auto',block:'start'});deepLinkView.current=null}
 });
 return()=>cancelAnimationFrame(frame);
},[view,jobsLoaded,bookingsLoaded]);
useLayoutEffect(()=>{
 const bookingId=pendingAcceptedBookingId.current;
 if(view!=='BOOKINGS'||!bookingId)return;
 const card=Array.from(document.querySelectorAll<HTMLElement>('.bookingCard')).find(element=>element.dataset.bookingId===bookingId);
 const target=card||document.getElementById('customer-bookings');
 if(!target)return;
 window.scrollTo({top:Math.max(0,target.getBoundingClientRect().top+window.scrollY-(card?72:0)),behavior:'instant'});
 pendingAcceptedBookingId.current=null;
},[view,bookings]);
useEffect(()=>{const update=(event:Event)=>{const data=(event as CustomEvent).detail;if(!data?.jobId)return;setJobs(current=>current.map(job=>job.id===data.jobId?{...job,vehiclePhotoPath:data.vehiclePhotoPath}:job));setBookings(current=>current.map(booking=>booking.job.id===data.jobId?{...booking,job:{...booking.job,vehiclePhotoPath:data.vehiclePhotoPath}}:booking));};window.addEventListener('drivedrop-vehicle-photo-updated',update);return()=>window.removeEventListener('drivedrop-vehicle-photo-updated',update)},[]);
async function create(e:any){
 e.preventDefault();
 if(requestInFlight.current)return;
 const form=e.currentTarget as HTMLFormElement;
 if(!form.reportValidity())return;
 const requestData=new FormData(form);
 if(!isTransportRunningCompatible(requestData.get('transportType'),requestData.get('running'))){setFormMessage({type:'error',text:drivenTransportCompatibilityMessage});return;}
 if(!isTransportVehicleCompatible(requestData.get('transportType'),requestData.get('vehicleType'))){
  setFormMessage({type:'error',text:enclosedTransportCompatibilityMessage});
  return;
 }
 requestInFlight.current=true;setSubmitting(true);setFormMessage(null);
 let requestSaved=false;
 try{
  const data:any=Object.fromEntries(requestData);
  data.running=data.running==='true';
  const response=await fetch('/api/jobs',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)});
  const saved=await response.json().catch(()=>null);
  if(!response.ok){
   setFormMessage({type:'error',text:response.status>=500?'We could not confirm whether your request was saved. Refresh and check Your quote requests before submitting again.':typeof saved?.error==='string'?saved.error:'We could not submit your transport request. Please check the details and try again.'});
   return;
  }
  if(typeof saved?.id!=='string'||!saved.id.trim()||saved.status!=='OPEN'){
   setFormMessage({type:'error',text:'We could not verify the submission response. Refresh and check Your quote requests before submitting again.'});
   return;
  }
  requestSaved=true;
  setNewJobId(saved.id);
  setFormMessage(null);
  setRequestNotice('Request submitted — transporters can now send you quotes.');
  setSelectedVehicleType('');
  form.reset();
  try{
   const jobsResponse=await fetch('/api/my-jobs',{cache:'no-store'});
   const rows=await jobsResponse.json().catch(()=>null);
   if(!jobsResponse.ok||!Array.isArray(rows)||!rows.some((job:any)=>job?.id===saved.id))throw new Error('Unable to refresh requests');
   setJobs(rows);setJobsLoaded(true);
  }catch{
   setRequestNotice('Your request was submitted successfully, but the list could not refresh. Refresh the page and select Quote requests to see it — there is no need to submit it again.');
  }
 }catch{
  if(requestSaved)setRequestNotice('Your request was submitted successfully. Refresh the page and select Quote requests to see it — there is no need to submit it again.');
  else setFormMessage({type:'error',text:'The connection was interrupted. Refresh and check Your quote requests before submitting again.'});
 }finally{
  requestInFlight.current=false;setSubmitting(false);
  if(requestSaved){
   setView('QUOTES');
   window.requestAnimationFrame(()=>document.getElementById('quote-requests')?.scrollIntoView({behavior:'smooth',block:'start'}));
  }
 }
}async function confirm(bookingId:string){
 if(confirmationInFlight.current||confirmedBookingIds.current.has(bookingId))return;
 const booking=bookings.find(item=>item.id===bookingId);
 if(!booking||booking.status!=='DELIVERED'||booking.customerConfirmedAt)return;
 confirmationInFlight.current=true;
 setConfirmingBookingId(bookingId);
 setConfirmationNotice(null);
 const vehicle=[booking.job.vehicleMake,booking.job.vehicleModel].filter(Boolean).join(' ')||'Your vehicle';
 try{
  const response=await fetch('/api/bookings/confirm-delivery',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({bookingId})});
  const saved=await response.json().catch(()=>null);
  if(!response.ok){
   setConfirmationNotice({type:'error',text:typeof saved?.error==='string'?saved.error:'Unable to confirm receipt. Please check the delivery and try again.'});
   return;
  }
  if(saved?.id!==bookingId||saved.status!=='DELIVERED'||typeof saved.customerConfirmedAt!=='string'||!Number.isFinite(Date.parse(saved.customerConfirmedAt))){
   setConfirmationNotice({type:'error',text:'We could not verify the confirmation response. Please refresh and check this delivery before trying again.'});
   return;
  }
  confirmedBookingIds.current.add(bookingId);
  markCompletedActivity(bookingId,saved.customerConfirmedAt);
  setActivityRevision(value=>value+1);
  setBookings(current=>current.map(item=>item.id===bookingId?{...item,customerConfirmedAt:saved.customerConfirmedAt}:item));
  setConfirmationNotice({type:'success',text:`${vehicle} receipt confirmed. This delivery is now in Completed, where you can leave a review.`});
  try{await load()}catch{
   setConfirmationNotice({type:'success',text:`${vehicle} receipt confirmed. Some dashboard details could not refresh; refresh the page to see the latest details.`});
  }
 }catch{
  setConfirmationNotice({type:'error',text:'The connection was interrupted. Please refresh and check whether this delivery is already in Completed before trying again.'});
 }finally{
  confirmationInFlight.current=false;
  setConfirmingBookingId(null);
 }
}async function pay(bookingId:string){let r=await fetch('/api/payments/test-pay',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({bookingId})});if(r.ok)load();else alert((await r.json()).error)}async function book(quoteId:string){
 if(bookingCheckInFlight.current)return;
 const job=jobs.find(j=>j.quotes?.some((q:any)=>q.id===quoteId));if(!job)return;
 bookingCheckInFlight.current=true;setSelectingOfferId(quoteId);setBookingNotice(null);
 try{
  const response=await fetch('/api/availability',{cache:'no-store'});const rows=await response.json();
  if(!response.ok||!Array.isArray(rows))throw Error('Unable to check existing confirmation requests. Please try again.');
  setAvailabilityRows(rows);
  if(activeConfirmationForJob(rows,job.id)){setBookingNotice({quoteId,type:'success',text:'A confirmation request is already in progress. View your request below; no new payment authorisation is needed.'});document.getElementById('availability-requests')?.scrollIntoView({behavior:'smooth'});return}
  setBookingQuoteId(quoteId);
 }catch(error){setBookingNotice({quoteId,type:'error',text:error instanceof Error?error.message:'Unable to check confirmation requests.'})}
 finally{bookingCheckInFlight.current=false;setSelectingOfferId(null)}
}async function selectDesktopOffer(job:any,quote:any){
 if(selectingOffer.current||bookingQuoteId)return;
 selectingOffer.current=true;setSelectingOfferId(quote.id);setBookingNotice(null);
 try{
  if(quote.dateNegotiationStatus==='PROPOSED'){
   const response=await fetch('/api/quotes/date-negotiation',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({quoteId:quote.id,action:'ACCEPT'})});
   const result=await response.json().catch(()=>null);
   if(!response.ok)throw Error(result?.error||'Unable to select this offer. Refresh your quotes and try again.');
   if(result?.id!==quote.id||result.dateNegotiationStatus!=='ACCEPTED'||result.proposedCollectionDate!==quote.proposedCollectionDate||(result.proposedCollectionFrom||null)!==(quote.proposedCollectionFrom||null)||(result.proposedCollectionUntil||null)!==(quote.proposedCollectionUntil||null))throw Error('The offered collection details have changed. Refresh your quotes before selecting again.');
   setJobs(current=>current.map(j=>j.id===job.id?{...j,quotes:j.quotes.map((q:any)=>q.id===quote.id?{...q,dateNegotiationStatus:'ACCEPTED',proposedCollectionDate:result.proposedCollectionDate,proposedCollectionFrom:result.proposedCollectionFrom,proposedCollectionUntil:result.proposedCollectionUntil}:q)}:j));
  }
  book(quote.id);
 }catch(error){setBookingNotice({quoteId:quote.id,type:'error',text:error instanceof Error?error.message:'Unable to select this offer.'})}
 finally{selectingOffer.current=false;setSelectingOfferId(null)}
}function openDispute(bookingId:string){setDisputeBookingId(bookingId);setDisputeReason('');setDisputeDetails('');setDisputeMessage(null)}async function raiseDispute(e:any){e.preventDefault();if(!disputeBookingId)return;setDisputeSubmitting(true);setDisputeMessage(null);try{let r=await fetch('/api/disputes',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({bookingId:disputeBookingId,reason:disputeReason,details:disputeDetails||undefined})});let d=await r.json().catch(()=>null);if(!r.ok){setDisputeMessage(d?.error||'Unable to raise dispute');return;}setDisputeMessage('Dispute raised successfully. MoveAMotor will review this booking and any unreleased payout has been placed on hold.');setDisputeReason('');setDisputeDetails('');await load()}finally{setDisputeSubmitting(false)}}const cancelledBookings=bookings.filter(b=>b.status==='CANCELLED');const completedBookings=bookings.filter(b=>b.status!=='CANCELLED'&&!!b.customerConfirmedAt).sort((a,b)=>new Date(customerDeliveredAt(b)).getTime()-new Date(customerDeliveredAt(a)).getTime());const activeBookings=bookings.filter(b=>b.status!=='CANCELLED'&&!b.customerConfirmedAt&&b.status!=='PENDING_PAYMENT');const activityStateReady=activityReady&&activityRevision>=0;const warningActivity=activityStateReady&&quoteRead.desktop&&hasUndismissedQuoteWarnings(availabilityRows,jobs.map(j=>j.id),me?.id,isNoticeDismissed);const quoteActivityCount=(warningActivity?1:0)+jobs.filter(job=>Array.isArray(job.quotes)&&job.quotes.length>0&&(!quoteRead.desktop||quoteRead.unread(job.id,quoteActivityVersion(job.quotes)))).length;const bookingActivityCount=activityStateReady?activeBookings.filter(booking=>hasUnseenCustomerProgress(booking,me?.id)).length:0;const completedActivityCount=activityStateReady?completedBookings.filter(hasUnseenCompletedActivity).length:0;const cancelledActivityCount=activityStateReady?cancelledBookings.filter(booking=>hasUnseenCustomerProgress(booking,me?.id)).length:0;const displayedBookings=view==='COMPLETED'?completedBookings:view==='CANCELLED'?(quoteRead.desktop?[...cancelledBookings].sort((a,b)=>cancellationDateValue(b)-cancellationDateValue(a)):cancelledBookings):quoteRead.desktop?[...activeBookings].sort((a,b)=>requestedDateValue(a.job)-requestedDateValue(b.job)):activeBookings;const showRequestForm=view==='REQUEST';const showBookings=view==='BOOKINGS'||view==='COMPLETED'||view==='CANCELLED';const showQuotes=view==='QUOTES';const bookingViewCopy=view==='COMPLETED'?{id:'completed-deliveries',eyebrow:'',title:'Completed deliveries',emptyTitle:'No completed deliveries yet',emptyText:'Completed and customer-confirmed deliveries will appear here.'}:view==='CANCELLED'?{id:'cancelled-deliveries',eyebrow:'',title:'Cancelled deliveries',emptyTitle:'No cancelled bookings',emptyText:'Cancelled deliveries will appear here and remain separate from your active bookings.'}:{id:'customer-bookings',eyebrow:'',title:'Your deliveries',emptyTitle:'No booked deliveries yet',emptyText:'Your confirmed vehicle deliveries will appear here.'};const bookingRefreshInFlight=useRef(false);const quoteRefreshInFlight=useRef(false);
useEffect(()=>{const changed=()=>{void load()};const booked=(event:Event)=>{pendingAcceptedBookingId.current=(event as CustomEvent).detail.bookingId;setView('BOOKINGS');void load()};window.addEventListener('drivedrop-availability-updated',changed);window.addEventListener('drivedrop-quotes-updated',changed);window.addEventListener('drivedrop-availability-booked',booked);return()=>{window.removeEventListener('drivedrop-availability-updated',changed);window.removeEventListener('drivedrop-quotes-updated',changed);window.removeEventListener('drivedrop-availability-booked',booked)}},[]);
async function refreshVisibleQuotes(){
 if(quoteRefreshInFlight.current||!jobsLoaded)return;
 quoteRefreshInFlight.current=true;
 setRefreshingQuotes(true);
 setQuoteRefreshNotice(null);
 try{
  const response=await fetch('/api/my-jobs',{cache:'no-store'});
  const rows=await response.json().catch(()=>null);
  if(!response.ok||!Array.isArray(rows))throw new Error('Unable to refresh quotes');
  setJobs(rows);setJobsLoaded(true);
 }catch{
  setQuoteRefreshNotice('Unable to load the latest transporter quotes. Your existing requests are still shown.');
 }finally{
  quoteRefreshInFlight.current=false;
  setRefreshingQuotes(false);
 }
}
async function refreshVisibleBookings(){
 if(bookingRefreshInFlight.current)return;
 bookingRefreshInFlight.current=true;
 setRefreshingBookings(true);
 try{const response=await fetch('/api/my-bookings',{cache:'no-store'});const rows=await response.json();if(!response.ok||!Array.isArray(rows))throw new Error('Unable to refresh deliveries');setBookings(rows);setBookingsLoaded(true)}
 catch{setConfirmationNotice({type:'error',text:'Unable to load the latest delivery status. Please refresh before confirming receipt.'})}
 finally{bookingRefreshInFlight.current=false;setRefreshingBookings(false)}
}
const showActivityLayout=desktopOverview||view!=='REQUEST';const activityPageTitle=desktopOverview?'Overview':view==='QUOTES'?'Quote requests':view==='BOOKINGS'?'Your deliveries':view==='COMPLETED'?'Completed deliveries':'Cancelled deliveries';
const toggleView=(next:'QUOTES'|'BOOKINGS'|'COMPLETED'|'CANCELLED')=>{if(view===next){if(typeof window!=='undefined'&&window.matchMedia('(min-width:1024px)').matches&&document.body.classList.contains('approvedDesktop')){setFormMessage(null);deepLinkView.current=null;setViewState('REQUEST');setDesktopOverview(true);window.history.replaceState(null,'','/customer');return}setFormMessage(null);setView('REQUEST');return}setView(next);if(next==='QUOTES')void refreshVisibleQuotes();else if(next==='BOOKINGS'||next==='COMPLETED'||next==='CANCELLED')void refreshVisibleBookings()};return <main className={`shell dashboardShell customerLiveWorkspace${mobileBookingId&&view==='BOOKINGS'&&activeBookings.some(b=>b.id===mobileBookingId)?' ddFocusedDelivery':''}${desktopOverview?' approvedOverviewOpen':''}${showActivityLayout?' customerActivityLayout':''}${showRequestForm&&!desktopOverview?' customerQuotePolish':''}`}>{desktopOverview&&<MobileCustomerHome name={me?.name} jobs={jobs} bookings={activeBookings} jobsLoaded={jobsLoaded} bookingsLoaded={bookingsLoaded} quoteActivity={quoteActivityCount} deliveryActivity={bookingActivityCount} onRequest={route=>{setMobileRoute(route);setView('REQUEST');window.scrollTo({top:0,behavior:'instant'})}} onView={next=>{setView(next);if(next==='QUOTES')void refreshVisibleQuotes();else void refreshVisibleBookings();window.scrollTo({top:0,behavior:'instant'})}}/>}{!desktopOverview&&<>{showQuotes?<><div className="ddMobileOnly ddQuotePageHeading"><h1 className="ddMobilePageTitle">{activityPageTitle}</h1><span aria-live="polite">{refreshingQuotes?'Refreshing…':jobsLoaded?`${jobs.length} total`:'Loading…'}</span></div>{jobs.length>0&&<div className="ddMobileOnly ddQuotePageActions"><button type="button" onClick={()=>{setRequestNotice(null);setFormMessage(null);deepLinkView.current=null;setView('REQUEST');window.history.pushState(null,'','/customer?view=request');window.scrollTo({top:0,behavior:'instant'})}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Request transport</button></div>}</>:showBookings?<div className="ddMobileOnly ddDeliveryPageHeading"><h1 className="ddMobilePageTitle">Your deliveries</h1><span aria-live="polite">{refreshingBookings?'Refreshing…':bookingsLoaded?`${displayedBookings.length} total`:'Loading…'}</span></div>:<h1 className="ddMobileOnly ddMobilePageTitle">{view==='REQUEST'?'Get a quote':activityPageTitle}</h1>}{showBookings&&<nav className="ddMobileOnly ddDeliveryTabs" aria-label="Delivery status"><button type="button" aria-pressed={view==='BOOKINGS'} onClick={()=>selectMobileDeliveryView('BOOKINGS')}>Active</button><button type="button" aria-pressed={view==='COMPLETED'} onClick={()=>selectMobileDeliveryView('COMPLETED')}>Completed</button><button type="button" aria-pressed={view==='CANCELLED'} onClick={()=>selectMobileDeliveryView('CANCELLED')}>Cancelled</button></nav>}</>}{showActivityLayout&&<div className="customerOverviewIntro"><span>Customer account</span><h1>{activityPageTitle}</h1><p>Your quotes, bookings and deliveries at a glance.</p></div>}<header className="dashboardHero"><div>{showActivityLayout&&<div className="customerOverviewWelcome"><h2>{me?`Welcome back, ${String(me.name||'').trim().split(/\s+/)[0]||'there'}.`:'Welcome back.'}</h2><p>Manage quotes, bookings and deliveries in one place.</p></div>}<span className="dashboardEyebrow">Customer account</span><h1>Your vehicle deliveries</h1><p>{me?`Welcome back, ${me.name}. Manage quotes, bookings and deliveries in one place.`:'Manage quotes, bookings and deliveries in one place.'}</p></div><div className="dashboardSummary customerDashboardSummary"><div role="button" tabIndex={0} aria-pressed={view==='QUOTES'} className={quoteActivityCount>0?'hasCustomerSummaryActivity':undefined} onClick={()=>toggleView('QUOTES')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleView('QUOTES')}}} style={{cursor:'pointer'}}><strong>{jobsLoaded?jobs.length:'—'}</strong><span>Quote requests</span><CustomerSummaryActivity count={quoteActivityCount}/>{showActivityLayout&&<OverviewSummaryIcon name="file"/>}</div><div role="button" tabIndex={0} aria-pressed={view==='BOOKINGS'} className={bookingActivityCount>0?'hasCustomerSummaryActivity':undefined} onClick={()=>toggleView('BOOKINGS')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleView('BOOKINGS')}}} style={{cursor:'pointer'}}><strong>{bookingsLoaded?activeBookings.length:'—'}</strong><span>Your deliveries</span><CustomerSummaryActivity count={bookingActivityCount}/>{showActivityLayout&&<OverviewSummaryIcon name="truck"/>}</div><div role="button" tabIndex={0} aria-pressed={view==='COMPLETED'} className={completedActivityCount>0?'hasCustomerSummaryActivity':undefined} onClick={()=>toggleView('COMPLETED')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleView('COMPLETED')}}} style={{cursor:'pointer'}}><strong>{bookingsLoaded?completedBookings.length:'—'}</strong><span>Completed</span><CustomerSummaryActivity count={completedActivityCount}/>{showActivityLayout&&<OverviewSummaryIcon name="circleCheck"/>}</div><div role="button" tabIndex={0} aria-pressed={view==='CANCELLED'} className={cancelledActivityCount>0?'hasCustomerSummaryActivity':undefined} onClick={()=>toggleView('CANCELLED')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleView('CANCELLED')}}} style={{cursor:'pointer'}}><strong>{bookingsLoaded?cancelledBookings.length:'—'}</strong><span>Cancelled</span><CustomerSummaryActivity count={cancelledActivityCount}/>{showActivityLayout&&<OverviewSummaryIcon name="cancel"/>}</div></div></header>{desktopOverview&&<ApprovedCustomerOverview bookings={bookings} loaded={bookingsLoaded} unreadIds={activityStateReady?bookings.filter(b=>b.customerConfirmedAt?hasUnseenCompletedActivity(b):hasUnseenCustomerProgress(b,me?.id)).map(b=>b.id):[]}/>}{view!=='REQUEST'&&<div className="dashboardFilterBar"><span>Showing {view==='QUOTES'?'quote requests':view==='BOOKINGS'?'your deliveries':view==='CANCELLED'?'cancelled deliveries':'completed deliveries'} only</span><button type="button" className="textAction" onClick={()=>{setFormMessage(null);setView('REQUEST')}}>Request vehicle transport</button></div>}<CustomerQuoteRequest initialRoute={mobileRoute} hidden={!showRequestForm} newJobId={newJobId} selectedVehicleType={selectedVehicleType} onVehicleTypeChange={setSelectedVehicleType} onSubmit={create} submitting={submitting} message={formMessage} onNavigate={toggleView} activity={{QUOTES:quoteActivityCount,BOOKINGS:bookingActivityCount,COMPLETED:completedActivityCount,CANCELLED:cancelledActivityCount}}/>{showBookings&&<>{confirmationNotice&&<div className={confirmationNotice.type==='success'?'formNotice successNotice':'formNotice errorNotice'} role={confirmationNotice.type==='success'?'status':'alert'}>{confirmationNotice.text}</div>}<div id={bookingViewCopy.id} className="dashboardSectionHeading customerDeliverySectionHeading"><div>{bookingViewCopy.eyebrow&&<span className="dashboardEyebrow dark">{bookingViewCopy.eyebrow}</span>}<h2>{bookingViewCopy.title}</h2></div><span aria-live="polite">{refreshingBookings?'Refreshing…':bookingsLoaded?`${displayedBookings.length} total`:'Loading…'}</span></div>{!bookingsLoaded&&<div className="dashboardCard emptyState" role="status"><div aria-hidden="true">⏳</div><h3>Loading deliveries…</h3><p>Fetching your latest booking and delivery information.</p></div>}{bookingsLoaded&&displayedBookings.length===0&&<div className="dashboardCard emptyState"><div>🚗</div><h3>{bookingViewCopy.emptyTitle}</h3><p>{bookingViewCopy.emptyText}</p></div>}{displayedBookings.map(b=>{const bookingDisputes=disputes.filter(d=>d.bookingId===b.id);const activeDispute=bookingDisputes.find(d=>['OPEN','UNDER_REVIEW'].includes(d.status));const latestResolved=bookingDisputes.find(d=>d.status==='RESOLVED');const refundedPence=b.payment?.refundedPence||0;return <article id={`payment-booking-${b.id}`} className="dashboardCard bookingCard isCollapsed" key={`${view}:${b.id}`} data-booking-id={b.id} data-mobile-selected={mobileBookingId===b.id} data-four-column-details={['BOOKINGS','COMPLETED','CANCELLED'].includes(view)?'true':undefined} data-active-summary={view==='BOOKINGS'?'true':undefined} data-design-summary={JSON.stringify({vehiclePhoto:vehiclePhotoUrl(b.job),transportType:b.job.transportType,vehicleType:b.job.vehicleType,running:b.job.running,title:`${b.job.vehicleMake} ${b.job.vehicleModel}`,transporter:b.transporter?.name||'Not provided',registration:b.job.registration||'Not provided',collection:b.job.collection,delivery:b.job.delivery,collectionFrom:b.job.collectionFrom,collectionUntil:b.job.collectionUntil,route:`${b.job.collection} → ${b.job.delivery}`,rowDateLabel:b.customerConfirmedAt||b.status==='DELIVERED'?'Delivered':b.status==='CANCELLED'?'Cancelled':'Collection',rowDate:collectionDateLabel(b.customerConfirmedAt||b.status==='DELIVERED'?customerDeliveredAt(b):b.status==='CANCELLED'?[...(b.trackingEvents||[])].reverse().find((event:any)=>event.status==='CANCELLED')?.createdAt:b.job.collectionDate,'long'),status:b.customerConfirmedAt?'Completed':b.status==='DELIVERED'?'Confirmation required':label(b.status),compactDetails:b.customerConfirmedAt?`Delivered · ${collectionDateLabel(customerDeliveredAt(b))} · Payment · ${customerCompletedSummary(b).paymentText} · Confirmed · Evidence · ${(b.evidence||[]).length} items`:b.status==='CANCELLED'?`Collection date · ${collectionDateLabel(b.job.collectionDate)} · Payment · ${b.payment?label(b.payment.status):'No payment recorded'}`:'',paymentLabel:refundedPence>0?'Refunded':'Total payment',payment:b.payment?`£${((refundedPence>0?refundedPence:b.payment.depositPence)/100).toFixed(2)}`:'No payment recorded'})} data-delivery-progress={JSON.stringify(customerDeliveryProgress(b,me?.id))} data-completed-summary={b.customerConfirmedAt?JSON.stringify(customerCompletedSummary(b)):undefined}><MobileDeliverySummary booking={b}/><MobileDeliveryFacts job={b.job}/><MobileDeliveryPayment payment={b.payment} refundedPence={refundedPence}/><ReviewWindowNotice booking={b} role="customer" now={reviewNow} activeDispute={!!activeDispute} onReport={()=>{openDispute(b.id);requestAnimationFrame(()=>{const card=Array.from(document.querySelectorAll<HTMLElement>('[data-delivery-progress]')).find(el=>{try{return JSON.parse(el.dataset.deliveryProgress||'{}').bookingId===b.id}catch{return false}});card?.querySelector<HTMLButtonElement>('.customerCardToggle[aria-expanded="false"]')?.click()})}}/>{view==='BOOKINGS'&&<div className="deliveryCompactActions"><Link prefetch={false} href={`/messages?bookingId=${encodeURIComponent(b.id)}`} title="Message transporter" aria-label={`Message transporter about ${b.job.vehicleMake} ${b.job.vehicleModel}`}><DeliveryDesignIcon name="chat"/></Link>{/\d/.test(String(b.transporter?.phone||''))?<a href={`tel:${String(b.transporter.phone).replace(/[^\d+]/g,'')}`} title="Call transporter" aria-label={`Call transporter ${b.transporter.name}`}><DeliveryDesignIcon name="phone"/></a>:<button type="button" disabled aria-label="Call transporter — phone number unavailable" title="Transporter phone number unavailable"><DeliveryDesignIcon name="phone"/></button>}<button type="button" className="deliveryCompactConfirm" disabled={b.status!=='DELIVERED'||!!b.customerConfirmedAt||confirmingBookingId!==null} aria-busy={confirmingBookingId===b.id} onClick={()=>confirm(b.id)}>{confirmingBookingId===b.id?'Confirming…':'Confirm delivery'}</button></div>}{refundedPence>0&&<div className={b.payment?.status==='REFUNDED'?'formNotice successNotice':'formNotice'}><strong>{b.payment?.status==='REFUNDED'?'Refund completed':'Partial refund issued'}</strong><div style={{marginTop:4,fontWeight:600}}>MoveAMotor has refunded £{(refundedPence/100).toFixed(2)} to you for this delivery.</div></div>}<div className="bookingTop"><div><span className="statusPill">{label(b.status)}</span>{refundedPence>0&&<span className="statusPill">{b.payment?.status==='REFUNDED'?'Refunded':'Partial refund'}</span>}<h2>{b.job.vehicleMake} {b.job.vehicleModel}</h2><p className="bookingPartner">Transporter · <b>{b.transporter.name}</b></p></div>{b.payment&&<div className="paymentMini"><span>{refundedPence>0?'Refunded':'Total payment'}</span><strong>£{((refundedPence>0?refundedPence:b.payment.depositPence)/100).toFixed(2)}</strong><small>{label(b.payment.status)}</small></div>}</div><div className="expandedTransporterStrip"><DeliveryDesignIcon name="van"/><span>Transporter: <b>{b.transporter?.name||'Not provided'}</b></span>{b.transporter?.id&&<Link prefetch={false} href={`/transporter/profile/${encodeURIComponent(b.transporter.id)}`}>View profile</Link>}<small>Delivery reference · DD-{b.id.slice(-8).toUpperCase()}</small></div><div className={`customerDeliveryDetails ${!b.customerConfirmedAt?'customerActiveDeliveryDetails':''}`}>{!b.customerConfirmedAt&&<div className="customerCollapsedDeliveryIdentity"><div><span>Transporter</span><strong>{b.transporter?.name?.trim()||'Not provided'}</strong></div><div><span>Vehicle registration</span><strong>{b.job.registration?.trim()||'Not provided'}</strong></div></div>}<div className="customerDeliveryDate"><span>Agreed collection date</span><strong>{collectionDateLabel(b.job.collectionDate)}</strong></div>{b.transporter?.id&&<Link className="btn light customerViewTransporterProfile" prefetch={false} href={`/transporter/profile/${encodeURIComponent(b.transporter.id)}`} aria-label={`View ${b.transporter.name} transporter profile`}><span className="deliveryDesktopIcon"><DeliveryDesignIcon name="user"/></span>View transporter profile<span className="deliveryDesktopIcon deliveryActionChevron"><DeliveryDesignIcon name="chevron"/></span></Link>}{view==='BOOKINGS'?<div className="customerTransporterContactActions"><Link className="btn navy customerMessageTransporter" prefetch={false} href={`/messages?bookingId=${encodeURIComponent(b.id)}`} aria-label={`Message transporter about ${b.job.vehicleMake} ${b.job.vehicleModel}`}><span className="deliveryMobileIcon">✉ </span><span className="deliveryDesktopIcon"><DeliveryDesignIcon name="chat"/></span>Message transporter<span className="deliveryDesktopIcon deliveryActionChevron"><DeliveryDesignIcon name="chevron"/></span></Link>{/\d/.test(String(b.transporter?.phone||''))?<a className="btn navy customerCallTransporter" href={`tel:${String(b.transporter.phone).replace(/[^\d+]/g,'')}`} aria-label={`Call transporter ${b.transporter.name}`}><span className="deliveryMobileIcon">☎ </span><span className="deliveryDesktopIcon"><DeliveryDesignIcon name="phone"/></span>Call transporter<span className="deliveryDesktopIcon deliveryActionChevron"><DeliveryDesignIcon name="chevron"/></span></a>:<button type="button" className="btn navy customerCallTransporter" disabled title="Transporter phone number unavailable"><span className="deliveryMobileIcon">☎ </span><span className="deliveryDesktopIcon"><DeliveryDesignIcon name="phone"/></span>Call transporter</button>}</div>:null}{b.status==='DELIVERED'&&b.customerConfirmedAt&&<Link className="btn light customerStatementButton" prefetch={false} target="_blank" rel="noreferrer" href={`/bookings/${encodeURIComponent(b.id)}/statement`} aria-label={`Open printable receipt for ${b.job.vehicleMake} ${b.job.vehicleModel}`}><span className="deliveryMobileIcon">↓ </span><span className="deliveryDesktopIcon"><DeliveryDesignIcon name="receipt"/></span>Printable receipt</Link>}{b.status==='DELIVERED'&&<CustomerDeliveryLocationMap proof={b.proofOfDelivery}/>}{b.status==='DELIVERED'&&!b.customerConfirmedAt&&<div className="deliveryConfirmationBanner" style={{flexBasis:'100%'}}><span className="deliveryDesktopIcon"><DeliveryDesignIcon name="alert"/></span><p className="muted"><span className="fourColumnCopy">Your vehicle has been delivered. Confirm receipt when you have checked it.</span><span className="originalConfirmationCopy">Delivered — please confirm once you have received the vehicle.</span></p><button type="button" className="btn orange fullBtn" disabled={confirmingBookingId!==null} aria-busy={confirmingBookingId===b.id} onClick={()=>confirm(b.id)}>{confirmingBookingId===b.id?'Confirming receipt…':'Confirm vehicle received'}</button></div>}</div><div className="routeVisual"><div><i><span className="deliveryMobileIcon">●</span><span className="deliveryDesktopIcon"><DeliveryDesignIcon name="pin"/></span></i><span><small>Collection</small><b>{b.job.collection}</b></span></div><div className="routeLine"><span className="deliveryDesktopIcon"><DeliveryDesignIcon name="arrow"/></span></div><div><i><span className="deliveryMobileIcon">●</span><span className="deliveryDesktopIcon"><DeliveryDesignIcon name="pin"/></span></i><span><small>Delivery</small><b>{b.job.delivery}</b></span></div><div className="deliveryRouteExtra"><span><small>Agreed collection date</small><b>{collectionDateLabel(b.job.collectionDate)}</b></span></div><div className="deliveryRouteExtra deliveryRouteRegistration"><span><small>Vehicle registration</small><b>{b.job.registration||'Not provided'}</b></span></div></div><section className="activeVehicleDetails" data-active-vehicle-details="true"><div className="activeVehicleDetailsHeading"><span>Vehicle details</span><small>Transport request information</small></div><div className="activeVehicleDetailsGrid"><span><small>Transport type</small><b>{transportTypeDisplay(b.job.transportType)}</b></span><span><small>Vehicle type</small><b>{vehicleTypeDisplay(b.job.vehicleType)}</b></span><span><small>Make & model</small><b>{`${b.job.vehicleMake||''} ${b.job.vehicleModel||''}`.trim()||'Not specified'}</b></span><span><small>Registration</small><b>{b.job.registration||'Not provided'}</b></span><span><small>Running condition</small><b><span className="combinedDetailsCopy">{b.job.running?'Runs and drives':'Non-running'}</span><span className="originalRunningCopy">{b.job.running?'Runs & drives':'Non-running'}</span></b></span><span className={!b.customerConfirmedAt&&!['DELIVERED','CANCELLED'].includes(b.status)?'expandedDuplicateDate':undefined}><small>{b.status==='CANCELLED'?'Original collection date':'Agreed collection date'}</small><b>{b.job.collectionDate?(b.status==='CANCELLED'?collectionDateLabel(b.job.collectionDate,'long'):new Date(b.job.collectionDate).toLocaleDateString('en-GB')):'Not specified'}</b></span><span className="combinedTransporterDetail"><small>Transporter</small><b>{b.transporter?.name||'Not provided'}</b>{b.transporter?.id&&<Link prefetch={false} href={`/transporter/profile/${encodeURIComponent(b.transporter.id)}`} aria-label={`View ${b.transporter.name} transporter profile`}>View profile<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 3h7v7M21 3 10 14M10 5H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6"/></svg></Link>}</span><span className="combinedReferenceDetail"><small>Delivery reference</small><b>DD-{b.id.slice(-8).toUpperCase()}</b></span></div></section><div className="bookingColumns"><section className="expandedProgress ddDeliveryDisclosure"><MobileDeliveryDisclosure title="Delivery history" subtitle="Dated updates and notes" icon="clock"/><h3>{b.status==='CANCELLED'?'Booking history':'Delivery progress'}</h3><div className="timeline polishedTimeline"><div className="event"><b>Booking confirmed</b>{b.status==='CANCELLED'&&<small className="cancelledBookingTime">{new Date(b.createdAt).toLocaleString('en-GB')}</small>}</div>{b.trackingEvents.map((e:any)=><div className={`event${e.status==='CANCELLED'?' cancelledHistoryEvent':''}`} key={e.id}><b>{b.status==='CANCELLED'&&e.status==='CANCELLED'&&e.actor?.role==='TRANSPORTER'?<><span className="fourColumnCopy">Cancelled by transporter</span><span className="originalProofCopy">{label(e.status)}</span></>:label(e.status)}</b><small>{new Date(e.createdAt).toLocaleString('en-GB')}</small>{e.note&&<div className="muted">{e.note}</div>}</div>)}</div>{(b.customerConfirmedAt||['DELIVERED','CANCELLED'].includes(b.status))&&<div className="customerOriginalCollection"><span>{b.status==='CANCELLED'?'Original collection':'Agreed collection'}</span><b>{b.job.collectionDate?collectionDateLabel(b.job.collectionDate,'long'):'Not specified'}{b.job.collectionFrom&&b.job.collectionUntil?` · ${b.job.collectionFrom}–${b.job.collectionUntil} UK time`:''}</b></div>}</section><section className="expandedPayment"><div className="expandedPaymentDetails ddLegacyPaymentDetails"><h3>{b.status==='CANCELLED'?'Payment & refund':'Payment breakdown'}</h3>{b.payment&&<div className="infoPanel"><div className="infoRow"><span>Payment status</span><b className={['PAID','REFUNDED'].includes(b.payment.status)?'expandedPaidStatus':undefined}>{label(b.payment.status)}</b></div><div className="infoRow"><span>Total payment</span><b>£{(b.payment.depositPence/100).toFixed(2)}</b></div>{refundedPence>0&&<><div className="infoRow"><span>Refunded to you</span><b className="expandedRefundAmount">£{(refundedPence/100).toFixed(2)}</b></div><div className="infoRow"><span>Remaining paid amount</span><b>£{(Math.max(0,b.payment.paidPence-refundedPence)/100).toFixed(2)}</b></div></>}{b.payment.status==='PENDING'&&<button className="btn orange fullBtn" onClick={()=>pay(b.id)}>Test: Pay total</button>}</div>}<Link className="expandedPaymentLink" prefetch={false} href="/payments">View payment & receipt <span aria-hidden="true">→</span></Link></div><div className="expandedBookingActions">{b.status==='DELIVERED'&&b.customerConfirmedAt&&!b.review&&<CustomerReviewForm desktopInline bookingId={b.id} onSubmitted={review=>setBookings(current=>current.map(booking=>booking.id===b.id?{...booking,review}:booking))}/>} {b.review&&<div className="infoPanel"><h3>Your review</h3><p className="statusPill successPill" role="status">Verified review · {b.review.rating}/5</p>{typeof b.review.body==='string'&&b.review.body.trim()&&<p className="muted" style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{b.review.body}</p>}</div>}{activeDispute?<div className="infoPanel"><div className="infoRow"><span>Dispute status</span><b>{label(activeDispute.status)}</b></div><div className="infoRow"><span>Reason</span><b>{activeDispute.reason}</b></div><p className="muted">MoveAMotor is reviewing this booking. Any unreleased transporter payout remains protected while the dispute is active.</p></div>:<>{latestResolved&&<div className="infoPanel"><div className="infoRow"><span>Latest dispute</span><b>Resolved</b></div><div className="infoRow"><span>Reason</span><b>{latestResolved.reason}</b></div>{latestResolved.resolution&&<div className="infoRow"><span>Outcome</span><b>{label(latestResolved.resolution)}</b></div>}{latestResolved.reviewedAt&&<div className="infoRow"><span>Resolved</span><b>{new Date(latestResolved.reviewedAt).toLocaleDateString('en-GB')}</b></div>}{latestResolved.resolutionNote&&<p className="muted">{latestResolved.resolutionNote}</p>}<p className="muted">This case has been closed by MoveAMotor. Further issues can be raised within the dispute window before payout, or through customer support afterwards.</p></div>}</>}<div className="customerBookingFooter">{!activeDispute&&customerCanDispute(b,reviewNow)&&<button className="btn light fullBtn customerDisputeButton" onClick={()=>openDispute(b.id)}><span className="deliveryDesktopIcon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m10.3 4-8 14a2 2 0 0 0 1.7 3h16a2 2 0 0 0 1.7-3l-8-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 4h.01"/></svg></span>{latestResolved?'Raise another dispute':'Raise a dispute'}</button>}<div className="customerFooterReference"><span>Delivery reference</span><b>DD-{b.id.slice(-8).toUpperCase()}</b></div><div className="customerFooterTransporter"><span>Transporter</span><b>{b.transporter?.name||'Not provided'}</b>{b.transporter?.id&&<Link prefetch={false} href={`/transporter/profile/${encodeURIComponent(b.transporter.id)}`} aria-label={`View ${b.transporter.name} transporter profile`}>View profile<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 3h7v7M21 3 10 14M10 5H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6"/></svg></Link>}</div></div>{disputeBookingId===b.id&&!activeDispute&&customerCanDispute(b,reviewNow)&&<form onSubmit={raiseDispute} className="infoPanel" style={{marginTop:12}}><h3>{latestResolved?'Raise another dispute':'Raise a dispute'}</h3><p className="muted">Tell MoveAMotor what went wrong. Submitting this will hold any unreleased transporter payout while the issue is reviewed.</p><div className="field"><label>REASON</label><input value={disputeReason} onChange={e=>setDisputeReason(e.target.value)} minLength={3} maxLength={120} required placeholder="e.g. Vehicle condition or delivery issue"/></div><div className="field"><label>DETAILS</label><textarea value={disputeDetails} onChange={e=>setDisputeDetails(e.target.value)} maxLength={2000} rows={4} placeholder="Describe what happened and any important details"/></div>{disputeMessage&&<div className={disputeMessage.startsWith('Dispute raised')?'formNotice successNotice':'formNotice errorNotice'}>{disputeMessage}</div>}<div className="actionButtons"><button className="btn orange" disabled={disputeSubmitting}>{disputeSubmitting?'Submitting…':'Submit dispute'}</button><button type="button" className="btn light" onClick={()=>{setDisputeBookingId(null);setDisputeMessage(null)}}>Cancel</button></div></form>}</div></section></div><section className="ddMobileOnly ddDeliveryEvidence ddDeliveryDisclosure"><MobileDeliveryDisclosure title="Collection & delivery evidence" subtitle="Reports and photos, when available"/><MobileDeliveryEvidence booking={b}/></section></article>})}</>}{bookingQuoteId&&jobs.find(j=>(j.quotes||[]).some((q:any)=>q.id===bookingQuoteId))&&<SelectQuoteDialog quoteId={bookingQuoteId} job={jobs.find(j=>(j.quotes||[]).some((q:any)=>q.id===bookingQuoteId))} onClose={()=>setBookingQuoteId(null)} onSaved={request=>{setPendingSelections(current=>[request,...current.filter(row=>row.jobId!==request.jobId)]);setBookingQuoteId(null);setView('QUOTES');void load();requestAnimationFrame(()=>document.getElementById('availability-requests')?.scrollIntoView({behavior:'smooth'}))}}/>}<AvailabilityPanel role="CUSTOMER" customerId={me?.id} visible={showQuotes} mobileQuotes={!quoteRead.desktop} onRowsChange={setAvailabilityRows}/>{showQuotes&&<section id="quote-requests"><div className="dashboardSectionHeading"><div><h2>Quote requests</h2></div><span aria-live="polite">{refreshingQuotes?'Refreshing…':jobsLoaded?`${jobs.length} total`:'Loading…'}</span></div>{requestNotice&&<div className="formNotice successNotice" role="status">{requestNotice}</div>}{quoteRefreshNotice&&<div className="formNotice errorNotice" role="alert">{quoteRefreshNotice}</div>}{!jobsLoaded&&<div className="dashboardCard emptyState" role="status"><div aria-hidden="true">⏳</div><h3>Loading quote requests…</h3><p>Fetching your latest requests and transporter quotes.</p></div>}{jobsLoaded&&jobs.length===0&&<div className="dashboardCard emptyState"><div aria-hidden="true">🚗</div><h3>No active quote requests</h3><p>Request vehicle transport to receive quotes. Booked deliveries are shown in Your deliveries.</p><button type="button" className="btn orange" onClick={()=>{setRequestNotice(null);setFormMessage(null);setView('REQUEST');window.requestAnimationFrame(()=>document.querySelector<HTMLElement>('.requestPanel')?.scrollIntoView({behavior:'smooth',block:'start'}))}}>Request vehicle transport</button></div>}{displayedQuoteRequests.map(j=>{
const declineNotice=<CustomerDeclineNotice rows={availabilityRows} jobId={j.id} customerId={me?.id} quoteCount={j.quotes.length} mobileCard={!quoteRead.desktop}/>;
return <div className="customerQuoteRequestGroup" key={j.id}><MobileCustomerQuoteCard job={j} declineNotice={quoteRead.desktop ? null : declineNotice} now={reviewNow} busyQuoteId={selectingOfferId||bookingQuoteId} selectionRequest={activeConfirmationForJob(selectionRows,j.id)} notice={bookingNotice} onSelect={quoteId=>void book(quoteId)} onDateUpdated={(quoteId,update)=>setJobs(current=>current.map(job=>job.id===j.id?{...job,quotes:job.quotes.map((quote:any)=>quote.id===quoteId?{...quote,...update}:quote)}:job))} onRemoved={action=>{setJobs(current=>current.filter(job=>job.id!==j.id));setRequestNotice(action==='DELETE'?`${j.vehicleMake} ${j.vehicleModel} request deleted permanently.`:`${j.vehicleMake} ${j.vehicleModel} request cancelled — it is no longer available to transporters.`)}}/><article className={`dashboardCard quoteRequestCard${j.quotes.length>0?' hasCustomerQuotes':''}${j.id===newJobId?' newRequestCard':''}`} key={j.id} data-unread-card-activity={quoteRead.unread(j.id,quoteActivityVersion(j.quotes||[]))||undefined} onClickCapture={event=>{const toggle=(event.target as HTMLElement).closest('.customerCardToggle');if(toggle?.getAttribute('aria-expanded')==='false')quoteRead.mark(j.id,quoteActivityVersion(j.quotes||[]))}} data-vehicle-photo={vehiclePhotoUrl(j)||undefined} data-registration={j.registration||undefined} data-transport-label={transportTypeDisplay(j.transportType)} data-running-label={j.running?'Runs & drives':'Non-running'} data-collection-from={j.collectionFrom||undefined} data-collection-until={j.collectionUntil||undefined}><div className="bookingTop"><div><span className="statusPill">{label(j.status)}</span>{j.quotes.length>0&&<span className="quotesReceivedBadge">{j.quotes.length===1?'✓ Quote received':`✓ ${j.quotes.length} quotes received`}</span>}<h2>{j.vehicleMake} {j.vehicleModel}</h2><p className="bookingPartner">Requested collection · {new Date(j.collectionDate).toLocaleDateString('en-GB')}</p></div><div className="quoteCount"><strong>{j.quotes.length}</strong><span>Quotes</span></div></div><div className="routeVisual compactRoute"><div><i>●</i><span><small>Collection</small><b>{j.collection}</b></span></div><div className="routeLine"/><div><i>●</i><span><small>Delivery</small><b>{j.delivery}</b></span></div></div><div className="customerRequestDetailsPanel" data-request-details="true"><div className="customerRequestDetailsHead"><div><span>Original transport request</span><b>Vehicle & collection details</b></div><small>Everything supplied when this request was created</small></div><div className="customerRequestDetailsGrid"><div><span>Transport type</span><b>{transportTypeDisplay(j.transportType)}</b></div><div><span>Vehicle type</span><b>{j.vehicleType?vehicleTypeDisplay(j.vehicleType):'Not provided'}</b></div><div><span>Make</span><b>{j.vehicleMake||'Not provided'}</b></div><div><span>Model</span><b>{j.vehicleModel||'Not provided'}</b></div><div><span>Registration</span><b>{j.registration||'Not provided'}</b></div><div><span>Running condition</span><b>{j.running?'Runs and drives':'Non-running'}</b></div><div><span>Collection date</span><b>{collectionDateLabel(j.collectionDate)}</b></div>{j.collectionFrom&&<div><span>Collection window (UK)</span><b>{j.collectionFrom}–{j.collectionUntil}</b></div>}<div className="wide"><span>Collection</span><b>{j.collection}</b></div><div className="wide"><span>Delivery</span><b>{j.delivery}</b></div></div><VehiclePhotoField job={j}/></div><CustomerDesktopQuotes selectionRequest={activeConfirmationForJob(selectionRows,j.id)} job={j} busyQuoteId={selectingOfferId||bookingQuoteId} onSelect={q=>void selectDesktopOffer(j,q)} notice={bookingNotice}/>{j.quotes.map((q:any)=><div className="quoteOffer legacyCustomerQuote" key={q.id} data-quote-summary={JSON.stringify({name:q.transporter.name,verified:q.transporter.transporterVerification?.status==='APPROVED',message:q.message?.trim()||'No message provided',price:`£${(q.pricePence/100).toFixed(2)}`,date:quoteCollectionDateLabel(q,j.collectionDate),status:quoteCollectionStatus(q)})}><div className="quoteTransporter"><div className={`transporterAvatar${q.transporter.profileImageUrl?' hasProfileImage':''}`}>{q.transporter.profileImageUrl?<img src={q.transporter.profileImageUrl} alt={`${q.transporter.businessName||q.transporter.personName||'Transporter'} profile`}/>:'🚛'}</div><div><b>{q.transporter.name}</b>{q.transporter.transporterVerification?.status==='APPROVED'&&<span className="verifiedMini">✓ MoveAMotor Verified</span>}<p>{q.message}</p>{q.proposedCollectionDate&&<div className="infoPanel"><div className="infoRow"><span>{q.dateNegotiationStatus==='COUNTERED'?'Your counter-date':q.dateNegotiationStatus==='ACCEPTED'?'Agreed collection date':'Proposed collection date'}</span><b>{new Date(q.proposedCollectionDate).toLocaleDateString('en-GB')}</b></div><div className="infoRow"><span>Date status</span><b>{quoteCollectionStatus(q)}</b></div>{q.proposedCollectionFrom&&q.proposedCollectionUntil&&<div className="infoRow"><span>Collection window · UK</span><b>{q.proposedCollectionFrom} – {q.proposedCollectionUntil}</b></div>}{q.status==='PENDING'&&q.dateNegotiationStatus==='PROPOSED'&&<CustomerCollectionDateActions quoteId={q.id} proposedDate={q.proposedCollectionDate} onUpdated={update=>setJobs(current=>current.map(job=>job.id===j.id?{...job,quotes:job.quotes.map((quote:any)=>quote.id===q.id?{...quote,...update}:quote)}:job))}/>} {q.dateNegotiationStatus==='COUNTERED'&&<p className="muted">Awaiting the transporter’s response to your proposed date.</p>}</div>}</div><div className="transporterSummaryMeta"><div className="transporterTrustRow"><span>{q.transporter.verificationStatus==='APPROVED'?'✓ MoveAMotor Verified':'Verification pending'}</span><span>{q.transporter.averageRating!==null&&q.transporter.averageRating!==undefined?`★ ${Number(q.transporter.averageRating).toFixed(1)} · ${q.transporter.reviewCount} review${q.transporter.reviewCount===1?'':'s'}`:'★ New transporter'}</span><span>{q.transporter.yearsOperating===null||q.transporter.yearsOperating===undefined?'New business':`${q.transporter.yearsOperating} year${q.transporter.yearsOperating===1?'':'s'} operating`}</span></div><Link className="btn light transporterProfileLink" href={`/transporter/profile/${encodeURIComponent(q.transporter.id)}`}>View profile</Link></div></div><div className="quoteDecision"><span className="customerQuoteTotalLabel">Total price</span><strong>£{(q.pricePence/100).toFixed(2)}</strong>{q.status==='PENDING'&&!['PROPOSED','COUNTERED'].includes(q.dateNegotiationStatus)&&<button type="button" className="btn orange" disabled={bookingQuoteId!==null} aria-busy={bookingQuoteId===q.id} onClick={()=>book(q.id)}>{bookingQuoteId===q.id?'Checking availability…':'Select quote'}</button>}{q.expiresAt&&<small className="muted">Quote valid until {new Date(q.expiresAt).toLocaleString('en-GB',{timeZone:'Europe/London'})} UK time</small>}{q.status!=='PENDING'&&<span className="statusPill">{label(q.status)}</span>}</div>{bookingNotice&&bookingNotice.quoteId===q.id&&<div className={bookingNotice.type==='error'?'formNotice errorNotice':'formNotice successNotice'} role={bookingNotice.type==='error'?'alert':'status'}>{bookingNotice.text}</div>}</div>)}<CustomerRequestActions jobId={j.id} vehicle={`${j.vehicleMake} ${j.vehicleModel}`} status={j.status} hasBooking={!!j.booking} quoteCount={j.quotes.length} onRemoved={action=>{setJobs(current=>current.filter(job=>job.id!==j.id));setRequestNotice(action==='DELETE'?`${j.vehicleMake} ${j.vehicleModel} request deleted permanently.`:`${j.vehicleMake} ${j.vehicleModel} request cancelled — it is no longer available to transporters.`)}}/></article>{quoteRead.desktop && declineNotice}</div>})}</section>}</main>}
