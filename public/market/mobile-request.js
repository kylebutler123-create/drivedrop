// Guest transport and scrap requests. Authentication, calendar, image conversion
// and posting use the same code and rules as the signed-in marketplace.
window.createMobileRequest = function ({
  esc, ic, vehicleTypes, vehicles31, methods31, methodMarks31, why31, fits31,
  windowText, day, today, modal, closeModal, photoData, openWindow,
  show, leave, post, signedIn, registration, checkEmail
}) {
  const storageKey='mam.guestDraft.1'
  const blank=()=>({from:'',to:'',date:'',end:'',type:'',make:'',model:'',reg:'',run:'',
    v5:'',keys:'',notes:'',methods:[],image:''})
  const states=['guest','join','login62','verify']
  const conditions=['Non-runner','Runs & drives','Accident damage','Missing parts']
  let d=blank(), step=1, scrap=false, backup=null, key='', reading=false
  const vehicle=()=>scrap?1:2
  const journey=()=>scrap?3:1
  const name=()=>esc(d.make+' '+d.model)
  const heading=()=>scrap?'Sell for scrap':'Get transport quotes'
  const action=(code,label,cls='',attrs='')=>
    '<button type="button" data-a="gr:'+code+'" class="'+cls+'" '+attrs+'>'+label+'</button>'
  const picture=()=>d.image?'<img class="grPic" alt="Vehicle" src="'+esc(d.image)+'">':''
  const flag=(k,v)=>'aria-pressed="'+(d[k]===v)+'"'
  const validImage=s=>!s||/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(s)&&s.length<=1800000
  const validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))
  const reset=()=>{
    try {sessionStorage.removeItem(storageKey)} catch {}
    key=''; d=blank(); backup=null; reading=false
  }
  function start(s){
    reset()
    key=crypto.randomUUID()
    scrap=s
    step=1
    show('guest')
  }
  // Tab-scoped only. No password or entered code goes into history or storage.
  function save(mode,signup){
    if(!key||signedIn())return
    const auth=mode==='verify'?{email:signup.email,channel:signup.channel,phone:signup.phone,fallback:signup.fallback,challenge:signup.challenge,sent:signup.sent}:null
    try {
      sessionStorage.setItem(storageKey,JSON.stringify({key,scrap,d,auth,until:Date.now()+1800000}))
    } catch {try{sessionStorage.removeItem(storageKey)}catch{}}
  }
  function address(mode,signup){
    // The public /get-quotes guide has no marketplace scripts on a hard reload.
    // Keep the form on its mobile homepage entry until account access is needed.
    const url=mode==='guest'?'/?request='+(scrap?'scrap':'quote'):mode==='login62'?'/login':'/register'
    const current=history.state
    const state={guestRequest:key,step,mode,editing:!!backup}
    const same=current?.guestRequest===key && current.step===step && current.mode===mode
    if(!same||location.pathname+location.search!==url){
      const replace=backup||current?.guestRequest===key&&(current.editing||current.step>step||current.mode!=='guest')
      history[replace?'replaceState':'pushState'](state,'',url)
    }
    save(mode,signup)
  }
  function restore(state){
    if(!state?.guestRequest||!states.includes(state.mode)||![1,2,3,4].includes(state.step))return null
    let data
    try {data=JSON.parse(sessionStorage.getItem(storageKey))}catch{return null}
    if(!data||data.key!==state.guestRequest||data.until<Date.now()||!data.d)return null
    const v=data.d
    if(!Array.isArray(v.methods)||!v.methods.every(a=>methods31.some(m=>m.name===a)))return null
    if(!Object.keys(blank()).filter(k=>k!=='methods').every(k=>typeof v[k]==='string'))return null
    if(!validImage(v.image)||[v.date,v.end].some(s=>s&&!validDate(s)))return null
    key=data.key; d=v; scrap=data.scrap===true; backup=null; step=state.step
    const missing=firstMissing()
    if(missing&&step>missing)step=missing
    let screen=step===4?state.mode:'guest'
    if(screen==='verify'&&!data.auth?.challenge)screen='join'
    return {screen,auth:screen==='verify'?data.auth:{}}
  }
  function issue(k){
    if(k===vehicle()){
      if(!vehicleTypes.includes(d.type))return 'Choose your vehicle type.'
      if(!d.make.trim()||!d.model.trim())return 'Enter the make and model.'
      if(!scrap&&!d.run)return 'Choose the running condition.'
    }else if(k===journey()){
      if(!d.from.trim()||(!scrap&&!d.to.trim()))return scrap?'Enter a collection location.':'Enter both addresses.'
      if(!validDate(d.date)||!validDate(d.end)||d.date<today()||d.date>d.end)return 'Choose a current collection date or range.'
    }else if(scrap){
      if(!conditions.includes(d.run)||!d.keys||!d.v5)return 'Select the vehicle condition and both paperwork options.'
    }else if(!fits31(d))return 'Choose at least one suitable transport type.'
    return ''
  }
  const firstMissing=()=>[1,2,3].find(k=>issue(k))
  function payload(){
    const bad=firstMissing()
    if(bad||step!==4||reading||!key)throw Error(bad?issue(bad):'Please finish reviewing your advert.')
    const {methods,keys,v5,...common}=d
    return {...common,scrap,...(scrap?{keys,v5}:{methods,method:methods[0]})}
  }
  function field(k,label,placeholder,n,optional=false){
    const notes=k==='notes'
    const attrs='name="'+k+'" maxlength="'+n+'" placeholder="'+placeholder+'"'
    const control=notes?'<textarea '+attrs+'>'+esc(d[k])+'</textarea>':
      '<input '+attrs+' autocomplete="off" autocapitalize="'+(k==='reg'?'characters':'words')+'" value="'+esc(d[k])+'">'
    return '<label class="grField"><span>'+label+(optional?' <small>(optional)</small>':'')+'</span><span class="grControl">'+
      (k==='from'||k==='to'?ic('pin'):'')+control+'</span></label>'
  }
  function choices(k,title,pairs){
    return '<fieldset><legend>'+title+'</legend><div class="grPair">'+pairs.map(([val,label],i)=>
      action(k+':'+i,(d[k]===val?ic('ok'):'')+label,'grOption',flag(k,val))).join('')+'</div></fieldset>'
  }
  const options={
    run:['Runs & drives','Non-running'],condition:conditions,
    v5:['yes','no'],keys:['Keys available','No keys']
  }
  const asPairs=values=>values.map(v=>[v,esc(v)])
  function notes(){
    return field('notes',scrap?'Collection notes':'Additional details',
      scrap?'Can it roll and steer? Is there room for a truck?':'Any access restrictions or special instructions?',scrap?500:450,true)
  }
  function places(){
    return field('from',scrap?'Collection location':'Collection address','Town, city or postcode',75)+
      (scrap?'':field('to','Delivery address','Town, city or postcode',75))+
      '<div class="grField"><span>Collection date window</span>'+
      action('calendar',ic('cal')+(d.end?esc(windowText(d)):'Choose dates')+ic('right'),
        'grControl grSelect'+(d.end?'':' grMuted'),'aria-label="Collection date window"')+
      '<small>'+(d.end?'Your '+(scrap?'listing':'request')+' stays live through '+esc(day(d.end))+'.':'Choose a single day or a range of dates.')+'</small></div>'+
      (scrap?notes():'')
  }
  function car(){
    const idx=vehicleTypes.indexOf(d.type)
    return '<div class="grField"><span>Vehicle type</span>'+
      action('types','<span class="grIcon">'+vehicles31[Math.max(idx,0)]+'</span>'+
        (idx<0?'Select vehicle type':esc(d.type))+ic('down'),'grControl grSelect'+(idx<0?' grMuted':''),'aria-label="Vehicle type"')+'</div>'+
      '<div class="grPair">'+field('make','Make',scrap?'e.g. Vauxhall':'e.g. Ford',50)+field('model','Model',scrap?'e.g. Corsa':'e.g. Focus',55)+'</div>'+
      (scrap?'':choices('run','Running condition',asPairs(options.run)))+
      field('reg','Registration','e.g. AB12 CDE',12,true)+
      '<div class="grUpload">'+(picture()||ic('camera'))+'<div><b>Vehicle photo</b><small>'+(d.image?'Photo added':'Optional')+'</small></div>'+
      '<input type="file" id="grFile" hidden accept="image/*">'+action('photo',d.image?'Remove':'Add photo')+'</div>'
  }
  function paperwork(){
    return choices('run','Vehicle condition',asPairs(conditions))+
      choices('v5',ic('doc')+'Do you have the V5C logbook?',[['yes','Yes'],['no','No']])+
      choices('keys',ic('keyTag')+'Are the keys available?',[['Keys available','Yes'],['No keys','No']])
  }
  function transport(){
    const desc=['Compare all suitable options.','A driver takes your vehicle by road.','Carried on a truck or open trailer.','Carried inside a covered transporter.']
    return '<div class="grMethods"><p>Choose one or more suitable options.</p>'+methods31.map(({name,code},i)=>{
      const why=why31(d,'method',name),on=d.methods.includes(name)
      return action('method:'+i,'<span class="grIcon">'+methodMarks31[code]+'</span><span><b>'+esc(name)+'</b><small>'+
       (why?(code==='ENCLOSED'?'Unavailable for this vehicle type.':'Requires a running vehicle.'):desc[i])+'</small></span><i>'+(on?ic('ok'):'')+'</i>',
       'grOption','aria-pressed="'+on+'"'+(why?' disabled':''))
    }).join('')+'</div>'+notes()
  }

  function summary(){
    const location=[scrap?'Collection':'Journey',scrap?d.from:d.from+' → '+d.to,windowText(d),scrap?d.notes:'']
    const car=['Vehicle',d.make+' '+d.model,[d.type,scrap?'':d.run,d.reg].filter(Boolean).join(' · ')]
    const rows=scrap?[car,['Condition',d.run,'V5C logbook: '+(d.v5==='yes'?'Yes':'No')+'  ·  Keys: '+(d.keys==='Keys available'?'Yes':'No')],location]:
       [location,car,['Transport',d.methods.join(' or '),d.notes]]
    const listings=rows.map(([label,value,desc,note],i)=>
      '<div class="grRow"><div><b>'+label+'</b>'+action('edit:'+(i+1),ic('edit')+'Edit','','aria-label="Edit '+label+'"')+'</div>'+
      '<div>'+(label==='Vehicle'?picture():'')+'<div><strong>'+esc(value)+'</strong>'+
      [desc,note].filter(Boolean).map(line=>'<p>'+esc(line)+'</p>').join('')+'</div></div></div>').join('')
    if(signedIn())return listings+'<p class="grSaved">'+ic('ok')+'Signed in as '+esc(signedIn().name)+'</p>'+
      action('post',(scrap?'Get scrap offers':'Request quotes')+ic('arrow'),'grPrimary')
    return listings+'<div class="grInfo">'+ic('lock')+'<div><b>'+(scrap?'Ready to list your vehicle?':'Ready to request quotes?')+
      '</b><p>Create an account and enter your verification code to publish your advert, or sign in.</p></div></div>'+
      action('join','Create free account'+ic('arrow'),'grPrimary')+action('login62','Sign in','grPrimary grNavy')
  }
  function form(){
    const labels=scrap?['Vehicle','Condition','Collection','Review']:['Journey','Vehicle','Transport','Review']
    const titles=scrap?['Vehicle details','Condition & paperwork','Collection details','Review your listing']:['Collection & delivery','Vehicle details','Transport type','Review your request']
    const sub=scrap?['Get offers from buyers who collect your vehicle.','Tell buyers about your vehicle.','Where and when can buyers collect it?']:['Tell us about your journey.','What vehicle do you need to move?','How would you like it moved?']
    const progress=labels.map((label,i)=>action('step:'+(i+1),'<span>'+(i+1<step?ic('ok'):i+1)+'</span>'+label,
      i+1<step?'grPast':'',(i+1===step?'aria-current="step" ':'')+(backup||i+1>=step?'disabled':''))).join('')
    const content=step===4?summary():'<div class="grFields">'+(step===vehicle()?car():step===journey()?places():scrap?paperwork():transport())+
      '</div><button class="grPrimary" type="submit">'+(backup?'Save changes'+ic('ok'):'Continue'+ic('arrow'))+'</button>'+
      (signedIn()?'':'<p class="grHint">'+ic('lock')+'Sign in at the end to '+(scrap?'list your vehicle.':'request quotes.')+'</p>')
    return action('back',ic('right')+(backup?'Cancel edit':step===1?'Home':'Back'),'grBack')+
      '<h1>'+heading()+'</h1><p class="grLede">'+(step===4?'Check your details before you continue.':sub[step-1])+
      '</p><nav class="grSteps" aria-label="Progress">'+progress+'</nav>'+
      '<form id="guestRequest" class="grTile"><h2>'+step+'. '+titles[step-1]+'</h2>'+content+'</form>'
  }
  function account(mode){
    const login=mode==='login62',verify=mode==='verify'
    const back=action('back',ic('right')+(verify?'Account details':'Back to review'),'grBack')
    const saved='<div class="grSaved">'+ic('ok')+'<div><b>'+name()+' · '+(scrap?'Scrap':'Transport')+'</b><small>'+
      (login?'Your details are saved. Sign in to continue.':'Your advert will go live after you enter your code.')+'</small></div></div>'
    // Keep the live field IDs, validation, resend, email change and password reset.
    const tpl=document.createElement('template')
    tpl.innerHTML=verify?checkEmail():registration()
    if(verify){
      tpl.content.querySelector('#checkCode').innerHTML='Verify &amp; publish advert '+ic('arrow')
      return back+saved+tpl.innerHTML
    }
    const f=tpl.content.querySelector('form')
    const legal=f.querySelector('.legal62:not(.quoteTextHint)')
    if(legal)legal.innerHTML='By creating an account, you agree to our <a href="/terms" target="_blank" rel="noopener">Terms &amp; Conditions</a>. Read our <a href="/privacy" target="_blank" rel="noopener">Privacy Policy</a>.'
    f.querySelector('.submit62').innerHTML=(login?'Sign in':'Create account')+ic('arrow')
    return back+'<h1>'+(login?'Sign in':'Create a free account')+'</h1><p class="grLede">Get quotes and offers in your Messages.</p>'+
      saved+'<div class="grTile">'+f.outerHTML+
      action(login?'join':'login62',login?'Create a free account':'Already registered? Sign in','grSwitch')+'</div>'
  }
  function render(mode){
    document.getElementById('site').classList.add('guestMode','grActive')
    document.getElementById('foot').innerHTML=''
    document.getElementById('heading').innerHTML=action('home','<img alt="MoveAMotor home" src="/market/mobileLogo.svg">')+
      (mode==='guest'?'<b>'+ic('lock')+(signedIn()?'Signed in':scrap?'Sell for scrap':'Free quotes')+'</b>':'<b>'+ic('lock')+'Customer</b>')
    const main=document.getElementById('main')
    main.className='grPage'
    main.innerHTML=mode==='guest'?form():account(mode)
  }
  function read(){
    const f=document.getElementById('guestRequest')
    if(!f)return
    for(const [k,v] of new FormData(f))if(['make','model','reg','from','to','notes'].includes(k))
      d[k]=k==='reg'?v.trim().toUpperCase():v.trim()
  }
  function next(){
    if(step===4||reading)return
    read()
    const warning=issue(step)
    if(warning)throw Error(warning)
    step=backup?firstMissing()||4:step+1
    if(step===4)backup=null
    show('guest')
  }
  function adjustMethods(){
    d.methods=d.methods.filter(v=>!why31(d,'method',v))
  }
  function click(code,num,mode){
    if(reading)return
    read()
    const i=Number(num)
    if(code==='home')return leave()
    if(code==='back'){
      if(mode!=='guest')return show(mode==='verify'?'join':'guest')
      if(backup){d=backup;backup=null;step=4}
      else if(step===1)return leave()
      else step--
    }else if(code==='edit'){
      backup={...d};step=i
    }else if(code==='step')step=i
    else if(code==='calendar')return openWindow(d)
    else if(code==='types')return modal('Vehicle type','<div class="grTypes">'+vehicleTypes.map((v,j)=>
      action('type:'+j,vehicles31[j]+esc(v),'grOption',flag('type',v))).join('')+'</div>')
    else if(code==='type'){d.type=vehicleTypes[i];adjustMethods();closeModal()}
    else if(code==='photo'){
      if(!d.image)return document.getElementById('grFile').click()
      d.image=''
    }else if(code==='method'){
      const val=methods31[i].name
      if(why31(d,'method',val))return
      d.methods=d.methods.includes(val)?d.methods.filter(a=>a!==val):i===0?[val]:[...d.methods.filter(a=>a!=='Any transport'),val]
    }else if(['run','keys','v5'].includes(code)){
      d[code]=options[code==='run'&&scrap?'condition':code][i]
      if(!scrap)adjustMethods()
    }else if(code==='join'||code==='login62'||code==='post'){
      const bad=firstMissing()
      if(bad){step=bad;show('guest');throw Error(issue(bad))}
      if(code==='post')return post(payload())
      return show(code)
    }else return
    show('guest',['type','run','keys','v5','method','photo'].includes(code))
  }
  async function photo(input){
    const file=input.files?.[0]
    if(!file)return
    const request=key
    reading=true
    try{
      const result=await photoData(file)
      if(request!==key||!input.isConnected)return
      if(!validImage(result))throw Error('The photo is too large. Try a smaller photo.')
      d.image=result;show('guest',true)
    }finally{reading=false;input.value=''}
  }
  return {start,reset,save,address,restore,render,payload,click,next,photo,read,
    get active(){return !!key},get scrap(){return scrap},
    dates(date,end){d.date=date;d.end=end;closeModal();show('guest',true)}}
}

