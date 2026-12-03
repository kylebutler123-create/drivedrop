import Link from 'next/link';
import ReceiptStatus from './ReceiptStatus';

export const metadata = {
  title: 'Your account deletion receipt',
  robots: {index: false, follow: false},
  referrer: 'no-referrer' as const,
};

export default function ReceiptPage() {
  return <>
    <h1>Account deletion receipt</h1>
    <ReceiptStatus/>
    <p>For help with your deletion request, <Link href="/contact">contact MoveAMotor Support</Link>.</p>
  </>;
}
