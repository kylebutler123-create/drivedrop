'use client';
import {useEffect,useMemo,useRef,useState} from 'react';
import Link from 'next/link';
import {useSessionHomeHref} from '../components/SessionBoundary';
import NotificationDesignIcon from '../components/NotificationDesignIcon';
import '../customer-notifications-polish.css';
import '../admin-communication.css';
import './mobile-notifications.css';

type Notification={id:string;type:string;title:string;body:string;href:string|null;readAt:string|null;createdAt:string};
const adminMobileIcons:Partial<Record<string,string>>={
 ADMIN_DISPUTE:'DISPUTE',
 ADMIN_VERIFICATION:'VERIFICATION',
 ADMIN_PAYOUT_HELD:'PAYOUT',
};
const statementPath=/^\/bookings\/[A-Za-z0-9_-]+\/statement$/;
const icon=(type:string)=>type==='QUOTE'?'£':type==='BOOKING'?'✓':type==='PAYMENT'?'£':type==='DELIVERY'?'🚗':type==='MESSAGE'?'💬':type==='DISPUTE'?'!':type==='REVIEW'?'★':type==='VERIFICATION'?'🛡️':'🔔';
const destination=(n:Notification)=>n.type==='QUOTE'?'/customer?view=quotes#quote-requests':n.type==='BOOKING'?'/transporter?view=deliveries':n.type==='PAYMENT'?(n.title==='Payout released'?(n.href?.startsWith('/transporter?view=completed')?n.href:'/transporter?view=completed'):n.href||'/transporter?view=deliveries'):n.type==='DELIVERY'?'/customer?view=bookings':n.type==='MESSAGE'?'/messages':n.type==='VERIFICATION'?null:n.href;
const tone=(type:string)=>type==='DISPUTE'?'danger':type==='PAYMENT'||type==='QUOTE'?'finance':type==='VERIFICATION'?'compliance':type==='DELIVERY'||type==='BOOKING'?'delivery':'standard';

