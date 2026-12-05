import {NextResponse} from 'next/server';
import {currentUser} from '@/lib/auth';
import {searchJobLocations} from '@/lib/job-locations';
import {MOBILE_QA_ORIGIN, mobileQaEnabled, reviewRequestAllowed} from '@/lib/mobile-qa-policy';
import {reviewActorAllowed} from '@/lib/mobile-qa-review';
import {reviewLocationHits} from '@/lib/mobile-qa-review-locations';

export async function GET(request:Request){
 const user=await currentUser();
 if(!user||user.role!=='TRANSPORTER')return NextResponse.json({error:'Transporter login required'},{status:403});
 const review=mobileQaEnabled() || process.env.NEXT_PUBLIC_APP_URL === MOBILE_QA_ORIGIN;
 if(review && (!reviewRequestAllowed(request.headers) || !reviewActorAllowed(user,'TRANSPORTER')))return NextResponse.json({error:'Transporter reviewer access required'},{status:403});
 const query=new URL(request.url).searchParams.get('q')?.trim()||'';
 if(query.length<3)return NextResponse.json({hits:[]});
 if(query.length>100)return NextResponse.json({error:'Enter a shorter town, city or postcode.'},{status:400});
 if(review)return NextResponse.json({hits:reviewLocationHits(query)});
 try{return NextResponse.json({hits:await searchJobLocations(query)})}
 catch{return NextResponse.json({error:'Location lookup is unavailable. Try again, enter a full postcode, or use your location.'},{status:503})}
}
