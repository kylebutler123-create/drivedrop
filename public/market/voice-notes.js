// Shared audio formats and controls. Each composer owns its recording and upload.
(() => {
 'use strict'
 const svg=body=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>'
 const trash=svg('<path d="M4 6h16M9 6V3h6v3M6 6l1 14h10l1-14M10 10v6m4-6v6"/>')
 const arrow=svg('<path d="m15 6-6 6 6 6"/>')
 const play=svg('<path fill="currentColor" stroke="none" d="M6 4.7a1.4 1.4 0 0 1 2.1-1.2L21 11a1.16 1.16 0 0 1 0 2L8.1 20.5A1.4 1.4 0 0 1 6 19.3Z"/>')
 const pause=svg('<path d="M8 5v14m8-14v14" stroke-width="4"/>')
 const stop=svg('<rect x="5" y="5" width="14" height="14" rx="2.25" fill="currentColor" stroke="none"/>')
 const spin='<i class="cvSpin" aria-hidden="true"></i>'
 const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
 const stopTracks=stream=>stream?.getTracks().forEach(track=>track.stop())
 const limit=45000,holdMs=400

 // A phone can delay delivery of pointerup while opening the microphone.
 // Only a real hold with enough captured audio may attach or send on release.
 function isRecordingHold(pressed,released,started,minimumAudioMs=holdMs){
  return released-pressed>=holdMs&&Number.isFinite(started)&&performance.now()-started>=minimumAudioMs
 }

 function recorderFor(stream){
  const formats=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus']
  for(const mimeType of formats){
   try{
    if(MediaRecorder.isTypeSupported(mimeType))return new MediaRecorder(stream,{mimeType,audioBitsPerSecond:64000})
   }catch{}
  }
  return new MediaRecorder(stream)
 }

 // Some WebViews append codecs, use a video MIME for audio-only MP4, or omit the type.
 // Identify the actual container and send one canonical type accepted by the API.
 async function asAudio(chunks){
  const file=new Blob(chunks)
  if(!file.size)throw Error('No audio was captured. Try recording again.')
  if(file.size>1300000)throw Error('That note is too large. Try a shorter one.')
  const h=new Uint8Array(await file.slice(0,12).arrayBuffer())
  const magic=String.fromCharCode(...h)
  const type=magic.slice(4,8)==='ftyp'?'mp4':magic.startsWith('\x1a\x45\xdf\xa3')?'webm':magic.startsWith('OggS')?'ogg':''
  if(!type)throw Error('The recording could not be read. Please record it again.')
  return new Promise((resolve,reject)=>{
   const reader=new FileReader()
   reader.onload=()=>resolve(reader.result)
   reader.onerror=reader.onabort=()=>reject(Error('Could not prepare that note. Try again.'))
   reader.readAsDataURL(file.slice(0,file.size,'audio/'+type))
  })
 }

 // A WebView may aim the synthetic click at the button that replaced the mic.
 // A new touch must begin on that button. Leave keyboard activation available.
 function guardControls(container){
  let down
  container.addEventListener('pointerdown',e=>{
   if(e.isPrimary)down=e.target.closest('button')
  },true)
  container.addEventListener('click',e=>{
   const target=e.target.closest('button')
   if(target&&down&&target!==down&&(e.pointerType||e.detail>0)){
    e.preventDefault()
    e.stopImmediatePropagation()
   }
   down=null
  },true)
 }
 window.voiceNoteTools=Object.freeze({recorderFor,asAudio,guardControls,isRecordingHold,holdMs,limit})

 // An optional level meter must never be a prerequisite for recording.
 function meter(session,bars){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)return
  try{
   const ctx=session.ctx=new Audio()
   const analyser=ctx.createAnalyser()
   analyser.fftSize=512
   ctx.createMediaStreamSource(session.stream).connect(analyser)
   ctx.resume().catch(()=>{})
   const samples=new Uint8Array(analyser.fftSize)
   let last=0
   function frame(now){
    if(now-last>64&&ctx.state==='running'){
     last=now
     analyser.getByteTimeDomainData(samples)
     const rms=Math.sqrt(samples.reduce((sum,value)=>sum+(value-128)**2,0)/samples.length)
     bars.parentNode.classList.add('cvMeasured')
     const bar=bars.firstElementChild
     bar.style.height=Math.min(29,3+Math.round(rms*2.4))+'px'
     bars.append(bar)
    }
    session.raf=requestAnimationFrame(frame)
   }
   session.raf=requestAnimationFrame(frame)
  }catch{}
 }

 function stopMeter(s){
  clearInterval(s.timer)
  if(s.raf)cancelAnimationFrame(s.raf)
  if(s.ctx){s.ctx.close().catch(()=>{});s.ctx=null}
 }

 function mountComposer(form,{send,ready,toast,stopAudio}){
  const mic=form?.querySelector('[data-a="voice"]')
  if(!mic)return
  guardControls(form)
  const input=form.querySelector('#compose'),submit=form.querySelector('.primary')
  let current=null,lastPress=-Infinity
  const micIcon=mic.innerHTML
  mic.removeAttribute('data-a')
  mic.className='cvMic'
  mic.setAttribute('draggable','false')
  form.classList.add('cvForm')
  form.insertAdjacentHTML('beforeend',
   '<div class="cvStrip"><div class="cvPreview"></div><button type="button" class="cvDelete" aria-label="Discard voice note">'+trash+'</button>'+
   '<span class="cvStatus" role="status"></span><time>0:00</time>'+
   '<span class="cvMeter" aria-hidden="true"><span>'+'<i></i>'.repeat(34)+'</span></span>'+
   '<span class="cvSlide">'+arrow+'Slide left to cancel</span>'+
   '<button type="button" class="cvRetry">Retry</button></div>'+
   '<button type="button" class="cvStop" aria-label="Stop recording" title="Stop recording">'+stop+'</button>'+
   '<button type="button" class="cvSendNote" aria-label="Send voice note" title="Send voice note">'+submit.querySelector('svg').outerHTML+'</button>')
  form.append(mic)
  const strip=form.querySelector('.cvStrip'),time=strip.querySelector('time')
  const bars=strip.querySelector('.cvMeter span'),status=strip.querySelector('.cvStatus')
  const preview=strip.querySelector('.cvPreview'),stopButton=form.querySelector('.cvStop')
  const sendButton=form.querySelector('.cvSendNote')
  const retry=strip.querySelector('.cvRetry'),discard=strip.querySelector('.cvDelete')

  function paint(state,message=''){
   if(!state)strip.style.removeProperty('--cv-drag')
   form.dataset.note=state
   form.dataset.toggle=String(!!current?.toggle)
   status.textContent=message
   const toggle=current?.toggle
   const label=!state?'Tap to record a voice note or hold and release to send. Slide left to cancel.':
     state==='recording'?'Release to send':message
   mic.title=label
   mic.setAttribute('aria-label',label)
   mic.innerHTML=state==='sending'||state==='finishing'||state==='starting'?spin:state==='cancelled'?trash:micIcon
   strip.querySelector('.cvSlide').innerHTML=toggle?'Tap to stop':arrow+'Slide left to cancel'
   if(toggle&&state==='recording')stopButton.focus({preventScroll:true})
  }
  function sync(){
   form.classList.toggle('cvText',!!input.value.trim())
  }
  function reset(message){
   const s=current
   current=null
   if(s){
    clearTimeout(s.timeout)
    stopMeter(s)
    if(s.rec){
     s.rec.onstop=s.rec.onerror=s.rec.ondataavailable=null
     if(s.rec.state!=='inactive')try{s.rec.stop()}catch{}
    }
    stopTracks(s.stream)
    clearPreview(s)
    s.audio=null
   }
   paint('')
   sync()
   if(message)toast(message)
  }
  function interrupt(){
   if(current?.phase==='review'){preview.querySelector('audio')?.pause();return}
   if(current&&!['sending','failed'].includes(current.phase))reset('Voice note discarded.')
  }
  function clearPreview(s){
   s.disposePlayer?.()
   s.disposePlayer=null
   preview.replaceChildren()
  }
  function review(s){
   s.phase='review'
   const audio=document.createElement('audio')
   audio.src=s.audio
   preview.append(audio)
   s.disposePlayer=mountPlayer(audio,true,{toast,stopAudio},s.duration)
   paint('review','Voice note ready to review')
   preview.querySelector('button').focus({preventScroll:true})
  }
  async function upload(s){
   if(current!==s||!s.audio||s.phase==='sending')return
   clearTimeout(s.timeout)
   clearPreview(s)
   s.phase='sending'
   paint('sending','Sending voice note…')
   const controller=new AbortController()
   const deadline=setTimeout(()=>controller.abort(),25000)
   try{
    await send(form,s.audio,s.key,controller.signal)
    if(current===s)reset()
   }catch(e){
    if(current!==s)return
    s.phase='failed'
    paint('failed','Couldn’t send')
    if(e.name!=='AbortError'&&e.message&&!/fetch|load failed|network/i.test(e.message))toast(e.message)
   }finally{clearTimeout(deadline)}
  }
  async function finalise(s){
   if(current!==s)return
   stopTracks(s.stream)
   if(s.phase!=='finishing')return reset('Recording stopped unexpectedly. Please try again.')
   try{
    s.audio=await asAudio(s.chunks)
    if(current!==s)return
    clearTimeout(s.timeout)
    s.chunks=[]
    // Hands-free notes always require an explicit send, even at the time limit.
    if(s.toggle)review(s)
    else if(s.released)upload(s)
    else{
     s.phase='limit'
     paint('limit','45s limit · Release to send')
     s.timeout=setTimeout(()=>{if(current===s)reset('Voice note discarded.')},30000)
    }
   }catch(e){if(current===s)reset(e.message)}
  }
  function finish(s){
   if(current!==s||s.phase!=='recording')return
   stopMeter(s)
   s.duration=Math.min(limit,performance.now()-s.started)/1000
   s.phase='finishing'
   paint('finishing','Preparing voice note…')
   s.timeout=setTimeout(()=>{if(current===s)reset('Recording timed out. Please try again.')},8000)
   try{s.rec.stop()}catch{reset('Recording interrupted. Please try again.')}
  }
  async function begin(event){
   if(current||input.value.trim()||!ready()||document.hidden)return
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return toast('Voice recording is unavailable on this device.')
   stopAudio()
   const s=current={pointer:event?.pointerId,x:event?.clientX,pressed:event?.timeStamp,toggle:!event,phase:'starting',chunks:[],released:!event}
   if(event)try{mic.setPointerCapture(s.pointer)}catch{return reset('Please tap the microphone again.')}
   paint('starting','Starting microphone…')
   time.textContent='0:00'
   bars.parentNode.classList.remove('cvMeasured')
   for(const bar of bars.children)bar.style.height=''
   s.timeout=setTimeout(()=>{if(current===s)reset('Microphone access timed out. Try again.')},15000)
   try{
    s.key=crypto.randomUUID()
    const stream=await navigator.mediaDevices.getUserMedia({audio:true})
    if(current!==s)return stopTracks(stream)
    clearTimeout(s.timeout)
    s.stream=stream
    if(document.hidden||!form.isConnected)return reset()
    const rec=s.rec=recorderFor(stream)
    rec.ondataavailable=e=>{if(e.data.size&&current===s)s.chunks.push(e.data)}
    rec.onerror=()=>{if(current===s)reset('Recording failed. Please try again.')}
    rec.onstop=()=>finalise(s)
    for(const track of stream.getAudioTracks())track.onended=()=>{
     if(current===s&&s.phase==='recording')reset('Microphone disconnected. Please try again.')
    }
    rec.start()
    s.started=performance.now()
    s.phase='recording'
    paint('recording','Recording')
    meter(s,bars)
    s.timer=setInterval(()=>{
     const elapsed=performance.now()-s.started
     time.textContent=clock(Math.min(elapsed,limit)/1000)
     if(elapsed>=limit)finish(s)
    },100)
   }catch(e){
    if(current===s)reset(e.name==='NotAllowedError'?'Allow microphone access to record a voice note.':'Couldn’t start the microphone. Please try again.')
   }
  }
  function release(s,event){
   if(!s||s!==current||s.released)return
   s.released=true
   if(!isRecordingHold(s.pressed,event.timeStamp,s.started)){
    // A tap stays hands-free even during permission or delayed recorder startup.
    s.toggle=true
    strip.style.removeProperty('--cv-drag')
    if(s.phase==='limit')return review(s)
    if(s.phase!=='finishing')paint(s.phase,s.phase==='starting'?'Starting microphone…':'Recording')
    return
   }
   if(s.phase==='limit')return upload(s)
   if(s.phase==='recording')finish(s)
  }
  function drag(e){
   const s=current
   if(!s||s.released||s.pointer!==e.pointerId)return
   const distance=Math.max(0,s.x-e.clientX)
   const threshold=Math.min(74,form.clientWidth*.21)
   strip.style.setProperty('--cv-drag',String(Math.min(distance/threshold,1)))
   if(distance>=threshold){
    reset()
    paint('cancelled','Voice note discarded')
    clearTimeout(cancelHint)
    cancelHint=setTimeout(()=>{if(!current)paint('')},750)
   }
  }
  let cancelHint
  function lost(e){
   if(current&&!current.released&&current.pointer===e.pointerId)interrupt()
  }
  function hidden(){
   if(!document.hidden)return
   if(current?.toggle&&current.phase==='recording')finish(current)
   else if(!current?.toggle||current.phase!=='finishing')interrupt()
  }
  function escape(e){if(e.key==='Escape'&&current?.phase!=='sending'&&current)reset('Voice note discarded.')}
  mic.addEventListener('contextmenu',e=>e.preventDefault())
  mic.addEventListener('pointerdown',e=>{
   lastPress=performance.now()
   if(e.button!==0||!e.isPrimary||current||form.dataset.note)return
   e.preventDefault()
   begin(e)
  })
  mic.addEventListener('pointermove',drag)
  mic.addEventListener('pointerup',e=>{
   lastPress=performance.now()
   drag(e)
   if(current?.pointer===e.pointerId)release(current,e)
  })
  mic.addEventListener('pointercancel',lost)
  mic.addEventListener('lostpointercapture',lost)
  mic.addEventListener('click',e=>{
   e.preventDefault()
   // Pointer gestures are handled above. A keyboard or accessibility click starts hands-free.
   if(e.detail===0&&!current&&!form.dataset.note&&performance.now()-lastPress>300)begin()
  })
  stopButton.onclick=()=>{if(current?.toggle&&current.phase==='recording')finish(current)}
  sendButton.onclick=()=>{if(current?.phase==='review')upload(current)}
  retry.onclick=()=>{if(current?.phase==='failed')upload(current)}
  discard.onclick=()=>{if(current&&current.phase!=='sending'){reset('Voice note discarded.');mic.focus({preventScroll:true})}}
  form.addEventListener('submit',e=>{if(current){e.preventDefault();e.stopImmediatePropagation()}})
  input.addEventListener('input',sync)
  document.addEventListener('visibilitychange',hidden)
  document.addEventListener('keydown',escape)
  paint('')
  sync()
  return {
   active:()=>!!current,interrupt,
   dispose(){
    clearTimeout(cancelHint)
    reset()
    document.removeEventListener('visibilitychange',hidden)
    document.removeEventListener('keydown',escape)
   }
  }
 }

 // Stylised seek bars. During recording the composer still uses the live microphone meter.
 const seekShapes=[
  [4,8,12,7,20,27,13,8,12,19,10,4,8,21,32,25,29,15,7,4,12,16,20,13,9,6,6,10,15,25,35,21,13,17,10,4],
  [6,12,21,26,15,29,20,13,7,6,8,15,20,26,13,10,7,9,6,7,12,25,16,9,10,18,27,31,21,18,9,7,12,18,12,7],
  [6,9,16,13,18,12,7,6,8,17,26,13,19,29,22,12,7,8,17,11,12,7,4,6,13,28,34,19,25,12,6,12,20,13,10,6]
 ]
 function mountPlayer(audio,preload,{stopAudio,toast},recordedSeconds=0){
  const heights=audio.closest('.cvRow')?seekShapes[(audio.getAttribute('src')||'').slice(-8).split('').reduce((sum,c)=>sum+c.charCodeAt(0),0)%seekShapes.length]:
   [4,9,15,8,16,24,15,7,10,18,12,8,14,26,20,11,6,10,16,8,13,20,27,16,12,6,8,15,22,14,8,11,18,12,7,4]
  const player=document.createElement('div')
  player.className='cvPlayer'
  player.innerHTML='<button type="button" aria-label="Play voice note">'+play+'</button>'+
    '<span class="cvTrack"><span aria-hidden="true">'+heights.map(h=>'<i style="height:'+h+'px"></i>').join('')+'</span>'+
    '<input type="range" min="0" max="1000" value="0" aria-label="Voice note position" disabled></span><time>0:00</time>'
  audio.closest('.chatbubble')?.classList.add('cvBubble')
  audio.before(player)
  audio.hidden=true
  audio.controls=false
  audio.removeAttribute('style')
  const button=player.querySelector('button'),bars=player.querySelectorAll('i')
  const seek=player.querySelector('input'),time=player.querySelector('time')
  let pending
  function update(){
   const total=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:recordedSeconds
   const position=audio.currentTime||0
   const fraction=total?position/total:0
   time.textContent=total?clock(Math.ceil(Math.max(0,total-position))):position?clock(position):'–:––'
   seek.disabled=!Number.isFinite(audio.duration)||!audio.duration
   seek.value=String(Math.round(fraction*1000))
   seek.setAttribute('aria-valuetext',clock(position)+' of '+clock(total))
   bars.forEach((bar,i)=>bar.classList.toggle('played',i<bars.length*fraction))
  }
  function state(icon,label){
   clearTimeout(pending)
   button.innerHTML=icon
   button.setAttribute('aria-label',label+' voice note')
  }
  function failed(){
   if(!player.isConnected)return
   audio.pause()
   state(play,'Retry')
   toast('Couldn’t play this note. Tap play to try again.')
  }
  function waiting(){
   if(audio.paused)return
   state(spin,'Pause')
   pending=setTimeout(failed,12000)
  }
  button.onclick=()=>{
   if(!audio.paused){audio.pause();return}
   stopAudio()
   if(audio.error)audio.load()
   audio.play().catch(e=>{if(e.name!=='AbortError')failed()})
   waiting()
  }
  seek.oninput=()=>{if(Number.isFinite(audio.duration)){audio.currentTime=audio.duration*Number(seek.value)/1000;update()}}
  audio.ontimeupdate=audio.ondurationchange=audio.onloadedmetadata=update
  audio.onplaying=()=>state(pause,'Pause')
  audio.onwaiting=waiting
  audio.onpause=()=>state(play,'Play')
  audio.onended=()=>{audio.currentTime=0;update();state(play,'Play')}
  if(preload)audio.preload='metadata'
  update()
  return ()=>{clearTimeout(pending);audio.pause();audio.removeAttribute('src');audio.load()}
 }

 function mountLog(log,options){
  for(const photo of log.querySelectorAll('.cvAvatar img')){
   if(photo.complete&&!photo.naturalWidth)photo.remove()
   else photo.addEventListener('error',()=>photo.remove(),{once:true})
  }
  const clips=[...log.querySelectorAll('.chatbubble audio')]
  // Chats open at the bottom, while My quotes lists the newest cards first.
  const nearby=window.IntersectionObserver&&new IntersectionObserver(entries=>{
   for(const entry of entries)if(entry.isIntersecting){
    const audio=entry.target.querySelector('audio')
    if(audio?.isConnected)audio.preload='metadata'
    nearby.unobserve(entry.target)
   }
  },{root:log,rootMargin:'200px 0px'})
  const players=clips.map((audio,i)=>{
   const preload=!nearby||(log.id==='log'?i>=clips.length-4:i<2)
   if(!preload)nearby.observe(audio.closest('.cvRow'))
   return mountPlayer(audio,preload,options)
  })
  return {
   playing:()=>clips.some(clip=>!clip.paused),
   dispose(){nearby?.disconnect();players.forEach(dispose=>dispose())}
  }
 }
 window.mountChatVoice=(log,form,options)=>{
  let view=mountLog(log,options)
  const composer=mountComposer(form,options)
  return {
   active:()=>composer?.active()||view.playing(),
   interrupt:()=>composer?.interrupt(),
   replaceLog(next){view.dispose();view=mountLog(next,options)},
   dispose(){view.dispose();composer?.dispose()}
  }
 }
})()
