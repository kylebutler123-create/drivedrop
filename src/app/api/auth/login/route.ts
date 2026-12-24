import {NextResponse} from 'next/server';
import {ukMobile} from '@/lib/uk-mobile';
import bcrypt from 'bcryptjs';
import {z} from 'zod';
import {prisma} from '@/lib/prisma';
import {createSession} from '@/lib/auth';
import {checkMobileIpLimit, checkMobileAccountLimit} from '@/lib/mobile-rate-limit';
import {rateLimitResponse} from '@/lib/rate-limit';

const login = z.object({
  email: z.string().trim().max(125).toLowerCase().refine(v=>!!ukMobile(v)||z.string().email().safeParse(v).success),
  password: z.string().min(1),
  expectedRole: z.enum(['CUSTOMER', 'TRANSPORTER']).optional(),
});

export async function POST(request: Request) {
  try {
    const ipLimit = await checkMobileIpLimit(request);
    if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterSeconds);
    const parsed = login.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({error:'Invalid login details'}, {status:400});
    const data = parsed.data;
    const phone=ukMobile(data.email);
    const accountLimit = await checkMobileAccountLimit(phone||data.email);
    if (!accountLimit.allowed) return rateLimitResponse(accountLimit.retryAfterSeconds);

    const user = await prisma.user.findUnique({where:phone?{verifiedMobile:phone}:{email:data.email}});
    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
      return NextResponse.json({error:'Invalid login details or password'}, {status:401});
    }
    if (user.accountStatus !== 'ACTIVE') {
      const error = user.accountStatus === 'SUSPENDED'
        ? 'This account has been suspended. Please contact MoveAMotor support.'
        : 'This account is no longer active.';
      return NextResponse.json({error}, {status:403});
    }
    if (phone ? user.role==='ADMIN'||user.verifiedMobile!==phone||ukMobile(user.phone)!==phone : !user.emailVerifiedAt) return NextResponse.json({error:'Please contact support to verify your email.'},{status:403});
    if (data.expectedRole && user.role !== data.expectedRole) {
      return NextResponse.json({error:`Please sign in with a ${data.expectedRole.toLowerCase()} account to open this link.`}, {status:403});
    }
    if (!await createSession(user.id, user.passwordHash)) {
      return NextResponse.json({error:'Invalid login details or password'}, {status:401});
    }
    return NextResponse.json({id:user.id, name:user.name, role:user.role});
  } catch {
    return NextResponse.json({error:'Unable to sign in right now. Please try again.'}, {
      status:503, headers:{'Cache-Control':'no-store'},
    });
  }
}
