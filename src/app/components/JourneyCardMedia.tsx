'use client';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {reviewMapAreas,reviewDepots} from '@/lib/mobile-qa-review-locations';
import DeliveryAreaMap from './DeliveryAreaMap';
import '../journey-card-media.css';

export default function JourneyCardMedia({collection='',delivery='',children}:{id?:string;booking?:boolean;collection?:string;delivery?:string;children:ReactNode}){
  const host=useRef<HTMLSpanElement>(null);
  const [size,setSize]=useState({width:0,height:0});
  useEffect(()=>{
    const node=host.current;if(!node)return;
    const observer=new ResizeObserver(()=>setSize({width:node.clientWidth,height:node.clientHeight}));
    observer.observe(node);return ()=>observer.disconnect();
  },[]);
  // Use the same two fictional depots for the older named-only demo routes.
  const areas=reviewMapAreas(['QA Fictional Collection Depot','QA Fictional Open Collection'].includes(collection)?reviewDepots[0].address:collection,
    ['QA Fictional Delivery Depot','QA Fictional Open Delivery'].includes(delivery)?reviewDepots[1].address:delivery);
  return <span className="journeyCardMedia"><span className="journeyPhoto">{children}</span><span className="journeyMap" ref={host}>
    {areas&&size.width&&size.height?<><DeliveryAreaMap areas={areas} width={size.width} height={size.height}/><small className="journeyApprox">Demo journey</small></>:<span className="journeyMapStatus">Demo route unavailable</span>}
  </span></span>;
}
