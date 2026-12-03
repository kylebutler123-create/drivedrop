import {timingSafeEqual} from 'node:crypto';
import {NextResponse} from 'next/server';
import {processAccountErasureStorage} from '@/lib/account-erasure-storage';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const expected = Buffer.from(`Bearer ${secret ?? ''}`);
  const provided = Buffer.from(request.headers.get('authorization') ?? '');
  if (!secret || provided.length !== expected.length || !timingSafeEqual(provided,expected)) {
    return new NextResponse('Unauthorized',{status:401});
  }
  const headers = {'Cache-Control':'no-store'};
  try {
    const result = await processAccountErasureStorage();
    return NextResponse.json(result,{headers,status:result.failures ? 503 : 200});
  } catch {
    return NextResponse.json({error:'Account file cleanup could not run.'},{headers,status:503});
  }
}
