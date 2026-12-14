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
