import {NextResponse} from 'next/server';import {prisma} from '@/lib/prisma';import {currentUser} from '@/lib/auth';import {notifyAdminsSafely} from '@/lib/notifications';import {ensureTransporterInsuranceNotification,insuranceStatusForVerification} from '@/lib/insurance-expiry-notifications';import {z} from 'zod';
import {mobileQaEnabled} from '@/lib/mobile-qa-policy';
const S=z.object({businessName:z.string().min(2),companyNumber:z.string().max(30).optional(),businessAddress:z.string().min(5),phone:z.string().min(7).max(30),yearsOperating:z.number().int().min(0).max(150).optional(),website:z.string().url().optional().or(z.literal(''))});
export async function GET(){
 const u=await currentUser();
 if(!u||u.role!=='TRANSPORTER')return NextResponse.json({error:'Transporter access required'},{status:403});
 const verification=await prisma.transporterVerification.findUnique({where:{transporterId:u.id},include:{documents:{orderBy:{createdAt:'desc'}}}});
 if(!verification)return NextResponse.json(null);
 const insuranceStatus=insuranceStatusForVerification(verification);
 if(!mobileQaEnabled())await ensureTransporterInsuranceNotification({transporterId:u.id,verificationId:verification.id,insuranceStatus});
 return NextResponse.json({...verification,insuranceStatus},{headers:{'Cache-Control':'no-store, max-age=0'}});
}
export async function PUT(r:Request){const u=await currentUser();if(!u||u.role!=='TRANSPORTER')return NextResponse.json({error:'Transporter access required'},{status:403});const x=S.safeParse(await r.json());if(!x.success)return NextResponse.json({error:'Invalid business details'},{status:400});const data={...x.data,website:x.data.website||null};const v=await prisma.transporterVerification.upsert({where:{transporterId:u.id},create:{...data,transporterId:u.id},update:data,include:{documents:true}});return NextResponse.json(v)}
export async function POST(){
 const u=await currentUser();
 if(!u||u.role!=='TRANSPORTER')return NextResponse.json({error:'Transporter access required'},{status:403});
 const v=await prisma.transporterVerification.findUnique({where:{transporterId:u.id},include:{documents:true}});
 if(!v)return NextResponse.json({error:'Complete your business details first'},{status:400});
 const today=new Date();today.setUTCHours(0,0,0,0);
 const insurance=v.documents.find(document=>document.type==='INSURANCE'&&document.status!=='REJECTED'&&document.expiresAt&&document.expiresAt>=today);
 if(!insurance)return NextResponse.json({error:'Upload a current insurance certificate before submitting verification'},{status:400});
 const drivingLicence=v.documents.find(document=>document.type==='DRIVING_LICENCE'&&document.status!=='REJECTED');
 if(!drivingLicence)return NextResponse.json({error:'Upload your driving licence before submitting verification'},{status:400});
 const updated=await prisma.transporterVerification.update({where:{id:v.id},data:{status:'PENDING',submittedAt:new Date(),reviewNote:null}});
 await notifyAdminsSafely({type:'ADMIN_VERIFICATION',title:'Transporter verification needs review',body:`${v.businessName||u.name} submitted transporter verification with insurance and a driving licence ready for comparison.`,href:'/admin'});
 return NextResponse.json(updated);
}
