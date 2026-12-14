const $=id=>document.getElementById(id);
let squad=collection.owned.slice(0,3),card=squad[0],s=newGame(),me=0,playing=false,online=null,keys=new Set(),action='',last=performance.now(),generation=0;
let nick='',humanNames={},switchRequested=false;
try{$('nickname').value=localStorage.getItem('mini-krisi.nickname')||''}catch{}
function switchPlayer(){
 if(!playing)return;
 if(online){switchRequested=true;return}
 me=manuallySwitch(s,me,[]);humanNames={[me]:nick};scoreboard();
}
const ctx=$('arena').getContext('2d');ctx.imageSmoothingEnabled=false;
function select(n){if(!collection.owned.includes(n))return;squad=[n,...squad.filter(id=>id!==n)].slice(0,3);card=n;$('squad').textContent=squad.map(id=>roster[id][1]).join(' · ');[...$('cards').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)));if(!playing)squad.forEach((id,i)=>s.p[i].card=id)}
roster.forEach((p,i)=>{const b=document.createElement('button');b.className='card';b.innerHTML='<canvas width="30" height="38"></canvas><div><small>#'+p[2]+' · '+p[0]+'</small><strong>'+p[1]+'</strong></div><div class="stats">'+['PACE','ΣΟΥΤ','ΠΑΣΑ'].map((l,j)=>'<span>'+l+' <b>'+p[j+3]+'</b></span>').join('')+'</div>';pixelPlayer(b.firstChild.getContext('2d'),14,36,i,false,.87);b.onclick=()=>select(i);$('cards').append(b)});select(card);renderCollection();
function input(){const pressed=new Set([...keys,...heldTouches.values()]);let x=Number(pressed.has('KeyD')||pressed.has('ArrowRight'))-Number(pressed.has('KeyA')||pressed.has('ArrowLeft')),y=Number(pressed.has('KeyS')||pressed.has('ArrowDown'))-Number(pressed.has('KeyW')||pressed.has('ArrowUp'));let act=action;action='';const swap=switchRequested;switchRequested=false;return {x,y,act,switchPlayer:swap}}
const moves={Space:'shoot',KeyE:'pass',KeyF:'steal'};
onkeydown=e=>{if(document.querySelector('dialog[open]'))return;if(playing&&e.code==="KeyQ"){if(!e.repeat)switchPlayer();return}if(playing&&(['ArrowLeft','ArrowUp','ArrowDown','ArrowRight','KeyD','KeyS','KeyA','KeyW',...Object.keys(moves)].includes(e.code))){e.preventDefault();keys.add(e.code);if(!e.repeat&&moves[e.code])action=moves[e.code]}};onkeyup=e=>keys.delete(e.code);
const heldTouches=new Map();
const directionPad=document.querySelector('.direction-pad');
function updateDirection(event){
 const button=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-dir]');
 heldTouches.set(event.pointerId,button?.dataset.dir);
 paintDirections();
}
function paintDirections(){
 const held=new Set(heldTouches.values());
 for(const button of directionPad.querySelectorAll('button'))button.classList.toggle('held',held.has(button.dataset.dir));
}
directionPad.onpointerdown=event=>{
 if(!playing)return;
 event.preventDefault();
 directionPad.setPointerCapture(event.pointerId);
 updateDirection(event);
};
directionPad.onpointermove=event=>{if(heldTouches.has(event.pointerId))updateDirection(event)};
function releaseDirection(event){heldTouches.delete(event.pointerId);paintDirections()}
directionPad.onpointerup=directionPad.onpointercancel=directionPad.onlostpointercapture=releaseDirection;
function clearControls(){heldTouches.clear();keys.clear();action='';paintDirections()}
onblur=clearControls;
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearControls()});
for(const button of document.querySelectorAll('[data-act]')){
 button.onpointerdown=event=>{if(playing){event.preventDefault();action=button.dataset.act}};
 button.onclick=event=>{if(playing && event.detail===0)action=button.dataset.act};
}
const swapButton=$('swap'),swapName=document.createElement('small');
swapButton.append(swapName);swapButton.onclick=switchPlayer;
async function api(path,data){
 if(window.MATCH_SERVER!==undefined){
  if(!window.MATCH_SERVER)throw Error('Multiplayer server is not configured');
  path=new URL(path,window.MATCH_SERVER).href;
 }
 const res=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(3500)});if(!res.ok)throw Error(res.status);return res.json()}
