function equippedItem(type){return merchandise.find(p=>p.type===type&&p.id===collection.shop?.[type])||merchandise.find(p=>p.type===type)}
let shelf='ball',cashAvailable=false,shopBusy=false;
async function shopBuy(item){
 if(shopBusy)return;
 shopBusy=true;
 try{
  if(item.type!=='player'&&(hasItem(collection,item)||availableCoins(collection)>=item.price)){
   await changeCollection(state=>{if(equipItem(state,item))$('shop-note').textContent='Επιλέχθηκε: '+item.name;else $('shop-note').textContent='Δεν επαρκούν τα νομίσματα.'},{op:'equip',item:item.id});
  }else if(cashAvailable){
   const result=await api('/shop',{op:'buy',key:profileKey,item:item.id});
   if(result.paid)await changeCollection(state=>{equipItem(state,item,true)},{op:'redeem',item:item.id});
   else if(result.url && new URL(result.url).origin==='https://checkout.stripe.com')location.assign(result.url);
   else $('shop-note').textContent='Η πληρωμή εκκρεμεί.';
  }
 }catch{$('shop-note').textContent='Αδυναμία σύνδεσης με το ταμείο. Δοκίμασε ξανά.'}
 finally{shopBusy=false;renderShop()}
}
function renderShop(){
 if(!$('shop-dialog').open)return;
 $('shop-balance').textContent=availableCoins(collection)+' νομίσματα';
 $('shop-items').replaceChildren();for(const product of merchandise.filter(p=>p.type===shelf)){
  const row=document.createElement('article'),preview=document.createElement('canvas'),name=document.createElement('strong'),button=document.createElement('button');
  preview.width=64;preview.height=44;const ctx=preview.getContext('2d');
  if(shelf==='ball'){ctx.scale(4,4);drawBall(ctx,8,6,product.colors)}else pixelPlayer(ctx,31,40,product.card??card,false,1,0,product.colors);
  name.textContent=product.name;const owned=hasItem(collection,product),equipped=shelf==='player'?owned:equippedItem(shelf).id===product.id;
  const cash=!owned&&(shelf==='player'||availableCoins(collection)<product.price);
  button.textContent=shelf==='player'&&owned?'Στη συλλογή':equipped?'Επιλεγμένο':owned?'Επιλογή':cash?'Αγορά · 5,99 €':'Αγορά · '+product.price+' νομ.';
  button.disabled=shopBusy||equipped||(cash&&!cashAvailable);button.onclick=()=>shopBuy(product);
  const info=document.createElement('small');info.textContent=shelf==='player'?(owned?'Διαθέσιμος για την τριάδα σου':'Φακελάκι ή άμεσο ξεκλείδωμα'+(cashAvailable?'':' · Πληρωμές μη διαθέσιμες')):cash?product.price+' νομ. · Λείπουν '+(product.price-availableCoins(collection))+(cashAvailable?'':' · Πληρωμές μη διαθέσιμες'):owned?'Στη συλλογή σου':product.price+' νομίσματα';
  row.append(preview,name,info,button);$('shop-items').append(row);
 }
 for(const tab of document.querySelectorAll('[data-shelf]'))tab.setAttribute('aria-pressed',String(tab.dataset.shelf===shelf));
}
async function openShop(returnItem){
 $('shop-dialog').showModal();$('shop-note').textContent='';renderShop();
 if(location.protocol==='file:'||window.MATCH_SERVER!==undefined||!profileKey)return;
 try{
  cashAvailable=(await api('/shop',{op:'available'})).enabled;
  if(cashAvailable){
   for(const item of merchandise.filter(p=>(p.price||p.type==='player')&&!hasItem(collection,p))){
    const status=await api('/shop',{op:'status',key:profileKey,item:item.id});
    if(status.paid)await changeCollection(state=>{equipItem(state,item,true);$('shop-note').textContent='Αγορά ολοκληρώθηκε: '+item.name},{op:'redeem',item:item.id});
   }
  }
 }catch{cashAvailable=false}
 renderShop();
}
function initializeShop(){
 for(const id of ['top-shop','shop-open'])$(id).onclick=()=>{clearControls();openShop()};
 $('shop-close').onclick=()=>$('shop-dialog').close();
 for(const tab of document.querySelectorAll('[data-shelf]'))tab.onclick=()=>{shelf=tab.dataset.shelf;renderShop()};
 const params=new URLSearchParams(location.search),returned=merchandise.find(p=>p.id===params.get('shop'));
 if(returned){shelf=returned.type;history.replaceState(null,'',location.pathname);openShop(returned)}
}
