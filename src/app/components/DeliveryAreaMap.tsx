import {useState} from 'react';
import type {DeliveryMapArea, DeliveryMapAreas} from '@/lib/delivery-map-areas';


const tileSize = 256;

function mercator({lat, lon}: DeliveryMapArea) {
  const radians = lat * Math.PI / 180;
  return {x: (lon + 180) / 360, y: (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2};
}

export default function DeliveryAreaMap({areas, width, height=200}: {areas: DeliveryMapAreas; width: number; height?:number}) {
  const [tileFailed, setTileFailed] = useState(false);
  if (tileFailed) return <p className="ddMapNotice" role="status">The road map couldn’t load. Open in Maps for directions.</p>;
  const a = mercator(areas.collection), b = mercator(areas.delivery);
  const scale = Math.min(Math.max(12,width - 38) / Math.abs(b.x - a.x), Math.max(12,height - 56) / Math.abs(b.y - a.y));
  const zoom = Math.max(0, Math.min(15, Math.floor(Math.log2(scale / tileSize))));
  const world = tileSize * 2 ** zoom;
  const left = (a.x + b.x) * world / 2 - width / 2;
  const top = (a.y + b.y) * world / 2 - height / 2;
  if (areas.schematic) {
    const stops = [
      {x:a.x * world - left, y:a.y * world - top, label:`A · ${areas.collection.label}`, colour:'#102e52'},
      {x:b.x * world - left, y:b.y * world - top, label:`B · ${areas.delivery.label}`, colour:'#b4450b'},
    ];
    const together = Math.hypot(stops[1].x-stops[0].x, stops[1].y-stops[0].y) < 25;
    const labels = together ? [{...stops[0],label:`A/B · ${areas.collection.label}`}] : stops;
    return <svg width={width} height={height} role="img" aria-label={`Test route from ${areas.collection.label} to ${areas.delivery.label}`}>
      <line x1={stops[0].x} y1={stops[0].y} x2={stops[1].x} y2={stops[1].y} stroke="#8699a8" strokeWidth="2" strokeDasharray="6 5"/>
      {labels.map(stop=><g key={stop.label}>
        <circle cx={stop.x} cy={stop.y} r="7" fill={stop.colour} stroke="#fff" strokeWidth="2"/>
        <text x={stop.x} y={stop.y+21} textAnchor={stop.x>width/2?'end':'start'} fontSize="12" fontWeight="600" fill={stop.colour}>{stop.label}</text>
      </g>)}
    </svg>;
  }
  const tiles = [];
  for (let x = Math.floor(left / tileSize); x < Math.ceil((left + width) / tileSize); x++) {
    for (let y = Math.floor(top / tileSize); y < Math.ceil((top + height) / tileSize); y++) {
      tiles.push(<img key={`${zoom}/${x}/${y}`} alt="" width="256" height="256" draggable={false}
        style={{left: x * tileSize - left, top: y * tileSize - top}}
        src={`https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`} referrerPolicy="strict-origin-when-cross-origin" onError={() => setTileFailed(true)}/>);
    }
  }
  const together = Math.hypot(a.x - b.x, a.y - b.y) * world < 25;
  const marker = (p: typeof a, label: string) => <span key={label} aria-hidden="true" className={`ddAreaPin${label === 'B' ? ' isDelivery' : ''}`} style={{left: p.x * world - left, top: p.y * world - top}}>{label}</span>;
  return <div className="ddAreaMap" role="group" aria-label={`Road map showing collection near ${areas.collection.label} and delivery near ${areas.delivery.label}`}>
    {tiles}{together ? marker({x:(a.x+b.x)/2,y:(a.y+b.y)/2}, 'A/B') : [marker(a, 'A'), marker(b, 'B')]}
    <span className="ddAreaCredit"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> · <a href="https://postcodes.io/docs/licences/" target="_blank" rel="noreferrer">Location data</a></span>
  </div>;
}
