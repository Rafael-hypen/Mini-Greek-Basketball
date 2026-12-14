const merchandise=[
 {id:'classic',type:'ball',name:'Κλασική',price:0,colors:['#ffae44','#be6236']},
 {id:'lagoon',type:'ball',name:'Λιμνοθάλασσα',price:40,colors:['#68f3dd','#166e85']},
 {id:'galaxy',type:'ball',name:'Γαλαξίας',price:90,colors:['#dd9bff','#704caf']},
 {id:'home',type:'kit',name:'Βασική εμφάνιση',price:0,colors:['#2868d0','#76baff']},
 {id:'emerald',type:'kit',name:'Σμαραγδί',price:60,colors:['#18835c','#a0ffaa']},
 {id:'gold',type:'kit',name:'Χρυσή πεντάδα',price:120,colors:['#d19830','#fff0a0']},
 {id:'lava',type:'ball',name:'Λάβα',price:140,colors:['#ff6944','#662649']},
 {id:'glacier',type:'ball',name:'Παγετώνας',price:180,colors:['#c9ffff','#428fc9']},
 {id:'eclipse',type:'ball',name:'Έκλειψη',price:240,colors:['#a69cff','#3d3066']},
 {id:'olive',type:'kit',name:'Κλαδί ελιάς',price:160,colors:['#72872d','#ebef92']},
 {id:'aegean',type:'kit',name:'Αιγαίο',price:210,colors:['#176d9c','#93f3fa']},
 {id:'purple',type:'kit',name:'Πορφύρα',price:280,colors:['#8e365f','#ffb9cf']},
 ...roster.map((p,card)=>({id:'player-'+card,type:'player',name:p[0]+' '+p[1],card,price:null})).filter(p=>!starters.includes(p.card))
];
