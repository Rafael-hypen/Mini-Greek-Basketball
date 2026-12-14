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
