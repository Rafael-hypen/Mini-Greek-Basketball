let activeAccount='';
try{activeAccount=localStorage.getItem('mgb.active')||''}catch{}
let accountRevision=-1,accountWork=Promise.resolve();
function remembered(){
 try{return JSON.parse(localStorage.getItem('mgb.accounts')||'[]')}catch{return []}
}
function saveAccount(key,data){
 const list=remembered().filter(p=>p.key!==key);list.push({key,name:data.name});
 localStorage.setItem('mgb.accounts',JSON.stringify(list));
 localStorage.setItem('mgb.collection.'+key,JSON.stringify(data.progress));
 localStorage.setItem('mgb.active',key);location.reload();
}
async function accountChange(operation){
 if(!operation)return;
 const key=activeAccount,event=crypto.randomUUID();
 async function commit(){
  for(let i=0;i<2;i++)try{
   const data=await api('/account',{...operation,event,key});applyCloud(data);
   if(data.reward?.length)$('reward').textContent='Νέες κάρτες · '+data.reward.map(id=>roster[id].slice(0,2).join(' ')).join(', ');
   return;
  }catch{if(i)$('reward').textContent='Η αλλαγή δεν επιβεβαιώθηκε στον λογαριασμό. Έλεγξε τη σύνδεσή σου.'}
 }
 accountWork=accountWork.then(commit,commit);return accountWork;
}
function applyCloud(data){
 if(data.revision<accountRevision)return;
 accountRevision=data.revision;collection=data.progress;
 localStorage.setItem(collectionKey,JSON.stringify(collection));renderCollection();
 const list=remembered(),current=list.find(p=>p.key===activeAccount);
 if(current&&current.name!==data.name){current.name=data.name;localStorage.setItem('mgb.accounts',JSON.stringify(list))}
 $('profile-name').textContent=data.name;$('nickname').value=data.name;$('nickname').readOnly=true;
 if($('account-dialog').open)profileDetails();
}
function profileDetails(){
 const current=remembered().find(p=>p.key===activeAccount);
 $('account-summary').textContent=(current?.name||$('nickname').value.trim()||'Επισκέπτης')+' · '+collection.wins+' νίκες · '+availableCoins(collection)+' νομίσματα · '+collection.owned.length+' κάρτες';
 $('show-code').hidden=!current;$('account-code').textContent='';
 $('account-list').replaceChildren();for(const p of remembered()){
  const b=document.createElement('button');b.textContent=p.name+(p.key===activeAccount?' ✓':'');b.disabled=p.key===activeAccount;
  b.onclick=()=>accessAccount('get',p.key);$('account-list').append(b);
 }
}
async function accessAccount(op,key){
 if(playing||$('play').disabled)return;
 $('account-note').textContent='Σύνδεση…';
 try{
  await accountWork;
  const first=op==='create'&&!activeAccount&&!remembered().length;
  key=key||(first?profileKey:crypto.randomUUID());
  const name=$('new-account-name').value.trim();
  if(op==='create'&&!name){$('account-note').textContent='Γράψε όνομα για το προφίλ.';return}
  const data=await api('/account',{op,key,name,legacy:first?collection:undefined});
  saveAccount(key,data);
 }catch{$('account-note').textContent='Έλεγξε τον ιδιωτικό κωδικό και τη σύνδεση στον διακομιστή.'}
}
function initAccounts(){
 const local=remembered().find(p=>p.key===activeAccount);
 if(local){$('profile-name').textContent=local.name;$('nickname').value=local.name;$('nickname').readOnly=true}
 const editForm=$('rename-form'),editButton=$('edit-name'),field=$('edited-name');
 function toggleEdit(open){
  editForm.hidden=!open;editButton.setAttribute('aria-expanded',String(open));
  if(open){field.value=$('nickname').value;field.focus();field.select()}
 }
 editButton.onclick=()=>toggleEdit(editForm.hidden);
 $('cancel-name').onclick=()=>toggleEdit(false);
 editForm.onsubmit=async e=>{
  e.preventDefault();const name=field.value.trim();
  if(!name){$('account-note').textContent='Γράψε τουλάχιστον έναν χαρακτήρα.';field.focus();return}
  $('save-name').disabled=true;
  try{
   if(activeAccount){
    await accountWork;
    const data=await api('/account',{op:'rename',name,key:activeAccount,event:crypto.randomUUID()});
    applyCloud(data);
   }else{
    localStorage.setItem('mini-krisi.nickname',name);$('nickname').value=name;$('profile-name').textContent=name;
    registerName().catch(()=>{});profileDetails();
   }
   toggleEdit(false);$('account-note').textContent='Το όνομα αποθηκεύτηκε.';
  }catch{$('account-note').textContent='Δεν επιβεβαιώθηκε η αποθήκευση. Δοκίμασε ξανά.'}
  finally{$('save-name').disabled=false}
 };
 if(!activeAccount&&$('nickname').value)$('profile-name').textContent=$('nickname').value;
 function openProfile(edit){
  if(playing||$('play').disabled)return;
  profileDetails();$('account-note').textContent='';
  if(!$('account-dialog').open)$('account-dialog').showModal();
  toggleEdit(edit);
 }
 $('profile-open').onclick=()=>openProfile(false);
 $('lobby-rename').onclick=()=>openProfile(true);
 function openRenameLink(){if(location.hash==='#rename')openProfile(true)}
 window.addEventListener('hashchange',openRenameLink);
 openRenameLink();
 $('account-close').onclick=()=>$('account-dialog').close();
 $('account-create').onsubmit=e=>{e.preventDefault();accessAccount('create')};
 $('account-login').onsubmit=e=>{e.preventDefault();accessAccount('get',$('login-code').value.trim().toLowerCase())};
 $('show-code').onclick=()=>{$('account-code').textContent=$('account-code').textContent?'':activeAccount};
 const refresh=async()=>{if(activeAccount&&!document.hidden)try{applyCloud(await api('/account',{op:'get',key:activeAccount}))}catch{}};
 if(activeAccount){refresh();window.addEventListener('focus',refresh)}
 window.addEventListener('storage',e=>{if(e.key==='mgb.active'&&e.newValue!==activeAccount)location.reload()});
}
