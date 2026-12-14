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
