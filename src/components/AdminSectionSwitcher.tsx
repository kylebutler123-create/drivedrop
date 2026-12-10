'use client';
import Link from 'next/link';
import {ReactNode,useEffect,useState} from 'react';

type View='ALL'|'USERS'|'VERIFICATION'|'DISPUTES'|'OPERATIONS';
const labels:Record<Exclude<View,'ALL'>,string>={USERS:'User manager',VERIFICATION:'Transporter accounts',DISPUTES:'Dispute management',OPERATIONS:'Bookings & deliveries'};
const gridStyle={display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))',gap:12,margin:'18px 0 10px'} as const;
const baseCard={width:'100%',minHeight:106,display:'grid',gridTemplateColumns:'44px minmax(0,1fr) 24px',alignItems:'center',gap:12,padding:'15px 16px',border:'1px solid #d8e1ea',borderRadius:16,background:'#fff',color:'#10233f',textAlign:'left',boxShadow:'0 8px 24px rgba(16,35,63,.07)',cursor:'pointer',textDecoration:'none'} as const;
const activeCard={...baseCard,background:'#071a33',color:'#fff',border:'2px solid #ff7a18',boxShadow:'0 12px 30px rgba(7,26,51,.20)'} as const;
const attentionCard={...baseCard,background:'#fff4f2',color:'#7f1d1d',border:'2px solid #d94848',boxShadow:'0 8px 24px rgba(145,38,38,.12)'} as const;
const financeAttentionCard={...baseCard,background:'#fff8f1',color:'#7f3f0d',border:'2px solid #ff7a18',boxShadow:'0 8px 24px rgba(185,86,12,.12)'} as const;
const iconStyle={width:44,height:44,borderRadius:13,display:'grid',placeItems:'center',background:'#fff3e9',color:'#b9560c',fontSize:19,fontWeight:900} as const;
const activeIcon={...iconStyle,background:'rgba(255,255,255,.12)',color:'#fff'} as const;
const attentionIcon={...iconStyle,background:'#d94848',color:'#fff'} as const;
const financeAttentionIcon={...iconStyle,background:'#ff7a18',color:'#fff'} as const;
const copyStyle={minWidth:0,display:'grid',gap:2} as const;
const kickerStyle={fontSize:10,lineHeight:1.2,textTransform:'uppercase',letterSpacing:'.07em',color:'#b9560c'} as const;
const activeKicker={...kickerStyle,color:'#ffb16f'} as const;
const attentionKicker={...kickerStyle,color:'#a52222'} as const;
const titleStyle={fontSize:15,lineHeight:1.25,color:'inherit'} as const;
const subStyle={fontSize:9,lineHeight:1.4,color:'#718196',whiteSpace:'normal'} as const;
const activeSub={...subStyle,color:'#cad6e4'} as const;
const arrowStyle={width:24,height:24,borderRadius:'50%',display:'grid',placeItems:'center',background:'#f3f6f9',color:'#4b627a',fontSize:13,fontWeight:900} as const;
const activeArrow={...arrowStyle,background:'#ff7a18',color:'#fff'} as const;
const attentionArrow={...arrowStyle,background:'#d94848',color:'#fff'} as const;
const financeAttentionArrow={...arrowStyle,background:'#ff7a18',color:'#fff'} as const;
const payoutBadgeRow={display:'flex',alignItems:'center',gap:5,flexWrap:'wrap'} as const;
const readyPayoutBadge={display:'inline-flex',padding:'3px 6px',borderRadius:999,background:'#fff0e3',color:'#a94d0b',fontSize:9,fontWeight:900,lineHeight:1.2} as const;
const blockedPayoutBadge={...readyPayoutBadge,background:'#ffe3df',color:'#a52222'} as const;
const heldPayoutBadge={...readyPayoutBadge,background:'#e8eef7',color:'#173a63'} as const;

