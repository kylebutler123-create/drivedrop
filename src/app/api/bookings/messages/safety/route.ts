import {NextResponse} from 'next/server';
import {z} from 'zod';
import {currentUser} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
import {bookingAccess, lockMessaging, messagingState} from '@/lib/booking-message-safety';
import {reportReasons} from '@/lib/message-safety-options';

import {mobileQaEnabled,reviewRequestAllowed} from '@/lib/mobile-qa-policy';
import {reviewConversationAllowed} from '@/lib/mobile-qa-review-messages';

const bookingId = z.string().min(1).max(128);
const input = z.discriminatedUnion('action', [
  z.object({bookingId, action: z.literal('report'), messageId: bookingId, reason: z.enum(reportReasons)}),
  z.object({bookingId, action: z.enum(['block', 'unblock'])}),
]);

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({error: 'Sign in to continue.'}, {status: 401});
  if (user.role === 'ADMIN') return NextResponse.json({error: 'Participant access required.'}, {status: 403});
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({error: 'Choose a valid message action.'}, {status: 400});
  const data = parsed.data;
  const booking = await bookingAccess(data.bookingId, user);
  if (!booking) return NextResponse.json({error: 'Conversation unavailable.'}, {status: 404});
  if (mobileQaEnabled() && (!reviewRequestAllowed(request.headers) || !reviewConversationAllowed(user, booking))) {
    return NextResponse.json({error: 'Conversation unavailable.'}, {status: 403});
  }
  const peer = user.id === booking.customerId ? booking.transporterId : booking.customerId;

  if (data.action === 'report') {
    const message = await prisma.message.findFirst({
      where: {id: data.messageId, bookingId: booking.id, senderId: peer},
      select: {id: true},
    });
    if (!message) return NextResponse.json({error: 'Choose a message from the other person.'}, {status: 400});
    await prisma.bookingMessageReport.createMany({
      data: {messageId: message.id, reporterId: user.id, reason: data.reason}, skipDuplicates: true,
    });
    return NextResponse.json({reported: true});
  }

  const state = await prisma.$transaction(async tx => {
    await lockMessaging(tx, booking.customerId);
    const pair = {blockerId: user.id, blockedId: peer};
    if (data.action === 'block') await tx.messageBlock.createMany({data: pair, skipDuplicates: true});
    else await tx.messageBlock.deleteMany({where: pair});
    return messagingState(tx, user.id, peer);
  });
  return NextResponse.json({state});
}
