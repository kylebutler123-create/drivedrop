'use client';
import {useState} from 'react';
import Link from 'next/link';
import JourneyCardMedia from './JourneyCardMedia';
import VehiclePhoto from './VehiclePhoto';
import Icon,{vehicleTypeIcon} from './DeliveryDesignIcon';
import {transportTypeDisplay} from '@/lib/transport-types';
import {vehicleTypeDisplay} from '@/lib/vehicle-types';
import '../transporter-compact-cards.css';
import '../transporter-expanded-cards.css';
import '../transporter-proof-polish.css';
import '../transporter-compact-transport-details.css';

export const compactDate=(value:unknown)=>{
 const date=value?new Date(String(value)):null;
 return date&&Number.isFinite(date.getTime())?date.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'Europe/London'}):'Not specified';
};
export default function TransporterCompactRow({job,date,dateLabel='Collection',status,count,price,kind,open=false,collectionWindow,bookingId}:{job:any;date:unknown;dateLabel?:string;status?:string;count?:number;price?:number;bookingId?:string;kind:'jobs'|'quotes'|'active'|'completed'|'cancelled';open?:boolean;collectionWindow?:{from?:string|null;until?:string|null}}){
 const window=collectionWindow??(kind==='jobs'?{from:job.collectionFrom,until:job.collectionUntil}:null);
 return <span className={`tdCompactRow tdCompact-${kind}`}>
  {kind==='jobs'||kind==='active'?<JourneyCardMedia collection={job.collection} delivery={job.delivery} id={bookingId||job.id} booking={Boolean(bookingId)}><VehiclePhoto job={job}><Icon name={vehicleTypeIcon(job.vehicleType)}/><small>No vehicle photo</small></VehiclePhoto></JourneyCardMedia>:<span className="tdCompactVehicle"><VehiclePhoto job={job}><Icon name={vehicleTypeIcon(job.vehicleType)}/></VehiclePhoto></span>}
  <span className="tdCompactIdentity"><strong>{job.vehicleMake} {job.vehicleModel}{job.registration&&<span className="desktopVehicleRegistration"> · {job.registration}</span>}</strong><span className="tdCompactAddresses"><span className="tdCompactAddress"><Icon name="pin"/><span><b>Collection:</b> {job.collection}</span></span><span className="tdCompactAddress"><Icon name="pin"/><span><b>Delivery:</b> {job.delivery}</span></span></span></span>
  <span className="tdCompactTransportDetails"><span>{transportTypeDisplay(job.transportType).replace(/\s*[\p{Extended_Pictographic}\uFE0F]+/gu,'')}</span><span>{vehicleTypeDisplay(job.vehicleType)}</span><span>{job.running?'Runs & drives':'Non-running'}</span></span>
  <span className="tdCompactDate"><small>{dateLabel}</small><span>{compactDate(date)}</span>{window?.from&&window.until&&<span className="tdCompactCollectionWindow"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>{window.from} – {window.until} <small>UK time</small></span></span>}</span>
  <span className="tdCompactMeta">{typeof count==='number'&&<span>{count} quote{count===1?'':'s'}</span>}{typeof price==='number'&&<span className="tdCompactPrice"><small>Your quote</small><strong>{new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:2}).format(price/100)}</strong></span>}</span>
  <span className="tdCompactStatusSlot">{status&&<span className="tdCompactStatus">{status}</span>}</span>
  <span className={'tdCompactChevron'+(open?' isOpen':'')}><Icon name="down"/></span>
 </span>;
}

export function openActiveProof(card:HTMLElement,stage:'collection'|'delivery'){
 const mount=card.querySelector<HTMLElement>(`:scope > .bookingColumns ${stage==='collection'?'[data-poc]':'[data-pod-mount]'}`);
 if(!mount)return;
 if(card.classList.contains('isCollapsed'))card.querySelector<HTMLButtonElement>(':scope > .transporterCardToggle')?.click();
 // Reuse the existing form and its draft, validation and success handler.
 mount.querySelector<HTMLButtonElement>(':scope > button')?.click();
 requestAnimationFrame(()=>{
  const form=mount.querySelector<HTMLFormElement>('form');
  form?.scrollIntoView({block:'nearest',behavior:'smooth'});
  form?.querySelector<HTMLElement>('input:not([type="hidden"]),textarea,button')?.focus({preventScroll:true});
 });
}

export function ActiveCompactRow({booking}:{booking:any}){
 const[open,setOpen]=useState(false);
 const stage=['CONFIRMED','COLLECTION_SCHEDULED'].includes(booking.status)?'collection':['IN_TRANSIT','ARRIVING_SOON'].includes(booking.status)?'delivery':null;
 const status=booking.status.replaceAll('_',' ').toLowerCase().replace(/\b\w/g,(c:string)=>c.toUpperCase());
 return <div className="tdActiveHeader"><button type="button" className="tdCompactToggle" aria-expanded={open} aria-label={`View delivery details for ${booking.job.vehicleMake} ${booking.job.vehicleModel}`} onClick={event=>{
  const card=event.currentTarget.closest('.transporterBooking');
  card?.querySelector<HTMLButtonElement>(':scope > .transporterCardToggle')?.click();
  setOpen(!card?.classList.contains('isCollapsed'));
 }}><TransporterCompactRow kind="active" bookingId={booking.id} job={booking.job} date={booking.agreedCollectionDate||booking.job.collectionDate} collectionWindow={{from:booking.job.collectionFrom,until:booking.job.collectionUntil}} open={open}/></button>
 <div className="tdActiveCompactActions"><span className="tdCompactContacts"><Link href={`/messages?bookingId=${encodeURIComponent(booking.id)}`} aria-label="Message customer"><Icon name="chat"/></Link>{booking.customer.phone&&<a href={`tel:${String(booking.customer.phone).replace(/[^\d+]/g,'')}`} aria-label="Call customer"><Icon name="phone"/></a>}</span>
 {stage?<button type="button" className="tdCompactProofAction" onClick={event=>{
  const card=event.currentTarget.closest<HTMLElement>('.transporterBooking');
  if(card){openActiveProof(card,stage);setOpen(!card.classList.contains('isCollapsed'))}
 }}>{stage==='collection'?'Complete collection':'Complete delivery'}</button>:<span/>}
 <span className="tdCompactStatus">{status}</span></div></div>;
}
