'use client';

import {FormEvent, useEffect, useRef, useState} from 'react';
import {reportReasons, type MessagingState} from '@/lib/message-safety-options';

export type SafetyAction = 'report' | 'block' | 'unblock';
type Candidate = {id: string; body: string; createdAt: string; attachments?: {id: string}[]};
type Props = {
  action: SafetyAction; bookingId: string; person: string; candidates: Candidate[];
  onClose: () => void; onSaved: (message: string, state?: MessagingState) => void;
};

export default function MessageSafetyDialog({action,bookingId,person,candidates,onClose,onSaved}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const submitting = useRef(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [messageId,setMessageId] = useState('');
  const [reason,setReason] = useState('');
  const report = action === 'report';
  const blocking = action === 'block';
  const title = report ? 'Report message' : blocking ? 'Block user' : 'Unblock user';
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/bookings/messages/safety', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify(report ? {action,bookingId,messageId,reason} : {action,bookingId}),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error || 'Please try again.');
      onSaved(report ? 'Message reported to MoveAMotor Support.' : blocking ? 'User blocked.' : 'Your block has been removed.', result.state);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save. Please try again.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  const selected = candidates.find(message=>message.id === messageId);
  return <dialog ref={dialog} className="messageSafetyDialog" aria-labelledby="safety-title" onCancel={event=>{event.preventDefault(); if (!busy) onClose();}}>
    <form onSubmit={submit}>
      <h2 id="safety-title">{title}</h2>
      {report ? <>
        <p>Select a message from {person} for MoveAMotor Support to review.</p>
        {candidates.length ? <>
          <label>Message<select required value={messageId} onChange={event=>setMessageId(event.target.value)}>
            <option value="">Choose a message</option>
            {[...candidates].reverse().map(m=><option key={m.id} value={m.id}>
              {new Date(m.createdAt).toLocaleString('en-GB')} · {m.body === 'Photo' ? 'Picture message' : m.body.slice(0,100)}
            </option>)}
          </select></label>
          {selected && <div className="safetyPreview">{selected.body !== 'Photo' && <p>{selected.body}</p>}
            {selected.attachments?.map(a=><img key={a.id} src={'/api/messages/attachments/' + encodeURIComponent(a.id)} alt="Picture in selected message"/>)}</div>}
          <label>Reason<select required value={reason} onChange={event=>setReason(event.target.value)}>
            <option value="">Choose a reason</option>{reportReasons.map(value=><option key={value}>{value}</option>)}
          </select></label>
        </> : <p>There are no messages from this person to report.</p>}
      </> : <p>{blocking ? `You and ${person} will no longer be able to message each other on any booking. You can still contact MoveAMotor Support and manage your deliveries.` : `Remove your block on ${person}? Messaging can resume once neither person has a block in place.`}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="safetyButtons"><button type="button" className="btn light" onClick={onClose} disabled={busy}>Cancel</button>
        <button className="btn orange" disabled={busy || (report && (!selected || !reason))}>{busy ? 'Saving…' : report ? 'Send report' : title}</button></div>
    </form>
  </dialog>;
}
