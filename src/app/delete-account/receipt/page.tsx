import Link from 'next/link';
import {mobileQaEnabled} from '@/lib/mobile-qa-policy';
import ReceiptStatus from './ReceiptStatus';

export const metadata = {
  title: 'Your account deletion receipt',
  robots: {index: false, follow: false},
  referrer: 'no-referrer' as const,
};

export default function ReceiptPage() {
  return <>
    <h1>Account deletion receipt</h1>
    {mobileQaEnabled() ? <p>Deletion receipts are unavailable for TestFlight test accounts.</p> : <ReceiptStatus/>}
    <p>For help with your deletion request, <Link href="/contact">contact MoveAMotor Support</Link>.</p>
  </>;
}
