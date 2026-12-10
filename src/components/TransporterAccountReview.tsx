'use client';
import {useState} from 'react';
import Link from 'next/link';
import './transporter-account-review.css';

export type TransporterRow={id:string;name:string;email:string;business:string|null;declaredAt:string|null;restricted:boolean;stripe:string;accountStatus:string};
const filters=['All','Declaration needed','Can quote','Stripe not started','Stripe action required','Work restricted'] as const;
function matches(row:TransporterRow,filter:string){
  switch(filter){
    case 'Declaration needed':return !row.declaredAt;
    case 'Can quote':return Boolean(row.declaredAt)&&!row.restricted;
    case 'Stripe not started':return row.stripe==='Not started';
    case 'Stripe action required':return row.stripe==='Action required';
    case 'Work restricted':return row.restricted;
    default:return true;
  }
}
export default function TransporterAccountReview({rows,initialFilter}:{rows:TransporterRow[];initialFilter:string}){
  const [filter,setFilter]=useState(initialFilter);
  const [search,setSearch]=useState('');
  const visible=rows.filter(row=>matches(row,filter)&&[row.name,row.email,row.business].some(text=>text?.toLowerCase().includes(search.trim().toLowerCase())));
  return <section className="dashboardCard transporterAccountReview">
    <label>Search transporter accounts<input type="search" placeholder="Name, business or email" value={search} onChange={e=>setSearch(e.target.value)}/></label>
    <div className="accountReviewFilters">{filters.map(item=><button key={item} type="button" aria-pressed={filter===item} onClick={()=>setFilter(item)}><b>{rows.filter(row=>matches(row,item)).length}</b>{item}</button>)}</div>
    {visible.map(row=><article className="infoPanel" key={row.id}><div className="panelHeading"><div><h3>{row.business||row.name}</h3><small>{row.email}</small></div><strong className="statusPill">{row.restricted?'Work restricted':row.declaredAt?'Can quote':'Declaration needed'}</strong></div>
      <dl><div><dt>Insurance &amp; licences</dt><dd>{row.declaredAt?'Declared '+new Date(row.declaredAt).toLocaleDateString('en-GB',{timeZone:'Europe/London'}):'Awaiting declaration'}</dd></div><div><dt>Stripe payouts</dt><dd>{row.stripe}</dd></div><div><dt>Account</dt><dd>{row.accountStatus.toLowerCase()}</dd></div></dl>
      <Link href={'/admin?view=users&user='+encodeURIComponent(row.id)}>Manage account and work access</Link>
    </article>)}{!visible.length&&<p>No matching transporter accounts.</p>}
  </section>;
}
