'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import type {DeliveryMapAreas} from '@/lib/delivery-map-areas';
import DeliveryAreaMap from './DeliveryAreaMap';
import '../journey-card-media.css';

export default function JourneyCardMedia({id,booking=false,children}:{id?:string;booking?:boolean;children:ReactNode}) {
  const container=useRef<HTMLSpanElement>(null);
  const [size,setSize]=useState({width:0,height:0});
  const [visible,setVisible]=useState(false);
  const [areas,setAreas]=useState<DeliveryMapAreas|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    const node=container.current;
    if(!node)return;
    const resize=new ResizeObserver(()=>setSize({width:node.clientWidth,height:node.clientHeight}));
    resize.observe(node);
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting && entry.boundingClientRect.width>0)){setVisible(true);observer.disconnect();}
    });
    observer.observe(node);
    return ()=>{observer.disconnect();resize.disconnect();};
  },[]);
  useEffect(()=>{
    if(!id||!visible)return;
    const abort=new AbortController();
    setAreas(null);setFailed(false);
    fetch(`/api/${booking?'bookings':'jobs'}/${encodeURIComponent(id)}/map-areas`,{signal:abort.signal})
      .then(async r=>{if(!r.ok)throw new Error();return r.json();})
      .then(data=>{if(!abort.signal.aborted)setAreas(data);})
      .catch(()=>{if(!abort.signal.aborted)setFailed(true);});
    return ()=>abort.abort();
  },[id,booking,visible]);
  return <span className="journeyCardMedia"><span className="journeyPhoto">{children}</span><span className="journeyMap" ref={container}>
    {areas&&size.width>0&&size.height>0?<DeliveryAreaMap areas={areas} width={size.width} height={size.height} compact/>:<span className="journeyMapStatus">{failed?'Journey map unavailable':'Loading map…'}</span>}
  </span></span>;
}
