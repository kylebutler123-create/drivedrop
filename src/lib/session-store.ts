import {prisma} from './prisma';
import {sharedReviewAccount} from './mobile-qa-policy';

export const MAX_ACCOUNT_SESSIONS = 5;
const MAX_SHARED_REVIEW_SESSIONS = 64;
const MAX_ATTEMPTS = 3;

/** Website and native logins share the same bounded, revocable session store. */
export async function storeSession(data: {userId: string; tokenHash: string; expiresAt: Date}, verifiedPasswordHash: string) {
  const shared = sharedReviewAccount(data.userId);
  const limit = shared ? MAX_SHARED_REVIEW_SESSIONS : MAX_ACCOUNT_SESSIONS;
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(async tx => {
        // Serialize session issuance against account closure, suspension and
        // password changes. Recheck the credential verified before this transaction.
        // Concurrent testers queue on the shared account. At read committed, the
        // session reads below see all sign-ins that finished before this lock.
        const accounts = shared ? await tx.$queryRaw<{id: string}[]>`
          SELECT "id" FROM qa_market."User"
          WHERE "id" = ${data.userId} AND "accountStatus" = 'ACTIVE' AND "passwordHash" = ${verifiedPasswordHash}
          FOR NO KEY UPDATE
        ` : await tx.$queryRaw<{id: string}[]>`
          SELECT "id" FROM qa_market."User"
          WHERE "id" = ${data.userId} AND "accountStatus" = 'ACTIVE' AND "passwordHash" = ${verifiedPasswordHash}
          FOR SHARE
        `;
        if (accounts.length === 0) return false;
        await tx.session.deleteMany({where: {userId: data.userId, expiresAt: {lte: new Date()}}});
        // Reserve one slot for the new session, evicting only the oldest.
        const retained = await tx.session.findMany({
          where: {userId: data.userId},
          orderBy: [{createdAt: 'desc'}, {id: 'desc'}],
          take: limit - 1,
          select: {id: true},
        });
        await tx.session.deleteMany({where: {userId: data.userId, id: {notIn: retained.map(session => session.id)}}});
        await tx.session.create({data});
        return true;
      }, shared
        ? {isolationLevel: 'ReadCommitted', maxWait: 15000, timeout: 20000}
        : {isolationLevel: 'Serializable'});
    } catch (error) {
      // Raw row-lock conflicts can carry PostgreSQL's SQLSTATE inside P2010.
      const failure = error as {code?: string; meta?: {code?: string}} | null;
      const conflict = failure?.code === 'P2034' || (failure?.code === 'P2010' &&
        (failure.meta?.code === '40001' || failure.meta?.code === '40P01'));
      if (!conflict || attempt >= MAX_ATTEMPTS) throw error;
    }
  }
}
