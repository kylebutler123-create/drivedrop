import Link from 'next/link';
import AccountIcon from '@/app/components/TransporterAccountIcon';

export default function CloseAccount() {
  return <div className="accountEditPanel dangerPanel">
    <div><AccountIcon name="trash"/><strong>Delete account</strong>
      <p>Review what will be deleted and confirm with your password.</p>
    </div>
    <Link className="btn light dangerButton" href="/delete-account">Delete account</Link>
  </div>;
}
