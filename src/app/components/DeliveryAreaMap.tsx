import {useState} from 'react';
import type {DeliveryMapArea, DeliveryMapAreas} from '@/lib/delivery-map-areas';


const tileSize = 256;

function mercator({lat, lon}: DeliveryMapArea) {
  const radians = lat * Math.PI / 180;
  return {x: (lon + 180) / 360, y: (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2};
}

export default function DeliveryAreaMap({areas, width, height=200, compact=false}: {areas: DeliveryMapAreas; width: number; height?:number; compact?:boolean}) {
  const [tileFailed, setTileFailed] = useState(false);
  if (tileFailed) return <span className="ddMapNotice" role="status">Road map unavailable</span>;
  const a = mercator(areas.collection), b = mercator(areas.delivery);
  const scale = Math.min(Math.max(12,width - 38) / Math.abs(b.x - a.x), Math.max(12,height - (compact?48:72)) / Math.abs(b.y - a.y));
  const zoom = Math.max(0, Math.min(15, Math.floor(Math.log2(scale / tileSize))));
  const world = tileSize * 2 ** zoom;
  const left = (a.x + b.x) * world / 2 - width / 2;
  const top = (a.y + b.y) * world / 2 - height / 2;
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
  return <span className="ddAreaMap" role="group" aria-label={`Road map showing collection near ${areas.collection.label} and delivery near ${areas.delivery.label}`}>
    {tiles}{!together && <svg className="journeyRouteLine" width={width} height={height} aria-hidden="true"><line x1={a.x*world-left} y1={a.y*world-top} x2={b.x*world-left} y2={b.y*world-top} stroke="#17395e" strokeDasharray="4 3" strokeWidth="2.5"/></svg>}{together ? marker({x:(a.x+b.x)/2,y:(a.y+b.y)/2}, 'A/B') : [marker(a, 'A'), marker(b, 'B')]}
    {compact ? <><small className="journeyApprox">Approx. journey</small><small className="journeyCredit">© OpenStreetMap</small></> : <span className="ddAreaCredit"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> · <a href="https://postcodes.io/docs/licences/" target="_blank" rel="noreferrer">Location data</a></span>}
  </span>;
}
