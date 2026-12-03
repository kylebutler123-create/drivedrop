import {headers} from 'next/headers';
import {notFound} from 'next/navigation';
import {currentUser} from '@/lib/auth';
import {mobileQaConfigurationValid, mobileQaFixtureIds, mobileQaHostAllowed} from '@/lib/mobile-qa-policy';
import PhoneChecks from './PhoneChecks';
import styles from './phone-checks.module.css';

export const metadata = {title: 'Phone checks', robots: {index: false, follow: false}};

export default async function PhoneChecksPage() {
  if (!mobileQaConfigurationValid() || !mobileQaHostAllowed(await headers())) notFound();
  const user = await currentUser();
  if (!user || !mobileQaFixtureIds.has(user.id)) notFound();

  return <main className={styles.page}>
    <h1>Phone checks</h1>
    <p>Try the photo picker, camera and location on this phone. MoveAMotor only shows the result on this page. Your photos and location stay on your device.</p>
    <PhoneChecks/>
    <a href="/app">Back to dashboard</a>
  </main>;
}
