import {NextResponse} from 'next/server';
import {getAccountErasureProgress} from '@/lib/account-erasure-storage';

const headers = {'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer'};

export async function POST(request: Request) {
  const input = await request.json().catch(() => null);
  const token = input?.receiptToken;
  const status = typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token)
    ? await getAccountErasureProgress(token)
    : null;
  if (!status) return NextResponse.json({error: 'This receipt is invalid or has expired.'}, {status: 404, headers});
  return NextResponse.json({status}, {headers});
}
