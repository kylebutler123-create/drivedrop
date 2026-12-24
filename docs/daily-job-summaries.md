# Transporter job summaries

## Admin

Open **Admin → Job summaries**. Choose available transport jobs, scrap vehicles or both. The list starts empty of selections and covers all open or quoted listings still available in the UK collection window. Posting date and previous sends do not restrict what you can select.

Use **Preview email** to review the subject, contents, current recipient count and timing. The final button sends now or schedules once at the chosen UK date and time. The greeting is personalised on delivery. To edit a pending summary, cancel it and adjust the remaining selections. Only one summary can be pending at once.

The worker ignores new arrivals after scheduling and skips changed, hidden, withdrawn or expired listings. It sends nothing if there are no remaining listings or eligible recipients. The audience is determined again at send time. The sender must still be an active administrator. Transporters can turn summaries off under **Account → Job email alerts**. Existing alert choices and other account notifications remain unchanged.

## Delivery and recovery

Apply the additive `202612240003_transporter_summary` migration before deploying. The server-only `TransporterSummary` table stores listing IDs, content fingerprints, status, timestamps, admin ID and counts. It contains no email addresses or rendered emails. The old `JobDigestRun` windows are inactive.

The existing `/api/cron/daily-job-summary` endpoint requires the cron bearer secret. In production it polls once a minute for explicitly scheduled work. It never creates a summary. There is no recurring send. The scheduler interprets times in Europe/London and rejects ambiguous or missing local times during clock changes.

The database serialises claims and cancellations. The sender rechecks preferences, active account status, declaration, restrictions, verification, email and listing availability before submitting separate messages in batches of up to 100. A provider acceptance does not guarantee inbox delivery. Check the provider log before repeating a partial or unconfirmed send. There is no automatic retry after an ambiguous provider result.

## Offline verification

Run `node --test scripts/test-job-digest.cjs scripts/test-quote-texts.cjs` and `npm run build`, then `node scripts/check-marketplace.cjs --summary` in a disposable Linux test environment. The integration tests use synthetic listings, isolated PostgreSQL, a local mail outbox and browser checks at mobile and desktop widths.
