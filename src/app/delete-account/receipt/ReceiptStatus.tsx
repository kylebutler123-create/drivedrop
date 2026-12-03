'use client';

import {useEffect, useState} from 'react';

type Status = 'loading' | 'pending' | 'completed' | 'missing' | 'error';

export default function ReceiptStatus() {
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function check() {
      const token = window.location.hash.slice(1);
      if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {setStatus('missing'); return;}
      setStatus('loading');
      try {
        const response = await fetch('/api/account/deletion-status', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({receiptToken: token}),
          signal: controller.signal,
        });
        if (response.status === 404) {setStatus('missing'); return;}
        if (!response.ok) throw new Error('Receipt check failed');
        const data = await response.json();
        setStatus(data.status === 'pending' || data.status === 'completed' ? data.status : 'error');
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }
    void check();
    window.addEventListener('hashchange', check);
    return () => {controller.abort(); window.removeEventListener('hashchange', check);};
  }, [attempt]);

  return <section>
    <div role="status" aria-live="polite">
      {status === 'loading' && <p>Checking your receipt…</p>}
      {status === 'missing' && <p>This receipt is invalid or has expired. Use the full private link from your deletion confirmation. Completed receipts are available for 30 days.</p>}
      {status === 'error' && <p>We could not check your receipt. Please try again.</p>}
      {status === 'pending' && <><h2>File removal in progress</h2><p>Your account and sign-in details have been removed. Eligible file removal is normally verified within 27 hours, after earlier upload links expire. If storage is unavailable, we retry daily. Save this private link to check again.</p></>}
      {status === 'completed' && <><h2>Deletion complete</h2><p>Your account and the files eligible for deletion have been removed. This receipt is available for 30 days after completion.</p></>}
    </div>
    {(status === 'pending' || status === 'error') && <button type="button" className="btn light" onClick={() => setAttempt(current => current + 1)}>Check status again</button>}
  </section>;
}
