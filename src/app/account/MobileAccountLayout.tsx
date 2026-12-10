'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';
import Link from 'next/link';
import Icon from '../components/ApprovedIcon';
import {AccountEditorContext} from './AccountEditorContext';
import {MobileAccountHero, MobilePersonalDetails, MobileBusinessDetails, type MobileAccountInfo} from './MobileAccountDetails';
import AccountIcon from '../components/AccountDesignIcon';
import CustomerPhotoEditor from './CustomerPhotoEditor';
import MobileCustomerPhoto,{useMobileViewport} from '../components/MobileCustomerPhoto';
import TransporterPhoto from '../components/TransporterPhoto';

type Section = 'overview' | 'personal' | 'business' | 'payouts' | 'alerts' | 'security';
const titles: Record<Section, string> = {overview: 'Your account', personal: 'Personal details', business: 'Business & photos', payouts: 'Payout setup', alerts: 'Job email alerts', security: 'Login & security'};

type MenuRowProps = {
  icon: string;
  title: string;
  description: string;
  onClick?: () => void;
  href?: string;
  type?: 'button' | 'submit';
  destructive?: boolean;
};

function MenuRow({icon, title, description, onClick, href, type = 'button', destructive}: MenuRowProps) {
  const content = <><span className="ddSettingsIcon"><Icon name={icon}/></span><span><strong>{title}</strong><small>{description}</small></span><Icon name="chevronRight"/></>;
  const className = destructive ? 'ddSettingsRow ddSettingsRowDanger' : 'ddSettingsRow';
  return href ? <Link className={className} href={href}>{content}</Link> : <button className={className} type={type} onClick={onClick}>{content}</button>;
}

/** Presents the existing account editors in mobile sections without duplicating their save flows. */
export default function MobileAccountLayout({children, className, name, role, status, info, transporterPhotoUrl = null}: {children: ReactNode; className: string; name: string; role: string; status: string; info: MobileAccountInfo; transporterPhotoUrl?: string|null}) {
  const [section, setSection] = useState<Section>('overview');
  const [editing, setEditing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const transporter = role === 'TRANSPORTER';
  const mobileRole = transporter || role === 'CUSTOMER';
  const mobile = useMobileViewport();
  useEffect(() => {
    const sync = () => {
      if (window.location.hash === '#email-preferences') setSection('alerts');
      if (window.location.hash === '#stripe-payouts') setSection('payouts');
      if (window.location.hash === '#business') setSection('business');
    };
    sync(); window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  function open(next: Section) {
    setSection(next);
    requestAnimationFrame(() => {window.scrollTo({top: 0}); heading.current?.focus({preventScroll: true})});
  }
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
  return <AccountEditorContext.Provider value={{editing, setEditing}}><main className={`${className}${mobileRole ? ' ddAccountPage' : ''}`} data-mobile-account-section={section} data-mobile-account-editing={editing}>
    {mobileRole && <div className="ddMobileOnly ddAccountNavigation">
      {section === 'overview' ? <>
        <div className="ddAccountIntro"><h1 tabIndex={-1} ref={heading}>Your account</h1><p>Everything in one place.</p></div>
        <div className="ddAccountIdentity"><span className="ddAccountInitials">{role==='CUSTOMER'?<MobileCustomerPhoto name={name}/>:transporter?<TransporterPhoto initialUrl={transporterPhotoUrl} name={name}/>:initials}</span><div><strong>{name}</strong><span>{transporter ? 'Transporter' : 'Customer'} account</span><small data-state={status.toLowerCase()}>{status}</small></div><button type="button" aria-label="Edit personal details" onClick={() => open('personal')}><AccountIcon name="edit"/></button></div>
        <section className="ddSettingsGroup"><h2>{transporter ? 'Profile & business' : 'Your details'}</h2><div>
          <MenuRow icon="user" title="Personal details" description="Name, email and phone" onClick={() => open('personal')}/>
          {transporter && <><MenuRow icon="business" title="Business & photos" description="Your transporter profile" onClick={() => open('business')}/><MenuRow icon="shield" title="Insurance declaration" description="Your declaration and responsibilities" href="/transporter/verification"/></>}
        </div></section>
        <section className="ddSettingsGroup"><h2>Payments & preferences</h2><div>
          {transporter ? <><MenuRow icon="coins" title="Booked proceeds" description="View earnings & payout breakdown" href="/transporter/proceeds"/><MenuRow icon="card" title="Payout setup" description="Stripe identity checks and bank details" onClick={() => open('payouts')}/><MenuRow icon="bell" title="Job email alerts" description="Your email preferences" onClick={() => open('alerts')}/></> : <MenuRow icon="card" title="Payments & receipts" description="Your transport payment history" href="/payments"/>}
          <MenuRow icon="lock" title="Login & security" description="Email and password" onClick={() => open('security')}/>
        </div></section>
        <section className="ddSettingsGroup"><h2>Support &amp; account</h2><div>
          <MenuRow icon="help" title="Help & support" description="FAQs and booking support" href="/help"/>
          <form action="/api/auth/logout" method="post">
            <MenuRow icon="out" title="Sign out" description="End this session on this device" type="submit"/>
          </form>
          <MenuRow icon="trash" title="Delete account" description="Review permanent account deletion" href="/delete-account" destructive/>
        </div></section>
      </> : <header className="ddAccountSubheading"><button type="button" onClick={() => open('overview')} aria-label="Back to account"><Icon name="arrow"/></button><h1 ref={heading} tabIndex={-1}>{titles[section]}</h1></header>}
      {section === 'security' && <div className="ddAccountSectionHero ddSecurityHero"><span className="ddSectionAvatar"><AccountIcon name="lock"/></span><div><strong>Manage your sign-in</strong><span>Email and password</span></div></div>}
      {section === 'personal' && <><MobileAccountHero name={name} subtitle={`${transporter ? 'Transporter' : 'Customer'} account`} status={status} avatar={role==='CUSTOMER'?<MobileCustomerPhoto name={name}/>:transporter?<TransporterPhoto initialUrl={transporterPhotoUrl} name={name}/>:undefined}/>{!editing && <>{role==='CUSTOMER'&&mobile&&<CustomerPhotoEditor name={name} mobile/>}<MobilePersonalDetails name={name} role={role} info={info} onEdit={() => setEditing(true)}/></>}</>}
      {section === 'business' && <><MobileAccountHero name={info.business?.businessName || name} subtitle="Your transporter profile" business/>{!editing && <MobileBusinessDetails info={info} onEdit={() => setEditing(true)}/>}</>}
    </div>}
    {children}
    {mobileRole && section === 'security' && <div className="ddMobileOnly ddSecurityPrivacy"><AccountIcon name="lock"/><span>Keep your sign-in details private.</span></div>}
    {mobileRole && section === 'personal' && !editing && <button type="button" className="ddMobileOnly ddPersonalSecurityLink" onClick={() => open('security')}><span><Icon name="lock"/></span><div><strong>Login &amp; security</strong><small>Change your login email and password securely.</small></div><Icon name="chevronRight"/></button>}
  </main></AccountEditorContext.Provider>;
}
