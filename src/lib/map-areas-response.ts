import {NextResponse} from 'next/server';
import {unstable_cache} from 'next/cache';
import {deliveryMapArea} from './delivery-map-areas';
const cachedArea=unstable_cache(deliveryMapArea,['uk-journey-area-v1'],{revalidate:86400});
export async function mapAreasResponse(job:{collection:string;delivery:string}) {
  const headers={'Cache-Control':'private, no-store'};
  try {
    const start=cachedArea(job.collection);
    const [collection,delivery]=await Promise.all([start,job.collection===job.delivery?start:cachedArea(job.delivery)]);
    if(!collection || !delivery) return NextResponse.json({}, {status:422,headers});
    return NextResponse.json({collection,delivery},{headers});
  } catch {return NextResponse.json({}, {status:503,headers});}
}
