import {prisma} from './prisma';

export const MAX_ACCOUNT_SESSIONS = 5;
const MAX_ATTEMPTS = 3;

/** Website and native logins share the same bounded, revocable session store. */
export async function storeSession(data: {userId: string; tokenHash: string; expiresAt: Date}) {
  for (let attempt = 1; ; attempt++) {
    try {
      await prisma.$transaction(async tx => {
        await tx.session.deleteMany({where: {userId: data.userId, expiresAt: {lte: new Date()}}});
        // Retain the four newest sessions and reserve the fifth slot for this login.
        const retained = await tx.session.findMany({
          where: {userId: data.userId},
          orderBy: [{createdAt: 'desc'}, {id: 'desc'}],
          take: MAX_ACCOUNT_SESSIONS - 1,
          select: {id: true},
        });
        await tx.session.deleteMany({where: {userId: data.userId, id: {notIn: retained.map(session => session.id)}}});
        await tx.session.create({data});
      }, {isolationLevel: 'Serializable'});
      return;
    } catch (error) {
      // Prisma 6 reports serialization conflicts and deadlocks as P2034.
      // Retry the whole transaction; other failures must not issue a credential.
      if (attempt >= MAX_ATTEMPTS || !error || typeof error !== 'object' || !('code' in error) || error.code !== 'P2034') throw error;
    }
  }
}
