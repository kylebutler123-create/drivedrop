import {createHash, randomBytes, randomUUID} from 'node:crypto';
import type {Prisma} from '@prisma/client';
import {prisma} from './prisma';
import {assertMobileQaServiceDisabled} from './mobile-qa-policy';
import {CUSTOMER_PHOTO_BUCKET} from './customer-photo-storage';
import {MESSAGE_BUCKET, PROFILE_BUCKET, VEHICLE_PHOTO_BUCKET, VERIFICATION_BUCKET, removeStorageObjects} from './supabase-storage';

type StorageJob = {receiptHash: string; userId: string; avatarScope: string};
type StoredObject = {bucket: string; name: string};
type Progress = 'pending' | 'completed';
const batchSize = 200;

function receiptHash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

export async function enqueueAccountErasureStorage(tx: Prisma.TransactionClient, userId: string): Promise<string> {
  const token = randomBytes(32).toString('base64url');
  const scope = process.env.VERCEL_ENV === 'production' ? 'production' : 'preview';
  await tx.$executeRaw`INSERT INTO public."AccountErasureStorage" ("receiptHash", "userId", "avatarScope")
    VALUES (${receiptHash(token)}, ${userId}, ${scope})`;
  return token;
}

export async function getAccountErasureProgress(token: string): Promise<Progress | null> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [row] = await prisma.$queryRaw<Array<{progress: Progress}>>`
    SELECT CASE WHEN "completedAt" IS NULL THEN 'pending' ELSE 'completed' END AS progress
    FROM public."AccountErasureStorage"
    WHERE "receiptHash" = ${receiptHash(token)}
      AND ("completedAt" IS NULL OR "completedAt" > now() - interval '30 days')`;
  return row?.progress ?? null;
}

async function claimJob(userId: string | undefined, lease: string) {
  const [job] = await prisma.$queryRaw<StorageJob[]>`
    WITH due AS (
      SELECT s."receiptHash" FROM public."AccountErasureStorage" s
      WHERE s."userId" IS NOT NULL AND s."nextAttemptAt" <= now()
        AND (${userId ?? null}::text IS NULL OR s."userId" = ${userId ?? null})
        AND NOT EXISTS (SELECT 1 FROM public."User" u WHERE u.id = s."userId" AND u."accountStatus" <> 'DELETED')
      ORDER BY s."nextAttemptAt", s."receiptHash" LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    UPDATE public."AccountErasureStorage" s
    SET "nextAttemptAt" = now() + interval '2 minutes', "leaseToken" = ${lease}::uuid
    FROM due WHERE s."receiptHash" = due."receiptHash"
    RETURNING s."receiptHash", s."userId", s."avatarScope"`;
  return job;
}

async function sweep(job: StorageJob, lease: string) {
  // Use Storage's read-only object catalogue, including orphan uploads that
  // never made it into the application's metadata. A restricted catalogue
  // cannot certify absence: keep the job pending if database RLS hides rows.
  const [access] = await prisma.$queryRaw<Array<{restricted: boolean}>>`
    SELECT row_security_active('storage.objects') AS restricted`;
  if (!access || access.restricted) throw new Error('Incomplete storage catalogue access');
  const avatar = `${job.avatarScope}/${encodeURIComponent(job.userId)}/avatar`;
  const objects = await prisma.$queryRaw<StoredObject[]>`
    SELECT bucket_id AS bucket, name FROM storage.objects
    WHERE ((bucket_id IN (${VERIFICATION_BUCKET}, ${VEHICLE_PHOTO_BUCKET})
            OR (bucket_id = ${PROFILE_BUCKET} AND NOT starts_with(name, 'customer-avatars/')))
           AND starts_with(name, ${job.userId + '/'}))
       OR (bucket_id = ${CUSTOMER_PHOTO_BUCKET} AND name = ${avatar})
       -- Early customer avatars lived in a scoped directory of the public profile bucket.
       OR (bucket_id = ${PROFILE_BUCKET} AND name = ${'customer-avatars/' + avatar})
       OR (bucket_id = ${MESSAGE_BUCKET} AND split_part(name, '/', 2) = ${job.userId}
           AND split_part(name, '/', 3) <> '')
    ORDER BY bucket_id, name LIMIT ${batchSize}`;
  const groups = new Map<string,string[]>();
  for (const {bucket,name} of objects) {
    const group = groups.get(bucket) ?? [];
    group.push(name);
    groups.set(bucket,group);
  }
  for (const [bucket,paths] of groups) {
    const response = await removeStorageObjects(bucket,paths,AbortSignal.timeout(8_000));
    await response.body?.cancel();
    if (!response.ok) throw new Error('Storage removal failed');
  }
  // Only an empty follow-up scan can finish. Signed verification upload URLs
  // are usable for two hours even after sign-out. Leave a further hour for
  // in-flight uploads before trusting the final scan.
  await prisma.$executeRaw`
    UPDATE public."AccountErasureStorage"
    SET "leaseToken" = NULL,
        "nextAttemptAt" = CASE WHEN ${objects.length}::int > 0 THEN now()
                               ELSE "createdAt" + interval '3 hours' END,
        "userId" = CASE WHEN ${objects.length}::int = 0 AND now() >= "createdAt" + interval '3 hours'
                        THEN NULL ELSE "userId" END,
        "completedAt" = CASE WHEN ${objects.length}::int = 0 AND now() >= "createdAt" + interval '3 hours'
                             THEN now() ELSE NULL END
    WHERE "receiptHash" = ${job.receiptHash} AND "leaseToken" = ${lease}::uuid`;
}

/** May also be invoked immediately after the erasure transaction commits. */
export async function processAccountErasureStorage(userId?: string) {
  assertMobileQaServiceDisabled('Storage');
  if (!userId) {
    await prisma.$executeRaw`DELETE FROM public."AccountErasureStorage"
      WHERE "completedAt" <= now() - interval '30 days'`;
  }
  let batches = 0, failures = 0;
  const started = Date.now();
  while (batches < 10 && Date.now() - started < 30_000) {
    const lease = randomUUID();
    const job = await claimJob(userId,lease);
    if (!job) break;
    batches++;
    try {
      await sweep(job,lease);
    } catch {
      failures++;
      await prisma.$executeRaw`UPDATE public."AccountErasureStorage"
        SET "leaseToken" = NULL, "nextAttemptAt" = now() + interval '10 minutes'
        WHERE "receiptHash" = ${job.receiptHash} AND "leaseToken" = ${lease}::uuid`;
    }
  }
  return {batches,failures};
}
