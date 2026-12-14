function pixelPlayer(c,x,y,card,red=false,scale=1,step=0,palette=null){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
 const p=roster[card],skin=p[5],hair=p[6],edge='#20243a',kit=palette?.[0]||(red?'#eb5154':'#2868d0'),light=palette?.[1]||(red?'#ff8b71':'#76baff');
 const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 r(-8,-1,18,3,'#493852');r(-6,-8,5,8,edge);r(2,-8,5,8,edge);r(-5,-6,3,5,skin);r(3,-6,3,5,skin);r(-7,-2+step,6,3,'#f1e4ce');r(2,-2-step,7,3,'#f1e4ce');
 r(-7,-13,15,7,edge);r(-6,-14,13,6,kit);r(-8,-23,18,12,edge);r(-6,-23,14,12,kit);r(-9,-21,4,10,skin);r(8,-21,4,9,skin);r(-5,-23,2,11,light);r(-2,-24,7,3,skin);
 r(-6,-35,14,12,edge);r(-5,-34,12,10,skin);r(6,-31,3,4,skin);r(-6,-36,13,4,hair);r(-6,-33,3,5,hair);r(-4,-37,9,2,hair);r(3,-31,2,2,edge);r(1,-26,5,1,hair);
 c.fillStyle='#fff7e2';c.font='bold 7px monospace';c.textAlign='center';c.fillText(p[2],2,-14);c.restore();
}
function court(c){
 const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 let seed=73;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 r(0,0,480,250,'#2d2248');
 for(let i=0;i<80;i++){let x=i*7,y=rand()*18;r(x,y,6,32,'#443152');r(x+1,y+2,2,2,'#dc965e')}
 for(let row=0;row<3;row++)for(let i=0;i<60;i++){let x=i*8+(row%2)*3,y=10+row*7+Math.floor(rand()*3);r(x,y,4,4,['#937783','#bc8b73','#745d7c','#dbaf84'][Math.floor(rand()*4)]);r(x-1,y+4,6,3,['#506191','#795268','#91715c'][Math.floor(rand()*3)])}
 r(0,31,480,7,'#191a32');r(0,36,480,177,'#aa634e');
 for(let y=38;y<218;y+=6){for(let x=-35;x<480;){let w=24+Math.floor(rand()*46);r(x,y,w-1,5,['#c88862','#cf9169','#c38360','#d49a73'][Math.floor(rand()*4)]);x+=w}}
 const l='#f8d7a2';c.strokeStyle=l;c.lineWidth=2;c.strokeRect(17,44,446,166);
 c.beginPath();c.moveTo(240,44);c.lineTo(240,210);c.stroke();
 function arc(x,y,rad,a,b){c.beginPath();c.arc(x,y,rad,a,b);c.stroke()}
 arc(240,127,23,0,7);for(const left of [true,false]){let x=left?17:463; r(left?18:406,104,56,47,'#af715b');c.strokeRect(left?17:405,104,58,47);c.strokeStyle='#fffcde';arc(left?threePointArc.left:threePointArc.right,threePointArc.y,threePointArc.radius,left?-1.57:1.57,left?1.57:4.71);c.strokeStyle=l;arc(left?75:405,127,23,0,7)}
 for(let i=0;i<12;i++){r(i*40,216,39,7,i%2?'#303958':'#465778');r(i*40,224,40,26,'#252239')}
 for(let i=0;i<96;i++){let x=i*5,y=228+Math.floor(rand()*13);r(x,y,4,4,'#a78070');r(x-1,y+4,6,8,['#59465e','#495377','#755161'][Math.floor(rand()*3)])}
 for(const x of [25,455]){r(x-2,113,4,27,'#584053');r(x-2,109,4,24,'#f9e9cf');let hx=x<100?x+7:x-7;r(hx-4,120,8,6,'#ffb266');r(hx-2,126,4,4,'#f5dabe')}
}
const backdrop=document.createElement('canvas');backdrop.width=480;backdrop.height=250;court(backdrop.getContext('2d'));
function paint(c,s,me,t){
 c.drawImage(backdrop,0,0);const order=s.p.map((p,i)=>({p,i})).sort((a,b)=>a.p.y-b.p.y);
 const kit=equippedItem('kit'),home=me>=0?s.p[me].team:0;
 for(const {p,i} of order){if(i===me){c.fillStyle='#b8ff65';c.fillRect(p.x-8,p.y+3,17,2);c.fillRect(p.x-2,p.y-30,5,2);c.fillRect(p.x,p.y-28,1,2)}pixelPlayer(c,p.x,p.y,p.card,!!p.team,.66,Math.sin(t*7+i)>.3?1:0,p.team===home&&kit.price?kit.colors:null)}
 const f=s.flight,ball=ballOnCourt(s),k=f?Math.min(1,f.t/f.d):0;let x=ball.x+(f?0:6),y=ball.y-(f?10+Math.sin(k*Math.PI)*29:5+Math.abs(Math.sin(t*7))*5);
 drawBall(c,x,y,equippedItem('ball').colors);
}
function drawBall(c,x,y,colors){
 c.fillStyle='#492937';c.fillRect(x-3,y-3,7,7);c.fillStyle=colors[0];c.fillRect(x-2,y-2,5,5);c.fillStyle=colors[1];c.fillRect(x,y-2,1,5);
}
