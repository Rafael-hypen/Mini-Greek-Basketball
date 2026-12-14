const roster=[
 ['Γιάννης','Αντετοκούνμπο',34,97,88,84,'#965b42','#241c26'],
 ['Κώστας','Σλούκας',10,86,94,98,'#d39b75','#423027'],
 ['Κώστας','Παπανικολάου',16,88,87,92,'#c8906f','#51392c'],
 ["Γιαννούλης", "Λαρεντζάκης", 5, 87, 89, 82, "#c48966", "#382e30"],
 ["Θανάσης", "Αντετοκούνμπο", 43, 96, 76, 80, "#985f48", "#32242c"],
 ["Ντίνος", "Μήτογλου", 44, 81, 87, 84, "#bc8865", "#4a3834"],
 ["Τάιλερ", "Ντόρσεϊ", 2, 91, 94, 83, "#c48966", "#382e30"],
 ["Κώστας", "Αντετοκούνμπο", 37, 90, 81, 78, "#985f48", "#32242c"],
 ["Δημήτρης", "Κατσίβελης", 19, 85, 82, 91, "#bc8865", "#4a3834"],
 ["Παναγιώτης", "Καλαϊτζάκης", 0, 91, 84, 86, "#c48966", "#382e30"],
 ["Νίκος", "Χουγκάζ", 21, 85, 85, 80, "#985f48", "#32242c"],
 ["Αντώνης", "Καραγιαννίδης", 9, 79, 84, 81, "#bc8865", "#4a3834"],
 ["Όμηρος", "Νετζήπογλου", 24, 92, 83, 82, "#c48966", "#382e30"],
 ["Αλέξανδρος", "Σαμοντούροβ", 20, 88, 84, 83, "#985f48", "#32242c"],
 ["Λευτέρης", "Λιοτόπουλος", 7, 68, 61, 58, "#bc8865", "#4a3834"],
 ["Αλέξανδρος", "Νικολαΐδης", 3, 92, 83, 88, "#c48966", "#382e30"],
 ["Νάσος", "Μπαζίνας", 8, 61, 58, 69, "#985f48", "#32242c"],
 ["Βασίλης", "Τολιόπουλος", 4, 90, 94, 87, "#bc8865", "#4a3834"],
 ["Βαγγέλης", "Ζούγρης", 15, 59, 67, 61, "#c48966", "#382e30"],
 ["Νικ", "Καλάθης", 33, 85, 80, 98, "#985f48", "#32242c"],
 ["Γιώργος", "Παπαγιάννης", 14, 76, 89, 80, "#bc8865", "#4a3834"],
 ['Νίκος','Γκάλης',4,97,99,89,'#bb8767','#352c27'],
 ['Παναγιώτης','Γιαννάκης',6,91,92,98,'#cb9876','#433730'],
 ['Δημήτρης','Διαμαντίδης',13,92,91,99,'#be8d6e','#352e29'],
 ['Βασίλης','Σπανούλης',7,94,97,96,'#cb9570','#4a3830'],
 ['Θοδωρής','Παπαλουκάς',4,90,88,99,'#c49371','#3b312d'],
 ['Φραγκίσκος','Αλβέρτης',4,87,98,86,'#c78f6c','#352d2b']
];
const starters=[14,16,18];
function ballOnCourt(state){
 const flight=state.flight;
 if(!flight)return state.p[state.owner];
 const progress=clamp(flight.t/flight.d,0,1);
 return {x:flight.x+(flight.tx-flight.x)*progress,y:flight.y+(flight.ty-flight.y)*progress};
}
function closestTeammate(state,slot,occupied){
 const ball=ballOnCourt(state);
 let closest=slot,minDistance=Infinity;
 for(let i=0;i<state.p.length;i++){
  const player=state.p[i];
  if(i===slot||player.team!==state.p[slot].team||occupied.includes(i))continue;
  const distance=gap(player,ball);
  if(distance<minDistance){closest=i;minDistance=distance}
 }
 return closest;
}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const threePointArc={left:17,right:463,y:127,radius:74};
function shotValue(team,x,y){
 const centerX=team===0?threePointArc.right:threePointArc.left;
 return Math.hypot(x-centerX,y-threePointArc.y)>threePointArc.radius?3:2;
}
function newGame(){
 const p=Array.from({length:6},(_,i)=>({x:i<3?140:340,y:76+(i%3)*52,team:i<3?0:1,card:starters[i%3],cd:0}));
 return {p,owner:0,flight:null,score:[0,0],overtime:0,time:90,freeze:0};
}
function passTo(state,receiver){
 const passer=state.p[state.owner],target=state.p[receiver];
 state.flight={x:passer.x,y:passer.y,tx:target.x,ty:target.y,t:0,d:.48-(roster[passer.card][5]-80)*.007,to:receiver};
}
function manuallySwitch(state,slot,occupied){
 const next=closestTeammate(state,slot,occupied);
 if(next!==slot && !state.flight && state.owner===slot)passTo(state,next);
 return next;
}
function advanceGame(state,controllers,dt){
 assignBallHolder(state,controllers,state.owner);
 const previousOwner=state.owner;
 tick(state,Object.fromEntries(controllers.map(user=>[user.slot,user.input])),dt);
 assignBallHolder(state,controllers,previousOwner);
}
function assignBallHolder(state,controllers,previousOwner){
 if(state.flight)return;
 if(controllers.some(user=>user.slot===state.owner))return;
 const holder=state.p[state.owner];
 const teammates=controllers.filter(user=>state.p[user.slot].team===holder.team);
 if(!teammates.length)return;
 const passer=teammates.find(user=>user.slot===previousOwner);
 const controller=passer || teammates.reduce((a,b)=>gap(state.p[a.slot],holder)<=gap(state.p[b.slot],holder)?a:b);
 controller.slot=state.owner;
}
function gameOver(s){
 return s.time<=0 && !s.flight?.shot && s.score[0]!==s.score[1];
}
function checkOvertime(s){
 if(s.time>0 || s.flight?.shot || s.score[0]!==s.score[1])return;
 s.overtime=(s.overtime||0)+1;
 s.time=30;
 s.freeze=0;
 s.flight=null;
 if(s.lastShot && s.lastShot.time<=2.5)s.lastShot.time+=30;
 else s.lastShot=null;
}
function tick(s,inputs,dt){
 if(gameOver(s))return;
 const beforeBuzzer=s.time>0;
 s.time=Math.max(0,s.time-dt);
 if(s.freeze>0){s.freeze-=dt;checkOvertime(s);return}
 for(let i=0;beforeBuzzer&&i<6;i++){
 const a=s.p[i],dir=a.team?-1:1, hoop={x:a.team?32:448,y:128},o=s.p[s.owner],own=s.owner===i&&!s.flight;
 const stats=roster[a.card];let k=inputs[i],x=0,y=0,act='';
 a.cd=Math.max(0,a.cd-dt);
 if(k){x=k.x||0;y=k.y||0;act=k.act||'';k.act=''}
 else{
 let target;
 if(own){target=hoop;if(gap(a,hoop)<83)act='shoot'}
 else if(o.team===a.team){target={x:clamp(o.x+dir*(45+18*(i%3)),48,432),y:58+68*(i%3)}}
 else{const order=s.p.map((p,j)=>({p,j})).filter(v=>v.p.team===a.team).sort((u,v)=>gap(u.p,o)-gap(v.p,o));target=order[0].j===i?o:{x:(s.p[(i+3)%6].x+hoop.x*0.25)/1.25,y:s.p[(i+3)%6].y};if(gap(a,o)<14)act='steal'}
 if(gap(a,target)>3){x=target.x-a.x;y=target.y-a.y}
 }
 const n=Math.hypot(x,y);if(n){const speed=(43+stats[3]*.28)*(own?.92:1);a.x=clamp(a.x+x/n*speed*dt,24,456);a.y=clamp(a.y+y/n*speed*dt,47,208)}
 if(s.flight || (a.cd && !(own && (act==='pass'||(k&&act==='shoot')))))continue;
 if(own&&act==='shoot'){
  const good=Math.random()<clamp(1.09+(.006*(stats[4]-88))-gap(a,hoop)/260,.06,.96);
  s.flight={x:a.x,y:a.y,tx:hoop.x,ty:good?hoop.y:hoop.y+(a.y<hoop.y?-12:12),
   t:0,d:.65,shot:true,good,from:i,points:shotValue(a.team,a.x,a.y)};
  a.cd=.65;
 }
 if(own&&act==='pass'){const mates=s.p.map((p,j)=>({p,j})).filter(v=>v.p.team===a.team&&v.j!==i).sort((u,v)=>n?((v.p.x-a.x)*x+(v.p.y-a.y)*y)/gap(a,v.p)-((u.p.x-a.x)*x+(u.p.y-a.y)*y)/gap(a,u.p):gap(a,u.p)-gap(a,v.p));passTo(s,mates[0].j)}
 if(!own&&act==='steal'&&a.team!==o.team&&gap(a,o)<18&&!o.cd){a.cd=1;if(Math.random()<.54){s.owner=i;a.cd=.55}}
 }
 if(s.flight){const f=s.flight;f.t+=dt;if(!f.shot){f.tx=s.p[f.to].x;f.ty=s.p[f.to].y}if(f.t>=f.d){if(f.shot){const team=s.p[f.from].team;const points=f.points??shotValue(team,f.x,f.y);s.lastShot={team,points:f.good?points:0,time:s.time};if(f.good){s.score[team]+=points;s.freeze=.65;const fresh=newGame();s.p.forEach((p,i)=>{p.x=fresh.p[i].x;p.y=fresh.p[i].y});s.owner=team?0:3}else{s.owner=s.p.map((p,i)=>({i,d:gap(p,{x:f.tx,y:f.ty})})).sort((a,b)=>a.d-b.d)[0].i}}else{s.owner=f.to}s.p[s.owner].cd=.28;s.flight=null}}
 checkOvertime(s);
}
if(typeof module!=='undefined')module.exports={newGame,tick};