export default function NotificationsPage(){
 const homeHref=useSessionHomeHref();
 const isAdmin=homeHref==='/admin';
 const[items,setItems]=useState<Notification[]>([]),[loading,setLoading]=useState(true),[expanded,setExpanded]=useState<string|null>(null);
 const[desktopAutoRead,setDesktopAutoRead]=useState(false),[readError,setReadError]=useState<string|null>(null);
 const [loadError,setLoadError]=useState(false);
 const [markingAll,setMarkingAll]=useState(false);
 const lastLoad=useRef(0);
 const marking=useRef(new Set<string>());
 useEffect(()=>{
  const media=window.matchMedia('(min-width:1024px)');
  const sync=()=>setDesktopAutoRead(media.matches&&!!document.querySelector('.approvedWorkspaceNav[data-role="customer"]'));
  sync();media.addEventListener('change',sync);
  return()=>media.removeEventListener('change',sync);
 },[]);
 async function load(){
  const request=++lastLoad.current;
  try{
   const response=await fetch('/api/notifications',{cache:'no-store'});
   if(!response.ok)throw new Error('Unable to load notifications');
   const data=await response.json();
   if(!Array.isArray(data.notifications))throw new Error('Invalid notification list');
   if(request===lastLoad.current){setItems(data.notifications);setLoadError(false);}
  }catch{if(request===lastLoad.current)setLoadError(true);}
  finally{if(request===lastLoad.current)setLoading(false);}
 }
 useEffect(()=>{
  let active=true;
  let timer:number|undefined;
  async function poll(){
   await load();
   if(active)timer=window.setTimeout(poll,5000);
  }
  void poll();
  return()=>{active=false;window.clearTimeout(timer);lastLoad.current++;};
 },[]);
 async function mark(id:string){
  if(marking.current.has(id))return;
  marking.current.add(id);setReadError(null);
  try{
   const response=await fetch('/api/notifications',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id})});
   if(!response.ok)throw new Error('Unable to mark notification');
   lastLoad.current++;
   setItems(x=>x.map(n=>n.id===id?{...n,readAt:n.readAt||new Date().toISOString()}:n));
   window.dispatchEvent(new Event('drivedrop:notifications-read'));
  }catch{setReadError('Could not mark this notification as read. Please try again.');}
  finally{marking.current.delete(id);}
 }
 async function markAll(){
  if(markingAll)return;
  const unreadIds=new Set(items.filter(n=>!n.readAt).map(n=>n.id));
  setMarkingAll(true);setReadError(null);
  try{
   const response=await fetch('/api/notifications',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({all:true})});
   if(!response.ok)throw new Error('Unable to mark all notifications');
   lastLoad.current++;
   setItems(x=>x.map(n=>unreadIds.has(n.id)&&!n.readAt?{...n,readAt:new Date().toISOString()}:n));
   window.dispatchEvent(new Event('drivedrop:notifications-read'));
  }catch{setReadError('Could not mark all notifications as read. Please try again.');}
  finally{setMarkingAll(false);}
 }
 const unread=items.filter(n=>!n.readAt).length;
 const grouped=useMemo(()=>{const now=new Date(),todayKey=now.toDateString();const today:Notification[]=[],earlier:Notification[]=[];items.forEach(n=>(new Date(n.createdAt).toDateString()===todayKey?today:earlier).push(n));return{today,earlier}},[items]);
 const renderGroup=(title:string,rows:Notification[])=><>{rows.length>0&&<section className="notificationGroup">
  <div className="notificationGroupHeading"><h2>{title}</h2><span>{rows.length}</span></div>
  <div className="notificationList">{rows.map(n=>{
   const statementHref = n.type === 'PAYMENT' && n.title === 'Payout released' && n.href && statementPath.test(n.href)
    ? n.href : null;
   const href=statementHref||(isAdmin?(n.href||(n.type==='MESSAGE'?'/messages':null)):destination(n));
   const open=expanded===n.id,isUnread=!n.readAt;
   const adminIcon=isAdmin&&adminMobileIcons[n.type];
   const summary=<>
    <span className="notificationIcon">
     <span className="notificationLegacyVisual">{icon(n.type)}</span>
     <span className="notificationDesktopVisual">
      {adminIcon&&<span className="notificationAdminIcon"><NotificationDesignIcon type={adminIcon}/></span>}
      <NotificationDesignIcon type={n.type}/>
     </span>
    </span>
    <span className="notificationSummaryCopy">
     <span className="notificationMetaLine"><b>{n.title}</b>{isUnread&&<span className="notificationNewBadge">New</span>}</span>
     {statementHref&&<span className="notificationStatementBody">{n.body}</span>}
     <small><span className="notificationLegacyVisual">{new Date(n.createdAt).toLocaleString('en-GB')}</span><span className="notificationDesktopVisual"><time dateTime={n.createdAt}>{new Date(n.createdAt).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})} · {new Date(n.createdAt).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</time></span></small>
    </span>
    <span className="notificationType">{n.type.replaceAll('_',' ').toLowerCase()}</span>
    <span className="notificationChevron"><span className="notificationLegacyVisual">{statementHref?'→':open?'−':'+'}</span><span className="notificationDesktopVisual"><NotificationDesignIcon type={statementHref?'ARROW':'CHEVRON'}/></span></span>
   </>;
   return <article key={n.id} className={`dashboardCard notificationCard ${isUnread?'isUnread':''} ${open?'isExpanded':''} ${tone(n.type)}`}>
    {statementHref?
     <Link className="notificationSummary notificationStatementLink" href={statementHref} aria-label={`View payout statement. ${n.body}`} onClick={()=>{if(isUnread)void mark(n.id)}}>{summary}</Link>:
     <button type="button" className="notificationSummary" aria-expanded={open} onClick={()=>{setExpanded(open?null:n.id);if(!open&&isUnread&&desktopAutoRead)void mark(n.id)}}>{summary}</button>}
    {open&&<div className="notificationExpanded"><p>{n.body}</p><div className="notificationActions">
     {href&&<Link className="btn light" href={href} onClick={()=>{if(isUnread)void mark(n.id)}}>{n.type==='ACCOUNT'&&href.startsWith('/messages')?'Message MoveAMotor Support':'View related activity'}<span className="notificationDesktopVisual"><NotificationDesignIcon type="ARROW"/></span></Link>}
     {isUnread&&!desktopAutoRead&&<button className="textAction" onClick={()=>mark(n.id)}><span className="notificationDesktopVisual"><NotificationDesignIcon type="CHECK"/></span>Mark as read</button>}
    </div></div>}
   </article>;
  })}</div>
 </section>}</>;
 return <main className="shell dashboardShell notificationsPage">
  <Link className="backLink" href={homeHref} replace aria-label="Back to home">
   <span className="notificationLegacyBack">← Back</span>
   <span className="notificationBackIcon"><NotificationDesignIcon type="ARROW"/></span>
  </Link>
  <header className="dashboardHero notificationsHero">
   <div>
    <span className="dashboardEyebrow">Account activity</span>
    <h1>Notifications</h1>
    <p>{isAdmin?'Review booking, payout and account updates.':'Important MoveAMotor updates about quotes, bookings, payments, deliveries, messages and account actions.'}</p>
   </div>
   <div className="adminHeroBadge notificationHeroBadge">
    <span className="notificationDesktopVisual notificationUnreadIcon"><NotificationDesignIcon type="BELL"/></span>
    <span className="notificationLegacyVisual">Unread</span>
    <strong>{unread}</strong>
    <small className="notificationLegacyVisual">Notification{unread===1?'':'s'}</small>
    <small className="notificationDesktopVisual">Unread notification{unread===1?'':'s'}</small>
   </div>
  </header>
  <div className="notificationToolbar">
   <div className="notificationActivityHeading"><span className="dashboardEyebrow dark">Activity centre</span><h2>Recent activity</h2></div>
   {!loading&&items.length>0&&<span className="notificationMobileUnread">{unread} unread</span>}
   {unread>0&&<button type="button" className="btn light" disabled={markingAll} onClick={markAll}>
    <span className="notificationDesktopVisual"><NotificationDesignIcon type="CHECK_ALL"/></span>Mark all as read
   </button>}
  </div>
  {readError&&<p className="formNotice errorNotice" role="alert">{readError}</p>}
  {loadError&&<div className="formNotice errorNotice notificationLoadError" role="alert">
   <span>Could not load notifications.</span>
   <button type="button" className="textAction" onClick={load}>Try again</button>
  </div>}
  {loading?<div className="dashboardCard notificationLoading" role="status">Loading notifications…</div>:
   items.length>0?<>{renderGroup('Today',grouped.today)}{renderGroup('Earlier',grouped.earlier)}</>:
   !loadError&&<div className="dashboardCard emptyState">
    <div><span className="notificationLegacyVisual">🔔</span><span className="notificationDesktopVisual"><NotificationDesignIcon type="BELL"/></span></div>
    <h3>No notifications yet</h3><p>Important marketplace activity will appear here.</p>
   </div>}
 </main>;
}
