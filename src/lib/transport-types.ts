export const transportTypeValues=['ANY','DRIVEN','OPEN','ENCLOSED'] as const;

export type TransportType=(typeof transportTypeValues)[number];

export const transportTypes=[
  {value:'ANY',label:'Any transport'},
  {value:'DRIVEN',label:'Driven'},
  {value:'OPEN',label:'Open transport'},
  {value:'ENCLOSED',label:'Enclosed transport'},
] as const satisfies ReadonlyArray<{value:TransportType;label:string}>;

export function transportTypeCategory(value:unknown):TransportType{
  const type=typeof value==='string'?value.trim().toLowerCase():'';
  switch(type){
    case 'driven':return 'DRIVEN';
    case 'open':
    case 'open transport':return 'OPEN';
    case 'enclosed':
    case 'enclosed transport':return 'ENCLOSED';
    default:return 'ANY';
  }
}

// Legacy jobs have only the scalar code. Never expose arbitrary JSON in a label.
export function acceptedTransportLabels(primary:string,details:unknown):string[]{
  const raw=details&&typeof details==='object'&&'transportTypes' in details?details.transportTypes:null;
  if(Array.isArray(raw)&&raw.length>0&&raw.length<=3&&raw[0]===primary
    &&raw.every(code=>transportTypeValues.includes(code))&&new Set(raw).size===raw.length
    &&(!raw.includes('ANY')||raw.length===1))return raw.map(transportTypeDisplay);
  return [transportTypeDisplay(primary)];
}

export function transportTypeDisplay(value:unknown):string{
  const category=transportTypeCategory(value);
  return transportTypes.find(type=>type.value===category)?.label||'Any transport';
}
