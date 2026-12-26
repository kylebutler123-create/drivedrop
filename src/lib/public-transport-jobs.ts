import {prisma} from './prisma'
import {collectionDateCutoff} from './job-expiry'
import {acceptedTransportLabels,transportTypeValues} from './transport-types'
import {vehicleTypeCategory} from './vehicle-types'

// Only district / town centres belong in the public feed. Never geocode or
// serialise a full postcode, customer address or a user-supplied map label.
type Area = [town:string,lat:number,lon:number]
const centres:Record<string,Area>={
 BT1:['Belfast',54.6,-5.93],
 MK40:['Bedford',52.14,-0.47],
 SA13:['Port Talbot',51.6,-3.78],
 E6:['Beckton',51.52,0.06],
 CF10:['Cardiff',51.48,-3.18],
 EH1:['Edinburgh',55.95,-3.19],
 G1:['Glasgow',55.86,-4.25],
 LS1:['Leeds',53.8,-1.55],
 L1:['Liverpool',53.41,-2.98],
 NE1:['Newcastle upon Tyne',54.98,-1.61],
 RG21:['Basingstoke',51.27,-1.09],
 RG1:['Reading',51.45,-0.97],
 OX1:['Oxford',51.75,-1.26],
 SN1:['Swindon',51.56,-1.78],
 RG14:['Newbury',51.4,-1.32],
 SW1A:['London',51.5,-0.14],
 SO14:['Southampton',50.91,-1.4],
 B1:['Birmingham',52.48,-1.91],
 SO23:['Winchester',51.06,-1.31],
 SL1:['Slough',51.51,-0.59],
 BS1:['Bristol',51.45,-2.59],
 GU1:['Guildford',51.24,-0.57],
 M1:['Manchester',53.48,-2.24],
 PO1:['Portsmouth',50.8,-1.09],
 BL4:['Bolton',53.55,-2.4],
 TD1:['Galashiels',55.62,-2.81],
 BA21:['Yeovil',50.95,-2.63],
 BT51:['Coleraine',55.06,-6.68],
 CF32:['Bridgend',51.56,-3.58],
 CM1:['Chelmsford',51.74,0.46],
 E8:['Hackney',51.54,-0.06],
 BS27:['Cheddar',51.27,-2.77],
 ML2:['Wishaw',55.78,-3.91],
 NP22:['Tredegar',51.77,-3.26]
}
const places=new Map(Object.values(centres).map(area=>[area[0].toLowerCase(),area]))
const district=/\b([a-z]{1,2}\d[\da-z]?)(?:\s*\d[a-z]{2})?\b/i
const townName=/^[\p{L}][\p{L} ’'.-]{1,49}$/u
const street=/\b(?:road|street|crescent|avenue|close|drive|lane|terrace|house|flat|court|building|way|grove|place|park|gardens|rd|ln|ave)\b/i

function centre(label:unknown,lat:unknown,lon:unknown):Area|null{
 if(typeof label!=='string'||!townName.test(label)||typeof lat!=='number'||typeof lon!=='number'||
     !(lat>=49&&lat<=61&&lon>=-9&&lon<=2))return null
 return [label,Math.round(lat*100)/100,Math.round(lon*100)/100]
}

// Share the same district names with authenticated listing thumbnails.
export function districtTown(code:string,data?:{parish?:string[];admin_district?:string[]}){
 if(Object.hasOwn(centres,code))return centres[code][0]
 const parish=data?.parish?.length===1?data.parish[0]?.split(',')[0]:null
 const town=parish&&townName.test(parish)&&!street.test(parish)?parish:data?.admin_district?.[0]
 return typeof town==='string'&&townName.test(town)?town:undefined
}

// Cache public geography only. Lookups use a postal district or a town
// verified against OS Open Names. There is no public geocoding parameter.
async function resolveArea(code:string,name:string):Promise<Area|null>{
 const query=code?'outcodes/'+code:'places?q='+encodeURIComponent(name)+'&limit=8'
 const res=await fetch('https://api.postcodes.io/'+query,{
  next:{revalidate:604800},signal:AbortSignal.timeout(3000)
 })
 if(!res.ok)return null
 const data=(await res.json()).result
 if(code){
  return centre(districtTown(code,data),data?.latitude,data?.longitude)
 }
 if(!Array.isArray(data))return null
 const match=data.find(p=>typeof p?.name_1==='string'&&p.name_1.toLowerCase()===name)
 return centre(match?.name_1,match?.latitude,match?.longitude)
}

function publicArea(raw:string,memo:Map<string,Promise<Area|null>>){
 const value=raw.trim().replace(/,?\s+(?:UK|United Kingdom|Great Britain|England|Scotland|Wales|Northern Ireland)$/i,'')
 const code=value.match(district)?.[1].toUpperCase()||''
 if(code&&Object.hasOwn(centres,code))return centres[code]
 const name=code?'':value.split(',').map(s=>s.trim().toLowerCase())
  .find(s=>townName.test(s)&&!street.test(s)&&s.split(' ').length<=5)||''
 if(!code&&!name)return null
 if(!code&&places.has(name))return places.get(name)!
 const key=code||name
 if(!memo.has(key))memo.set(key,resolveArea(code,name).catch(()=>null))
 return memo.get(key)!
}

// Models can be typed freely. Fall back to the vehicle category if the
// description appears to contain a phone number, registration or contact link.
function vehicle(make:string,model:string,type:string){
 const car=(make+' '+model).trim().replace(/\s+/g,' ')
 if(!/^[\p{L}\p{N} .&'’+()/\-]{1,58}$/u.test(car)||/\b[a-z]{2}\d{2}\s?[a-z]{3}\b|\b(?:www|https?|call|tel|email|whatsapp)\b|\.(com|uk|net)\b/i.test(car)||car.replace(/\D/g,'').length>=8)return type
 return car
}

export async function publicTransportJobs(){
 const today=collectionDateCutoff()
 const rows=await prisma.transportJob.findMany({
  where:{marketHidden:false,withdrawnAt:null,status:{in:['OPEN','QUOTED']},
   customer:{accountStatus:'ACTIVE'},transportType:{in:[...transportTypeValues]},
   OR:[{windowEnd:{gte:today}},{windowEnd:null,collectionDate:{gte:today}}]},
  orderBy:[{collectionDate:'asc'},{createdAt:'desc'},{id:'asc'}],take:20,
  select:{collection:true,delivery:true,vehicleType:true,vehicleMake:true,vehicleModel:true,
   transportType:true,marketDetails:true,collectionDate:true,windowEnd:true}
 })
 const memo=new Map<string,Promise<Area|null>>()
 const jobs=[]
 for(let i=0;i<rows.length&&jobs.length<10;i+=10){
  const batch=await Promise.all(rows.slice(i,i+10).map(async row=>{
   const details=row.marketDetails
   if(details&&typeof details==='object'&&'scrap' in details&&details.scrap)return null
   const [from,to]=await Promise.all([publicArea(row.collection,memo),publicArea(row.delivery,memo)])
   if(!from||!to)return null
   const type=vehicleTypeCategory(row.vehicleType)||'Car'
   const run=details&&typeof details==='object'&&'condition' in details?details.condition:null
   const condition=typeof run==='string'&&['Runs & drives','Non-running','Towable'].includes(run)?run:undefined
   return {from,to,type,car:vehicle(row.vehicleMake,row.vehicleModel,type),condition,
    start:row.collectionDate.toISOString().slice(0,10),end:(row.windowEnd||row.collectionDate).toISOString().slice(0,10),
    methods:acceptedTransportLabels(row.transportType,details)}
  }))
  for(const job of batch)if(job&&jobs.length<10)jobs.push(job)
 }
 return jobs
}
