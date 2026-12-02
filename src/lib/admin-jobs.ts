import {Prisma} from '@prisma/client';
import {currentUser} from './auth';
import {prisma} from './prisma';
import {isQuoteRequestOpen, openQuoteRequestsWhere, pendingCollectionDates} from './job-expiry';

export const adminJobStatuses = {
  ALL: 'All jobs', OPEN: 'Open', QUOTED: 'Quoted', BOOKED: 'Booked',
  COMPLETED: 'Completed', CANCELLED: 'Cancelled', EXPIRED: 'Expired requests',
} as const;
export type AdminJobParams = {q?: string | string[]; status?: string | string[]; page?: string | string[]};
const pageSize = 25;
const single = (value?: string | string[]) => typeof value === 'string' ? value : '';

export async function adminJobDirectory(params: AdminJobParams) {
  const admin = await currentUser();
  // Authenticate before reading either the job list or its counts.
  if (!admin || admin.role !== 'ADMIN' || admin.accountStatus !== 'ACTIVE') return null;
  const now = new Date();
  const q = single(params.q).trim().slice(0, 120);
  const requestedStatus = single(params.status);
  const status = Object.hasOwn(adminJobStatuses, requestedStatus)
    ? requestedStatus as keyof typeof adminJobStatuses : 'ALL';
  const requestedPage = Number(single(params.page));
  const validPage = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const conditions: Prisma.TransportJobWhereInput[] = [];
  if (status === 'EXPIRED') conditions.push({status: {in: ['OPEN', 'QUOTED']}, NOT: openQuoteRequestsWhere(now)});
  else if (status !== 'ALL') {
    conditions.push({status});
    if (status === 'OPEN' || status === 'QUOTED') conditions.push(openQuoteRequestsWhere(now));
  }
  if (q) {
    const contains = {contains: q, mode: 'insensitive' as const};
    conditions.push({OR: [
      {id: contains}, {vehicleMake: contains}, {vehicleModel: contains}, {registration: contains},
      {collection: contains}, {delivery: contains},
      {customer: {name: contains}}, {customer: {email: contains}},
    ]});
  }
  const where: Prisma.TransportJobWhereInput = conditions.length ? {AND: conditions} : {};
  const total = await prisma.transportJob.count({where});
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(validPage, pages);
  const rows = await prisma.transportJob.findMany({
    where, orderBy: [{createdAt: 'desc'}, {id: 'desc'}], skip: (page - 1) * pageSize, take: pageSize,
    select: {
      id: true, vehicleMake: true, vehicleModel: true, registration: true, vehiclePhotoPath: true,
      collection: true, delivery: true, collectionDate: true, collectionFrom: true, collectionUntil: true,
      running: true, transportType: true, status: true, createdAt: true,
      customer: {select: {id: true, name: true, email: true, phone: true}},
      booking: {select: {id: true, status: true}},
      _count: {select: {quotes: true}}, quotes: pendingCollectionDates,
    },
  });
  // vehicleType is an existing database column not yet represented in the Prisma model.
  const types = rows.length ? await prisma.$queryRaw<Array<{id: string; vehicleType: string | null}>>(
    Prisma.sql`SELECT "id", "vehicleType" FROM "TransportJob" WHERE "id" IN (${Prisma.join(rows.map(row => row.id))})`
  ) : [];
  const vehicleTypes = new Map(types.map(row => [row.id, row.vehicleType]));
  const jobs = rows.map(({quotes, ...job}) => ({
    ...job, vehicleType: vehicleTypes.get(job.id) || null,
    displayStatus: ['OPEN', 'QUOTED'].includes(job.status) && !isQuoteRequestOpen({...job, quotes}, now)
      ? 'Expired' : adminJobStatuses[job.status],
  }));
  return {jobs, total, page, pages, pageSize, q, status};
}
