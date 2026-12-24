import {appOrigin, escapeHtml, type SendEmailInput} from './email';
import {acceptedTransportLabels} from './transport-types';

export type DigestJob = {
  vehicleMake: string;
  vehicleModel: string;
  collection: string;
  delivery: string;
  collectionDate: Date;
  windowEnd?: Date | null;
  transportType: string;
  marketDetails?: unknown;
  vehiclePhotoPath?: string | null;
};

const shortDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short',
});
const issueDate = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'short', year: 'numeric',
});
const preferencesPath = '/account#email-preferences';
function area(value:string){
  // Keep street details and inward postcodes out of both email formats.
  const district=/\b([A-Z]{1,2}\d[A-Z\d]?)(?:\s*\d[A-Z]{2})?\b/i
  const code=value.match(district)?.[1].toUpperCase()
  const town=value.replace(district,'').split(',').map(area=>area.trim()).find(part=>
    /^[\p{L}][\p{L} ’'.-]{1,49}$/u.test(part)&&
    !/\b(?:road|street|crescent|avenue|close|drive|lane|terrace|house|flat|court|building|way|grove|gardens|rd|ln|ave|uk|united kingdom)\b/i.test(part))
  return [town,code].filter(Boolean).join(' ')||'See listing'
}

export function jobInfo(job:DigestJob){
  const details=(job.marketDetails||{}) as {scrap?:boolean;keys?:string;v5?:string};
  const scrap=job.transportType==='SCRAP'||details.scrap===true;
  const info=scrap?[details.keys==='Keys available'||details.keys==='No keys'?details.keys:'',
    details.v5==='yes'?'V5C available':details.v5==='no'?'No V5C':''].filter(Boolean).join(' · '):
    acceptedTransportLabels(job.transportType,job.marketDetails).join(' or ');
  const start=shortDate.format(job.collectionDate),end=job.windowEnd&&shortDate.format(job.windowEnd);
  const name=[job.vehicleMake,job.vehicleModel].filter(Boolean).join(' ').trim()
  const sensitive=/\b[a-z]{2}\d{2}\s?[a-z]{3}\b|\b(?:www|https?|call|tel|email|whatsapp)\b|@|\.(com|uk|net)\b/i.test(name)||name.replace(/\D/g,'').length>=8
  return {scrap,vehicle:!name||sensitive?'Vehicle':name,
    route:scrap?`Collection · ${area(job.collection)}`:`${area(job.collection)} → ${area(job.delivery)}`,
    dates:end&&end!==start?`${start} – ${end}`:start,info};
}

function jobCard(job: DigestJob, photoUrls: ReadonlyMap<string,string>) {
  const item=jobInfo(job),vehicle=escapeHtml(item.vehicle);
  const photo = job.vehiclePhotoPath && photoUrls.get(job.vehiclePhotoPath);
  const thumbnail = photo
    ? `<td class="photo-cell" width="133"><img class="photo" src="${escapeHtml(photo)}" alt="${vehicle}" width="115" height="90" style="display:block;object-fit:cover;border-radius:6px;color:#52627a"></td>`
    : '';
  return `<tr><td class="job" style="padding:12px;border:1px solid #d8e2eb;border-radius:10px;background:#fff">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${thumbnail}<td valign="middle" style="overflow-wrap:anywhere">
      <h3 style="margin:0 0 4px;color:#071c43;font-size:20px;line-height:1.15">${vehicle}</h3>
      <p class="route" style="margin:0 0 8px;font-size:16px;font-weight:bold;line-height:1.25">${escapeHtml(item.route)}</p>
      <p style="margin:0;color:#52627a;font-size:13px;line-height:1.45">Collection <strong style="color:#102b4a">${item.dates}</strong>${item.info?'<br>'+escapeHtml(item.info):''}</p>
    </td></tr></table>
  </td></tr>`;
}

export function digestMessage(
  user: {email: string; name: string},
  jobs: DigestJob[],
  issue: Date,
  photoUrls: ReadonlyMap<string,string>,
): SendEmailInput {
  const origin = appOrigin();
  const assets = `${escapeHtml(origin)}/email/daily-jobs`;
  const greeting = user.name.trim().split(/\s+/)[0];
  const salutation = greeting ? `Hello, ${greeting}.` : 'Hello.';
  const date = issueDate.format(issue).replace(',', '');
  const preferencesUrl = origin + preferencesPath;
  const sections=[false,true].map(scrap=>{
    const items=jobs.filter(job=>jobInfo(job).scrap===scrap);
    const title=scrap?'scrap vehicle':'transport job';
    return {items,title:`${items.length} ${title}${items.length===1?'':'s'}`,
      label:scrap?'View scrap vehicles':'View available jobs',url:origin+(scrap?'/scrap':'/transporter?view=jobs')};
  }).filter(group=>group.items.length);
  const heading=sections.map(group=>group.title).join(' and ');
  const subject=`${heading} available on MoveAMotor`;
  const preheader=jobs.slice(0,2).map(job=>jobInfo(job).route).join(' · ');
  const body=[salutation,...sections.flatMap(({items,title,label,url})=>[title,...items.map(job=>{
    const {vehicle,route,dates,info}=jobInfo(job);
    return [vehicle,route,`Collection ${dates}`,info].filter(Boolean).join('\n');
  }),`${label}: ${url}`]),`You’re receiving this because job summaries are on.\nManage job email preferences: ${preferencesUrl}`].join('\n\n');
  const cards=sections.map(({items,title,label,url})=>`
    <tr><td class="content" style="padding:24px 26px 22px"><h2 style="margin:0 0 15px;font-size:26px;line-height:1.2;letter-spacing:-.65px">${title}</h2>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items.map(job=>jobCard(job,photoUrls)).join('<tr><td height="9"></td></tr>')}<tr><td height="16"></td></tr>
      <tr><td align="center" bgcolor="#ff6509" style="border-radius:7px;mso-padding-alt:15px"><a href="${escapeHtml(url)}" style="display:block;padding:15px 10px;color:#fff;font-size:18px;font-weight:bold;text-decoration:none">${label} &nbsp;→</a></td></tr></table></td></tr>`).join('');
  const html = `<!doctype html><html lang="en-GB" xmlns:v="urn:schemas-microsoft-com:vml"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${subject} | MoveAMotor</title>
    <style>
      @font-face{font-family:Approved;src:url('${origin}/orange-design-preview/assets/drivedrop-sans-regular.woff') format('woff');font-weight:400}
      @font-face{font-family:Approved;src:url('${origin}/orange-design-preview/assets/drivedrop-sans-bold.woff') format('woff');font-weight:700}
      @font-face{font-family:Premium;src:url('${origin}/mobile-public/plus-jakarta-sans-latin-400-normal.woff2') format('woff2');font-weight:400}
      @font-face{font-family:Premium;src:url('${origin}/mobile-public/plus-jakarta-sans-latin-800-normal.woff2') format('woff2');font-weight:700}
      @media only screen and (max-width:520px){
        .outer{padding:0!important}.shell{font-family:Premium,Arial,sans-serif!important}.header{height:60px!important;padding:10px 16px!important}
        .desktop-logo{display:none!important}.mobile-logo{display:block!important;max-height:none!important;width:142px!important;height:auto!important}.date{font-size:10px!important}
        .hero{height:242px!important;background-image:url('${assets}/coast.jpg')!important;vertical-align:top!important}.hero-copy{padding:28px 18px!important}.hero h1{font-size:36px!important}.hero h1 span{color:white!important}
        .content{padding:21px 14px 20px!important}.content h2{font-size:22px!important}.photo-cell{width:87px!important}.photo{width:77px!important;height:74px!important}.job{padding:9px!important}.job h3{font-size:17px!important}.route{font-size:14px!important;margin-bottom:5px!important}.foot{padding:15px 16px!important}
      }
    </style></head><body style="margin:0;background:#eef2f6">
    <div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#eef2f6"><tr><td class="outer" align="center" style="padding:24px 0">
    <!--[if mso]><table role="presentation" width="660" cellpadding="0" cellspacing="0"><tr><td><![endif]-->
    <table role="presentation" class="shell" align="center" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:660px;color:#071c43;font-family:Approved,Arial,sans-serif;text-align:left">
    <tr><td class="header" height="72" style="padding:0 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
      <td><img class="desktop-logo" src="${assets}/logo-desktop.png" width="177" alt="MoveAMotor" style="display:block;border:0">
      <!--[if !mso]><!--><img class="mobile-logo" src="${assets}/logo-phone.png" width="142" alt="MoveAMotor" style="display:none;max-height:0;overflow:hidden"><!--<![endif]--></td>
      <td class="date" align="right" style="color:#52627a;font-size:12px">${date}</td></tr></table></td></tr>
    <tr><td class="hero" height="216" valign="middle" bgcolor="#092848" background="${assets}/westminster.jpg" style="background-image:url('${assets}/westminster.jpg');background-position:center;background-size:cover;background-repeat:no-repeat;color:#fff">
      <!--[if mso]><v:rect fill="true" stroke="false" style="width:660px;height:216px"><v:fill type="frame" src="${assets}/westminster.jpg" color="#092848"/><v:textbox inset="0,0,0,0"><![endif]-->
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td class="hero-copy" style="padding:24px 30px;color:#fff">
        <p style="margin:0 0 8px;font-size:15px;font-weight:bold">${escapeHtml(salutation)}</p>
        <h1 style="margin:0;font-size:44px;letter-spacing:-1.4px;line-height:1;color:#fff">Your job<br><span style="color:#ff883e">summary.</span></h1>
      </td></tr></table><!--[if mso]></v:textbox></v:rect><![endif]--></td></tr>
    ${cards}
    <tr><td class="foot" bgcolor="#f7f9fb" style="border-top:1px solid #d8e2eb;padding:17px 26px;color:#52627a;font-size:12px;line-height:1.55">You’re receiving this because job summaries are on.<br><a href="${escapeHtml(preferencesUrl)}" style="color:#071c43;font-weight:bold">Manage job email preferences</a></td></tr>
    </table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
  return {to:user.email, subject, heading, preheader, body, dailyJobSummaryHtml:html};
}
