'use client';

import {useRef, useState, type FormEvent} from 'react';
import Link from 'next/link';
import type {getAccountDeletionBlockers} from '@/lib/account-deletion';

type Blockers = Awaited<ReturnType<typeof getAccountDeletionBlockers>>;
const blockerLabels: Record<keyof Blockers, string> = {
  liveJobs: 'Live quote requests',
  activeBookings: 'Active bookings',
  openDisputes: 'Unresolved disputes',
  unsettledTransporterPayments: 'Outstanding payments, fees or payouts',
  pendingAvailability: 'Pending availability confirmations',
};

export default function DeletionForm({initialBlockers, email}: {initialBlockers: Blockers; email: string}) {
  const [blockers, setBlockers] = useState(initialBlockers);
  const [error, setError] = useState('');
  const [signedOut, setSignedOut] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const remaining = (Object.keys(blockerLabels) as (keyof Blockers)[]).filter(key => blockers[key] > 0);

  async function remove(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/account/close', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({password: fields.get('password'), confirmation: fields.get('confirmation')}),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.blockers) setBlockers(data.blockers);
        if (response.status === 401 && data.signInRequired) setSignedOut(true);
        setError(data.error || 'We could not process your deletion request.');
        return;
      }
      form.reset();
      window.location.replace('/delete-account/receipt#' + encodeURIComponent(data.receiptToken));
    } catch {
      setError('The connection was interrupted. Check for a receipt before trying again. MoveAMotor Support can help confirm your request.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <section>
    <h2>Confirm deletion</h2>
    <p>Signed in as <strong>{email}</strong></p>
    {remaining.length > 0 ? <>
      <p>These items must be resolved before you can delete this account.</p>
      <ul>{remaining.map(key => <li key={key}>{blockerLabels[key]} ({blockers[key]})</li>)}</ul>
      <button className="btn light" onClick={() => window.location.reload()}>Check again</button>
    </> : signedOut ? <Link href="/login?returnTo=%2Fdelete-account">Sign in again</Link> :
      <form onSubmit={remove} aria-busy={busy}>
        <label>Current password<input type="password" name="password" required autoComplete="current-password" disabled={busy}/></label>
        <label>Type DELETE to confirm<input name="confirmation" required pattern="DELETE" title="Enter DELETE in capital letters" autoCapitalize="characters" autoComplete="off" spellCheck={false} disabled={busy}/></label>
        <button className="btn dangerConfirm" type="submit" disabled={busy}>{busy ? 'Deleting…' : 'Permanently delete my account'}</button>
      </form>}
    {error && <p className="formNotice errorNotice" role="alert">{error}</p>}
  </section>;
}
