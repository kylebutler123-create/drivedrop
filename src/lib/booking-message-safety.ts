import type {Prisma} from '@prisma/client';
import {prisma} from './prisma';
import type {MessagingState} from './message-safety-options';

export async function bookingAccess(id: string, user: {id: string; role: string}) {
  return prisma.booking.findFirst({
    where: {id, ...(user.role === 'ADMIN' ? {} : {OR: [{customerId: user.id}, {transporterId: user.id}]})},
    select: {id: true, customerId: true, transporterId: true, job: {select: {vehicleMake: true, vehicleModel: true}}},
  });
}

export async function messagingState(db: Prisma.TransactionClient, actor: string, peer: string): Promise<MessagingState> {
  const blocks = await db.messageBlock.findMany({
    where: {OR: [{blockerId: actor, blockedId: peer}, {blockerId: peer, blockedId: actor}]},
    select: {blockerId: true},
  });
  if (blocks.some(block => block.blockerId === actor)) return 'blocked';
  return blocks.length ? 'paused' : 'open';
}

// The same customer row serializes sends and changes of block state across all their bookings.
export async function lockMessaging(tx: Prisma.TransactionClient, customerId: string) {
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${customerId} FOR NO KEY UPDATE`;
}
