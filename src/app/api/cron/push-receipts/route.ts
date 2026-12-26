import {timingSafeEqual} from 'node:crypto'
import {checkPushReceipts} from '@/lib/chat-push'

export const dynamic='force-dynamic'

export async function GET(request:Request){
 const key=process.env.CRON_SECRET
 const received=Buffer.from(request.headers.get('authorization')||'')
 const expected=Buffer.from('Bearer '+key)
 if(!key||received.length!==expected.length||!timingSafeEqual(received,expected))return new Response(null,{status:401})
 try{await checkPushReceipts();return new Response(null,{status:204})}
 catch{console.warn('Mobile push receipt check failed');return new Response(null,{status:503})}
}