export default function AdminSectionSwitcher({userCount,attentionUserCount,expiredInsuranceCount,transporterCount,pendingVerificationCount,disputeCount,openDisputeCount,readyPayoutCount,blockedPayoutCount,heldPayoutCount,userSection,verificationSection,disputeSection,operationsSection,initialView='ALL',actionLabel,overviewSection,showEverything=false}:{userCount:number;attentionUserCount:number;expiredInsuranceCount:number;transporterCount:number;pendingVerificationCount:number;disputeCount:number;openDisputeCount:number;readyPayoutCount:number;blockedPayoutCount:number;heldPayoutCount:number;userSection:ReactNode;verificationSection:ReactNode;disputeSection:ReactNode;operationsSection:ReactNode;initialView?:View;actionLabel?:string;overviewSection?:ReactNode;showEverything?:boolean}){
 const[view,setView]=useState<View>(initialView);
 useEffect(()=>setView(initialView),[initialView]);
 const toggle=(next:Exclude<View,'ALL'>)=>setView(view===next?'ALL':next);
 const showUsers=view==='ALL'||view==='USERS';
 const showVerification=view==='ALL'||view==='VERIFICATION';
 const showDisputes=view==='ALL'||view==='DISPUTES';
 const showOperations=view==='ALL'||view==='OPERATIONS';
 const filterCard=(key:Exclude<View,'ALL'>,icon:string,value:string|number,subtitle:string)=>{const active=view===key;const disputeAttention=key==='DISPUTES'&&openDisputeCount>0;const verificationAttention=key==='VERIFICATION'&&pendingVerificationCount>0;const hasUserAlerts=key==='USERS'&&(attentionUserCount>0||expiredInsuranceCount>0);const displayedValue=disputeAttention?`${openDisputeCount} open`:verificationAttention?`${pendingVerificationCount} awaiting declaration`:value;return <button type="button" aria-pressed={active} className={key==='USERS'?`adminSectionCard adminUserManagerCard${hasUserAlerts?' hasUserAlerts':''}`:'adminSectionCard'} onClick={()=>toggle(key)} style={active?activeCard:disputeAttention?attentionCard:verificationAttention?financeAttentionCard:baseCard}><span style={active?activeIcon:disputeAttention?attentionIcon:verificationAttention?financeAttentionIcon:iconStyle}>{icon}</span><span style={copyStyle}><strong style={active?activeKicker:disputeAttention?attentionKicker:verificationAttention?readyPayoutBadge:kickerStyle}>{displayedValue}{key==='USERS'&&<span className="adminMobileUsersSuffix"> users</span>}</strong><b style={titleStyle}>{labels[key]}</b>{hasUserAlerts&&<span className="adminUserAlerts">{attentionUserCount>0&&<span className="adminUserAlert">{attentionUserCount} attention</span>}{expiredInsuranceCount>0&&<span className="adminUserAlert expired">{expiredInsuranceCount} need Stripe action</span>}</span>}<small style={active?activeSub:subStyle}>{disputeAttention?'Open disputes require attention':verificationAttention?'Transporter accounts are waiting for verification':subtitle}</small></span><span style={active?activeArrow:disputeAttention?attentionArrow:verificationAttention?financeAttentionArrow:arrowStyle}>{active?'−':'→'}</span></button>};
 const linkCard=(href:string,icon:string,kicker:string,title:string,subtitle:string)=><Link href={href} className="adminSectionCard" style={baseCard}><span style={iconStyle}>{icon}</span><span style={copyStyle}><strong style={kickerStyle}>{kicker}</strong><b style={titleStyle}>{title}</b><small style={subStyle}>{subtitle}</small></span><span style={arrowStyle}>→</span></Link>;
 const payoutLinkCard=()=>{const blocked=blockedPayoutCount>0,held=heldPayoutCount>0,ready=readyPayoutCount>0,attention=held||ready;return <Link href="/admin/payouts" className="adminSectionCard adminPayoutCard" style={blocked?attentionCard:attention?financeAttentionCard:baseCard}><span style={blocked?attentionIcon:attention?financeAttentionIcon:iconStyle}>£</span><span style={copyStyle}><span style={payoutBadgeRow}><strong style={readyPayoutBadge}>{readyPayoutCount} ready</strong><strong style={blockedPayoutBadge}>{blockedPayoutCount} blocked</strong><strong style={heldPayoutBadge}>{heldPayoutCount} held</strong></span><b style={titleStyle}>Payouts</b><small style={subStyle}>{blocked?'Blocked payouts require attention':held?'Held payouts require review':ready?'Payouts are ready to release':'Ready, held & paid transporter funds'}</small></span><span style={blocked?attentionArrow:attention?financeAttentionArrow:arrowStyle}>→</span></Link>};
 return <div data-admin-view={view} className={`adminWorkspace ${view==='ALL'&&!showEverything?'adminWorkspaceOverview':''}`}>
 {view==='ALL'&&!showEverything&&<div className="adminDesktopOverview">{overviewSection}</div>}
  <nav className="adminSectionGrid" style={gridStyle} aria-label="Admin sections">
   {filterCard('USERS','👥',userCount,'Manage customer & transporter accounts')}
   {filterCard('VERIFICATION','✓',transporterCount,'Review transporter compliance')}
   {filterCard('DISPUTES','🛡️',disputeCount,'Review protected booking disputes')}
   {linkCard('/admin/jobs','🚗','Requests','Customer jobs','All posted customer transport requests')}
   {filterCard('OPERATIONS','🚗','View','Bookings, deliveries & evidence')}
   {payoutLinkCard()}
   {linkCard('/admin/review-disputes','★','Reviews','Review moderation','Moderate challenged customer feedback')}
  </nav>
  <div className="adminWorkspaceContent">
  {view!=='ALL'&&<Link className="amAdminBackLink" href="/admin">← Control Centre</Link>}
  {view!=='ALL'&&<div className="dashboardFilterBar"><span>{actionLabel||`Showing ${labels[view as Exclude<View,'ALL'>].toLowerCase()} only`}</span>{actionLabel?<Link className="textAction" href="/admin">Show everything</Link>:<button className="textAction" onClick={()=>setView('ALL')}>Show everything</button>}</div>}
  {showUsers&&userSection}
  {showVerification&&verificationSection}
  {showDisputes&&disputeSection}
  {showOperations&&operationsSection}
  </div>
 </div>
}
