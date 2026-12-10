'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import TransporterDeclaration from './TransporterDeclaration';
import '../register/declaration.css';

export default function DeclarationForm({onSaved}:{onSaved?:()=>void}) {
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const router=useRouter();
  return <form className="dashboardCard declarationForm" onSubmit={async event=>{
    event.preventDefault();
    const accepted=new FormData(event.currentTarget).get('insuranceDeclaration')==='yes';
    if (!accepted || busy) return;
    setBusy(true);
    try {
      const response=await fetch('/api/transporter/declaration',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({insuranceDeclaration:accepted})});
      if (!response.ok) throw new Error('Unable to save your declaration. Please try again.');
      setMessage('Declaration saved.'); onSaved?.(); router.refresh();
    } catch (error) {setMessage(error instanceof Error ? error.message : 'Please try again.');}
    finally {setBusy(false);}
  }}><h3>Confirm your licences and insurance</h3><p>Complete this once to quote on jobs.</p><TransporterDeclaration/><button className="btn orange" disabled={busy}>{busy?'Saving…':'Save declaration'}</button><span role="status">{message}</span></form>;
}
