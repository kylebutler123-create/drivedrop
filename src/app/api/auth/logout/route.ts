import { NextResponse } from 'next/server';
import { clearSession } from '@/lib/auth';

export async function POST(request: Request){
  await clearSession();
  // The website navigates after acknowledgement. Other clients still follow
  // the normal form redirect and retain their existing behaviour.
  if(request.headers.get('x-moveamotor-return')==='json'){
    return NextResponse.json({signedOut:true},{headers:{'Cache-Control':'private, no-store'}});
  }
  return NextResponse.redirect(new URL('/', request.url), { status: 303 });
}
