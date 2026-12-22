import {homeStructuredData, isProductionSite, publicPages, SITE_ICON, SITE_LOGO_URL, SITE_URL, siteMetadata, type PublicPage} from './seo'

// Only editorial content belongs here. Never put a user's request or account data into these pages.
const labels:Record<PublicPage,string>={
 '/':'Home','/get-quotes':'Vehicle transport quotes','/scrap-my-car':'Sell a vehicle for scrap',
 '/non-running-car-transport':'Non-running car transport','/for-customers':'For customers',
 '/for-transporters':'For transporters','/how-it-works':'How it works','/about':'About MoveAMotor',
 '/help':'Help centre','/advertise':'Advertise with us','/contact':'Contact us','/terms':'Terms & Conditions','/privacy':'Privacy Policy'
}
const topics={
 '/':['Move a vehicle or sell it for scrap','Get free quotes from independent UK transporters. Compare prices, profiles and reviews, or sell a vehicle for scrap with collection included.','Use Messages to agree the price, dates and payment directly. Transporters can find jobs and quote without a subscription or commission.'],
 '/for-customers':['Find a transporter','Compare transport quotes, check reviews and choose who to talk to. It’s free to request quotes.','Tell transporters what needs moving and when. Replying starts a conversation. Agree a price, check cover and confirm the collection details before the move.'],
 '/for-transporters':['Find your next job','Browse jobs, quote for transport and make offers on scrap vehicles. No subscription or commission.','Search by collection area and date. Send the total price to move a vehicle or an offer to buy and collect it. When a customer replies, agree payment and collection directly.'],
 '/how-it-works':['How it works','Request a price, compare replies and agree everything directly with the other person.','For transport, the customer pays the transporter. For a scrap sale, the buyer pays the seller and collection is included. MoveAMotor charges no commission.'],
 '/about':['About MoveAMotor','We connect people who need a vehicle moved or collected for scrap with independent transporters and buyers across the UK.','MoveAMotor is free to use. The vehicle owner and the transporter or buyer agree the price and payment directly.'],
 '/help':['Help centre','Answers for customers, transporters and scrap buyers.','Can we still message after my request expires? Yes. Existing chats stay open in Messages. Unanswered quotes and offers disappear.'],
 '/advertise':['Advertise with us','Reach UK vehicle owners, transporters and scrap buyers on mobile and desktop.','Compare placements and monthly guide prices. Email support@moveamotor.co.uk to ask about availability.'],
 '/contact':['Contact us','Ask about an account, request, quote, scrap offer or safety concern.','Contact MoveAMotor Support at support@moveamotor.co.uk. Please leave passwords, security codes and payment details out of your message.'],
 '/terms':['Terms & Conditions','These terms cover the UK MoveAMotor marketplace for vehicle transport and scrap sales.','Customers and transporters agree prices, dates and payment directly. MoveAMotor provides listings, quotes, offers and messaging.'],
 '/privacy':['Privacy Policy','How MoveAMotor handles information about your account, vehicle listings and communications.','Contact support about your information or account. Never share passwords, security codes or payment details in a support enquiry.']
}

