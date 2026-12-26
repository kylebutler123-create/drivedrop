import {fullPostcode,pointSchema,resolveJobOrigin,searchJobLocations,postcodePoint,type JobPoint} from './job-locations'
import {districtTown} from './public-transport-jobs'

// Keep address text out of third-party tile requests. Only look up a UK
// postcode, district or place name, and cache public geography, never users.
const district=/^[A-Z]{1,2}\d[A-Z\d]?$/i
type MarketPoint=JobPoint & {town?:string}
async function lookup(path:string,outcode?:string):Promise<MarketPoint|null>{
 const response=await fetch('https://api.postcodes.io/'+path,{
  headers:{accept:'application/json'},next:{revalidate:604800},signal:AbortSignal.timeout(4500)
 })
 if(!response.ok)return null
 const row=(await response.json()).result
 const point=pointSchema.safeParse({lat:row?.latitude,lon:row?.longitude})
 if(!point.success)return null
 return outcode?{...point.data,town:districtTown(outcode,row)}:point.data
}
// District-level fallback for Northern Ireland, using the nearest post
// town when the full postcode has no coordinates. Never guess an address.
const niTowns:Array<[number[],number,number]>=[
 [[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,17],54.597,-5.93],[[16],54.59,-5.8],[[18],54.64,-5.83],
 [[19,20],54.66,-5.67],[[21],54.64,-5.54],[[22,23],54.59,-5.69],[[24],54.4,-5.9],[[25],54.41,-6.15],
 [[26],54.46,-6.08],[[27,28],54.51,-6.05],[[29],54.64,-6.22],[[30],54.33,-5.72],[[31],54.26,-5.94],
 [[32],54.35,-6.27],[[33],54.21,-5.89],[[34,35],54.18,-6.34],[[36,37],54.67,-5.96],[[38],54.72,-5.81],
 [[39],54.76,-6.01],[[40],54.85,-5.81],[[41],54.72,-6.22],[[42,43,44],54.86,-6.28],[[45],54.76,-6.61],
 [[46],54.84,-6.67],[[47,48],55,-7.32],[[49],55.05,-6.95],[[51,52],55.13,-6.67],[[53],55.07,-6.51],
 [[54],55.20,-6.25],[[55],55.18,-6.72],[[56],55.2,-6.65],[[57],55.2,-6.52],[[60,61],54.35,-6.65],
 [[62,63],54.42,-6.44],[[64,65,66,67],54.46,-6.34],[[68,69,70,71],54.50,-6.77],[[74,92,93,94],54.34,-7.64],
 [[75,76,77],54.38,-7.32],[[78,79],54.6,-7.3],[[80],54.64,-6.74],[[81],54.71,-7.59],[[82],54.83,-7.46]
]
export async function marketPoint(term:string):Promise<MarketPoint|null>{
 const code=term.toUpperCase().replace(/\s/g,'')
 if(fullPostcode.test(code)||district.test(code)){
  const full=fullPostcode.test(code)
  const out=full?code.slice(0,-3):code
  if(code.startsWith('BT')){
   // Use the configured UK address service for Northern Ireland.
   if(full){
    const result=await postcodePoint(code).catch(()=>null)
    if(result)return result
   }
   const area=niTowns.find(([codes])=>codes.includes(Number(out.slice(2))))
   return area?{lat:area[1],lon:area[2],town:districtTown(out)}:null
  }
  if(full){
   const exact=await lookup('postcodes/'+code).catch(()=>null)
   if(exact)return exact
  }
  return lookup('outcodes/'+out,out)
 }
 if(!/^[\p{L}][\p{L} .’'-]{1,69}$/u.test(term))return null
 const places=await searchJobLocations(term)
 const hit=places.find(place=>place.name.toLowerCase()===term.toLowerCase())
 if(!hit)return null
 return {...(await resolveJobOrigin(hit.origin)).point,town:hit.name}
}
