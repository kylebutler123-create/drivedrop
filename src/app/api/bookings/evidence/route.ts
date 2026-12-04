import {NextResponse} from 'next/server';
import {z} from 'zod';
import {prisma} from '@/lib/prisma';
import {currentUser} from '@/lib/auth';
import {createEvidenceStoragePath,uploadEvidenceFile,validateEvidenceFile} from '@/lib/supabase-storage';
import {mobileQaEnabled,mobileQaConfigurationValid,mobileQaHostAllowed,MOBILE_QA_ORIGIN} from '@/lib/mobile-qa-policy';
import {qaEvidence,qaEvidenceConfigured,qaEvidenceNoteValid} from '@/lib/mobile-qa-evidence';

const metadata = z.object({bookingId:z.string().min(1),type:z.enum(['COLLECTION','DELIVERY']),note:z.string().max(500).optional()});

export async function POST(request:Request) {
  const user = await currentUser();
  if (!user || user.role !== 'TRANSPORTER') return NextResponse.json({error:'Transporter access required'},{status:403});
  const qa = mobileQaEnabled() || process.env.NEXT_PUBLIC_APP_URL === MOBILE_QA_ORIGIN;
  if (qa && (!mobileQaConfigurationValid() || !mobileQaHostAllowed(request.headers) || !qaEvidenceConfigured() || user.id !== qaEvidence.uploaderId)) {
    return NextResponse.json({error:'Booking photo check unavailable'},{status:403});
  }

  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({error:'Choose a photo to upload'},{status:400});
  const parsed = metadata.safeParse({bookingId:String(form.get('bookingId')||''),type:form.get('type'),note:String(form.get('note')||'')||undefined});
  if (!parsed.success) return NextResponse.json({error:'Invalid evidence details'},{status:400});
  const {bookingId,type,note} = parsed.data;
  if (qa && (bookingId !== qaEvidence.bookingId || type !== qaEvidence.type || !qaEvidenceNoteValid(note ?? null))) {
    return NextResponse.json({error:'Only the test booking collection photo is available'},{status:403});
  }
  if (qa && file.size > qaEvidence.maxBytes) return NextResponse.json({error:'Choose a test photo of 900 KB or smaller'},{status:400});
  const validation = await validateEvidenceFile(file);
  if (!validation.ok) return NextResponse.json({error:validation.error},{status:400});
  const booking = await prisma.booking.findFirst({where:{id:bookingId,transporterId:user.id,...(qa && {customerId:qaEvidence.customerId})}});
  if (!booking) return NextResponse.json({error:'Forbidden'},{status:403});

  const path = qa ? qaEvidence.path : createEvidenceStoragePath(bookingId,user.id,validation.extension);
  const data = {bookingId,uploaderId:user.id,type,imageUrl:path,note:note ?? null};
  try {
    let evidence;
    if (qa) {
      // Serialize replacements of the single test photo, including its optional note.
      // A failed provider request rolls back metadata. A retry reuses the same key.
      evidence = await prisma.$transaction(async tx => {
        const row = await tx.evidence.upsert({where:{id:qaEvidence.id},create:{id:qaEvidence.id,...data},update:{note:data.note}});
        if (row.bookingId !== bookingId || row.uploaderId !== user.id || row.type !== type || row.imageUrl !== path) {
          throw new Error('The existing photo slot belongs to a different fixture.');
        }
        await uploadEvidenceFile(path,file);
        return row;
      },{timeout:20000});
    } else {
      await uploadEvidenceFile(path,file);
      evidence = await prisma.evidence.create({data});
    }
    return NextResponse.json({id:evidence.id,type:evidence.type,note:evidence.note,createdAt:evidence.createdAt},{status:201});
  } catch (error) {
    console.error('Evidence upload failed',error);
    return NextResponse.json({error:'Unable to upload photo right now'},{status:500});
  }
}