const guides={
 '/get-quotes':{
  key:'quote', heading:'Get free vehicle transport quotes', label:'UK vehicle transport', action:'Get free quotes',
  intro:'Moving a car, van or motorbike? Enter your collection and delivery locations, choose a date window and compare prices from independent UK transporters.',
  section:'Choose how your vehicle travels',
  cards:[
   ['Driven','A transporter drives your vehicle to its destination. Choose this only for a vehicle that runs and drives.'],
   ['Open transport','Your vehicle travels on an open transporter or trailer. This option is also available for vehicles that don’t run.'],
   ['Enclosed transport','Choose covered transport for a car, motorcycle or classic or prestige vehicle. Ask about space and loading before you agree.']
  ],
  answers:[
   ['Can I choose more than one transport type?','Yes. Select one or more suitable types or choose Any transport for a vehicle that runs and drives. One request can reach transporters offering different methods.'],
   ['What details should I include?','Enter the make, model and condition, add a photo if you have one and tell transporters about access at both ends. Include the first and last dates you can arrange collection.'],
   ['How do I compare quotes?','Review prices, profiles and feedback. Reply to the transporters you like in Messages, then agree the price, dates and payment directly. Getting quotes is free. The transporter charges the agreed price for the move.']
  ]},
 '/scrap-my-car':{
  key:'scrap',heading:'Compare scrap offers with collection',label:'Sell a vehicle for scrap',action:'Get scrap offers',
  intro:'Tell buyers where to collect the vehicle, what condition it’s in and when it’s available. Add a photo and say whether you have the keys and V5C logbook.',
  section:'How to sell your vehicle for scrap',
  cards:[
   ['List your vehicle for free','Enter the make and model. Mention accident damage, missing parts or a vehicle that won’t start so buyers can plan the collection.'],
   ['Set your collection window','Choose your dates and describe the access. Tell buyers if the vehicle can roll and steer, or if a truck needs extra space.'],
   ['Compare buyer offers','See prices and buyer profiles in Messages. Reply to the buyers you like, then agree collection and payment directly.']
  ],
  answers:[
   ['Will collection reduce my offer?','Collection is included. If you agree to sell, the buyer pays you directly. MoveAMotor takes no commission.'],
   ['Can I list a non-runner?','Yes. Choose Non-runner as the condition and describe any loading issues. Buyers can review the details before making an offer.'],
   ['Do I have to accept an offer?','No. Replying starts a conversation. Confirm the full price and collection arrangements with the buyer you choose.']
  ]},
 '/non-running-car-transport':{
  key:'non-running',heading:'Transport for non-running cars',label:'Planned vehicle recovery',action:'Get transport quotes',
  intro:'Moving a car to a garage, an auction or a new home? Add the collection and delivery locations, choose your dates and describe any problems with access or loading.',
  section:'Help transporters plan the collection',
  cards:[
   ['Describe the condition','Tell transporters whether the car can roll, steer and brake. Mention locked wheels, missing keys or any damage that affects loading.'],
   ['Explain the access','Include both locations and a collection window. A photo can help show the parking space, narrow gates or low entrances.'],
   ['Compare recovery quotes','Check prices, profiles and reviews. Message transporters to confirm loading equipment, collection dates and the total price before you agree.']
  ],
  answers:[
   ['Which transport types can I choose?','A non-runner must be carried. For a car, choose open transport, enclosed transport or both. Confirm loading arrangements before agreeing a price.'],
   ['Is this an emergency recovery service?','No. This is a marketplace for planned collection and delivery. Transporters respond with quotes and you agree a time directly.'],
   ['Can I sell the car instead?','Yes. If you want a buyer to collect the car for scrap, request scrap offers instead of paying for transport.']
  ]}
}
type Guide=keyof typeof guides
export function escapeText(text:string){
 return text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
function links(exclude:PublicPage){
 return (Object.keys(labels) as PublicPage[]).filter(path=>path!==exclude).map(path=>`<a href="${path}">${escapeText(labels[path])}</a>`).join('')
}
export function publicIntro(path:PublicPage){
 if(!Object.hasOwn(topics,path))return ''
 const [title,lead,body]=topics[path as keyof typeof topics]
 return `<article class="panel publicIntro"><h1>${escapeText(title)}</h1><p>${escapeText(lead)}</p><p>${escapeText(body)}</p><nav aria-label="Explore MoveAMotor">${links(path)}</nav></article>`
}
export function publicHead(path:PublicPage|null,role?:string){
 const page=path?publicPages[path]:{title:'MoveAMotor | Your account',description:'Manage your UK transport quotes and scrap offers.'}
 const title=escapeText(page.title),desc=escapeText(page.description),url=path?SITE_URL+(path==='/'?'':path):''
 return `<title>${title}</title><meta name="description" content="${desc}">
 <link rel="icon" type="image/png" sizes="1200x1200" href="${SITE_ICON}">
 <link rel="apple-touch-icon" href="${SITE_ICON}">
 <link rel="manifest" href="/manifest.webmanifest">
 <meta name="robots" content="${path&&isProductionSite()?'index,follow,max-image-preview:large':'noindex,nofollow'}">
 ${isProductionSite()&&role!=='ADMIN'?'<script defer src="/market/usage.js?v=1215stats1"></script><script defer src="/market/ad-measurement.js?v=1215ga1"></script>':''}
 <meta name="google-site-verification" content="${siteMetadata.verification?.google}">
 ${url?'<link rel="canonical" href="'+url+'"><meta property="og:url" content="'+url+'">':''}
 <meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
 <meta property="og:site_name" content="MoveAMotor"><meta property="og:type" content="website"><meta property="og:locale" content="en_GB">
 <meta property="og:image" content="${SITE_LOGO_URL}">
 <meta property="og:image:type" content="image/png">
 <meta property="og:image:width" content="1200"><meta property="og:image:height" content="1200">
 <meta property="og:image:alt" content="MoveAMotor logo">
 <meta name="twitter:card" content="summary"><meta name="twitter:image" content="${SITE_LOGO_URL}">
 <meta name="twitter:image:alt" content="MoveAMotor logo">
 ${path==='/'?'<script type="application/ld+json" id="homeSchema">'+JSON.stringify(homeStructuredData)+'</script>':''}`
}

// Service guides work without JavaScript. Only allow the three known intents into registration.
export function servicePage(path:PublicPage,role?:string){
 if(!Object.hasOwn(guides,path))return null
 const guide=guides[path as Guide],scrap=guide.key==='scrap'
 const transport=role==='TRANSPORTER',memberUrl=role==='ADMIN'?'/admin':transport?'/transporter':'/customer'
 const direct=scrap?'/scrap':guide.key==='non-running'?'/get-quotes?request=non-running':'/get-quotes'
 const target=!role?'/register?request='+guide.key:role==='CUSTOMER'?direct:transport&&scrap?'/scrap':memberUrl
 const action=!role||role==='CUSTOMER'?guide.action:transport?(scrap?'Browse scrap vehicles':'Browse jobs'):'My account'
 const account=role?memberUrl:'/login?request='+guide.key
 const cta=`<a class="action" href="${target}">${action}<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a>`
 const other=scrap?'<a href="/non-running-car-transport">Need a non-runner moved instead?</a>':guide.key==='quote'?'<a href="/non-running-car-transport">Moving a non-runner?</a>':'<a href="/scrap-my-car">Sell your car for scrap</a>'
 return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 ${publicHead(path,role)}<meta name="theme-color" content="#091f43"><meta name="referrer" content="strict-origin-when-cross-origin">
 <link rel="stylesheet" href="/market/guides.css?v=1215a">
 </head><body><header><div class="wrap"><a class="brand" href="/"><img src="/market/logo.svg" alt="MoveAMotor home" width="190" height="40"></a>
 <nav aria-label="Main"><a href="/how-it-works">How it works</a><a href="/for-customers">For customers</a><a href="/for-transporters">For transporters</a><a href="/help">Help</a></nav>
 <a href="${account}" class="account">${role?'My account':'Sign in'}</a><details class="menu"><summary aria-label="Explore MoveAMotor"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg></summary><nav>${links(path)}</nav></details></div></header>
 <main><section class="hero"><div class="wrap"><div class="copy"><div class="tag">${guide.label}</div>
 <h1>${guide.heading}</h1><p>${guide.intro}</p><div class="buttons">${cta}${other}</div></div></div></section>
 <section class="wrap steps"><h2>${guide.section}</h2><div class="cards">
 ${guide.cards.map(([h,b],i)=>`<article><span aria-hidden="true">0${i+1}</span><h3>${h}</h3><p>${b}</p></article>`).join('')}</div></section>
 <section class="wrap questions"><h2>Common questions</h2><div>${guide.answers.map(([q,a],i)=>`<details${i===0?' open':''}><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>
 <section class="wrap bottom"><h2>${scrap?'Ready to compare scrap offers?':'Ready to compare transport quotes?'}</h2>${cta}</section></main>
 <footer><nav class="wrap" aria-label="More from MoveAMotor">${links(path)}</nav></footer></body></html>`
}

