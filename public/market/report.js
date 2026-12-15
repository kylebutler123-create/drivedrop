// Loaded only on entry to the administration report.
;(() => {
  const format=n=>Number(n).toLocaleString('en-GB')
  const slotNames={homepage:'Homepage',dashboard:'Customer dashboard',jobs:'Available jobs',business:'Transporter account',scrap:'Scrap form',history:'History checks',camera:'Dash cams',parts:'Parts and tools'}
  const periods={1:'Today',7:'Last 7 days',30:'Last 30 days'}
  const date=(s,year=false)=>new Date(s+'T12:00Z').toLocaleDateString('en-GB',{timeZone:'Europe/London',day:'numeric',month:'short',...(year?{year:'numeric'}:{})})
  const pct=(v,t)=>t?((v/t)*100).toFixed(1).replace(/\.0$/,'')+'%':'—'
  const graphic=path=>`<svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85" aria-hidden="true"><path d="${path}"/></svg>`
  const symbols=[
    'M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8.5 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M17 4a4 4 0 0 1 0 7m1 4q4 1 4 6',
    'M14 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M16 10h6m-3-3v6',
    'M3 17H2V5h12v12H8M14 9h5l3 4v4h-1m-4 0h-3M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
  ]
  function tiles(d){
    return `<div class="saTiles">${[
      ['Page views',d.views,'All measured views'],['Unique visitors',d.visitors,'Distinct browsers'],
      ['New customers',d.customers,'Verified registrations'],['New transporters',d.transporters,'Verified registrations']
      ].map(([name,n,note],i)=>`<article class="saBox"><i>${graphic(symbols[i])}</i><h3>${name}</h3><strong>${format(n)}</strong><small>${note}</small></article>`).join('')}</div>`
  }
  function chart(d,metric){
    const hourly=d.days===1
    const points=Array.from({length:hourly?24:d.days},(_,i)=>{
      const k=hourly?String(i).padStart(2,'0'):new Date(Date.parse(d.from)+i*86400000).toISOString().slice(0,10)
      const pre=(hourly?d.today+' '+k:k)<d.since.slice(0,hourly?13:10)
      const future=hourly&&Number(k)>Number(d.hour)
      return {label:hourly?k+':00':date(k),missing:pre||future,n:d.series.find(x=>x.period===k)?.[metric]||0}
    })
    const max=Math.max(1,...points.map(x=>x.n))
    const controls=`<div class="saMetric">${['views','visitors'].map((m,i)=>`<button type="button" data-metric="${m}" aria-pressed="${m===metric}">${i?'Visitors':'Views'}</button>`).join('')}</div>`
    const message=!d.views?'<p class="saBlank">No measured page views in this period yet.</p>':''
    return `<section class="saBox saTrend"><div class="saLine"><h2>Traffic over time</h2>${controls}</div>
    <div class="saGraph" role="group" aria-label="${hourly?'Hourly':'Daily'} ${metric}">
    ${points.map((p,i)=>{
       const text=p.label+' · '+(p.missing?'No data':format(p.n)+' '+metric)
       const label=hourly?(i%6===0||i===23):d.days===7||[0,7,14,21,29].includes(i)
       return `<button type="button" class="saBar" aria-label="${text}" data-hint="${text}">
        <span style="height:${p.missing?0:p.n?Math.max(3,p.n/max*92):1.5}%" class="${p.n?'':'saEmpty'}"></span>
        ${label?`<small>${p.label}</small>`:''}</button>`
    }).join('')}${message}</div></section>`
  }
  window.showSiteReport=function(root,esc){
    let days=7,metric='views',data,serial=0
    root.innerHTML=`<div class="saIntro"><div><h1>Website Analytics</h1><p id="saDates">UK time</p></div>
      <div class="saTools"><div class="saPeriod" role="group" aria-label="Reporting period">${[1,7,30].map(d=>`<button type="button" data-range="${d}">${periods[d]}</button>`).join('')}</div>
      <button type="button" class="saReload" aria-label="Refresh analytics" title="Refresh analytics">${graphic('M20 10a8 8 0 1 0-1 7M20 4v6h-6')}</button></div></div>
      <div id="saReport" aria-live="polite"></div>`
    const body=root.querySelector('#saReport'),dates=root.querySelector('#saDates')
    const empty=t=>`<p class="saQuiet">${t}</p>`
    function breakdown(title,rows,kind=''){
      const items=rows.map(r=>`<li><span>${esc(r.label)}</span><strong>${format(r.views)}</strong>
        <small>${pct(r.views,data.views)}</small><div><i style="width:${pct(r.views,data.views)}"></i></div></li>`).join('')
      return `<section class="saBox saList ${kind}"><div class="saLine"><h2>${title}</h2><small>Views</small></div>
        ${items?`<ol>${items}</ol>`:empty('No views recorded yet.')}</section>`
    }
    function sponsors(items){
      const table=`<table><thead><tr><th>Advertiser and placement</th><th>Impressions</th><th>Clicks</th><th>CTR</th></tr></thead>
      <tbody>${items.map(a=>`<tr><td>${esc(a.brand)}<small>${esc(slotNames[a.slot]||a.slot)}</small></td><td>${format(a.seen)}</td><td>${format(a.clicks)}</td><td>${pct(a.clicks,a.seen)}</td></tr>`).join('')}</tbody></table>`
      return `<section class="saBox saAds"><h2>Sponsors and affiliate links</h2>${items.length?table:empty('No advert impressions or clicks yet. Results appear here when a live placement is seen.')}
        <small>One impression per advert per page view when at least half is visible for a second or the link is clicked. Repeat clicks on that view count once. CTR is the percentage of impressions that led to a click.</small></section>`
    }
    function draw(){
      const d=data
      const since=date(d.since.slice(0,10),true)+' at '+d.since.slice(11)
      dates.textContent=(days>1?date(d.from)+' – ':'')+date(d.today,true)+' · UK time'
      const start=d.from<=d.since.slice(0,10)?`<p class="saNote">Page tracking started on ${since}. Earlier dates only include registrations.</p>`:''
      body.innerHTML=tiles(d)+start+chart(d,metric)+`<div class="saColumns">${breakdown('Most visited pages',d.pages,'saPages')}<div>${breakdown('Traffic sources',d.sources,'saSources')}${breakdown('Devices',d.devices,'saDevices')}</div></div>`+
       sponsors(d.adverts)+`<details class="saInfo"><summary>How these figures are counted</summary>
       <p>Website traffic covers visitors who allow analytics. One browser can count again after 30 days, after clearing storage or on another device. The visitor total counts distinct browsers across the whole selected period. Signed-in admins, recognised test accounts and common bots are excluded.</p>
       <p>Sources show views grouped by the most recent identifiable arrival in a tab. A tagged Google ad takes priority over a search referrer. Visits with missing information may show as direct. Sources do not measure advertising spend or conversions.</p>
       <p>Registrations come from active, email-verified accounts by date created, including registrations before page tracking began. Known test addresses are excluded. Page and advert counts start on ${since}.</p></details>`
    }
    async function load(){
      const seq=++serial
      data=null
      root.querySelectorAll('[data-range]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.range)===days)))
      dates.textContent='UK time'
      body.innerHTML='<div class="saBox" role="status">Loading website analytics…</div>'
      try{
        const r=await fetch('/api/market?audience='+days,{cache:'no-store',credentials:'same-origin'})
        if(!r.ok)throw Error(String(r.status))
        const d=await r.json()
        if(seq!==serial||!root.isConnected)return
        data=d; draw()
      }catch(e){
        if(seq!==serial||!root.isConnected)return
        body.innerHTML='<div class="saBox" role="alert">'+(e.message==='403'?'Sign in again as an administrator to see this report.':'Unable to load website analytics. Use the refresh button to try again.')+'</div>'
      }
    }
    root.addEventListener('click',e=>{
      const b=e.target.closest('button')
      if(!b)return
      if(b.dataset.range){days=Number(b.dataset.range);load()}
      if(b.classList.contains('saReload'))load()
      if(b.dataset.metric&&data){
        metric=b.dataset.metric
        root.querySelector('.saTrend').outerHTML=chart(data,metric)
        root.querySelector('[data-metric="'+metric+'"]').focus({preventScroll:true})
      }
    })
    load()
  }
})()
