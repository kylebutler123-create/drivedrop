'use client';
import {FormEvent,useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import MessageSafetyDialog, {type SafetyAction} from './MessageSafetyDialog';
import type {MessagingState} from '@/lib/message-safety-options';
import './message-safety.css';
import MessageIcon from '../components/MessageDesignIcon';
import {prepareMessageImages} from '@/lib/prepare-message-images';
import '../customer-messages-polish.css';
import '../admin-communication.css';
import {MobileInbox, MobileConversationCard, MobileConversationHeader, messageDay, messageTime} from './MobileMessages';

type Attachment={id:string;mimeType:string;createdAt?:string};
type Booking={id:string;status:string;customer:{id:string;name:string};transporter:{id:string;name:string};job:{id?:string;mobileVehiclePhotoPath?:string|null;vehicleMake:string;vehicleModel:string;collection:string;delivery:string};messages:{id:string;body:string;createdAt:string;sender:{name:string;role:string}}[]};
type Me={id:string;name:string;role:'CUSTOMER'|'TRANSPORTER'|'ADMIN'};
type Message={id:string;body:string;createdAt:string;readAt?:string|null;senderId?:string;sender:{name:string;role:string};attachments?:Attachment[]};
type InboxView='ALL'|'UNREAD';
const label=(s:string)=>s.replaceAll('_',' ').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
const supportConversationId=(value:string)=>value.startsWith('support:')?value.slice('support:'.length):null;
const bookingReference=(value:any)=>{const id=String(value??'').trim();return id?`DD-${id.slice(-8).toUpperCase()}`:'Not available'};
const latestBookingMessage=(booking:Booking)=>{let latest=booking.messages?.[0];for(const message of booking.messages||[]){if(!latest||Date.parse(message.createdAt)>Date.parse(latest.createdAt))latest=message}return latest};
const latestMessageTime=(booking:Booking)=>{const time=Date.parse(latestBookingMessage(booking)?.createdAt||'');return Number.isFinite(time)?time:0};

export default function MessagesPage(){
 const[me,setMe]=useState<Me|null>(null),[bookings,setBookings]=useState<Booking[]>([]),[selectedId,setSelectedId]=useState<string|null>(null),[messages,setMessages]=useState<Message[]>([]),[unreadByBooking,setUnreadByBooking]=useState<Record<string,number>>({});
 const[loading,setLoading]=useState(true),[sending,setSending]=useState(false),[deleting,setDeleting]=useState(false),[body,setBody]=useState(''),[notice,setNotice]=useState(''),[images,setImages]=useState<File[]>([]);const fileRef=useRef<HTMLInputElement>(null);const linkedBookingId=useRef<string|null>(null);
 const activeBookingId=useRef<string|null>(null);
 const adminRecipient=useRef<{bookingId:string;recipientId:string}|null>(null);
 const messageRequest=useRef<AbortController|null>(null);
 const sendInFlight=useRef(false);
 const mounted=useRef(false);
 const [safetyAction,setSafetyAction]=useState<SafetyAction|null>(null);
 const [messaging,setMessaging]=useState<MessagingState>('open');
 const [safetyNotice,setSafetyNotice]=useState('');
 const [messagesLoading,setMessagesLoading]=useState(false);
 const [messageLoadError,setMessageLoadError]=useState('');
 const [inboxView,setInboxView]=useState<InboxView>('ALL');
 const [searchQuery,setSearchQuery]=useState('');
 const [mobileViewport,setMobileViewport]=useState(false);
 useEffect(()=>{const media=window.matchMedia('(max-width:1023px)');const sync=()=>setMobileViewport(media.matches);sync();media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync)},[]);

 function changeConversation(id:string|null){
  if(activeBookingId.current===id)return;
  activeBookingId.current=id;
  messageRequest.current?.abort();
  messageRequest.current=null;
  setMessages([]);
  setMessagesLoading(id!==null);
  setMessageLoadError('');
  setBody('');
  setImages([]);
  setNotice('');
  if(fileRef.current)fileRef.current.value='';
  setSafetyAction(null); setSafetyNotice(''); setMessaging('open');
  setSelectedId(id);
 }

 async function loadBookings(preferredId?:string|null){const[m,b]=await Promise.all([fetch('/api/me',{cache:'no-store'}),fetch('/api/my-bookings?scope=messages',{cache:'no-store'})]);if(m.ok)setMe(await m.json());if(b.ok){const rows=await b.json();setBookings(rows);const current=activeBookingId.current;changeConversation(current&&rows.some((r:Booking)=>r.id===current)?current:preferredId&&rows.some((r:Booking)=>r.id===preferredId)?preferredId:null)}setLoading(false)}
 async function loadUnread(){const r=await fetch('/api/messages/unread-count',{cache:'no-store'});if(r.ok){const d=await r.json();setUnreadByBooking(d.byBooking||{})}}
 async function markRead(bookingId:string){const supportId=supportConversationId(bookingId);const r=await fetch(supportId?'/api/support/messages':'/api/bookings/messages',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify(supportId?{conversationId:supportId}:{bookingId})});if(r.ok){setUnreadByBooking(x=>({...x,[bookingId]:0}));window.dispatchEvent(new Event('drivedrop:messages-read'))}}

 async function loadMessages(bookingId:string){
  if(!mounted.current||activeBookingId.current!==bookingId||messageRequest.current)return;
  const controller=new AbortController();
  messageRequest.current=controller;
  const isCurrent=()=>!controller.signal.aborted&&messageRequest.current===controller&&activeBookingId.current===bookingId;
  try{
   const supportId=supportConversationId(bookingId);const r=await fetch(supportId?`/api/support/messages?conversationId=${encodeURIComponent(supportId)}`:`/api/bookings/messages?bookingId=${encodeURIComponent(bookingId)}`,{cache:'no-store',signal:controller.signal});
   const rows=await r.json();
   if(!isCurrent())return;
   if(!r.ok||!Array.isArray(rows))throw new Error('Unable to load messages');
   const state=r.headers.get('X-Booking-Messaging');
   setMessaging(state==='blocked'||state==='paused'?state:'open');
   setMessages(rows);
   setMessageLoadError('');
   await markRead(bookingId).catch(()=>{});
  }catch{
   if(isCurrent())setMessageLoadError('Unable to load this conversation. We will try again shortly.');
  }finally{
   if(messageRequest.current===controller){
    messageRequest.current=null;
    setMessagesLoading(false);
   }
  }
 }


 function selectBooking(id:string){
  if(sendInFlight.current||deleting)return;
  if(adminRecipient.current?.bookingId!==id)adminRecipient.current=null;
  const isClosing=id===activeBookingId.current;
  if((body.trim()||images.length)&&!window.confirm(isClosing?'Close conversation? Your unsent message and selected pictures will be cleared.':'Switch conversations? Your unsent message and selected pictures will be cleared.'))return;
  changeConversation(isClosing?null:id);
 }

 useEffect(()=>{mounted.current=true;const params=new URLSearchParams(window.location.search);linkedBookingId.current=params.get('bookingId');const recipientId=params.get('recipientId');adminRecipient.current=linkedBookingId.current&&recipientId?{bookingId:linkedBookingId.current,recipientId}:null;loadBookings(linkedBookingId.current);loadUnread();const t=setInterval(()=>{loadBookings();loadUnread()},5000);return()=>{mounted.current=false;clearInterval(t);messageRequest.current?.abort();messageRequest.current=null}},[]);
 useEffect(()=>{
  if(loading||!selectedId||selectedId!==linkedBookingId.current)return;
  const frame=window.requestAnimationFrame(()=>{
   if(!(me?.role==='ADMIN'&&window.matchMedia('(min-width:1024px)').matches))document.getElementById('selected-conversation')?.closest('.conversationEntry')?.scrollIntoView({behavior:'smooth',block:'start'});
   linkedBookingId.current=null;
  });
  return()=>window.cancelAnimationFrame(frame);
 },[loading,selectedId]);
 useEffect(()=>{
  if(!selectedId)return;
  void loadMessages(selectedId);
  const t=setInterval(()=>void loadMessages(selectedId),3000);
  return()=>{
   clearInterval(t);
   messageRequest.current?.abort();
   messageRequest.current=null;
  };
 },[selectedId]);
 useEffect(()=>{
  if(!selectedId||me?.role==='ADMIN')return;
  const viewport=window.visualViewport;
  const sync=()=>{
   document.documentElement.style.setProperty('--dd-message-height',`${viewport?.height||window.innerHeight}px`);
   document.documentElement.style.setProperty('--dd-message-top',`${viewport?.offsetTop||0}px`);
  };
  sync();viewport?.addEventListener('resize',sync);viewport?.addEventListener('scroll',sync);
  return()=>{viewport?.removeEventListener('resize',sync);viewport?.removeEventListener('scroll',sync);document.documentElement.style.removeProperty('--dd-message-height');document.documentElement.style.removeProperty('--dd-message-top');};
 },[selectedId,me?.role]);
 const selected=useMemo(()=>bookings.find(b=>b.id===selectedId)||null,[bookings,selectedId]);
 const adminRecipientLabel=useMemo(()=>{if(me?.role!=='ADMIN'||!selected||selected.status==='SUPPORT'||adminRecipient.current?.bookingId!==selected.id)return null;const id=adminRecipient.current.recipientId;if(id===selected.customer.id)return`Customer · ${selected.customer.name}`;if(id===selected.transporter.id)return`Transporter · ${selected.transporter.name}`;return null},[me,selected]);
 const sortedBookings=useMemo(()=>[...bookings].sort((a,b)=>latestMessageTime(b)-latestMessageTime(a)),[bookings]);
 const normalizedSearch=searchQuery.trim().toLowerCase();
 const visibleBookings=useMemo(()=>sortedBookings.filter(b=>{
  if(inboxView==='UNREAD'&&!((unreadByBooking[b.id]||0)>0||b.id===selectedId))return false;
  if(!normalizedSearch)return true;
  const other=b.status==='SUPPORT'?(me?.role==='ADMIN'?b.customer.name:'MoveAMotor Support'):me?.role==='CUSTOMER'?b.transporter.name:b.customer.name;
  return [b.job.vehicleMake,b.job.vehicleModel,`${b.job.vehicleMake} ${b.job.vehicleModel}`,other,bookingReference(b.id)].some(value=>value.toLowerCase().includes(normalizedSearch));
 }),[inboxView,sortedBookings,unreadByBooking,selectedId,normalizedSearch,me?.role]);

 async function deleteConversation(bookingId:string){
  if(deleting||sending)return;
  const draftWarning=body.trim()||images.length?' Any unsent message or selected pictures will be discarded.':'';
  if(!window.confirm(`Delete this conversation from your inbox? It will remain available to the other person and return if a new message is sent.${draftWarning}`))return;
  setDeleting(true);
  setNotice('');
  try{
   const r=await fetch('/api/bookings/messages',{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({bookingId})});
   const d=await r.json().catch(()=>null);
   if(!r.ok){setNotice(typeof d?.error==='string'?d.error:'Unable to delete conversation');return}
   changeConversation(null);
   setBookings(x=>x.filter(b=>b.id!==bookingId));
   setUnreadByBooking(x=>{const next={...x};delete next[bookingId];return next});
   window.dispatchEvent(new Event('drivedrop:messages-read'));
  }catch{
   if(mounted.current)setNotice('Unable to delete conversation. Please try again.');
  }finally{
   if(mounted.current)setDeleting(false);
  }
 }

 async function send(e:FormEvent){
  e.preventDefault();
  const bookingId=activeBookingId.current;
  if(messaging!=='open'||sendInFlight.current||!bookingId||bookingId!==selectedId||(!body.trim()&&!images.length))return;
  sendInFlight.current=true;
  setSending(true);
  setNotice('');
  try{
   const supportId=supportConversationId(bookingId);
   let r:Response;
   if(supportId){
    r=await fetch('/api/support/messages',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({conversationId:supportId,body})});
   }else{
    const f=new FormData();
    f.set('bookingId',bookingId);
    if(me?.role==='ADMIN'&&adminRecipient.current?.bookingId===bookingId)f.set('recipientId',adminRecipient.current.recipientId);
    f.set('body',body);
    let prepared:File[];
    try{prepared=await prepareMessageImages(images);}catch(error){setNotice(error instanceof Error?error.message:'Unable to prepare images.');return;}
    prepared.forEach(img=>f.append('images',img));
    r=await fetch('/api/bookings/messages',{method:'POST',body:f});
   }
   const d=await r.json().catch(()=>null);
   if(!mounted.current||activeBookingId.current!==bookingId)return;
   if(!r.ok){setNotice(typeof d?.error==='string'?d.error:'Unable to send message');return;}
   if(typeof d?.id!=='string'||typeof d?.createdAt!=='string'||!d?.sender){
    setNotice('We could not confirm the sent message. Check this conversation before trying again.');
    return;
   }
   // A poll started before sending must not replace the newly sent message.
   messageRequest.current?.abort();
   messageRequest.current=null;
   setBody('');
   setImages([]);
   if(fileRef.current)fileRef.current.value='';
   setMessages(x=>x.some(m=>m.id===d.id)?x:[...x,d]);
   setBookings(x=>x.map(b=>b.id===bookingId&&!b.messages?.some(m=>m.id===d.id)?{...b,messages:[...(b.messages||[]),d]}:b));
   setMessagesLoading(false);
   await loadMessages(bookingId);
  }catch{
   if(mounted.current&&activeBookingId.current===bookingId)setNotice('We could not confirm whether your message was sent. Check your connection and this conversation before trying again.');
  }finally{
   sendInFlight.current=false;
   if(mounted.current)setSending(false);
  }
 }
 if(loading)return <main className="shell dashboardShell"><div className="dashboardCard">Loading conversations…</div></main>;
 if(!me)return <main className="shell dashboardShell"><div className="dashboardCard"><h1>Messages</h1><p>Please sign in to view booking conversations.</p><Link className="btn orange" href="/login">Sign in</Link></div></main>;
 const dashboard=me.role==='CUSTOMER'?'/customer':me.role==='TRANSPORTER'?'/transporter':'/admin';
 const unreadTotal=Object.values(unreadByBooking).reduce((n,v)=>n+v,0);
 return <main className={`shell dashboardShell messagesShell ${['CUSTOMER','TRANSPORTER'].includes(me.role)?`customerMessagesPolish ddMessagesPage${selected?' ddThreadOpen':''}`:''}`}>{me.role!=='ADMIN'&&<MobileInbox query={searchQuery} onSearch={setSearchQuery} view={inboxView} onView={setInboxView} count={bookings.length} unread={unreadTotal}/>}<Link className="backLink" href={dashboard}>← Back to dashboard</Link><header className="dashboardHero messagesHero"><div><span className="dashboardEyebrow">Marketplace conversations</span><h1>{me.role==='ADMIN'?'Messages':'Your messages'}</h1><p>{me.role==='ADMIN'?'Manage booking conversations and customer support.':'Keep delivery conversations and MoveAMotor Support messages together in one place.'}</p></div><div className="messagesHeroStats"><button type="button" onClick={()=>setInboxView('ALL')} aria-pressed={inboxView==='ALL'} className={inboxView==='ALL'?'isActive':''}><span>Conversations</span><strong>{bookings.length}</strong></button><button type="button" onClick={()=>setInboxView('UNREAD')} aria-pressed={inboxView==='UNREAD'} className={inboxView==='UNREAD'?'isActive':''}><span>Unread</span><strong>{unreadTotal}</strong></button></div></header>{bookings.length===0?<div className="dashboardCard emptyState"><div><span className="messageLegacyIcon">💬</span><MessageIcon name="chat"/></div><h3>No conversations yet</h3><p>Booking messages and MoveAMotor Support conversations will appear here.</p></div>:<div className="messagesLayout"><section className="dashboardCard conversationListPanel"><div className="conversationListHeading"><div><span className="dashboardEyebrow dark">Inbox</span><h2>Conversations</h2></div><span>{visibleBookings.length}</span></div><div className="conversationSearch"><span aria-hidden="true" className="messageLegacyIcon">⌕</span><MessageIcon name="search"/><input type="search" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} placeholder="Search vehicle, person or reference" aria-label="Search conversations"/>{searchQuery&&<button type="button" onClick={()=>setSearchQuery('')} aria-label="Clear conversation search">Clear</button>}</div><div className="conversationList">{visibleBookings.length===0?<div className="emptyState conversationFilterEmpty"><div>{normalizedSearch?'⌕':'✓'}</div><h3>{normalizedSearch?'No conversations found':'No unread conversations'}</h3><p>{normalizedSearch?'Try a vehicle, person’s name or delivery reference.':'You are all caught up.'}</p></div>:visibleBookings.map(b=>{const support=b.status==='SUPPORT';const other=support?(me.role==='ADMIN'?b.customer.name:'MoveAMotor Support'):me.role==='CUSTOMER'?b.transporter.name:b.customer.name;const latest=latestBookingMessage(b);const active=b.id===selectedId;const unread=unreadByBooking[b.id]||0;return <div key={b.id} className="conversationEntry" data-active={active||undefined}><button type="button" onClick={()=>selectBooking(b.id)} disabled={sending||deleting} aria-expanded={active} aria-controls={active?'selected-conversation':undefined} className={`conversationCard ${active?'isActive':''} ${unread?'hasUnread':''} ${support?'isSupport':''}`}>{me.role!=='ADMIN'&&<MobileConversationCard booking={b} person={other} unread={unread} latest={latest}/>}<span className="conversationDesignAvatar"><MessageIcon name={support?'chat':'truck'}/></span><div className="conversationTop"><div><span className="conversationVehicle">{support?'MoveAMotor Support':`${b.job.vehicleMake} ${b.job.vehicleModel}`}</span><small className="conversationPerson">{other}</small><small className="conversationCardReference">{support?'Private support conversation':bookingReference(b.id)}</small></div><div className="conversationMeta">{unread>0&&<span className="conversationUnread">{unread}</span>}<span className={`conversationDesignStatus ${b.status==='DELIVERED'||b.status==='COMPLETED'?'isCompleted':''}`}>{support?'Support':label(b.status)}</span>{latest&&<small className="conversationDesignTime">{new Date(latest.createdAt).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</small>}</div></div><p>{latest?(latest.body==='Photo'?<><span className="messageLegacyIcon">📷 </span><MessageIcon name="camera"/>Picture message</>:latest.body):'No messages yet'}</p>{latest&&<small className="conversationTime">{new Date(latest.createdAt).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</small>}<span className="conversationDesignChevron"><MessageIcon name="chevron"/></span></button>{active&&<section id="selected-conversation" className="dashboardCard conversationPanel inlineConversationPanel">{selected?<>{me.role!=='ADMIN'&&<MobileConversationHeader blocked={messaging==='blocked'} onReport={()=>setSafetyAction('report')} onBlock={()=>setSafetyAction(messaging==='blocked'?'unblock':'block')} booking={selected} person={other} busy={sending||deleting} onBack={()=>selectBooking(selected.id)} onDelete={()=>void deleteConversation(selected.id)}/ >}{me.role==='ADMIN'&&<div className="adminThreadHeading"><div><b>{selected.status==='SUPPORT'?'MoveAMotor Support':`${selected.job.vehicleMake} ${selected.job.vehicleModel}`}</b><small>{selected.status==='SUPPORT'?`Private support · ${selected.customer.name}`:`${bookingReference(selected.id)} · ${selected.customer.name} / ${selected.transporter.name}`}</small></div>{selected.status!=='SUPPORT'&&<Link prefetch={false} href={`/admin?view=operations#booking-${encodeURIComponent(selected.id)}`}>View booking</Link>}</div>}{selected.status!=='SUPPORT'&&me.role!=='ADMIN'&&<>
 <div className="desktopSafetyActions"><button className="textAction" type="button" onClick={()=>setSafetyAction('report')}>Report message</button><button className="textAction" type="button" onClick={()=>setSafetyAction(messaging==='blocked'?'unblock':'block')}>{messaging==='blocked'?'Unblock user':'Block user'}</button></div>
 {safetyAction&&<MessageSafetyDialog key={selected.id+safetyAction} action={safetyAction} bookingId={selected.id} person={other} candidates={messages.filter(m=>m.senderId===(me.id===selected.customer.id?selected.transporter.id:selected.customer.id))} onClose={()=>setSafetyAction(null)} onSaved={(text,state)=>{if(activeBookingId.current!==selected.id)return;messageRequest.current?.abort();messageRequest.current=null;if(state)setMessaging(state);setSafetyNotice(text);setSafetyAction(null);void loadMessages(selected.id)}}/>}
 {safetyNotice&&<p className="messagingSafetyNotice" role="status">{safetyNotice}</p>}
 </>}<div className="messageStream">{messagesLoading?<p className="muted" role="status">Loading messages…</p>:messageLoadError&&messages.length===0?<p className="formNotice errorNotice" role="alert">{messageLoadError}</p>:messages.length===0?<div className="emptyState messageEmpty"><div><span className="messageLegacyIcon">💬</span><MessageIcon name="chat"/></div><h3>Start the conversation</h3><p>{selected.status==='SUPPORT'?'Send a private message to MoveAMotor Support.':'Send a message or picture about this delivery.'}</p></div>:messages.map((m,index)=>{const mine=m.senderId?m.senderId===me.id:m.sender.name===me.name;return <div id={'message-'+m.id} key={m.id} className={`messageRow ${mine?'mine':'theirs'}`}>{me.role!=='ADMIN'&&(index===0||messageDay(messages[index-1].createdAt)!==messageDay(m.createdAt))&&<div className="ddMobileOnly ddMessageDate">{messageDay(m.createdAt)}</div>}<div className="messageBubble messageBubblePolished"><div className="messageSender">{mine?'You':m.sender.name}</div>{m.body&&m.body!=='Photo'&&<span className="messageBody">{m.body}</span>}{m.attachments&&m.attachments.length>0&&<div className={`messageAttachmentGrid count${Math.min(m.attachments.length,4)}`}>{m.attachments.map(a=><a key={a.id} href={`/api/messages/attachments/${a.id}`} target="_blank" rel="noreferrer" className="messageAttachment"><img src={`/api/messages/attachments/${a.id}`} alt="Message attachment"/></a>)}</div>}<small className="messageTimestamp"><span className="ddMessageFullTime">{new Date(m.createdAt).toLocaleString('en-GB')}</span><time className="ddMobileOnly ddMessageShortTime" dateTime={m.createdAt}>{messageTime(m.createdAt)}</time></small></div></div>})}</div>{adminRecipientLabel&&<div className="formNotice" role="status"><strong>Message recipient · {adminRecipientLabel}</strong><div style={{marginTop:4,fontSize:11,fontWeight:600}}>This message remains in the booking conversation for dispute transparency.</div></div>}<>{messaging!=='open'&&<p className="messagingSafetyNotice" role="status">{messaging==='blocked'?'You blocked this user. Messaging is paused across your bookings.':'Messaging is paused between these accounts.'} <Link href="/help">Contact support</Link></p>}<form onSubmit={send} className="messageComposer"><div className="messageComposerTop"><div className="field messageTextField"><label htmlFor="conversation-message"><span className="messageLegacyLabel">MESSAGE</span><span className="messageDesignLabel">Message</span></label><textarea id="conversation-message" rows={3} maxLength={2000} disabled={sending||messaging!=='open'} value={body} onChange={e=>setBody(e.target.value)} placeholder={mobileViewport&&me.role!=='ADMIN'?'Write a message…':selected.status==='SUPPORT'?'Write a private support message…':'Write a message about this booking…'}/></div>{selected.status!=='SUPPORT'&&<div className="messagePictureControl"><label className="messageAttachButton"><span className="messageLegacyIcon">📷 </span><MessageIcon name="camera"/><span className="ddMobileOnly ddAttachImage"><MessageIcon name="image"/></span>Add pictures<input ref={fileRef} disabled={sending||messaging!=='open'} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{const files=Array.from(e.target.files||[]).slice(0,4);setImages(files);if((e.target.files?.length||0)>4)setNotice('You can attach up to 4 pictures per message.')}}/></label><small>JPG, PNG or WebP · up to 4</small></div>}</div>{images.length>0&&<div className="selectedAttachments">{images.map((img,i)=><span key={`${img.name}-${i}`}><span className="messageLegacyIcon">📷 </span><MessageIcon name="camera"/>{img.name.length>24?`${img.name.slice(0,21)}…`:img.name}</span>)}<button type="button" className="textAction" disabled={sending} onClick={()=>{setImages([]);if(fileRef.current)fileRef.current.value=''}}>Remove pictures</button></div>}{notice&&<div className="formNotice errorNotice">{notice}</div>}<div className="messageComposerActions">{selected.status!=='SUPPORT'&&<button type="button" className="textAction dangerAction" disabled={sending||deleting} onClick={()=>deleteConversation(selected.id)}><MessageIcon name="trash"/>{deleting?'Deleting…':'Delete conversation'}</button>}<button className="btn orange" disabled={sending||deleting||messaging!=='open'||(!body.trim()&&!images.length)}><MessageIcon name="send"/>{sending?'Sending…':images.length?`Send ${images.length>1?'message & pictures':'message & picture'}`:'Send message'}</button></div></form></></>:<div className="emptyState messageSelectEmpty"><div><span className="messageLegacyIcon">💬</span><MessageIcon name="chat"/></div><h3>Select a conversation</h3><p>Choose a booking to read and reply to messages.</p></div>}</section>}</div>})}</div></section></div>}</main>;
}
