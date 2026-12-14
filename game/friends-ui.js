let profileKey='';
try{
 profileKey=activeAccount||localStorage.getItem('mgb-friends-key')||crypto.randomUUID();
 if(!activeAccount)localStorage.setItem('mgb-friends-key',profileKey);
}catch{}
const friendsDialog=$('friends-dialog');
let friendsState=null,searchResults=[],socialBusy=false,refreshTimer,searchTerm='';
const friendsCall=(op,fields={})=>api('/friends',{op,key:profileKey,...fields});
function registerName(){return friendsCall('profile',{name:$('nickname').value.trim().slice(0,24)||'Παίκτης'})}
function identify(person){return person.name+' · #'+person.id.slice(0,6)}
function socialRow(person,buttons=[]){
 const row=document.createElement('div');row.className='friend-row';
 const name=document.createElement('span');name.textContent=identify(person);row.append(name);
 for(const [text,op] of buttons){
  const button=document.createElement('button');button.textContent=text;button.disabled=!op;
  if(op)button.onclick=()=>runSocial(op,person.id);
  row.append(button);
 }
 return row;
}
function showRows(id,rows,empty){
 const box=$(id);box.replaceChildren(...rows);
 if(!rows.length)box.textContent=empty;
}
function drawFriends(){
 const st=friendsState;if(!st)return;
 $('friend-id').textContent='Το προφίλ σου · '+identify(st.self);
 showRows('search-results',searchResults.map(p=>{
  const has=list=>list.some(a=>a.id===p.id);
  const action=has(st.friends)?['Φίλοι',null]:has(st.requests)?['Αποδοχή','accept']:has(st.sent)?['Στάλθηκε',null]:['Προσθήκη','request'];
  return socialRow(p,[action])
 }),searchTerm?'Κανένα αποτέλεσμα':'');
 showRows('incoming',st.requests.map(p=>socialRow(p,[['Αποδοχή','accept'],['Απόρριψη','decline']])),'Κανένα αίτημα');
 showRows('friend-list',st.friends.map(p=>socialRow(p,[st.invited.some(a=>a.id===p.id)?['Πρόσκληση στάλθηκε',null]:['Πρόσκληση 3v3','invite']])),'Δεν έχεις προσθέσει φίλους ακόμα.');
 showRows('invites',st.invites.map(p=>socialRow(p,[['Παίζουμε','play'],['Άλλη φορά','declineGame']])),'Καμία πρόσκληση');
 $('enter-duel').hidden=!st.duel;
 if(st.duel)$('enter-duel').textContent='Μπες στον αγώνα με '+st.duel.opponent.name;
}
async function runSocial(op,target){
 if(socialBusy)return;
 if(playing&&op==='play'){$('friend-note').textContent='Ολοκλήρωσε τον τρέχοντα αγώνα για να μπεις στην πρόσκληση.';return}
 socialBusy=true;
 try{
  friendsState=await friendsCall(op,{target});drawFriends();
  $('friend-note').textContent=({request:'Το αίτημα στάλθηκε.',accept:'Είστε πλέον φίλοι.',invite:'Η πρόσκληση στάλθηκε.'})[op]||'';
  if(op==='play'&&friendsState.duel)await enterDuel();
 }catch{$('friend-note').textContent='Η ενέργεια δεν ολοκληρώθηκε. Ανανέωσε τη λίστα και δοκίμασε ξανά.'}finally{socialBusy=false}
}
async function refreshSocial(){
 if(!friendsDialog.open||socialBusy)return;
 try{const state=await friendsCall('state');if(!socialBusy&&JSON.stringify(state)!==JSON.stringify(friendsState)){friendsState=state;drawFriends()}}
 catch{$('friend-note').textContent='Η σύνδεση διακόπηκε. Η λίστα θα ανανεωθεί αυτόματα.'}
}
async function openFriends(){
 clearControls();
 friendsDialog.showModal();$('friend-note').textContent='Σύνδεση…';
 try{friendsState=await registerName();drawFriends();$('friend-note').textContent='';clearInterval(refreshTimer);refreshTimer=setInterval(refreshSocial,2500)}
 catch{$('friend-note').textContent='Το Friends χρειάζεται σύνδεση στον διακομιστή του παιχνιδιού.'}
};
for(const id of ['friends-open','lobby-friends','court-friends'])$(id).onclick=openFriends;
$('friends-close').onclick=()=>friendsDialog.close();
friendsDialog.onclose=()=>clearInterval(refreshTimer);
$('friend-search').onsubmit=async e=>{
 e.preventDefault();searchTerm=$('friend-query').value.trim();
 try{const r=await friendsCall('search',{query:searchTerm});searchResults=r.results;drawFriends()}
 catch{$('friend-note').textContent='Δεν ολοκληρώθηκε η αναζήτηση.'}
};
async function enterDuel(){
 const duel=friendsState?.duel;if(!duel||playing||$('play').disabled)return;
 friendsDialog.close();await startMatch(duel);
}
$('enter-duel').onclick=enterDuel;
