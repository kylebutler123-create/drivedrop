import {NextResponse} from 'next/server';
import bcrypt from 'bcryptjs';
import {z} from 'zod';
import {currentSessionTokenHash,currentUser} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
import {sharedReviewAccount} from '@/lib/mobile-qa-policy';

const Schema=z.object({
  currentPassword:z.string().min(1),
  newPassword:z.string().min(8).max(128),
  confirmPassword:z.string().min(8).max(128)
}).refine(d=>d.newPassword===d.confirmPassword,{message:'New passwords do not match',path:['confirmPassword']});

export async function PUT(request:Request){
  const sessionUser=await currentUser();
  if(!sessionUser)return NextResponse.json({error:'Sign in required'},{status:401});

  if (sharedReviewAccount(sessionUser.id)) {
    return NextResponse.json({error:'This shared test account uses a fixed password.'}, {status:403});
  }

  let body:unknown;
  try{body=await request.json()}catch{return NextResponse.json({error:'Invalid request'},{status:400})}
  const parsed=Schema.safeParse(body);
  if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0]?.message||'Invalid password details'},{status:400});

  const user=await prisma.user.findUnique({where:{id:sessionUser.id},select:{passwordHash:true}});
  if(!user)return NextResponse.json({error:'Account not found'},{status:404});

  const currentValid=await bcrypt.compare(parsed.data.currentPassword,user.passwordHash);
  if(!currentValid)return NextResponse.json({error:'Current password is incorrect'},{status:400});
  if(await bcrypt.compare(parsed.data.newPassword,user.passwordHash))return NextResponse.json({error:'New password must be different from your current password'},{status:400});

  const passwordHash=await bcrypt.hash(parsed.data.newPassword,12);
  const currentTokenHash=await currentSessionTokenHash();
  if(!currentTokenHash)return NextResponse.json({error:'Sign in required'},{status:401});
  // Keep this authenticated browser (or native web-flow session) signed in,
  // but revoke every other device's credential when the password changes.
  try {
    await prisma.$transaction(async tx=>{
      await tx.user.update({
        where:{id:sessionUser.id, accountStatus:'ACTIVE', passwordHash:user.passwordHash,
          sessions:{some:{tokenHash:currentTokenHash, expiresAt:{gt:new Date()}}}},
        data:{passwordHash}
      });
      await tx.session.deleteMany({where:{userId:sessionUser.id,tokenHash:{not:currentTokenHash}}});
    });
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return NextResponse.json({error:'Your account or sign-in details changed. Please sign in again.'},{status:409});
    }
    throw error;
  }
  return NextResponse.json({ok:true});
}
