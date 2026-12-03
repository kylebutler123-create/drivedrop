import {after, NextResponse} from 'next/server';
import {z} from 'zod';
import {currentUser, clearSessionCookie} from '@/lib/auth';
import {deleteAccount, getAccountDeletionBlockers} from '@/lib/account-deletion';
import {processAccountErasureStorage} from '@/lib/account-erasure-storage';
import {sendTransactionalEmailSafely} from '@/lib/email';

const confirmation = z.object({password: z.string().min(1), confirmation: z.literal('DELETE')});
const headers = {'Cache-Control': 'private, no-store'};
const signedOut = () => NextResponse.json({error: 'Sign in to request account deletion.', signInRequired: true}, {status: 401, headers});

export async function GET() {
  const user = await currentUser();
  if (!user) return signedOut();
  if (user.role === 'ADMIN' || user.accountStatus !== 'ACTIVE') {
    return NextResponse.json({error: 'Contact support to request deletion of this account.'}, {status: 403, headers});
  }
  const blockers = await getAccountDeletionBlockers(user.id);
  return NextResponse.json({canClose: Object.values(blockers).every(count => count === 0), blockers}, {headers});
}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return signedOut();
  // A previous app version asked for consent to deactivate the account only.
  const parsed = confirmation.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({error: 'Review the current deletion form, enter your password and type DELETE to confirm.'}, {status: 400, headers});
  const result = await deleteAccount(user.id, parsed.data.password);
  switch (result.status) {
    case 'wrong-password':
      return NextResponse.json({error: 'Your current password is incorrect.'}, {status: 401, headers});
    case 'unavailable':
      return NextResponse.json({error: 'Contact support to request deletion of this account.'}, {status: 403, headers});
    case 'blocked':
      return NextResponse.json({error: 'Resolve the outstanding items before deleting your account.', blockers: result.blockers}, {status: 409, headers});
    case 'deleted':
      after(async () => {
        await Promise.all([
          processAccountErasureStorage(user.id),
          sendTransactionalEmailSafely({
            to: result.email,
            subject: 'Your MoveAMotor account deletion receipt',
            heading: 'Your account deletion receipt',
            body: 'Your MoveAMotor profile and sign-in details have been removed. Your private receipt shows the progress of file removal and confirms completion. Keep this link for your records.',
            ctaLabel: 'View private receipt',
            ctaPath: '/delete-account/receipt#' + result.receiptToken,
          }),
        ]);
      });
      await clearSessionCookie();
      return NextResponse.json({ok: true, receiptToken: result.receiptToken}, {headers});
  }
}