const starterCollection=()=>({wins:0,owned:[...starters],opened:[]});
function packGoals(state){
 const goals=[{wins:10,cards:1},{wins:20,cards:2},{wins:50,cards:3}];
 for(let n=60;n<=Math.min(500,Math.max(60,state.wins+10));n+=10){
  if(!state.opened.includes(n)&&state.owned.length<roster.length){goals.push({wins:n,cards:1});break}
 }
 return goals;
}
function addWin(state) { state.wins++; }
function openPack(state, milestone) {
  if (state.wins < milestone.wins || state.opened.includes(milestone.wins)) return [];
  const pool = roster.map((_, i) => i).filter(i => !state.owned.includes(i));
  const drawn = [];
  while (pool.length && drawn.length < milestone.cards) {
    drawn.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  state.owned.push(...drawn);
  state.opened.push(milestone.wins);
  return drawn;
}
function availableCoins(state){return state.wins*10-(state.shop?.spent||0)}
function hasItem(state,item){return item.type==='player'?state.owned.includes(item.card):!item.price||Boolean(state.shop?.items.includes(item.id))}
function equipItem(state,item,paid=false){
 if(item.type==='player'){
  if(!paid)return false;
  if(!state.owned.includes(item.card))state.owned.push(item.card);
  return true;
 }
 const shop=state.shop??={spent:0,items:[]};
 if(!hasItem(state,item)){
  if(!paid&&availableCoins(state)<item.price)return false;
  if(!paid)shop.spent+=item.price;
  shop.items.push(item.id);
 }
 shop[item.type]=item.id;return true;
}

async function accountRecordKey(key){
 const hash=await crypto.subtle.digest('SHA-256',Uint8Array.from(key,ch=>ch.charCodeAt(0)));
 return 'account-'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
async function accountApi(request,bucket){
 if(request.method!=='POST')return reply({},405);
 const m=await request.json();if(!uuidPattern.test(m.key||''))return reply({},403);
 const record=await accountRecordKey(m.key);
 for(let retry=0;retry<8;retry++){
  const old=await bucket.get(record);let a=old?await old.json():null,reward=[];
  if(m.op==='create'){
   if(!a){
    const name=String(m.name||'').trim().slice(0,24);
    if(!name)return reply({},400);
    const progress=starterCollection(),v=m.legacy;
    if(v&&Number.isSafeInteger(v.wins)&&v.wins>=0&&Array.isArray(v.owned)&&Array.isArray(v.opened)){
     progress.wins=v.wins;progress.owned=[...new Set([...v.owned.filter(i=>Number.isInteger(i)&&roster[i]),...starters])];
     progress.opened=v.opened.filter(i=>Number.isSafeInteger(i)&&i<=v.wins);
     if(v.shop&&Array.isArray(v.shop.items)&&Number.isSafeInteger(v.shop.spent)&&v.shop.spent>=0&&v.shop.spent<=v.wins*10){
      progress.shop={items:v.shop.items.filter(i=>merchandise.some(p=>p.id===i&&p.type!=='player')),spent:v.shop.spent,ball:v.shop.ball,kit:v.shop.kit};
     }
    }
    a={name,progress,revision:0,events:[]};
   }else return reply({name:a.name,progress:a.progress,revision:a.revision});
  }else{
   if(!a)return reply({},404);
   if(m.op==='get'||a.events.includes(m.event)){
    if(m.op==='rename')await social(bucket,{op:'profile',key:m.key,name:a.name});
    return reply({name:a.name,progress:a.progress,revision:a.revision});
   }
   if(!uuidPattern.test(m.event||''))return reply({},400);
   const p=merchandise.find(p=>p.id===m.item);
   if(m.op==='rename'){
    const name=typeof m.name==='string'?m.name.trim():'';
    if(!name||name.length>24)return reply({},400);
    a.name=name;
   }else if(m.op==='win')addWin(a.progress);
   else if(m.op==='pack'){
    const goal=packGoals(a.progress).find(g=>g.wins===m.wins);
    if(goal)reward=openPack(a.progress,goal);
   }else if(m.op==='equip'&&p&&p.type!=='player'){
    if(!equipItem(a.progress,p))return reply({},409);
   }else if(m.op==='redeem'&&p){
    const receipt=await bucket.get('purchase-'+record.slice(8)+'-'+p.id);
    if(!receipt||!(await receipt.json()).paid)return reply({},403);
    equipItem(a.progress,p,true);
   }else return reply({},400);
   a.revision++;a.events=[...a.events.slice(-127),m.event];
  }
  if(await bucket.put(record,JSON.stringify(a),{onlyIf:old?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}})){
   if(m.op==='rename')await social(bucket,{op:'profile',key:m.key,name:a.name});
   return reply({name:a.name,progress:a.progress,revision:a.revision,reward});
  }
 }
 return reply({},503);
}

const merchandise=[
 {id:'classic',type:'ball',name:'Κλασική',price:0,colors:['#ffae44','#be6236']},
 {id:'lagoon',type:'ball',name:'Λιμνοθάλασσα',price:40,colors:['#68f3dd','#166e85']},
 {id:'galaxy',type:'ball',name:'Γαλαξίας',price:90,colors:['#dd9bff','#704caf']},
 {id:'home',type:'kit',name:'Βασική εμφάνιση',price:0,colors:['#2868d0','#76baff']},
 {id:'emerald',type:'kit',name:'Σμαραγδί',price:60,colors:['#18835c','#a0ffaa']},
 {id:'gold',type:'kit',name:'Χρυσή πεντάδα',price:120,colors:['#d19830','#fff0a0']},
 {id:'lava',type:'ball',name:'Λάβα',price:140,colors:['#ff6944','#662649']},
 {id:'glacier',type:'ball',name:'Παγετώνας',price:180,colors:['#c9ffff','#428fc9']},
 {id:'eclipse',type:'ball',name:'Έκλειψη',price:240,colors:['#a69cff','#3d3066']},
 {id:'olive',type:'kit',name:'Κλαδί ελιάς',price:160,colors:['#72872d','#ebef92']},
 {id:'aegean',type:'kit',name:'Αιγαίο',price:210,colors:['#176d9c','#93f3fa']},
 {id:'purple',type:'kit',name:'Πορφύρα',price:280,colors:['#8e365f','#ffb9cf']},
 ...roster.map((p,card)=>({id:'player-'+card,type:'player',name:p[0]+' '+p[1],card,price:null})).filter(p=>!starters.includes(p.card))
];

async function billing(request,bucket,env){
 if(request.method!=='POST')return reply({},405);
 const {op,key,item}=await request.json();
 const product=merchandise.find(p=>p.id===item&&(p.price>0||p.type==='player'));
 const enabled=Boolean(env.MGB_STRIPE_SECRET&&/^https:\/\//.test(env.MGB_SHOP_ORIGIN||''));
 if(op==='available')return reply({enabled});
 if(!enabled)return reply({enabled:false},503);
 if(!uuidPattern.test(key||'')||!product||!['buy','status'].includes(op))return reply({},400);
 const hash=await crypto.subtle.digest('SHA-256',Uint8Array.from(key,ch=>ch.charCodeAt(0)));
 const user=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
 const record='purchase-'+user+'-'+item;
 async function stripe(path,body,idem){
  const headers={Authorization:'Bearer '+env.MGB_STRIPE_SECRET};
  if(body){headers['Content-Type']='application/x-www-form-urlencoded';headers['Idempotency-Key']=idem}
  const r=await fetch('https://api.stripe.com/v1/checkout/sessions'+path,{method:body?'POST':'GET',headers,body});
  if(!r.ok)throw Error('Payment provider unavailable');
  return r.json();
 }
 try{
  for(let i=0;i<5;i++){
   const old=await bucket.get(record),v=old?await old.json():{attempt:0};
   const save=value=>bucket.put(record,JSON.stringify(value),{onlyIf:old?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
   if(v.paid)return reply({paid:true});
   if(v.session){
    const session=await stripe('/'+encodeURIComponent(v.session));
    if(session.client_reference_id!==user||session.metadata?.item!==item||session.amount_total!==599||session.currency!=='eur')return reply({},409);
    if(session.payment_status==='paid'){if(await save({...v,paid:true}))return reply({paid:true});continue}
    if(session.status==='open')return reply(op==='buy'?{url:session.url}:{paid:false});
    if(session.status!=='expired')return reply({paid:false});
    if(!await save({attempt:v.attempt+1}))continue;
    if(op==='status')return reply({paid:false});
    continue;
   }
   if(op==='status')return reply({paid:false});
   const origin=new URL(env.MGB_SHOP_ORIGIN).origin;
   const body=new URLSearchParams({mode:'payment','payment_method_types[0]':'card',client_reference_id:user,'metadata[item]':item,
    'line_items[0][price_data][currency]':'eur','line_items[0][price_data][unit_amount]':'599','line_items[0][quantity]':'1',
    'line_items[0][price_data][product_data][name]':'Mini Greek Basketball · '+product.name,
    success_url:origin+'/?shop='+item,cancel_url:origin+'/?shop='+item});
   const session=await stripe('',body,record+'-'+v.attempt);
   if(await save({...v,session:session.id}))return reply({url:session.url});
  }
 }catch{return reply({},502)}
 return reply({},503);
}

const socialKey='social-v1';
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function reply(data,status=200){return Response.json(data,{status,headers:{'Cache-Control':'no-store'}})}
function socialView(db,me){
 const brief=id=>({id,name:db.players[id].name});
 const touching=list=>list.filter(pair=>pair.includes(me)).map(pair=>brief(pair.find(id=>id!==me)));
 const inbox=list=>list.filter(pair=>pair[1]===me).map(pair=>brief(pair[0]));
 const outgoing=list=>list.filter(pair=>pair[0]===me).map(pair=>brief(pair[1]));
 const duel=db.duels.find(d=>d.players.includes(me)&&d.until>Date.now());
 return {self:brief(me),friends:touching(db.friends),requests:inbox(db.requests),sent:outgoing(db.requests),
 invites:inbox(db.invites),invited:outgoing(db.invites),duel:duel?{room:duel.room,opponent:brief(duel.players.find(id=>id!==me))}:null};
}
async function social(bucket,m){
 if(!uuidPattern.test(m.key||''))return reply({},403);
 let name=String(m.name||'').trim().slice(0,24);
 for(let attempt=0;attempt<12;attempt++){
  const old=await bucket.get(socialKey);
  const db=old?await old.json():{players:{},friends:[],requests:[],invites:[],duels:[]};
  if(m.op==='profile'){
   const account=await bucket.get(await accountRecordKey(m.key));
   if(account)name=(await account.json()).name;
  }
  let me=Object.keys(db.players).find(id=>db.players[id].key===m.key);
  let dirty=false;
  if(!me){
   if(m.op!=='profile'||!name)return reply({},403);
   me=crypto.randomUUID();db.players[me]={key:m.key,name};dirty=true;
  }
  if(m.op==='profile'&&name&&db.players[me].name!==name){db.players[me].name=name;dirty=true}
  if(m.op==='search'){
   const fold=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ς/g,'σ');
   const q=fold(String(m.query||'').trim());
   return reply({results:q?Object.entries(db.players).filter(([id,p])=>id!==me&&fold(p.name).includes(q)).map(([id,p])=>({id,name:p.name})):[]});
  }
  const target=m.target, pairMatches=pair=>pair.includes(me)&&pair.includes(target);
  if(!['profile','state','dismiss'].includes(m.op)){
   if(!uuidPattern.test(target||'')||!db.players[target]||target===me)return reply({},400);
   const friends=db.friends.some(pairMatches);
   if(m.op==='request'){if(!friends&&!db.requests.some(pairMatches)){db.requests.push([me,target]);dirty=true}}
   else if(m.op==='accept'||m.op==='decline'){
    if(!db.requests.some(p=>p[0]===target&&p[1]===me))return reply({},409);
    db.requests=db.requests.filter(p=>!pairMatches(p));
    if(m.op==='accept'&&!friends)db.friends.push([target,me]);dirty=true;
   }else if(m.op==='invite'){
    if(!friends)return reply({},403);
    if(!db.invites.some(pairMatches)){db.invites.push([me,target]);dirty=true}
   }else if(m.op==='play'||m.op==='declineGame'){
    if(!friends||!db.invites.some(p=>p[0]===target&&p[1]===me))return reply({},409);
    if(m.op==='play'){
     db.duels=db.duels.filter(d=>d.until>Date.now());
     if(db.duels.some(d=>d.players.includes(me)||d.players.includes(target)))return reply({},409);
     db.duels.push({room:crypto.randomUUID(),players:[target,me],until:Date.now()+240000});
    }
    db.invites=db.invites.filter(p=>!pairMatches(p));dirty=true;
   }else return reply({},400);
  }
  if(m.op==='dismiss'){
   db.duels=db.duels.filter(d=>!(d.room===m.room&&d.players.includes(me)));dirty=true;
  }
  if(!dirty||await bucket.put(socialKey,JSON.stringify(db),{onlyIf:old?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}}))return reply(socialView(db,me));
 }
 return reply({},503);
}
async function duelSide(bucket,m){
 const obj=await bucket.get(socialKey);if(!obj)return -1;
 const db=await obj.json(),duel=db.duels.find(d=>d.room===m.room&&d.until>Date.now());
 return duel?duel.players.findIndex(id=>db.players[id].key===m.key):-1;
}

const slots=[0,3,1,4,2,5];
async function match(request,bucket){
 const path=new URL(request.url).pathname;
 if(request.method!=='POST'||!['/friends','/join','/move','/leave'].includes(path))return new Response('',{status:404});
 const m=await request.json();
 if(path==='/friends')return social(bucket,m);
 const privateRoom=uuidPattern.test(m.room||'');
 const side=privateRoom&&path==='/join'?await duelSide(bucket,m):-1;
 if(path==='/join'&&m.room!==undefined&&side<0)return reply({},403);
 const join=path==='/join';const token=join?crypto.randomUUID():m.token;
 const answer=(obj,status=200)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store'}});
 if(!privateRoom&&!join&&(!Number.isInteger(m.room)||m.room<0||m.room>999))return answer({},400);
 for(let index=join||privateRoom?0:m.room;index<(privateRoom?1:1000);index++){
 const room=privateRoom?m.room:index;
 const key='court-'+room;
 for(let retry=0;retry<18;retry++){
 const old=await bucket.get(key),now=Date.now();
 let v=old?await old.json():null;
 if(v){v.users=v.users.filter(u=>now-u.last<7500);let dt=Math.min(.8,(now-v.at)/1000);while(dt>.0001&&(!privateRoom||v.started)){let step=Math.min(.04,dt);advanceGame(v.s,v.users,step);dt-=step}v.at=now}
 if(join&&(!v||(!privateRoom&&!v.users.length))){v={users:[],s:newGame(),at:now}}
 if(!v)return answer({},410);
 let user;
 if(join){if(privateRoom&&v.started)return answer({},409);
 const slot=privateRoom?side*3:slots.find(i=>!v.users.some(u=>u.slot===i));if(slot===undefined||v.s.time===0||gameOver(v.s))break;
 if(privateRoom&&v.users.some(u=>u.slot===slot)){user=v.users.find(u=>u.slot===slot);user.token=token;user.last=now}else{
 user={slot,token,last:now,input:{},name:String(m.name||'Παίκτης').trim().slice(0,24)||'Παίκτης'};if(!v.users.some(u=>Math.floor(u.slot/3)===Math.floor(slot/3)) && Array.isArray(m.squad) && m.squad.length===3 && new Set(m.squad).size===3 && m.squad.every(id=>Number.isInteger(id)&&id>=0&&id<roster.length)){
 m.squad.forEach((id,i)=>v.s.p[slot-slot%3+i].card=id);
 }
 v.users.push(user);v.s.p[slot].card=clamp(Math.trunc(Number(m.card)||0),0,roster.length-1)}
 if(privateRoom&&v.users.length===2)v.started=true;}
 else{user=v.users.find(u=>u.token===token);if(!user)return answer({},410);
 if(path==='/leave')v.users=v.users.filter(u=>u!==user);else{if(m.switchPlayer&&(!privateRoom||v.started)){
 user.slot=manuallySwitch(v.s,user.slot,v.users.map(u=>u.slot));
 }
 user.last=now;user.input={x:Math.sign(Number(m.x)||0),y:Math.sign(Number(m.y)||0),act:['shoot','pass','steal'].includes(m.act)?m.act:''}}}
 const saved=await bucket.put(key,JSON.stringify(v),{onlyIf:old?{etagMatches:old.etag}:{etagDoesNotMatch:'*'}});
 if(saved)return answer({room,token,slot:user.slot,count:v.users.length,waiting:privateRoom&&!v.started,names:Object.fromEntries(v.users.map(u=>[u.slot,u.name||'Παίκτης'])),s:v.s});
 }
 if(!join)return answer({},503)
 }
 return answer({},503);
}

const page="<!doctype html><html lang=\"el\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Mini Greek Basketball</title><style>\r\n*{box-sizing:border-box}body{margin:0;background:#111426;color:#f6f3ff;font:16px Arial,sans-serif;min-height:100vh;background-image:radial-gradient(ellipse at 75% 16%,#302548 0%,transparent 55%)}main,header>div{max-width:1180px;margin:auto}header{background:#121423;border-bottom:1px solid #38374d}header>div{height:68px;display:flex;align-items:center;gap:14px;padding:0 24px}b.logo{font:900 italic 22px Arial;letter-spacing:-1px}.ball{display:inline-grid;place-items:center;background:#ff9854;width:36px;height:36px;border-radius:8px;color:#271c30;font-size:26px}.nav{margin-left:auto;color:#b1aaca;font:700 13px monospace}main{padding:30px 24px}h1,h2,p{margin:0}h1{font-size:clamp(28px,4vw,47px);letter-spacing:-2px;line-height:1.04}header b span,h1 em{color:#c6fd77}h1 em{font-style:normal}.headline{display:flex;align-items:end;justify-content:space-between;margin-bottom:24px}.eyebrow,.label{font:700 12px monospace;color:#c7fc81;letter-spacing:1.6px}.eyebrow{margin-bottom:9px}.layout{display:grid;grid-template-columns:minmax(0,1.95fr) minmax(270px,1fr);gap:18px}.panel,.card{border:1px solid #444059;background:#1e2035;border-radius:12px;overflow:hidden}.bar{display:flex;align-items:center;justify-content:space-between;padding:15px 19px;font-weight:700}.mode{font:bold 12px monospace;color:#e3c9f8;background:#3a304c;padding:5px 8px;border-radius:4px}canvas{image-rendering:pixelated}.arena{display:block;width:100%;background:#272138}.foot{padding:10px 18px;font:13px monospace;color:#c5c2d5}.side{padding:23px;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(145deg,#302840,#202337)}.side h2{font-size:29px;letter-spacing:-1px;margin:9px 0}.side p{color:#cdc8dc;line-height:1.45}.rule{margin:16px 0;border-top:1px solid #484357;padding-top:12px;display:flex;justify-content:space-between;color:#ddd6ed;font-size:14px}button{font:inherit;color:inherit;cursor:pointer}button:focus-visible{outline:3px solid white;outline-offset:2px}.go{background:#c9fc7d;border:1px solid #dcffa8;border-bottom:4px solid #759b43;color:#182219;width:100%;border-radius:7px;padding:12px;font-weight:900;font-size:20px;letter-spacing:1px}.go:disabled{opacity:.6}.collection{display:flex;align-items:baseline;gap:12px;margin:25px 0 11px}.collection h2{font-size:22px}.collection span{color:#aea8c3;font:13px monospace}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.card{position:relative;text-align:left;padding:14px;display:grid;grid-template-columns:61px 1fr;gap:9px;align-items:center}.card[aria-pressed=true]{border-color:#b9ed75;box-shadow:inset 0 0 0 1px #b9ed75}.card canvas{width:60px;height:76px;background:repeating-linear-gradient(135deg,#3b3655 0 6px,#35324b 6px 12px);border-radius:5px}.card strong{display:block;font-size:18px}.card small{color:#c3b9d1}.stats{display:flex;justify-content:space-between;grid-column:span 2;border-top:1px solid #464156;padding-top:8px;font:12px monospace;color:#bcb6ca}.stats b{font-size:16px;color:#f8eedc}kbd{background:#343449;padding:2px 4px;border-radius:3px}.touch{display:none;gap:6px;flex-wrap:wrap;margin:8px 0}.touch button{touch-action:none;background:#373449;border:1px solid #777086;border-radius:4px;padding:9px}.playing .touch{display:flex}#status{min-height:1.4em;font-size:14px;color:#d4f7a5;margin:8px 0}#hud{font:700 15px monospace}.playing #hud{color:#c6fd77}\r\n@media(max-width:780px){main{padding:18px 12px}.layout{grid-template-columns:1fr}.side{padding:16px}.cards{grid-template-columns:1fr}.card{grid-template-columns:56px 1fr 1fr}.card canvas{width:48px;height:61px}.stats{grid-column:auto;gap:6px;border:0;flex-wrap:wrap}.headline{margin-bottom:15px}.nav{font-size:11px}}\r\n.quest{margin-top:20px;padding:20px}.quest h2{margin-bottom:8px}.quest progress{display:block;width:100%;height:14px;accent-color:#c6fd77;margin:10px 0}.quest button{padding:10px;border:1px solid #736986;background:#3a344e;border-radius:6px;margin:4px 8px 0 0}.quest button:enabled{background:#c6fd77;color:#182219;font-weight:bold}.quest button:disabled{color:#d4cbdd}.quest #reward:not(:empty){margin-top:12px;color:#d4ffa0;line-height:1.55}.card.locked{opacity:.6}.card.locked canvas{filter:grayscale(1)}#owned{white-space:nowrap}#lineups:not([hidden]){display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:8px 18px 14px}#lineups div{border-left:3px solid #78b9ff;padding-left:9px;font-size:14px;line-height:1.55;white-space:pre-line}#lineups #team1{border-color:#ff937b}#nickname{display:block;width:100%;margin:5px 0;padding:10px;border:1px solid #786d88;border-radius:6px;color:white;background:#171728;font:inherit}#coins{color:#ffd994;margin-bottom:8px}#switch-control{display:none}.playing #switch-control{display:block;padding:6px 12px}.playing #switch-control button{width:100%;border:0;border-radius:6px;background:#c9fc7d;color:#182219;font-weight:bold;padding:12px}.playing #switch-control button:disabled{background:#565064;color:white}#squad{color:#d8f2af;font-weight:700}\r\n.playing .touch{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;padding:12px;background:#1a1d30}\r\n.touch,.touch button{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}\r\n.touch button{min-height:46px;color:#faf8ff;border-radius:9px;font-weight:bold;box-shadow:inset 0 -3px #0003}\r\n.direction-pad{--key:clamp(44px,7vw,58px);display:grid;grid-template-columns:repeat(3,var(--key));grid-template-rows:repeat(2,var(--key));gap:3px}\r\n.direction-pad button{padding:0;font-size:19px;background:#394262}\r\n[data-dir=\"KeyW\"]{grid-column:2}[data-dir=\"KeyA\"]{grid-column:1;grid-row:2}[data-dir=\"KeyS\"]{grid-column:2;grid-row:2}[data-dir=\"KeyD\"]{grid-column:3;grid-row:2}\r\n.action-pad{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;width:min(48%,300px)}\r\n.action-pad button{font-size:clamp(12px,2.4vw,16px);padding:4px;line-height:1.15;overflow-wrap:anywhere}\r\n.action-pad [data-act=\"shoot\"]{background:#ffad67;color:#281a19}.action-pad [data-act=\"pass\"]{background:#bee986;color:#1b291a}\r\n#swap small{display:block;font-weight:400;font-size:12px}.touch button:active,.touch button.held{background:#e8e2ff;color:#211b36;transform:translateY(1px)}.touch button:disabled{opacity:.55}\r\n@media(pointer:coarse),(max-width:780px){.playing #guide{display:none}.playing .layout{display:block}.playing .side{margin-top:12px}.playing .touch{padding:8px}.playing .arena{max-height:47dvh;object-fit:contain}.playing .bar{padding:7px 10px}.playing #lineups{padding:4px 10px;font-size:12px}.playing #lineups div{font-size:12px;line-height:1.2}}\r\n@media(orientation:landscape) and (max-height:540px){.playing .arena{max-height:calc(100dvh - 144px);object-fit:contain}.playing #lineups{display:none}.playing .bar{padding:4px 8px}.playing .direction-pad{--key:44px}.playing .touch{padding:4px 12px}.playing #guide{display:none}}\r\n#friends-open,#friends-dialog button{padding:9px 13px;border:1px solid #736986;border-radius:7px;background:#383149;color:#f6f3ff;font-weight:700}#friends-open{color:#c6fd77}.playing #friends-open{display:none}#friends-dialog{width:min(94vw,540px);max-height:86dvh;overflow:auto;background:#202238;color:#f6f3ff;border:1px solid #655675;border-radius:14px;padding:20px}#friends-dialog::backdrop{background:#121324bf}.friend-heading,#friend-search div,.friend-row{display:flex;align-items:center;gap:8px}.friend-heading{justify-content:space-between}#friend-id,#friend-note{margin:12px 0;color:#cbf5a1}.friend-row{padding:8px 0;border-bottom:1px solid #49425b;flex-wrap:wrap}.friend-row span{flex:1;overflow-wrap:anywhere}#friend-query{min-width:0;flex:1;padding:10px;font:inherit;border:1px solid #81748a;border-radius:6px}#friend-search label{display:block;margin-bottom:5px}#friends-dialog h3{margin:16px 0 5px}#friends-dialog button:disabled{opacity:.6}#friends-dialog #enter-duel{margin-top:12px;background:#bee986;color:#1b291a}#hud{overflow-wrap:anywhere}#clock{white-space:nowrap}.lobby-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}.friend-launch,#friends-open{border:1px solid #d5b6ff;background:#e1caff;color:#261a38;border-radius:7px;min-height:44px;padding:8px 12px;font-weight:800}.playing #friends-open{display:block}#court-tools{display:none}.playing #court-tools{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:3px 10px}.playing .lobby-actions{grid-template-columns:minmax(0,1fr) auto}#controlled-player{font-size:14px;color:#dcf4bb;font-weight:700}@media(orientation:landscape) and (max-height:540px){.playing .arena{max-height:calc(100dvh - 196px)}}@media(max-width:400px){header>div{padding:0 10px;gap:6px}header b.logo{font-size:18px}#friends-open{letter-spacing:0;padding:5px}}\r\n#shot-result:not(:empty){display:inline-block;margin-left:8px;color:#ffca81;font-size:14px}.shop-launch{display:block;width:100%;margin-top:16px;padding:14px 20px;text-align:left;background:#382d42;border:1px solid #aa8264;border-radius:10px;color:#ffcd96;font-size:20px;font-weight:bold}.shop-launch small{font-size:14px;margin-left:12px;color:#e3d1c7}.playing .shop-launch{display:none}#shop-dialog{color:#f6f3ff;background:#222337;border:1px solid #806878;border-radius:14px;width:min(94vw,560px);max-height:88dvh;overflow:auto;padding:20px}#shop-dialog::backdrop{background:#121324bf}#shop-dialog button{min-height:44px;background:#3e364b;border:1px solid #776782;border-radius:7px;padding:7px 10px;font-weight:700}#shop-dialog button:disabled{opacity:.65}#shop-balance{margin:12px 0;color:#ffd095;font-weight:700}.shelf-tabs{display:flex;gap:6px;margin-bottom:8px}#shop-dialog [aria-pressed=true]{color:#ccff92;border-color:#ccff92}#shop-items article{display:grid;grid-template-columns:64px 1fr auto;grid-template-rows:auto auto;gap:3px 8px;align-items:center;padding:11px 0;border-top:1px solid #49425b}#shop-items canvas{grid-row:span 2;background:#35324a;border-radius:5px}#shop-items small{grid-column:2;color:#dbccdf}#shop-items button{grid-area:1/3/3/4}#shop-note{margin-top:8px;color:#cdf49e}@media(max-width:420px){#shop-dialog{padding:14px}#shop-items article{grid-template-columns:52px 1fr}#shop-items canvas{width:50px}#shop-items button{grid-area:auto;grid-column:2}}.header-actions{display:flex;align-items:center;gap:8px;margin-left:auto}.header-actions button{white-space:nowrap}#top-shop{font:700 16px Arial,sans-serif;color:#301e13;background:#ffc58c;border:1px solid #ffd7ac;border-radius:7px;min-height:44px;padding:8px 14px}\r\n@media(max-width:600px){header>div{height:auto;min-height:60px;flex-wrap:wrap;padding:9px 12px;gap:6px 10px}.header-actions{width:100%;margin-left:0}.header-actions button{flex:1;margin:0}}\r\n#profile-open,#account-dialog button{background:#37465b;color:white;border:1px solid #71879e;border-radius:6px;min-height:44px;padding:8px;font-weight:bold}.playing #profile-open{display:none}#account-dialog{width:min(94vw,480px);max-height:86dvh;overflow:auto;background:#202238;color:white;border:1px solid #766d8a;border-radius:12px;padding:20px}#account-dialog::backdrop{background:#121324bf}#account-dialog p,#account-dialog form{margin:12px 0}#account-dialog label,#account-code{display:block;margin:5px 0}#account-code{overflow-wrap:anywhere;color:#d0ff8d;user-select:all}#account-dialog input{padding:10px;width:62%;font:inherit}#account-list{display:flex;flex-wrap:wrap;gap:6px}.header-actions,.shelf-tabs{flex-wrap:wrap}#profile-open{max-width:180px;overflow:hidden;text-overflow:ellipsis}.name-actions{display:flex;align-items:center;gap:7px}.name-actions #nickname{min-width:0;flex:1}#lobby-rename{min-height:44px;padding:6px 10px;border:1px solid #bc9ad8;border-radius:6px;background:#41314e;color:#f5e1ff;font-weight:700}.playing #lobby-rename{display:none}</style><header><div><span class=\"ball\">🏀</span><b class=\"logo\">Mini Greek <span>Basketball</span></b><nav class=\"header-actions\" aria-label=\"Μενού παιχνιδιού\"><button id=\"profile-open\" aria-haspopup=\"dialog\">Προφίλ · <span id=\"profile-name\">Επισκέπτης</span></button><button id=\"top-shop\" aria-haspopup=\"dialog\" aria-controls=\"shop-dialog\">Καταστήματα</button><button id=\"friends-open\" class=\"nav\">Friends · Φίλοι</button></nav></div></header><main><div class=\"headline\"><div><div class=\"eyebrow\">BASKETBALL / 3v3</div><h1>Mini Greek <em>Basketball</em></h1></div></div><div class=\"layout\"><section class=\"panel\"><div class=\"bar\"><span id=\"hud\">Η αρένα</span><span class=\"mode\" id=\"clock\">PIXEL ARENA</span></div><canvas class=\"arena\" id=\"arena\" width=\"480\" height=\"250\" aria-label=\"Γήπεδο μπάσκετ\"></canvas><div id=\"court-tools\"><div><span id=\"controlled-player\" role=\"status\"></span><strong id=\"shot-result\" role=\"status\"></strong></div><button id=\"court-friends\" class=\"friend-launch\">Friends · Φίλοι</button></div><div class=\"foot\" id=\"guide\">Κίνηση WASD / βελάκια · Σουτ Space · Πάσα E · Κλέψιμο F</div><div class=\"touch\" id=\"touch\">\r\n<div class=\"direction-pad\" role=\"group\" aria-label=\"Κίνηση\"><button data-dir=\"KeyW\" aria-label=\"Πάνω\">▲</button><button data-dir=\"KeyA\" aria-label=\"Αριστερά\">◀</button><button data-dir=\"KeyS\" aria-label=\"Κάτω\">▼</button><button data-dir=\"KeyD\" aria-label=\"Δεξιά\">▶</button></div>\r\n<div class=\"action-pad\" role=\"group\" aria-label=\"Ενέργειες\"><button data-act=\"shoot\">Σουτ</button><button data-act=\"pass\">Πάσα</button><button data-act=\"steal\">Κλέψιμο</button><button id=\"swap\">Αλλαγή παίκτη</button></div></div></section><section class=\"panel side\"><div><div class=\"label\">MATCHMAKING</div><h2>Γρήγορος αγώνας</h2><p>Πάτα κάρτες για να φτιάξεις την τριάδα σου. Ξεκινάς με την τελευταία που επέλεξες.</p><p id=\"squad\"></p><div class=\"rule\"><span>Ομάδες <b>3v3</b></span><span>Χρόνος <b>90″</b></span></div></div><div><label for=\"nickname\">Όνομα παίκτη</label><div class=\"name-actions\"><input id=\"nickname\" maxlength=\"24\" placeholder=\"π.χ. Ραφαήλ Πέτρος\" autocomplete=\"nickname\"><button id=\"lobby-rename\" type=\"button\" aria-haspopup=\"dialog\">Αλλαγή ονόματος</button></div><div id=\"status\" role=\"status\">Έτοιμος για το τζάμπολ</div><div class=\"lobby-actions\"><button id=\"play\" class=\"go\">▶ PLAY</button><button id=\"lobby-friends\" class=\"friend-launch\">Friends · Φίλοι</button></div></div></section></div><button id=\"shop-open\" class=\"shop-launch\">Καταστήματα <small>Μπάλες και εμφανίσεις</small></button><section class=\"quest panel\" aria-labelledby=\"quest-title\"><div class=\"eyebrow\">QUEST / ΣΥΛΛΟΓΗ</div><h2 id=\"quest-title\">Ο δρόμος των νικών</h2><p id=\"quest-progress\"></p><progress id=\"meter\" aria-labelledby=\"quest-progress\"></progress><p id=\"coins\"></p><div id=\"packs\"></div><p role=\"status\" id=\"reward\"></p></section><div class=\"collection\"><h2>Οι κάρτες σου</h2><span id=\"owned\"></span></div><div id=\"cards\" class=\"cards\"></div></main><dialog id=\"account-dialog\" aria-labelledby=\"account-title\"><div class=\"friend-heading\"><h2 id=\"account-title\">Προφίλ παίκτη</h2><button id=\"account-close\">Κλείσιμο</button></div><p id=\"account-summary\"></p><button id=\"edit-name\" aria-expanded=\"false\" aria-controls=\"rename-form\">Επεξεργασία ονόματος</button><form id=\"rename-form\" hidden><label for=\"edited-name\">Νέο όνομα παίκτη</label><input id=\"edited-name\" required maxlength=\"24\" autocomplete=\"off\"><button id=\"save-name\">Αποθήκευση</button><button type=\"button\" id=\"cancel-name\">Ακύρωση</button></form><button hidden id=\"show-code\">Προβολή ιδιωτικού κωδικού σύνδεσης</button><code id=\"account-code\"></code><p>Για να παίξεις από άλλη συσκευή, κράτησε τον ιδιωτικό κωδικό σου. Όποιος τον έχει μπορεί να συνδεθεί στον λογαριασμό.</p><div id=\"account-list\"></div><form id=\"account-create\"><label for=\"new-account-name\">Όνομα νέου λογαριασμού</label><input id=\"new-account-name\" maxlength=\"24\" required><button>Δημιουργία</button></form><form id=\"account-login\"><label for=\"login-code\">Ιδιωτικός κωδικός από άλλη συσκευή</label><input id=\"login-code\" type=\"password\" required autocomplete=\"off\"><button>Σύνδεση</button></form><p id=\"account-note\" role=\"status\"></p></dialog><dialog id=\"shop-dialog\" aria-labelledby=\"shop-title\"><div class=\"friend-heading\"><h2 id=\"shop-title\">Καταστήματα</h2><button id=\"shop-close\">Κλείσιμο</button></div><p id=\"shop-balance\"></p><div class=\"shelf-tabs\"><button data-shelf=\"ball\">Μπάλες</button><button data-shelf=\"kit\">Εμφανίσεις ομάδας</button><button data-shelf=\"player\">Παίκτες</button></div><div id=\"shop-items\"></div><p role=\"status\" id=\"shop-note\"></p></dialog><dialog id=\"friends-dialog\" aria-labelledby=\"friends-title\"><div class=\"friend-heading\"><h2 id=\"friends-title\">Friends</h2><button id=\"friends-close\">Κλείσιμο</button></div><p id=\"friend-id\"></p><form id=\"friend-search\"><label for=\"friend-query\">Όνομα φίλου</label><div><input id=\"friend-query\" required maxlength=\"24\" placeholder=\"π.χ. Πέτρος\"><button>Αναζήτηση</button></div></form><div id=\"search-results\"></div><h3>Αιτήματα φιλίας</h3><div id=\"incoming\"></div><h3>Οι φίλοι μου</h3><div id=\"friend-list\"></div><h3>Προσκλήσεις αγώνα</h3><div id=\"invites\"></div><button hidden id=\"enter-duel\"></button><p id=\"friend-note\" role=\"status\"></p></dialog><script>const roster=[\r\n ['Γιάννης','Αντετοκούνμπο',34,97,88,84,'#965b42','#241c26'],\r\n ['Κώστας','Σλούκας',10,86,94,98,'#d39b75','#423027'],\r\n ['Κώστας','Παπανικολάου',16,88,87,92,'#c8906f','#51392c'],\r\n [\"Γιαννούλης\", \"Λαρεντζάκης\", 5, 87, 89, 82, \"#c48966\", \"#382e30\"],\r\n [\"Θανάσης\", \"Αντετοκούνμπο\", 43, 96, 76, 80, \"#985f48\", \"#32242c\"],\r\n [\"Ντίνος\", \"Μήτογλου\", 44, 81, 87, 84, \"#bc8865\", \"#4a3834\"],\r\n [\"Τάιλερ\", \"Ντόρσεϊ\", 2, 91, 94, 83, \"#c48966\", \"#382e30\"],\r\n [\"Κώστας\", \"Αντετοκούνμπο\", 37, 90, 81, 78, \"#985f48\", \"#32242c\"],\r\n [\"Δημήτρης\", \"Κατσίβελης\", 19, 85, 82, 91, \"#bc8865\", \"#4a3834\"],\r\n [\"Παναγιώτης\", \"Καλαϊτζάκης\", 0, 91, 84, 86, \"#c48966\", \"#382e30\"],\r\n [\"Νίκος\", \"Χουγκάζ\", 21, 85, 85, 80, \"#985f48\", \"#32242c\"],\r\n [\"Αντώνης\", \"Καραγιαννίδης\", 9, 79, 84, 81, \"#bc8865\", \"#4a3834\"],\r\n [\"Όμηρος\", \"Νετζήπογλου\", 24, 92, 83, 82, \"#c48966\", \"#382e30\"],\r\n [\"Αλέξανδρος\", \"Σαμοντούροβ\", 20, 88, 84, 83, \"#985f48\", \"#32242c\"],\r\n [\"Λευτέρης\", \"Λιοτόπουλος\", 7, 68, 61, 58, \"#bc8865\", \"#4a3834\"],\r\n [\"Αλέξανδρος\", \"Νικολαΐδης\", 3, 92, 83, 88, \"#c48966\", \"#382e30\"],\r\n [\"Νάσος\", \"Μπαζίνας\", 8, 61, 58, 69, \"#985f48\", \"#32242c\"],\r\n [\"Βασίλης\", \"Τολιόπουλος\", 4, 90, 94, 87, \"#bc8865\", \"#4a3834\"],\r\n [\"Βαγγέλης\", \"Ζούγρης\", 15, 59, 67, 61, \"#c48966\", \"#382e30\"],\r\n [\"Νικ\", \"Καλάθης\", 33, 85, 80, 98, \"#985f48\", \"#32242c\"],\r\n [\"Γιώργος\", \"Παπαγιάννης\", 14, 76, 89, 80, \"#bc8865\", \"#4a3834\"],\r\n ['Νίκος','Γκάλης',4,97,99,89,'#bb8767','#352c27'],\r\n ['Παναγιώτης','Γιαννάκης',6,91,92,98,'#cb9876','#433730'],\r\n ['Δημήτρης','Διαμαντίδης',13,92,91,99,'#be8d6e','#352e29'],\r\n ['Βασίλης','Σπανούλης',7,94,97,96,'#cb9570','#4a3830'],\r\n ['Θοδωρής','Παπαλουκάς',4,90,88,99,'#c49371','#3b312d'],\r\n ['Φραγκίσκος','Αλβέρτης',4,87,98,86,'#c78f6c','#352d2b']\r\n];\r\nconst starters=[14,16,18];\r\nfunction ballOnCourt(state){\r\n const flight=state.flight;\r\n if(!flight)return state.p[state.owner];\r\n const progress=clamp(flight.t/flight.d,0,1);\r\n return {x:flight.x+(flight.tx-flight.x)*progress,y:flight.y+(flight.ty-flight.y)*progress};\r\n}\r\nfunction closestTeammate(state,slot,occupied){\r\n const ball=ballOnCourt(state);\r\n let closest=slot,minDistance=Infinity;\r\n for(let i=0;i<state.p.length;i++){\r\n  const player=state.p[i];\r\n  if(i===slot||player.team!==state.p[slot].team||occupied.includes(i))continue;\r\n  const distance=gap(player,ball);\r\n  if(distance<minDistance){closest=i;minDistance=distance}\r\n }\r\n return closest;\r\n}\r\nconst clamp=(v,a,b)=>Math.max(a,Math.min(b,v));\r\nconst gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);\r\nconst threePointArc={left:17,right:463,y:127,radius:74};\r\nfunction shotValue(team,x,y){\r\n const centerX=team===0?threePointArc.right:threePointArc.left;\r\n return Math.hypot(x-centerX,y-threePointArc.y)>threePointArc.radius?3:2;\r\n}\r\nfunction newGame(){\r\n const p=Array.from({length:6},(_,i)=>({x:i<3?140:340,y:76+(i%3)*52,team:i<3?0:1,card:starters[i%3],cd:0}));\r\n return {p,owner:0,flight:null,score:[0,0],overtime:0,time:90,freeze:0};\r\n}\r\nfunction passTo(state,receiver){\r\n const passer=state.p[state.owner],target=state.p[receiver];\r\n state.flight={x:passer.x,y:passer.y,tx:target.x,ty:target.y,t:0,d:.48-(roster[passer.card][5]-80)*.007,to:receiver};\r\n}\r\nfunction manuallySwitch(state,slot,occupied){\r\n const next=closestTeammate(state,slot,occupied);\r\n if(next!==slot && !state.flight && state.owner===slot)passTo(state,next);\r\n return next;\r\n}\r\nfunction advanceGame(state,controllers,dt){\r\n assignBallHolder(state,controllers,state.owner);\r\n const previousOwner=state.owner;\r\n tick(state,Object.fromEntries(controllers.map(user=>[user.slot,user.input])),dt);\r\n assignBallHolder(state,controllers,previousOwner);\r\n}\r\nfunction assignBallHolder(state,controllers,previousOwner){\r\n if(state.flight)return;\r\n if(controllers.some(user=>user.slot===state.owner))return;\r\n const holder=state.p[state.owner];\r\n const teammates=controllers.filter(user=>state.p[user.slot].team===holder.team);\r\n if(!teammates.length)return;\r\n const passer=teammates.find(user=>user.slot===previousOwner);\r\n const controller=passer || teammates.reduce((a,b)=>gap(state.p[a.slot],holder)<=gap(state.p[b.slot],holder)?a:b);\r\n controller.slot=state.owner;\r\n}\r\nfunction gameOver(s){\r\n return s.time<=0 && !s.flight?.shot && s.score[0]!==s.score[1];\r\n}\r\nfunction checkOvertime(s){\r\n if(s.time>0 || s.flight?.shot || s.score[0]!==s.score[1])return;\r\n s.overtime=(s.overtime||0)+1;\r\n s.time=30;\r\n s.freeze=0;\r\n s.flight=null;\r\n if(s.lastShot && s.lastShot.time<=2.5)s.lastShot.time+=30;\r\n else s.lastShot=null;\r\n}\r\nfunction tick(s,inputs,dt){\r\n if(gameOver(s))return;\r\n const beforeBuzzer=s.time>0;\r\n s.time=Math.max(0,s.time-dt);\r\n if(s.freeze>0){s.freeze-=dt;checkOvertime(s);return}\r\n for(let i=0;beforeBuzzer&&i<6;i++){\r\n const a=s.p[i],dir=a.team?-1:1, hoop={x:a.team?32:448,y:128},o=s.p[s.owner],own=s.owner===i&&!s.flight;\r\n const stats=roster[a.card];let k=inputs[i],x=0,y=0,act='';\r\n a.cd=Math.max(0,a.cd-dt);\r\n if(k){x=k.x||0;y=k.y||0;act=k.act||'';k.act=''}\r\n else{\r\n let target;\r\n if(own){target=hoop;if(gap(a,hoop)<83)act='shoot'}\r\n else if(o.team===a.team){target={x:clamp(o.x+dir*(45+18*(i%3)),48,432),y:58+68*(i%3)}}\r\n else{const order=s.p.map((p,j)=>({p,j})).filter(v=>v.p.team===a.team).sort((u,v)=>gap(u.p,o)-gap(v.p,o));target=order[0].j===i?o:{x:(s.p[(i+3)%6].x+hoop.x*0.25)/1.25,y:s.p[(i+3)%6].y};if(gap(a,o)<14)act='steal'}\r\n if(gap(a,target)>3){x=target.x-a.x;y=target.y-a.y}\r\n }\r\n const n=Math.hypot(x,y);if(n){const speed=(43+stats[3]*.28)*(own?.92:1);a.x=clamp(a.x+x/n*speed*dt,24,456);a.y=clamp(a.y+y/n*speed*dt,47,208)}\r\n if(s.flight || (a.cd && !(own && (act==='pass'||(k&&act==='shoot')))))continue;\r\n if(own&&act==='shoot'){\r\n  const good=Math.random()<clamp(1.09+(.006*(stats[4]-88))-gap(a,hoop)/260,.06,.96);\r\n  s.flight={x:a.x,y:a.y,tx:hoop.x,ty:good?hoop.y:hoop.y+(a.y<hoop.y?-12:12),\r\n   t:0,d:.65,shot:true,good,from:i,points:shotValue(a.team,a.x,a.y)};\r\n  a.cd=.65;\r\n }\r\n if(own&&act==='pass'){const mates=s.p.map((p,j)=>({p,j})).filter(v=>v.p.team===a.team&&v.j!==i).sort((u,v)=>n?((v.p.x-a.x)*x+(v.p.y-a.y)*y)/gap(a,v.p)-((u.p.x-a.x)*x+(u.p.y-a.y)*y)/gap(a,u.p):gap(a,u.p)-gap(a,v.p));passTo(s,mates[0].j)}\r\n if(!own&&act==='steal'&&a.team!==o.team&&gap(a,o)<18&&!o.cd){a.cd=1;if(Math.random()<.54){s.owner=i;a.cd=.55}}\r\n }\r\n if(s.flight){const f=s.flight;f.t+=dt;if(!f.shot){f.tx=s.p[f.to].x;f.ty=s.p[f.to].y}if(f.t>=f.d){if(f.shot){const team=s.p[f.from].team;const points=f.points??shotValue(team,f.x,f.y);s.lastShot={team,points:f.good?points:0,time:s.time};if(f.good){s.score[team]+=points;s.freeze=.65;const fresh=newGame();s.p.forEach((p,i)=>{p.x=fresh.p[i].x;p.y=fresh.p[i].y});s.owner=team?0:3}else{s.owner=s.p.map((p,i)=>({i,d:gap(p,{x:f.tx,y:f.ty})})).sort((a,b)=>a.d-b.d)[0].i}}else{s.owner=f.to}s.p[s.owner].cd=.28;s.flight=null}}\r\n checkOvertime(s);\r\n}\r\nif(typeof module!=='undefined')module.exports={newGame,tick};\r\n\nconst merchandise=[\r\n {id:'classic',type:'ball',name:'Κλασική',price:0,colors:['#ffae44','#be6236']},\r\n {id:'lagoon',type:'ball',name:'Λιμνοθάλασσα',price:40,colors:['#68f3dd','#166e85']},\r\n {id:'galaxy',type:'ball',name:'Γαλαξίας',price:90,colors:['#dd9bff','#704caf']},\r\n {id:'home',type:'kit',name:'Βασική εμφάνιση',price:0,colors:['#2868d0','#76baff']},\r\n {id:'emerald',type:'kit',name:'Σμαραγδί',price:60,colors:['#18835c','#a0ffaa']},\r\n {id:'gold',type:'kit',name:'Χρυσή πεντάδα',price:120,colors:['#d19830','#fff0a0']},\r\n {id:'lava',type:'ball',name:'Λάβα',price:140,colors:['#ff6944','#662649']},\r\n {id:'glacier',type:'ball',name:'Παγετώνας',price:180,colors:['#c9ffff','#428fc9']},\r\n {id:'eclipse',type:'ball',name:'Έκλειψη',price:240,colors:['#a69cff','#3d3066']},\r\n {id:'olive',type:'kit',name:'Κλαδί ελιάς',price:160,colors:['#72872d','#ebef92']},\r\n {id:'aegean',type:'kit',name:'Αιγαίο',price:210,colors:['#176d9c','#93f3fa']},\r\n {id:'purple',type:'kit',name:'Πορφύρα',price:280,colors:['#8e365f','#ffb9cf']},\r\n ...roster.map((p,card)=>({id:'player-'+card,type:'player',name:p[0]+' '+p[1],card,price:null})).filter(p=>!starters.includes(p.card))\r\n];\r\n\nconst starterCollection=()=>({wins:0,owned:[...starters],opened:[]});\r\nfunction packGoals(state){\r\n const goals=[{wins:10,cards:1},{wins:20,cards:2},{wins:50,cards:3}];\r\n for(let n=60;n<=Math.min(500,Math.max(60,state.wins+10));n+=10){\r\n  if(!state.opened.includes(n)&&state.owned.length<roster.length){goals.push({wins:n,cards:1});break}\r\n }\r\n return goals;\r\n}\r\nfunction addWin(state) { state.wins++; }\r\nfunction openPack(state, milestone) {\r\n  if (state.wins < milestone.wins || state.opened.includes(milestone.wins)) return [];\r\n  const pool = roster.map((_, i) => i).filter(i => !state.owned.includes(i));\r\n  const drawn = [];\r\n  while (pool.length && drawn.length < milestone.cards) {\r\n    drawn.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);\r\n  }\r\n  state.owned.push(...drawn);\r\n  state.opened.push(milestone.wins);\r\n  return drawn;\r\n}\r\nfunction availableCoins(state){return state.wins*10-(state.shop?.spent||0)}\r\nfunction hasItem(state,item){return item.type==='player'?state.owned.includes(item.card):!item.price||Boolean(state.shop?.items.includes(item.id))}\r\nfunction equipItem(state,item,paid=false){\r\n if(item.type==='player'){\r\n  if(!paid)return false;\r\n  if(!state.owned.includes(item.card))state.owned.push(item.card);\r\n  return true;\r\n }\r\n const shop=state.shop??={spent:0,items:[]};\r\n if(!hasItem(state,item)){\r\n  if(!paid&&availableCoins(state)<item.price)return false;\r\n  if(!paid)shop.spent+=item.price;\r\n  shop.items.push(item.id);\r\n }\r\n shop[item.type]=item.id;return true;\r\n}\r\n\nlet activeAccount='';\r\ntry{activeAccount=localStorage.getItem('mgb.active')||''}catch{}\r\nlet accountRevision=-1,accountWork=Promise.resolve();\r\nfunction remembered(){\r\n try{return JSON.parse(localStorage.getItem('mgb.accounts')||'[]')}catch{return []}\r\n}\r\nfunction saveAccount(key,data){\r\n const list=remembered().filter(p=>p.key!==key);list.push({key,name:data.name});\r\n localStorage.setItem('mgb.accounts',JSON.stringify(list));\r\n localStorage.setItem('mgb.collection.'+key,JSON.stringify(data.progress));\r\n localStorage.setItem('mgb.active',key);location.reload();\r\n}\r\nasync function accountChange(operation){\r\n if(!operation)return;\r\n const key=activeAccount,event=crypto.randomUUID();\r\n async function commit(){\r\n  for(let i=0;i<2;i++)try{\r\n   const data=await api('/account',{...operation,event,key});applyCloud(data);\r\n   if(data.reward?.length)$('reward').textContent='Νέες κάρτες · '+data.reward.map(id=>roster[id].slice(0,2).join(' ')).join(', ');\r\n   return;\r\n  }catch{if(i)$('reward').textContent='Η αλλαγή δεν επιβεβαιώθηκε στον λογαριασμό. Έλεγξε τη σύνδεσή σου.'}\r\n }\r\n accountWork=accountWork.then(commit,commit);return accountWork;\r\n}\r\nfunction applyCloud(data){\r\n if(data.revision<accountRevision)return;\r\n accountRevision=data.revision;collection=data.progress;\r\n localStorage.setItem(collectionKey,JSON.stringify(collection));renderCollection();\r\n const list=remembered(),current=list.find(p=>p.key===activeAccount);\r\n if(current&&current.name!==data.name){current.name=data.name;localStorage.setItem('mgb.accounts',JSON.stringify(list))}\r\n $('profile-name').textContent=data.name;$('nickname').value=data.name;$('nickname').readOnly=true;\r\n if($('account-dialog').open)profileDetails();\r\n}\r\nfunction profileDetails(){\r\n const current=remembered().find(p=>p.key===activeAccount);\r\n $('account-summary').textContent=(current?.name||$('nickname').value.trim()||'Επισκέπτης')+' · '+collection.wins+' νίκες · '+availableCoins(collection)+' νομίσματα · '+collection.owned.length+' κάρτες';\r\n $('show-code').hidden=!current;$('account-code').textContent='';\r\n $('account-list').replaceChildren();for(const p of remembered()){\r\n  const b=document.createElement('button');b.textContent=p.name+(p.key===activeAccount?' ✓':'');b.disabled=p.key===activeAccount;\r\n  b.onclick=()=>accessAccount('get',p.key);$('account-list').append(b);\r\n }\r\n}\r\nasync function accessAccount(op,key){\r\n if(playing||$('play').disabled)return;\r\n $('account-note').textContent='Σύνδεση…';\r\n try{\r\n  await accountWork;\r\n  const first=op==='create'&&!activeAccount&&!remembered().length;\r\n  key=key||(first?profileKey:crypto.randomUUID());\r\n  const name=$('new-account-name').value.trim();\r\n  if(op==='create'&&!name){$('account-note').textContent='Γράψε όνομα για το προφίλ.';return}\r\n  const data=await api('/account',{op,key,name,legacy:first?collection:undefined});\r\n  saveAccount(key,data);\r\n }catch{$('account-note').textContent='Έλεγξε τον ιδιωτικό κωδικό και τη σύνδεση στον διακομιστή.'}\r\n}\r\nfunction initAccounts(){\r\n const local=remembered().find(p=>p.key===activeAccount);\r\n if(local){$('profile-name').textContent=local.name;$('nickname').value=local.name;$('nickname').readOnly=true}\r\n const editForm=$('rename-form'),editButton=$('edit-name'),field=$('edited-name');\r\n function toggleEdit(open){\r\n  editForm.hidden=!open;editButton.setAttribute('aria-expanded',String(open));\r\n  if(open){field.value=$('nickname').value;field.focus();field.select()}\r\n }\r\n editButton.onclick=()=>toggleEdit(editForm.hidden);\r\n $('cancel-name').onclick=()=>toggleEdit(false);\r\n editForm.onsubmit=async e=>{\r\n  e.preventDefault();const name=field.value.trim();\r\n  if(!name){$('account-note').textContent='Γράψε τουλάχιστον έναν χαρακτήρα.';field.focus();return}\r\n  $('save-name').disabled=true;\r\n  try{\r\n   if(activeAccount){\r\n    await accountWork;\r\n    const data=await api('/account',{op:'rename',name,key:activeAccount,event:crypto.randomUUID()});\r\n    applyCloud(data);\r\n   }else{\r\n    localStorage.setItem('mini-krisi.nickname',name);$('nickname').value=name;$('profile-name').textContent=name;\r\n    registerName().catch(()=>{});profileDetails();\r\n   }\r\n   toggleEdit(false);$('account-note').textContent='Το όνομα αποθηκεύτηκε.';\r\n  }catch{$('account-note').textContent='Δεν επιβεβαιώθηκε η αποθήκευση. Δοκίμασε ξανά.'}\r\n  finally{$('save-name').disabled=false}\r\n };\r\n if(!activeAccount&&$('nickname').value)$('profile-name').textContent=$('nickname').value;\r\n function openProfile(edit){\r\n  if(playing||$('play').disabled)return;\r\n  profileDetails();$('account-note').textContent='';\r\n  if(!$('account-dialog').open)$('account-dialog').showModal();\r\n  toggleEdit(edit);\r\n }\r\n $('profile-open').onclick=()=>openProfile(false);\r\n $('lobby-rename').onclick=()=>openProfile(true);\r\n function openRenameLink(){if(location.hash==='#rename')openProfile(true)}\r\n window.addEventListener('hashchange',openRenameLink);\r\n openRenameLink();\r\n $('account-close').onclick=()=>$('account-dialog').close();\r\n $('account-create').onsubmit=e=>{e.preventDefault();accessAccount('create')};\r\n $('account-login').onsubmit=e=>{e.preventDefault();accessAccount('get',$('login-code').value.trim().toLowerCase())};\r\n $('show-code').onclick=()=>{$('account-code').textContent=$('account-code').textContent?'':activeAccount};\r\n const refresh=async()=>{if(activeAccount&&!document.hidden)try{applyCloud(await api('/account',{op:'get',key:activeAccount}))}catch{}};\r\n if(activeAccount){refresh();window.addEventListener('focus',refresh)}\r\n window.addEventListener('storage',e=>{if(e.key==='mgb.active'&&e.newValue!==activeAccount)location.reload()});\r\n}\r\n\nfunction equippedItem(type){return merchandise.find(p=>p.type===type&&p.id===collection.shop?.[type])||merchandise.find(p=>p.type===type)}\r\nlet shelf='ball',cashAvailable=false,shopBusy=false;\r\nasync function shopBuy(item){\r\n if(shopBusy)return;\r\n shopBusy=true;\r\n try{\r\n  if(item.type!=='player'&&(hasItem(collection,item)||availableCoins(collection)>=item.price)){\r\n   await changeCollection(state=>{if(equipItem(state,item))$('shop-note').textContent='Επιλέχθηκε: '+item.name;else $('shop-note').textContent='Δεν επαρκούν τα νομίσματα.'},{op:'equip',item:item.id});\r\n  }else if(cashAvailable){\r\n   const result=await api('/shop',{op:'buy',key:profileKey,item:item.id});\r\n   if(result.paid)await changeCollection(state=>{equipItem(state,item,true)},{op:'redeem',item:item.id});\r\n   else if(result.url && new URL(result.url).origin==='https://checkout.stripe.com')location.assign(result.url);\r\n   else $('shop-note').textContent='Η πληρωμή εκκρεμεί.';\r\n  }\r\n }catch{$('shop-note').textContent='Αδυναμία σύνδεσης με το ταμείο. Δοκίμασε ξανά.'}\r\n finally{shopBusy=false;renderShop()}\r\n}\r\nfunction renderShop(){\r\n if(!$('shop-dialog').open)return;\r\n $('shop-balance').textContent=availableCoins(collection)+' νομίσματα';\r\n $('shop-items').replaceChildren();for(const product of merchandise.filter(p=>p.type===shelf)){\r\n  const row=document.createElement('article'),preview=document.createElement('canvas'),name=document.createElement('strong'),button=document.createElement('button');\r\n  preview.width=64;preview.height=44;const ctx=preview.getContext('2d');\r\n  if(shelf==='ball'){ctx.scale(4,4);drawBall(ctx,8,6,product.colors)}else pixelPlayer(ctx,31,40,product.card??card,false,1,0,product.colors);\r\n  name.textContent=product.name;const owned=hasItem(collection,product),equipped=shelf==='player'?owned:equippedItem(shelf).id===product.id;\r\n  const cash=!owned&&(shelf==='player'||availableCoins(collection)<product.price);\r\n  button.textContent=shelf==='player'&&owned?'Στη συλλογή':equipped?'Επιλεγμένο':owned?'Επιλογή':cash?'Αγορά · 5,99 €':'Αγορά · '+product.price+' νομ.';\r\n  button.disabled=shopBusy||equipped||(cash&&!cashAvailable);button.onclick=()=>shopBuy(product);\r\n  const info=document.createElement('small');info.textContent=shelf==='player'?(owned?'Διαθέσιμος για την τριάδα σου':'Φακελάκι ή άμεσο ξεκλείδωμα'+(cashAvailable?'':' · Πληρωμές μη διαθέσιμες')):cash?product.price+' νομ. · Λείπουν '+(product.price-availableCoins(collection))+(cashAvailable?'':' · Πληρωμές μη διαθέσιμες'):owned?'Στη συλλογή σου':product.price+' νομίσματα';\r\n  row.append(preview,name,info,button);$('shop-items').append(row);\r\n }\r\n for(const tab of document.querySelectorAll('[data-shelf]'))tab.setAttribute('aria-pressed',String(tab.dataset.shelf===shelf));\r\n}\r\nasync function openShop(returnItem){\r\n $('shop-dialog').showModal();$('shop-note').textContent='';renderShop();\r\n if(location.protocol==='file:'||window.MATCH_SERVER!==undefined||!profileKey)return;\r\n try{\r\n  cashAvailable=(await api('/shop',{op:'available'})).enabled;\r\n  if(cashAvailable){\r\n   for(const item of merchandise.filter(p=>(p.price||p.type==='player')&&!hasItem(collection,p))){\r\n    const status=await api('/shop',{op:'status',key:profileKey,item:item.id});\r\n    if(status.paid)await changeCollection(state=>{equipItem(state,item,true);$('shop-note').textContent='Αγορά ολοκληρώθηκε: '+item.name},{op:'redeem',item:item.id});\r\n   }\r\n  }\r\n }catch{cashAvailable=false}\r\n renderShop();\r\n}\r\nfunction initializeShop(){\r\n for(const id of ['top-shop','shop-open'])$(id).onclick=()=>{clearControls();openShop()};\r\n $('shop-close').onclick=()=>$('shop-dialog').close();\r\n for(const tab of document.querySelectorAll('[data-shelf]'))tab.onclick=()=>{shelf=tab.dataset.shelf;renderShop()};\r\n const params=new URLSearchParams(location.search),returned=merchandise.find(p=>p.id===params.get('shop'));\r\n if(returned){shelf=returned.type;history.replaceState(null,'',location.pathname);openShop(returned)}\r\n}\r\n\nfunction pixelPlayer(c,x,y,card,red=false,scale=1,step=0,palette=null){\r\n c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);\r\n const p=roster[card],skin=p[5],hair=p[6],edge='#20243a',kit=palette?.[0]||(red?'#eb5154':'#2868d0'),light=palette?.[1]||(red?'#ff8b71':'#76baff');\r\n const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};\r\n r(-8,-1,18,3,'#493852');r(-6,-8,5,8,edge);r(2,-8,5,8,edge);r(-5,-6,3,5,skin);r(3,-6,3,5,skin);r(-7,-2+step,6,3,'#f1e4ce');r(2,-2-step,7,3,'#f1e4ce');\r\n r(-7,-13,15,7,edge);r(-6,-14,13,6,kit);r(-8,-23,18,12,edge);r(-6,-23,14,12,kit);r(-9,-21,4,10,skin);r(8,-21,4,9,skin);r(-5,-23,2,11,light);r(-2,-24,7,3,skin);\r\n r(-6,-35,14,12,edge);r(-5,-34,12,10,skin);r(6,-31,3,4,skin);r(-6,-36,13,4,hair);r(-6,-33,3,5,hair);r(-4,-37,9,2,hair);r(3,-31,2,2,edge);r(1,-26,5,1,hair);\r\n c.fillStyle='#fff7e2';c.font='bold 7px monospace';c.textAlign='center';c.fillText(p[2],2,-14);c.restore();\r\n}\r\nfunction court(c){\r\n const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};\r\n let seed=73;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}\r\n r(0,0,480,250,'#2d2248');\r\n for(let i=0;i<80;i++){let x=i*7,y=rand()*18;r(x,y,6,32,'#443152');r(x+1,y+2,2,2,'#dc965e')}\r\n for(let row=0;row<3;row++)for(let i=0;i<60;i++){let x=i*8+(row%2)*3,y=10+row*7+Math.floor(rand()*3);r(x,y,4,4,['#937783','#bc8b73','#745d7c','#dbaf84'][Math.floor(rand()*4)]);r(x-1,y+4,6,3,['#506191','#795268','#91715c'][Math.floor(rand()*3)])}\r\n r(0,31,480,7,'#191a32');r(0,36,480,177,'#aa634e');\r\n for(let y=38;y<218;y+=6){for(let x=-35;x<480;){let w=24+Math.floor(rand()*46);r(x,y,w-1,5,['#c88862','#cf9169','#c38360','#d49a73'][Math.floor(rand()*4)]);x+=w}}\r\n const l='#f8d7a2';c.strokeStyle=l;c.lineWidth=2;c.strokeRect(17,44,446,166);\r\n c.beginPath();c.moveTo(240,44);c.lineTo(240,210);c.stroke();\r\n function arc(x,y,rad,a,b){c.beginPath();c.arc(x,y,rad,a,b);c.stroke()}\r\n arc(240,127,23,0,7);for(const left of [true,false]){let x=left?17:463; r(left?18:406,104,56,47,'#af715b');c.strokeRect(left?17:405,104,58,47);c.strokeStyle='#fffcde';arc(left?threePointArc.left:threePointArc.right,threePointArc.y,threePointArc.radius,left?-1.57:1.57,left?1.57:4.71);c.strokeStyle=l;arc(left?75:405,127,23,0,7)}\r\n for(let i=0;i<12;i++){r(i*40,216,39,7,i%2?'#303958':'#465778');r(i*40,224,40,26,'#252239')}\r\n for(let i=0;i<96;i++){let x=i*5,y=228+Math.floor(rand()*13);r(x,y,4,4,'#a78070');r(x-1,y+4,6,8,['#59465e','#495377','#755161'][Math.floor(rand()*3)])}\r\n for(const x of [25,455]){r(x-2,113,4,27,'#584053');r(x-2,109,4,24,'#f9e9cf');let hx=x<100?x+7:x-7;r(hx-4,120,8,6,'#ffb266');r(hx-2,126,4,4,'#f5dabe')}\r\n}\r\nconst backdrop=document.createElement('canvas');backdrop.width=480;backdrop.height=250;court(backdrop.getContext('2d'));\r\nfunction paint(c,s,me,t){\r\n c.drawImage(backdrop,0,0);const order=s.p.map((p,i)=>({p,i})).sort((a,b)=>a.p.y-b.p.y);\r\n const kit=equippedItem('kit'),home=me>=0?s.p[me].team:0;\r\n for(const {p,i} of order){if(i===me){c.fillStyle='#b8ff65';c.fillRect(p.x-8,p.y+3,17,2);c.fillRect(p.x-2,p.y-30,5,2);c.fillRect(p.x,p.y-28,1,2)}pixelPlayer(c,p.x,p.y,p.card,!!p.team,.66,Math.sin(t*7+i)>.3?1:0,p.team===home&&kit.price?kit.colors:null)}\r\n const f=s.flight,ball=ballOnCourt(s),k=f?Math.min(1,f.t/f.d):0;let x=ball.x+(f?0:6),y=ball.y-(f?10+Math.sin(k*Math.PI)*29:5+Math.abs(Math.sin(t*7))*5);\r\n drawBall(c,x,y,equippedItem('ball').colors);\r\n}\r\nfunction drawBall(c,x,y,colors){\r\n c.fillStyle='#492937';c.fillRect(x-3,y-3,7,7);c.fillStyle=colors[0];c.fillRect(x-2,y-2,5,5);c.fillStyle=colors[1];c.fillRect(x,y-2,1,5);\r\n}\r\n\nconst collectionKey = activeAccount?'mgb.collection.'+activeAccount:'mini-krisi.collection.v1';\r\nfunction readCollection(fallback) {\r\n  try {\r\n    const saved = JSON.parse(localStorage.getItem(collectionKey));\r\n    if (saved && Number.isSafeInteger(saved.wins) && saved.wins >= 0 &&\r\n        Array.isArray(saved.owned) && Array.isArray(saved.opened)) return saved;\r\n  } catch {}\r\n  return fallback;\r\n}\r\nlet collection = readCollection(starterCollection());\r\nfunction changeCollection(update,operation) {\r\n  if(activeAccount)return accountChange(operation);\r\n  function commit() {\r\n    collection = readCollection(collection);\r\n    const reward = update(collection);\r\n    let warning = '';\r\n    try { localStorage.setItem(collectionKey, JSON.stringify(collection)); }\r\n    catch { warning = ' Η πρόοδος κρατιέται μόνο όσο είναι ανοιχτό το παιχνίδι.'; }\r\n    if (reward?.length) {\r\n      $('reward').textContent = 'Νέες κάρτες · ' + reward.map(i => roster[i].slice(0,2).join(' ')).join(', ');\r\n    }\r\n    if (warning) $('reward').textContent += warning;\r\n    renderCollection();\r\n  }\r\n  if (navigator.locks) return navigator.locks.request(collectionKey, commit);\r\n  commit();\r\n}\r\nfunction renderCollection() {\r\n  renderShop();\r\n  $('coins').textContent = availableCoins(collection) + ' νομίσματα · +10 ανά νίκη';\r\n  const milestones=packGoals(collection);\r\n  const next = milestones.find(m => collection.wins < m.wins);\r\n  $('owned').textContent = collection.owned.length + ' / ' + roster.length;\r\n  $('quest-progress').textContent = next ? collection.wins + ' / ' + next.wins + ' νίκες για το επόμενο φακελάκι' : collection.wins + ' νίκες · Ολοκλήρωσες την αποστολή!';\r\n  $('meter').max = next?.wins || milestones[milestones.length-1].wins;\r\n  $('meter').value = Math.min(collection.wins, $('meter').max);\r\n  $('packs').replaceChildren();\r\n  for (const m of milestones) {\r\n    const opened = collection.opened.includes(m.wins);\r\n    const b = document.createElement('button');\r\n    b.disabled = opened || collection.wins < m.wins || playing;\r\n    b.textContent = m.wins + ' νίκες · ' + (opened ? 'Ανοίχτηκε ✓' : (collection.wins >= m.wins ? 'Άνοιξε · ' : '') + m.cards + ' κάρτες');\r\n    b.onclick = () => changeCollection(state => openPack(state, m),{op:\"pack\",wins:m.wins});\r\n    $('packs').append(b);\r\n  }\r\n  [...$('cards').children].forEach((el,i) => {\r\n    const locked = !collection.owned.includes(i);\r\n    el.style.order = locked ? 1 : 0;\r\n    el.disabled = locked || playing || $('play').disabled;\r\n    el.classList.toggle('locked', locked);\r\n    el.querySelector('small').textContent = (locked ? '🔒 ' : '') + '#' + roster[i][2] + ' · ' + roster[i][0];\r\n  });\r\n}\r\nwindow.addEventListener('storage', e => {\r\n  if (e.key === collectionKey) {collection = readCollection(collection);renderCollection();}\r\n});\r\n\nconst $=id=>document.getElementById(id);\r\nlet squad=collection.owned.slice(0,3),card=squad[0],s=newGame(),me=0,playing=false,online=null,keys=new Set(),action='',last=performance.now(),generation=0;\r\nlet nick='',humanNames={},switchRequested=false;\r\ntry{$('nickname').value=localStorage.getItem('mini-krisi.nickname')||''}catch{}\r\nfunction switchPlayer(){\r\n if(!playing)return;\r\n if(online){switchRequested=true;return}\r\n me=manuallySwitch(s,me,[]);humanNames={[me]:nick};scoreboard();\r\n}\r\nconst ctx=$('arena').getContext('2d');ctx.imageSmoothingEnabled=false;\r\nfunction select(n){if(!collection.owned.includes(n))return;squad=[n,...squad.filter(id=>id!==n)].slice(0,3);card=n;$('squad').textContent=squad.map(id=>roster[id][1]).join(' · ');[...$('cards').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)));if(!playing)squad.forEach((id,i)=>s.p[i].card=id)}\r\nroster.forEach((p,i)=>{const b=document.createElement('button');b.className='card';b.innerHTML='<canvas width=\"30\" height=\"38\"></canvas><div><small>#'+p[2]+' · '+p[0]+'</small><strong>'+p[1]+'</strong></div><div class=\"stats\">'+['PACE','ΣΟΥΤ','ΠΑΣΑ'].map((l,j)=>'<span>'+l+' <b>'+p[j+3]+'</b></span>').join('')+'</div>';pixelPlayer(b.firstChild.getContext('2d'),14,36,i,false,.87);b.onclick=()=>select(i);$('cards').append(b)});select(card);renderCollection();\r\nfunction input(){const pressed=new Set([...keys,...heldTouches.values()]);let x=Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft')),y=Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-Number(pressed.has('KeyW')||pressed.has('ArrowUp'));let act=action;action='';const swap=switchRequested;switchRequested=false;return {x,y,act,switchPlayer:swap}}\r\nconst moves={Space:'shoot',KeyE:'pass',KeyF:'steal'};\r\nonkeydown=e=>{if(document.querySelector('dialog[open]'))return;if(playing&&e.code===\"KeyQ\"){if(!e.repeat)switchPlayer();return}if(playing&&(['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','KeyD','KeyS','KeyA','KeyW',...Object.keys(moves)].includes(e.code))){e.preventDefault();keys.add(e.code);if(!e.repeat&&moves[e.code])action=moves[e.code]}};onkeyup=e=>keys.delete(e.code);\r\nconst heldTouches=new Map();\r\nconst directionPad=document.querySelector('.direction-pad');\r\nfunction updateDirection(event){\r\n const button=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-dir]');\r\n heldTouches.set(event.pointerId,button?.dataset.dir);\r\n paintDirections();\r\n}\r\nfunction paintDirections(){\r\n const held=new Set(heldTouches.values());\r\n for(const button of directionPad.querySelectorAll('button'))button.classList.toggle('held',held.has(button.dataset.dir));\r\n}\r\ndirectionPad.onpointerdown=event=>{\r\n if(!playing)return;\r\n event.preventDefault();\r\n directionPad.setPointerCapture(event.pointerId);\r\n updateDirection(event);\r\n};\r\ndirectionPad.onpointermove=event=>{if(heldTouches.has(event.pointerId))updateDirection(event)};\r\nfunction releaseDirection(event){heldTouches.delete(event.pointerId);paintDirections()}\r\ndirectionPad.onpointerup=directionPad.onpointercancel=directionPad.onlostpointercapture=releaseDirection;\r\nfunction clearControls(){heldTouches.clear();keys.clear();action='';paintDirections()}\r\nonblur=clearControls;\r\ndocument.addEventListener('visibilitychange',()=>{if(document.hidden)clearControls()});\r\nfor(const button of document.querySelectorAll('[data-act]')){\r\n button.onpointerdown=event=>{if(playing){event.preventDefault();action=button.dataset.act}};\r\n button.onclick=event=>{if(playing && event.detail===0)action=button.dataset.act};\r\n}\r\nconst swapButton=$('swap'),swapName=document.createElement('small');\r\nswapButton.append(swapName);swapButton.onclick=switchPlayer;\r\nasync function api(path,data){\r\n if(window.MATCH_SERVER!==undefined){\r\n  if(!window.MATCH_SERVER)throw Error('Multiplayer server is not configured');\r\n  path=new URL(path,window.MATCH_SERVER).href;\r\n }\r\n const res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(3500)});if(!res.ok)throw Error(res.status);return res.json()}\r\nfunction finish(message){if(typeof online?.room==='string')friendsCall('dismiss',{room:online.room}).catch(()=>{});playing=false;$('nickname').disabled=false;generation++;if(online)api('/leave',{room:online.room,token:online.token}).catch(()=>{});online=null;clearControls();$('status').textContent=message;$('play').textContent='▶ PLAY';document.body.classList.remove('playing');[...$('cards').children].forEach((b,i)=>b.disabled=!collection.owned.includes(i));renderCollection()}\r\nfunction scoreboard(){\r\n const name='Ελέγχεις: '+roster[s.p[me].card].slice(0,2).join(' ');\r\n if($('controlled-player').textContent!==name)$('controlled-player').textContent=name;\r\n const shot=s.lastShot;\r\n const notice=shot&&shot.time-s.time<2.5?(shot.points?'+'+shot.points+' · Καλάθι':'Άστοχο σουτ'):'';\r\n if($('shot-result').textContent!==notice)$('shot-result').textContent=notice;\r\n const time=Math.ceil(s.time);\r\n const next=closestTeammate(s,me,Object.keys(humanNames).map(Number));\r\n swapButton.disabled=next===me;\r\n const label=next===me?'Όλοι online':roster[s.p[next].card][1];\r\n if(swapName.textContent!==label)swapName.textContent=label;\r\n const myTeam=s.p[me].team,opposing=1-myTeam;\r\n const rival=Object.entries(humanNames).find(([slot])=>s.p[Number(slot)].team===opposing);\r\n const opponent=rival?.[1]||online?.opponentName||roster[s.p[opposing*3].card][1];\r\n $('hud').textContent=nick+'   '+s.score[myTeam]+' – '+s.score[opposing]+'   '+opponent;\r\n $('clock').textContent=(s.overtime?'Παράταση '+s.overtime+' · ':'')+Math.floor(time/60)+':'+String(time%60).padStart(2,'0');\r\n}\r\nfunction result(){if(!playing)return;scoreboard();if(s.score[s.p[me].team]>s.score[1-s.p[me].team])changeCollection(addWin,{op:\"win\"});finish(s.score[0]===s.score[1]?'Ισοπαλία!':s.score[s.p[me].team]>s.score[1-s.p[me].team]?'Η ομάδα σου κέρδισε!':'Η ομάδα σου έχασε.')}\r\nasync function sync(gen){if(gen!==generation||!online)return;try{const packet=await api('/move',{room:online.room,token:online.token,...input()});if(gen!==generation)return;s=packet.s;me=packet.slot;humanNames=packet.names||{[me]:nick};if(typeof online.room==='string' && !packet.waiting && packet.count<2){finish('Ο φίλος αποχώρησε από τον αγώνα.');return}$('status').textContent=packet.waiting?'Αναμονή για τον φίλο σου…':'Στόχος '+(me<3?'δεξιά':'αριστερά');if(gameOver(s)){result();return}setTimeout(()=>sync(gen),55)}catch{if(gen===generation){if(typeof online?.room==='string'){finish('Διακόπηκε η σύνδεση με τον αγώνα φίλων.');return}online=null;humanNames={[me]:nick};$('status').textContent='Χάθηκε η σύνδεση · Συνέχεια τοπικά'}}}\r\n$('play').onclick=()=>startMatch();\r\nasync function startMatch(duel){if(playing){finish('Ο αγώνας έκλεισε');return}nick=$('nickname').value.trim().slice(0,24)||'Παίκτης';try{localStorage.setItem('mini-krisi.nickname',nick)}catch{}switchRequested=false;humanNames={0:nick};$('nickname').disabled=true;const gen=++generation;$('play').disabled=true;[...$('cards').children].forEach(b=>b.disabled=true);$('status').textContent='Αναζήτηση παικτών…';s=newGame();squad.forEach((id,i)=>s.p[i].card=id);me=0;try{if(location.protocol==='file:')throw Error();if(!duel)await registerName().catch(()=>{});online=await api('/join',{card,name:nick,squad,...(duel?{room:duel.room,key:profileKey}:{})});if(duel)online.opponentName=duel.opponent.name;s=online.s;me=online.slot;humanNames=online.names||{[me]:nick}}catch{online=null;if(duel){$('play').disabled=false;finish('Αδυναμία σύνδεσης στον αγώνα φίλων.');return}$('status').textContent='Στόχος δεξιά'}playing=true;action='';document.body.classList.add('playing');if(matchMedia('(pointer:coarse),(max-width:780px),(max-height:540px)').matches)$('arena').closest('section').scrollIntoView({block:'start'});$('play').textContent='Έξοδος από τον αγώνα';$('play').disabled=false;renderCollection();if(online)sync(gen)};\r\nfunction frame(now){let dt=Math.min(.05,(now-last)/1000);last=now;if(playing){if(!online){const user={slot:me,input:input()};advanceGame(s,[user],dt);if(me!==user.slot){me=user.slot;humanNames={[me]:nick}}}scoreboard();if(gameOver(s))result()}paint(ctx,s,playing?me:-1,now/1000);requestAnimationFrame(frame)}requestAnimationFrame(frame);\r\n\nlet profileKey='';\r\ntry{\r\n profileKey=activeAccount||localStorage.getItem('mgb-friends-key')||crypto.randomUUID();\r\n if(!activeAccount)localStorage.setItem('mgb-friends-key',profileKey);\r\n}catch{}\r\nconst friendsDialog=$('friends-dialog');\r\nlet friendsState=null,searchResults=[],socialBusy=false,refreshTimer,searchTerm='';\r\nconst friendsCall=(op,fields={})=>api('/friends',{op,key:profileKey,...fields});\r\nfunction registerName(){return friendsCall('profile',{name:$('nickname').value.trim().slice(0,24)||'Παίκτης'})}\r\nfunction identify(person){return person.name+' · #'+person.id.slice(0,6)}\r\nfunction socialRow(person,buttons=[]){\r\n const row=document.createElement('div');row.className='friend-row';\r\n const name=document.createElement('span');name.textContent=identify(person);row.append(name);\r\n for(const [text,op] of buttons){\r\n  const button=document.createElement('button');button.textContent=text;button.disabled=!op;\r\n  if(op)button.onclick=()=>runSocial(op,person.id);\r\n  row.append(button);\r\n }\r\n return row;\r\n}\r\nfunction showRows(id,rows,empty){\r\n const box=$(id);box.replaceChildren(...rows);\r\n if(!rows.length)box.textContent=empty;\r\n}\r\nfunction drawFriends(){\r\n const st=friendsState;if(!st)return;\r\n $('friend-id').textContent='Το προφίλ σου · '+identify(st.self);\r\n showRows('search-results',searchResults.map(p=>{\r\n  const has=list=>list.some(a=>a.id===p.id);\r\n  const action=has(st.friends)?['Φίλοι',null]:has(st.requests)?['Αποδοχή','accept']:has(st.sent)?['Στάλθηκε',null]:['Προσθήκη','request'];\r\n  return socialRow(p,[action])\r\n }),searchTerm?'Κανένα αποτέλεσμα':'');\r\n showRows('incoming',st.requests.map(p=>socialRow(p,[['Αποδοχή','accept'],['Απόρριψη','decline']])),'Κανένα αίτημα');\r\n showRows('friend-list',st.friends.map(p=>socialRow(p,[st.invited.some(a=>a.id===p.id)?['Πρόσκληση στάλθηκε',null]:['Πρόσκληση 3v3','invite']])),'Δεν έχεις προσθέσει φίλους ακόμα.');\r\n showRows('invites',st.invites.map(p=>socialRow(p,[['Παίζουμε','play'],['Άλλη φορά','declineGame']])),'Καμία πρόσκληση');\r\n $('enter-duel').hidden=!st.duel;\r\n if(st.duel)$('enter-duel').textContent='Μπες στον αγώνα με '+st.duel.opponent.name;\r\n}\r\nasync function runSocial(op,target){\r\n if(socialBusy)return;\r\n if(playing&&op==='play'){$('friend-note').textContent='Ολοκλήρωσε τον τρέχοντα αγώνα για να μπεις στην πρόσκληση.';return}\r\n socialBusy=true;\r\n try{\r\n  friendsState=await friendsCall(op,{target});drawFriends();\r\n  $('friend-note').textContent=({request:'Το αίτημα στάλθηκε.',accept:'Είστε πλέον φίλοι.',invite:'Η πρόσκληση στάλθηκε.'})[op]||'';\r\n  if(op==='play'&&friendsState.duel)await enterDuel();\r\n }catch{$('friend-note').textContent='Η ενέργεια δεν ολοκληρώθηκε. Ανανέωσε τη λίστα και δοκίμασε ξανά.'}finally{socialBusy=false}\r\n}\r\nasync function refreshSocial(){\r\n if(!friendsDialog.open||socialBusy)return;\r\n try{const state=await friendsCall('state');if(!socialBusy&&JSON.stringify(state)!==JSON.stringify(friendsState)){friendsState=state;drawFriends()}}\r\n catch{$('friend-note').textContent='Η σύνδεση διακόπηκε. Η λίστα θα ανανεωθεί αυτόματα.'}\r\n}\r\nasync function openFriends(){\r\n clearControls();\r\n friendsDialog.showModal();$('friend-note').textContent='Σύνδεση…';\r\n try{friendsState=await registerName();drawFriends();$('friend-note').textContent='';clearInterval(refreshTimer);refreshTimer=setInterval(refreshSocial,2500)}\r\n catch{$('friend-note').textContent='Το Friends χρειάζεται σύνδεση στον διακομιστή του παιχνιδιού.'}\r\n};\r\nfor(const id of ['friends-open','lobby-friends','court-friends'])$(id).onclick=openFriends;\r\n$('friends-close').onclick=()=>friendsDialog.close();\r\nfriendsDialog.onclose=()=>clearInterval(refreshTimer);\r\n$('friend-search').onsubmit=async e=>{\r\n e.preventDefault();searchTerm=$('friend-query').value.trim();\r\n try{const r=await friendsCall('search',{query:searchTerm});searchResults=r.results;drawFriends()}\r\n catch{$('friend-note').textContent='Δεν ολοκληρώθηκε η αναζήτηση.'}\r\n};\r\nasync function enterDuel(){\r\n const duel=friendsState?.duel;if(!duel||playing||$('play').disabled)return;\r\n friendsDialog.close();await startMatch(duel);\r\n}\r\n$('enter-duel').onclick=enterDuel;\r\n\ninitAccounts();initializeShop();</script></html>\r\n";
export default {async fetch(req,env){if(new URL(req.url).pathname==="/")return new Response(page,{headers:{"Content-Type":"text/html; charset=utf-8"}});if(new URL(req.url).pathname==="/account")return accountApi(req,env.BUCKET);if(new URL(req.url).pathname==="/shop")return billing(req,env.BUCKET,env);return match(req,env.BUCKET)}}