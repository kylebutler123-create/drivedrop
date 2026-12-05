import {collectionMiles, collectionPostcode, formatPostcode, type JobOrigin} from './job-locations';
import {isReviewId} from './mobile-qa-review';

export const reviewDepots = [
  {id:'review-bristol', town:'Bristol', address:'Fictional Collection Depot, Bristol, BS1 1AA', postcode:'BS1 1AA', point:{lat:51.4545,lon:-2.5879}},
  {id:'review-oxford', town:'Oxford', address:'Fictional Delivery Depot, Oxford, OX1 1AA', postcode:'OX1 1AA', point:{lat:51.7520,lon:-1.2577}},
];

function depotForAddress(address:string) {
  const postcode = address.match(collectionPostcode)?.[1];
  return postcode && reviewDepots.find(depot => depot.postcode === formatPostcode(postcode));
}

export function reviewLocationHits(query:string) {
  const q = query.trim().toLowerCase().replace(/\s/g,'');
  return reviewDepots.filter(depot => (depot.town + depot.postcode).toLowerCase().replace(/\s/g,'').includes(q))
    .map(depot => ({id:depot.id, name:depot.town, description:depot.postcode, origin:{kind:'postcode',postcode:depot.postcode}}));
}

export function reviewJobDistances(origin:JobOrigin, jobs:Array<{id:string;collection:string}>) {
  const depot = origin.kind === 'postcode' ? depotForAddress(origin.postcode) : undefined;
  const location = origin.kind === 'coordinates' ? origin : depot && {point:depot.point,label:depot.town};
  if (!location) return null;
  const distances = jobs.map(job => {
    const dest = isReviewId(job.id,'job') && depotForAddress(job.collection);
    return {id:job.id, miles:dest ? collectionMiles(location.point,dest.point) : null};
  });
  return {origin:location.label,point:location.point,distances,unlocatedCount:distances.filter(item => item.miles === null).length};
}

export function reviewMapAreas(collection:string, delivery:string) {
  const start = depotForAddress(collection), end = depotForAddress(delivery);
  if (!start || !end) return null;
  return {collection:{...start.point, label:start.town}, delivery:{...end.point, label:end.town}, schematic:true};
}
