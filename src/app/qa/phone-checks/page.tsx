import {headers} from 'next/headers';
import {notFound} from 'next/navigation';
import {currentUser} from '@/lib/auth';
import {mobileQaConfigurationValid, mobileQaFixtureIds, mobileQaHostAllowed} from '@/lib/mobile-qa-policy';
import {prisma} from '@/lib/prisma';
import {qaEvidence,qaEvidenceConfigured} from '@/lib/mobile-qa-evidence';
import BookingPhotoCheck from './BookingPhotoCheck';
import PhoneChecks from './PhoneChecks';
import styles from './phone-checks.module.css';

export const metadata = {title: 'Phone checks', robots: {index: false, follow: false}};

export default async function PhoneChecksPage() {
  if (!mobileQaConfigurationValid() || !mobileQaHostAllowed(await headers())) notFound();
  const user = await currentUser();
  if (!user || !mobileQaFixtureIds.has(user.id)) notFound();

  const checkBooking = qaEvidenceConfigured() && [qaEvidence.customerId,qaEvidence.uploaderId].includes(user.id)
    ? await prisma.booking.findFirst({
      where:{id:qaEvidence.bookingId,customerId:qaEvidence.customerId,transporterId:qaEvidence.uploaderId},
      select:{id:true,evidence:{where:{id:qaEvidence.id,imageUrl:qaEvidence.path},select:{id:true}}},
    }) : null;

  return <main className={styles.page}>
    <h1>Phone checks</h1>
    <p>The photo picker, camera and location checks below keep their results on your device.</p>
    <PhoneChecks/>
    {checkBooking && <BookingPhotoCheck bookingId={checkBooking.id} photoUrl={`/api/evidence/${qaEvidence.id}`}
      canUpload={user.id === qaEvidence.uploaderId} hasPhoto={checkBooking.evidence.length > 0}/>}
    <a href="/app">Back to dashboard</a>
  </main>;
}
