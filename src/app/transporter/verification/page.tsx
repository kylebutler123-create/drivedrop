'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import DeclarationForm from '@/app/components/DeclarationForm';
import {declarationText} from '@/lib/transporter-declaration';
import './verification-desktop.css';
function VerificationIcon({name}:{name:'business'|'shield'|'licence'|'document'|'check'|'clock'|'cross'}) {
  const paths = {
    business:'M4 22V3h11v19M15 9h5v13M2 22h20M7 6h1m3 0h1M7 10h1m3 0h1M7 14h1m3 0h1M8 22v-4h3v4M17 12h1m-1 4h1',
    shield:'M12 2 3 6v6c0 6 9 10 9 10s9-4 9-10V6Z',
    licence:'M3 4h18v16H3Z M10 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M5 16c0-4 6-4 6 0M14 9h4m-4 4h4',
    document:'M5 2h9l5 5v15H5Z M14 2v6h5 M8 12h8m-8 4h8',
    check:'m5 12 4 4L19 6', clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
    cross:'m7 7 10 10M17 7 7 17'
  };
  return <svg className="verificationDesignIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}

export default function DeclarationPage(){
 const [verification,setVerification]=useState<any>(null);
 const [message,setMessage]=useState('');
 const [mobileBusinessOpen,setMobileBusinessOpen]=useState(false);
 async function load(){
   try {const response=await fetch('/api/transporter/verification',{cache:'no-store'});
     if(!response.ok) throw new Error();
     setVerification(await response.json());
   }catch{setMessage('Unable to load your account. Please sign in and try again.');}
 }
 useEffect(()=>{void load()},[]);
  async function save(event: any) {
    event.preventDefault(); setMessage('');
    const form = new FormData(event.currentTarget);
    const data: any = Object.fromEntries(form);
    data.yearsOperating = data.yearsOperating === '' ? undefined : Number(data.yearsOperating);
    const response = await fetch('/api/transporter/verification', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    setMessage(response.ok ? 'Business details saved' : (await response.json()).error);
    if (response.ok) await load();
  }
 return <main className="shell dashboardShell verificationShell" data-mobile-business-open={mobileBusinessOpen}>
 <Link className="backLink" href="/transporter">← Back to jobs</Link>
 <header className="dashboardHero"><div><h1>Insurance declaration</h1><p>Licences and cover for the jobs you accept.</p></div></header>
 {message&&<p role="status">{message}</p>}
 {verification && (verification.declared?<section className="dashboardCard"><h2>Insurance and licences</h2><p>{declarationText}</p><strong>Declared on {new Date(verification.declaredAt).toLocaleDateString('en-GB')}</strong></section>:<DeclarationForm onSaved={load}/>)}
 <section className="dashboardCard"><h2>Bidding and payouts</h2><p>{verification?.workRestricted?'Your account is restricted from quoting. Contact support for details.':verification?.declared?'You can browse and quote on jobs.':'Browse jobs and confirm your declaration to quote.'} Stripe handles identity checks for payouts.</p><Link href="/account#stripe-payouts">Manage payout details</Link></section>
 {verification && <><section className="dashboardCard verificationSection businessDetailsSection"><button type="button" className="ddMobileOnly ddVerificationBusinessToggle" aria-expanded={mobileBusinessOpen} onClick={() => setMobileBusinessOpen(!mobileBusinessOpen)}><VerificationIcon name="business"/>Business details<span aria-hidden="true">⌄</span></button><div className="verificationHeading"><div className="panelIcon"><span className="verificationLegacyOnly">1</span><VerificationIcon name="business"/></div><div><h2>Business details</h2><p>Tell customers who they are booking their vehicle transport with.</p></div></div><form className="businessDetailsForm" onSubmit={save}><div className="grid"><div className="field"><label htmlFor="business-name">BUSINESS/NAME</label><input id="business-name" name="businessName" defaultValue={verification?.businessName || ''} required /></div><div className="field"><label htmlFor="business-phone">PHONE</label><input id="business-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={verification?.phone || ''} required /></div><div className="field"><label htmlFor="business-years">YEARS OPERATING</label><input id="business-years" name="yearsOperating" type="number" inputMode="numeric" min="0" step="1" defaultValue={verification?.yearsOperating ?? ''} /></div></div><div className="field"><label htmlFor="business-address">ADDRESS</label><textarea id="business-address" name="businessAddress" rows={3} defaultValue={verification?.businessAddress || ''} required /></div><button className="btn orange">Save business details</button></form></section></>}</main>;
}
