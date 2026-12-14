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
