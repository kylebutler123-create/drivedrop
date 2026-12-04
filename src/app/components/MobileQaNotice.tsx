import {mobileQaEnabled, MOBILE_QA_NOTICE} from '@/lib/mobile-qa-policy';

export default function MobileQaNotice() {
  if (!mobileQaEnabled()) return null;
  return <aside role="note" aria-label="MoveAMotor test environment" style={{position:'fixed',bottom:'calc(74px + env(safe-area-inset-bottom))',left:0,right:0,zIndex:2147483647,pointerEvents:'none',background:'#fff1bd',color:'#342400',borderTop:'2px solid #ac7500',padding:'8px 12px',fontSize:12,lineHeight:1.4,textAlign:'center'}}>
    <strong>MoveAMotor iPhone test</strong> — {MOBILE_QA_NOTICE}
  </aside>;
}
