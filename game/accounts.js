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