function finish(message){if(typeof online?.room==='string')friendsCall('dismiss',{room:online.room}).catch(()=>{});playing=false;$('nickname').disabled=false;generation++;if(online)api('/leave',{room:online.room,token:online.token}).catch(()=>{});online=null;clearControls();$('status').textContent=message;$('play').textContent='▶ PLAY';document.body.classList.remove('playing');[...$('cards').children].forEach((b,i)=>b.disabled=!collection.owned.includes(i));renderCollection()}
function scoreboard(){
 const name='Ελέγχεις: '+roster[s.p[me].card].slice(0,2).join(' ');
 if($('controlled-player').textContent!==name)$('controlled-player').textContent=name;
 const shot=s.lastShot;
 const notice=shot&&shot.time-s.time<2.5?(shot.points?'+'+shot.points+' · Καλάθι':'Άστοχο σουτ'):'';
 if($('shot-result').textContent!==notice)$('shot-result').textContent=notice;
 const time=Math.ceil(s.time);
 const next=closestTeammate(s,me,Object.keys(humanNames).map(Number));
 swapButton.disabled=next===me;
 const label=next===me?'Όλοι online':roster[s.p[next].card][1];
 if(swapName.textContent!==label)swapName.textContent=label;
 const myTeam=s.p[me].team,opposing=1-myTeam;
 const rival=Object.entries(humanNames).find(([slot])=>s.p[Number(slot)].team===opposing);
 const opponent=rival?.[1]||online?.opponentName||roster[s.p[opposing*3].card][1];
 $('hud').textContent=nick+'   '+s.score[myTeam]+' – '+s.score[opposing]+'   '+opponent;
 $('clock').textContent=(s.overtime?'Παράταση '+s.overtime+' · ':'')+Math.floor(time/60)+':'+String(time%60).padStart(2,'0');
}
function result(){if(!playing)return;scoreboard();if(s.score[s.p[me].team]>s.score[1-s.p[me].team])changeCollection(addWin,{op:"win"});finish(s.score[0]===s.score[1]?'Ισοπαλία!':s.score[s.p[me].team]>s.score[1-s.p[me].team]?'Η ομάδα σου κέρδισε!':'Η ομάδα σου έχασε.')}
async function sync(gen){if(gen!==generation||!online)return;try{const packet=await api('/move',{room:online.room,token:online.token,...input()});if(gen!==generation)return;s=packet.s;me=packet.slot;humanNames=packet.names||{[me]:nick};if(typeof online.room==='string' && !packet.waiting && packet.count<2){finish('Ο φίλος αποχώρησε από τον αγώνα.');return}$('status').textContent=packet.waiting?'Αναμονή για τον φίλο σου…':'Στόχος '+(me<3?'δεξιά':'αριστερά');if(gameOver(s)){result();return}setTimeout(()=>sync(gen),55)}catch{if(gen===generation){if(typeof online?.room==='string'){finish('Διακόπηκε η σύνδεση με τον αγώνα φίλων.');return}online=null;humanNames={[me]:nick};$('status').textContent='Χάθηκε η σύνδεση · Συνέχεια τοπικά'}}}
$('play').onclick=()=>startMatch();
async function startMatch(duel){if(playing){finish('Ο αγώνας έκλεισε');return}nick=$('nickname').value.trim().slice(0,24)||'Παίκτης';try{localStorage.setItem('mini-krisi.nickname',nick)}catch{}switchRequested=false;humanNames={0:nick};$('nickname').disabled=true;const gen=++generation;$('play').disabled=true;[...$('cards').children].forEach(b=>b.disabled=true);$('status').textContent='Αναζήτηση παικτών…';s=newGame();squad.forEach((id,i)=>s.p[i].card=id);me=0;try{if(location.protocol==='file:')throw Error();if(!duel)await registerName().catch(()=>{});online=await api('/join',{card,name:nick,squad,...(duel?{room:duel.room,key:profileKey}:{})});if(duel)online.opponentName=duel.opponent.name;s=online.s;me=online.slot;humanNames=online.names||{[me]:nick}}catch{online=null;if(duel){$('play').disabled=false;finish('Αδυναμία σύνδεσης στον αγώνα φίλων.');return}$('status').textContent='Στόχος δεξιά'}playing=true;action='';document.body.classList.add('playing');if(matchMedia('(pointer:coarse),(max-width:780px),(max-height:540px)').matches)$('arena').closest('section').scrollIntoView({block:'start'});$('play').textContent='Έξοδος από τον αγώνα';$('play').disabled=false;renderCollection();if(online)sync(gen)};
function frame(now){let dt=Math.min(.05,(now-last)/1000);last=now;if(playing){if(!online){const user={slot:me,input:input()};advanceGame(s,[user],dt);if(me!==user.slot){me=user.slot;humanNames={[me]:nick}}}scoreboard();if(gameOver(s))result()}paint(ctx,s,playing?me:-1,now/1000);requestAnimationFrame(frame)}requestAnimationFrame(frame);
