import Link from 'next/link';
import {declarationText} from '@/lib/transporter-declaration';
export default function DemoDeclaration(){
 return <main className="shell dashboardShell"><Link className="backLink" href="/transporter">← Back to jobs</Link>
 <header className="dashboardHero"><div><h1>Insurance declaration</h1><p>Licences and cover for the jobs you accept.</p></div></header>
 <section className="dashboardCard"><h2>What transporters confirm at sign-up</h2><p>{declarationText}</p><p>This fictional account is set up for demo quotes and deliveries.</p></section>
 <section className="dashboardCard"><h2>Stripe payout setup</h2><p>Stripe handles identity checks for live payouts. Payments in this demo are simulated.</p></section></main>;
}
