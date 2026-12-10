import {NextResponse} from 'next/server';
import {currentUser} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
import {declarationVersion} from '@/lib/transporter-declaration';

export async function POST(request: Request) {
  const user = await currentUser();
  if (user?.role !== 'TRANSPORTER') return NextResponse.json({error:'Transporter access required'}, {status:403});
  const body = await request.json().catch(() => null);
  if (body?.insuranceDeclaration !== true) return NextResponse.json({error:'Confirm your licences and insurance to continue.'}, {status:400});
  await prisma.user.updateMany({
    where:{id:user.id, role:'TRANSPORTER', accountStatus:'ACTIVE', OR:[
      {insuranceDeclaredAt:null}, {insuranceDeclarationVersion:null}, {insuranceDeclarationVersion:{not:declarationVersion}}
    ]},
    data:{insuranceDeclaredAt:new Date(), insuranceDeclarationVersion:declarationVersion},
  });
  return NextResponse.json({saved:true});
}
