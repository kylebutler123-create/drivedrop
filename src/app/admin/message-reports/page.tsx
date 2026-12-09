import Link from 'next/link';
import {notFound} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {prisma} from '@/lib/prisma';
import {currentUser} from '@/lib/auth';

async function requireAdmin() {
  if ((await currentUser())?.role !== 'ADMIN') notFound();
}

async function markReviewed(form: FormData) {
  'use server';
  await requireAdmin();
  await prisma.bookingMessageReport.updateMany({
    where: {reporterId: String(form.get('reporterId')), messageId: String(form.get('messageId')), reviewedAt: null},
    data: {reviewedAt: new Date()},
  });
  revalidatePath('/admin/message-reports');
}

export default async function MessageReports({searchParams}: {searchParams: Promise<{view?: string; page?: string}>}) {
  await requireAdmin();
  const params = await searchParams;
  const reviewed = params.view === 'reviewed';
  const page = Math.min(1000000, Math.max(1, Number.parseInt(params.page || '1', 10) || 1));
  const reports = await prisma.bookingMessageReport.findMany({
    where: {reviewedAt: reviewed ? {not: null} : null},
    include: {reporter: {select: {name: true}}, message: {select: {id: true, bookingId: true, body: true, sender: {select: {name: true}}}}},
    orderBy: [{createdAt: 'desc'}, {reporterId: 'asc'}, {messageId: 'asc'}], skip: (page - 1) * 30, take: 31,
  });
  return <main className="shell dashboardShell">
    <Link href="/admin">Back to Control Centre</Link>
    <h1>Reported messages</h1>
    <nav><Link href="/admin/message-reports">Awaiting review</Link> · <Link href="?view=reviewed">Reviewed</Link></nav>
    {!reports.length && <p>No {reviewed ? 'reviewed' : 'outstanding'} reports on this page.</p>}
    {reports.slice(0, 30).map(report => <article className="dashboardCard" key={report.reporterId + ':' + report.messageId}>
      <h2>{report.reason}</h2>
      <p>Reported by {report.reporter.name} · {report.createdAt.toLocaleString('en-GB', {timeZone: 'Europe/London'})}</p>
      <blockquote><b>{report.message.sender.name}</b><p>{report.message.body}</p></blockquote>
      <Link href={'/messages?bookingId=' + encodeURIComponent(report.message.bookingId) + '#message-' + encodeURIComponent(report.messageId)}>View message and attachments</Link>
      {!reviewed && <form action={markReviewed}><input type="hidden" name="reporterId" value={report.reporterId}/><input type="hidden" name="messageId" value={report.messageId}/><button className="btn light">Mark reviewed</button></form>}
    </article>)}
    <nav>{page > 1 && <Link href={`?view=${reviewed ? 'reviewed' : 'open'}&page=${page-1}`}>Previous page </Link>}
    {reports.length > 30 && <Link href={`?view=${reviewed ? 'reviewed' : 'open'}&page=${page+1}`}>Next page</Link>}</nav>
  </main>;
}
