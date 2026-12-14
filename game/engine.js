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
