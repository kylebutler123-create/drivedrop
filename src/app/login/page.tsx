'use client';
import MobilePublicAuth from '@/app/components/MobilePublicAuth';
import ApprovedAuthCopy from '@/app/components/ApprovedAuthCopy';

import Link from 'next/link';
import {useRouter,useSearchParams} from 'next/navigation';
import {useState} from 'react';
import {vehicleTypeCategory} from '@/lib/vehicle-types';
import {dashboardLoginTarget,returnsToAccountDeletion} from '@/lib/dashboard-login';

export default function Login(){
  const router=useRouter();
  const searchParams=useSearchParams();
  const account=searchParams.get('account');
  const target=dashboardLoginTarget(searchParams);
  const emailChange=searchParams.get('emailChange');
  const accountClosed=searchParams.get('accountClosed');
  const changedEmail=searchParams.get('email')||'';
  const requestedVehicleType=vehicleTypeCategory(searchParams.get('vehicleType'));
  const vehicleTypeQuery=requestedVehicleType?`&vehicleType=${encodeURIComponent(requestedVehicleType)}`:'';
  const [err,setErr]=useState('');
  const [showPassword,setShowPassword]=useState(false);

  const deleting=returnsToAccountDeletion(searchParams);
  const deletionReturn=deleting?'&returnTo=%2Fdelete-account':'';
  const heading=account==='transporter'?'Transporter login':account==='customer'?'Customer login':'Welcome back';
  const intro=account==='transporter'?'Sign in to manage your transporter profile, verification and delivery work.':account==='customer'?'Sign in to manage your vehicle transport requests and quotes.':'Customers and transporters use the same secure MoveAMotor sign-in.';
  const isTransporter=account==='transporter';
  const emailNotice=emailChange==='confirmed'?'Your email address has been verified and updated. Sign in using your new email address.':emailChange==='taken'?'That email address is already linked to another MoveAMotor account.':emailChange==='invalid'?'That email verification link is invalid or has expired. Please request a new one from your Account page.':null;

  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();setErr('');
    const fields=Object.fromEntries(new FormData(e.currentTarget));
    const res=await fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...fields,expectedRole:target?.role})});
    const d=await res.json();
    if(!res.ok)return setErr(d.error);
    if(deleting){window.location.replace('/delete-account');return}
    if(target && d.role===target.role){window.location.replace(target.href);return}
    router.push(d.role==='CUSTOMER'?`/customer${requestedVehicleType?`?vehicleType=${encodeURIComponent(requestedVehicleType)}`:''}`:d.role==='TRANSPORTER'?'/transporter':'/admin');router.refresh();
  }

  return <><MobilePublicAuth mode="login"/><main className={`authPage loginPage ${isTransporter?'transporterLogin':'customerLogin'}`}>
    <section className="authVisual">
      <ApprovedAuthCopy transporter={isTransporter}/><div className="authOverlay"/>
      <div className="authVisualContent">
        <span className="eyebrow">UK vehicle transport</span>
        <h1>{isTransporter?'Keep your transport business moving.':'Move your vehicle with confidence.'}</h1>
        <p>{isTransporter?'Quote for suitable jobs, manage live deliveries and keep customers updated from one workspace.':'Compare transporter quotes, manage your booking and follow every stage of the delivery.'}</p>
        <div className="authTrust">
          <span>✓ Verified transporters</span>
          <span>✓ Secure delivery evidence</span>
          <span>✓ Clear booking progress</span>
        </div>
      </div>
    </section>
    <section className="authPanel">
      <div className="authCard">
        <Link className="backLink" href="/">← Back to MoveAMotor</Link>
        <div className="authHeading">
          <span className="dashboardEyebrow dark">Secure account access</span>
          <h2>{heading}</h2>
          <p>{intro}</p>
        </div>
        {searchParams.get('session')==='expired'&&<div className="formNotice" role="status">Your session has ended. Please sign in again.</div>}
        {target?.notice&&<div className="formNotice" role="status">{target.notice} <Link href="/app">Back to my account</Link></div>}
        {accountClosed==='1'&&<div className="formNotice">Your MoveAMotor account has been closed and you have been signed out.</div>}
        {emailNotice&&<div className={`formNotice${emailChange==='confirmed'?'':' errorNotice'}`}>{emailNotice}</div>}
        <div className="accountSwitch" aria-label="Choose account type">
          <Link className={!isTransporter?'active':''} aria-current={!isTransporter?'page':undefined} href={target&&!isTransporter?`/login?${searchParams}`:`/login?account=customer${vehicleTypeQuery}${deletionReturn}`}>Customer</Link>
          <Link className={isTransporter?'active':''} aria-current={isTransporter?'page':undefined} href={target&&isTransporter?`/login?${searchParams}`:`/login?account=transporter${deletionReturn}`}>Transporter</Link>
        </div>
        <form method="post" onSubmit={submit}>
          <div className="field">
            <label>EMAIL</label>
            <input type="email" name="email" autoComplete="email" placeholder="you@example.com" defaultValue={changedEmail} required/>
          </div>
          <div className="field">
            <div className="passwordLabelRow">
              <label>PASSWORD</label>
              <Link className="forgotLink" href={`/forgot-password${account?`?account=${account}`:''}`}>Forgot password?</Link>
            </div>
            <div className="password-wrap">
              <input type={showPassword?'text':'password'} name="password" autoComplete="current-password" placeholder="Your password" required/>
              <button type="button" className="password-toggle" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Hide password':'Show password'}>{showPassword?'Hide':'Show'}</button>
            </div>
          </div>
          {err&&<div className="formNotice errorNotice">{err}</div>}
          <button className="btn orange authSubmit">Sign in securely</button>
        </form>
        <div className="authDivider"><span>New to MoveAMotor?</span></div>
        <Link className="authSecondary" href={isTransporter?'/register?account=transporter':`/register?account=customer${vehicleTypeQuery}`}>{isTransporter?'Create transporter account':'Create customer account'} →</Link>
        <p className="authFootnote">Your account credentials are handled securely by MoveAMotor.</p>
      </div>
    </section>
  </main></>;
}
