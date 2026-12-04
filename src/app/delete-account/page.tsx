import Link from 'next/link';
import {currentUser} from '@/lib/auth';
import {getAccountDeletionBlockers} from '@/lib/account-deletion';
import {mobileQaEnabled} from '@/lib/mobile-qa-policy';
import DeletionForm from './DeletionForm';

export const metadata = {title: 'Delete your MoveAMotor account'};

export default async function DeleteAccountPage() {
  const user = await currentUser();
  const testSite = mobileQaEnabled();
  const eligibleRole = user && user.role !== 'ADMIN' && user.accountStatus === 'ACTIVE';
  const blockers = eligibleRole && !testSite ? await getAccountDeletionBlockers(user.id) : null;

  return <>
    <h1>Delete your MoveAMotor account</h1>
    <p>Deleting your account removes your profile, contact details, sign-in credentials and verification documents. It signs you out on every device. This is permanent.</p>
    <p>We keep booking, payment and dispute records for as long as needed for accounting, legal obligations or resolving disputes. This can include collection and delivery photos, signatures and GPS locations. Our payment provider also manages its own payment records. Read more in our <Link href="/privacy#legal-section-6">privacy policy</Link>.</p>
    <p>Removal of eligible files starts after confirmation. We check again after earlier upload links expire, normally within 27 hours. If storage is unavailable, we retry daily. Your private receipt confirms when removal is complete.</p>
    {testSite && <p className="formNotice" role="status">Deletion is disabled for TestFlight test accounts.</p>}
    {!user && <Link className="btn orange" href="/login?returnTo=%2Fdelete-account">{testSite ? 'Sign in with a test account' : 'Sign in to request deletion'}</Link>}
    {user && !testSite && (blockers
      ? <DeletionForm initialBlockers={blockers} email={user.email}/>
      : <p>Contact MoveAMotor Support to request deletion of this account.</p>)}
    <h2>Need help deleting your account?</h2>
    <p>If you cannot sign in or have an unresolved booking, you can <Link href="/contact">request deletion through MoveAMotor Support</Link>. Include the email address used for your account and use “Account deletion” as the subject.</p>
    {user && <Link href="/account">Back to account</Link>}
  </>;
}
