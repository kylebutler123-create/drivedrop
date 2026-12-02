import Link from 'next/link';
import {adminJobDirectory, adminJobStatuses, type AdminJobParams} from '@/lib/admin-jobs';
import Icon from '@/app/components/ApprovedIcon';
import VehiclePhoto from '@/app/components/VehiclePhoto';
import styles from './jobs.module.css';

export const dynamic = 'force-dynamic';
export const metadata = {title: 'Customer jobs | MoveAMotor', robots: {index: false, follow: false}};
const date = (value: Date) => value.toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/London'});
const label = (value: string) => value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

export default async function AdminJobs({searchParams}: {searchParams: Promise<AdminJobParams>}) {
  const result = await adminJobDirectory(await searchParams);
  if (!result) return <main className="shell dashboardShell"><section className="dashboardCard adminAccess">
    <h1>Admin access</h1><p>Sign in as an administrator to view customer jobs.</p>
    <Link className="btn orange" href="/login">Sign in as administrator</Link>
  </section></main>;
  const {jobs, total, page, pages, pageSize, q, status} = result;
  const pageHref = (next: number) => {
    const query = new URLSearchParams({page: String(next)});
    if (q) query.set('q', q);
    if (status !== 'ALL') query.set('status', status);
    return `/admin/jobs?${query}`;
  };
  return <main className={`shell dashboardShell adminShell ${styles.page}`}>
    <nav className={styles.crumb} aria-label="Breadcrumb"><Link href="/admin">Control Centre</Link><span aria-hidden="true">›</span>Customer jobs</nav>
    <header className={styles.heading}><div><h1>Customer jobs</h1><p>All posted transport requests, including jobs awaiting quotes or a booking.</p></div><a className={styles.refresh} href={pageHref(page)}>Refresh jobs</a></header>
    <form action="/admin/jobs" method="get" className={styles.filters} key={`${q}:${status}`}>
      <label className={styles.search}>Search jobs<input name="q" type="search" defaultValue={q} maxLength={120} placeholder="Customer, vehicle, registration or location"/></label>
      <label>Status<select name="status" defaultValue={status}>{Object.entries(adminJobStatuses).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
      <button type="submit">Apply filters</button>{(q || status !== 'ALL') && <Link className={styles.clear} href="/admin/jobs">Clear</Link>}
    </form>
    <div className={styles.count}><strong>{total} job{total === 1 ? '' : 's'}{q || status !== 'ALL' ? ' found' : ' posted'}</strong><span>Newest first · Select a job for details</span></div>
    {jobs.length === 0 ? <section className={styles.empty}><Icon name="car"/><h2>{q || status !== 'ALL' ? 'No matching jobs' : 'No customer jobs yet'}</h2><p>{q || status !== 'ALL' ? 'Try another search or clear the filters.' : 'Customer transport requests will appear here as soon as they are posted.'}</p></section> : <section className={styles.records} aria-label="Customer job records">
      {jobs.map(job => <details key={job.id} id={`job-${job.id}`} className={styles.record}>
        <summary className={styles.summary}>
          <span className={styles.vehicle}><span className={styles.photo}><VehiclePhoto job={{id: job.id, vehiclePhotoPath: job.vehiclePhotoPath}}><Icon name="car"/></VehiclePhoto></span><span><b>{job.vehicleMake} {job.vehicleModel}</b><small>{job.registration || 'No registration supplied'}</small></span></span>
          <span className={styles.customer}><small>Customer</small><b>{job.customer.name}</b></span>
          <span className={styles.route}><b>{job.collection}</b><small>→ {job.delivery}</small></span>
          <span><small>Collection</small><b>{date(job.collectionDate)}</b></span>
          <span className={styles.activity}><span className={styles.status} data-status={job.displayStatus}>{job.displayStatus}</span><small>{job._count.quotes} quote{job._count.quotes === 1 ? '' : 's'}</small></span>
          <span className={styles.chevron} aria-hidden="true">⌄</span>
        </summary>
        <div className={styles.details}>
          <section><h2>Job details</h2><dl>
            <div><dt>Vehicle type</dt><dd>{job.vehicleType || 'Not recorded'}</dd></div>
            <div><dt>Condition</dt><dd>{job.running ? 'Runs and drives' : 'Non-running'}</dd></div>
            <div><dt>Transport type</dt><dd>{job.transportType === 'ANY' ? 'Any suitable transport' : label(job.transportType)}</dd></div>
            <div><dt>Collection date</dt><dd>{date(job.collectionDate)}</dd></div>
            <div><dt>Collection window</dt><dd>{job.collectionFrom && job.collectionUntil ? `${job.collectionFrom} – ${job.collectionUntil}` : 'Not supplied'}</dd></div>
            <div><dt>Posted</dt><dd>{date(job.createdAt)}</dd></div>
            <div><dt>Job reference</dt><dd>{job.id}</dd></div>
          </dl></section>
          <section><h2>Customer & route</h2><dl>
            <div><dt>Customer</dt><dd>{job.customer.name}</dd></div>
            <div><dt>Email</dt><dd>{job.customer.email}</dd></div>
            <div><dt>Phone</dt><dd>{job.customer.phone || 'Not supplied'}</dd></div>
            <div><dt>Collection</dt><dd>{job.collection}</dd></div>
            <div><dt>Delivery</dt><dd>{job.delivery}</dd></div>
            <div><dt>Booking</dt><dd>{job.booking ? label(job.booking.status) : 'Not booked'}</dd></div>
          </dl><div className={styles.links}><Link href={`/admin?view=users&user=${encodeURIComponent(job.customer.id)}`}>View customer</Link>{job.booking && <Link href={`/admin?view=operations#booking-${encodeURIComponent(job.booking.id)}`}>View booking</Link>}</div></section>
        </div>
      </details>)}
    </section>}
    {total > 0 && <nav className={styles.pagination} aria-label="Job pages"><span>Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total}</span><div>{page > 1 && <Link href={pageHref(page - 1)}>Previous</Link>}<span>Page {page} of {pages}</span>{page < pages && <Link href={pageHref(page + 1)}>Next</Link>}</div></nav>}
  </main>;
}
