'use strict';
const ink='#17152c',white='#fff7dc',c=ctx;
function at(x,y,s=1,r=0,sy=s){
  c.save();c.translate(x,y);c.rotate(r);c.scale(s,sy)
}
function pop(){c.restore()}
function paint(f,b,w=3){
  if(f){c.fillStyle=f;c.fill()}
  if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke()}
}
function oval(x,y,w,h,f,b,l){
  c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);paint(f,b,l)
}
function box(x,y,w,h,r,f,b,l){
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);paint(f,b,l)
}
function poly(a,f,b,w){
  c.beginPath();c.moveTo(a[0],a[1]);
  for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
  if(f)c.closePath();paint(f,b,w)
}
function path(d,f,b,w=3){
  const p=new Path2D(d);
  if(f){c.fillStyle=f;c.fill(p)}
  if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke(p)}
}
function grad(y,h,...cols){
  const g=c.createLinearGradient(0,y,0,y+h);
  cols.forEach((f,i)=>g.addColorStop(i/(cols.length-1),f));return g
}
function glow(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function label(str,x,y,size,color=white,edge=null,w=4,limit=1400){
  c.textAlign='center';c.textBaseline='middle';c.font='1000 '+size+'px "Arial Black", "Trebuchet MS", system-ui, sans-serif';
  if(edge){c.lineWidth=w;c.strokeStyle=edge;c.strokeText(str,x,y,limit)}
  c.fillStyle=color;c.fillText(str,x,y,limit)
}
function star(x,y,r,f=gold,n=4,rot=0){
  const a=[];
  for(let j=0;j<n*2;j++){
    const t=j*Math.PI/n+rot,b=r*(j%2?.36:1);
    a.push(x+cos(t)*b,y+sin(t)*b)
  }
  poly(a,f)
}
function gem(x,y,s=1,col='#56fff1'){
  at(x,y,s);
  poly([-13,-4,-7,-11,7,-11,13,-4,0,12],col,ink,2.7);
  poly([-12,-4,12,-4,0,11],'#21318f66');
  poly([-6,-4,0,-10,6,-4,0,10],col);
  poly([-12,-4,-7,-10,0,-10,-6,-4],'#ffffff');
  pop()
}
function heart(x,y,s=1){
  at(x,y,s);path('M0 12 Q-20 -1 -10 -9 Q-5 -13 0 -7 Q6 -14 12 -7 Q17 0 0 12Z','#ff547c',ink,2.5);
  oval(-6,-5,3,2,'#ffe5d7');pop()
}
function sword(x,y,s,r){
  at(x,y,s,r);box(0,8,8,27,4,'#b25d34',ink);
  poly([-7,-4,-7,-38,0,-50,7,-38,7,-4],'#ebffff',ink);
  poly([0,-46,5,-36,5,-4,0,-4],'#80c6ef');
  box(0,0,30,8,4,'#ffbc39',ink);gem(0,0,.52);pop()
}
function eyes(x,y,col=ink){
  for(const i of [-1,1]){
    oval(x+i*10,y,3.6,6.7,col);oval(x+i*10-1,y-3,1.45,2,'#fff');
    oval(x+i*17,y+6,4.2,2.1,'#ff77758c')
  }
}
function hero(t,x,y,s,face=1,step=0,swing=0){
  const main=heroes[t][2],shade=['#2058b4','#7138c4','#207943','#aa254e'][t];
  at(x,y,s*face,0,s);
  // Boots and cloak
  path('M-14 -42 Q-20 -37 -33 -10 L-22 -12 L-21 -7 Q-5 -6 12 -15 L13 -41Z',shade,ink,3.6);
  for(let i of [-1,1])box(i*11,-7+sin(step)*i*4,19,13,5,'#553149',ink,3.5);
  c.translate(0,-abs(sin(step))*3);
  path('M-12 -43 L-21 -13 Q0 -6 21 -13 L14 -40Z',grad(-40,30,main,shade),ink,4);
  box(0,-18,36,7,2,'#6d3833',ink,2);box(1,-18,9,9,2,gold,ink,2);
  oval(-20,-25,7,8,'#ffc680',ink);
  if(t===0){
    path('M-32 -37 L-19 -41 L-6 -37 Q-4 -17 -19 -12 Q-34 -17 -32 -37Z','#ffc346',ink);
    path('M-28 -34 L-19 -37 L-10 -34 Q-10 -22 -19 -17 Q-29 -22 -28 -34Z','#347fed',ink,1.6);
    star(-19,-28,7,white)
  }
  if(t===1)path('M-26 -37 Q-39 -53 -23 -68 L22 -56 L26 -38 L17 -32 L5 -37Z','#f2eafa',ink);
  if(t===2)path('M-26 -60 L-25 -32 L-32 -22 Q-15 -19 -11 -35 L23 -39 L25 -60Z','#ee8033',ink);
  if(t===3)sword(-22,-23,.53,-1.9);
  // Head and hat
  if(t>=2){
    path('M-28 -43 Q-42 -68 -17 -86 L-26 -96 Q14 -99 28 -75 Q39 -55 25 -39 Q0 -21 -28 -43Z',grad(-95,60,main,shade),ink,4);
    path('M-23 -80 Q-6 -89 10 -84',null,'#ffffff65',4)
  }
  box(1,-53,53,43,19,t===3?'#352439':'#ffc383',ink,3.6);
  if(t===0){
    path('M-5 -78 Q-13 -102 -35 -84 L-31 -84 L-36 -70 Q-24 -80 -19 -77 L-14 -69Z','#fb415b',ink,4);
    path('M-32 -61 Q-30 -89 0 -88 Q30 -87 32 -59 L28 -37 L17 -34 L22 -59 Q3 -66 -23 -58 L-18 -34 L-29 -38Z',grad(-88,54,'#f0ffff','#8bc4f3','#4679cb'),ink,4);
    path('M-8 -87 L-6 -64 L0 -57 L6 -64 L9 -87Z','#ffbf36',ink,2.7);
    path('M-23 -72 Q-19 -79 -14 -79',null,'white',4);
    box(0,-66,67,9,4,'#c6edff',ink,3);gem(0,-68,.71,'#40dffe')
  }
  if(t===1){
    path('M-31 -65 Q-28 -85 5 -105 Q14 -111 25 -95 L13 -94 L23 -66Z',grad(-101,37,'#c596ff','#6639bd'),ink,4);
    path('M-26 -76 Q-5 -81 21 -76 L23 -66 L-30 -64Z','#ffab2b',ink,2);
    path('M-41 -60 Q-39 -72 0 -72 Q34 -72 40 -61 Q40 -55 24 -56 Q0 -63 -27 -56 Q-42 -54 -41 -60Z','#a268ed',ink,3);
    star(0,-73,10,gold,5,-1.57);oval(24,-94,5,5,gold,ink,2)
  }
  if(t===2){
    path('M-26 -52 Q-21 -74 1 -72 Q21 -73 26 -58 L11 -63 L13 -56 L0 -63 Q-10 -54 -26 -52Z','#ffb13a',ink);
    path('M-22 -70 Q-41 -79 -37 -98 Q-16 -96 -22 -70Z','#f9ed79',ink);
    poly([-31,-90,-20,-66],null,'#bf6a26',2)
  }
  eyes(4,-49,t===3?'#ffef85':ink);
  if(t===3){
    path('M-29 -42 Q-9 -34 26 -42 L22 -29 Q-4 -21 -28 -32Z','#ff4756',ink,3);
    path('M-24 -35 Q-39 -26 -48 -43 L-44 -30 L-48 -24 Q-33 -19 -24 -35Z','#ee234a',ink);
    gem(1,-75,.62,'#ffc243')
  }else path('M1 -40 Q4 -37 7 -40',null,'#843e31',1.8);
  at(25,-26,1,swing*1.05);
  if(!t)sword(4,0,1,.42);
  if(t===1){
    poly([-3,13,10,-42],null,ink,9);poly([-3,13,10,-42],null,'#d88435',4);
    oval(10,-42,12,12,gold,ink);gem(10,-42,.8,'#ff77ec');star(15,-49,7,'#fff')
  }
  if(t===2){
    path('M0 -29 L-5 0 L0 24',null,white,2);
    path('M-1 -29 Q30 -1 -1 24',null,ink,9);path('M-1 -29 Q30 -1 -1 24',null,'#ffba43',4);
    poly([-6,-2,21,-2],null,ink,3);poly([24,-2,16,-7,16,3],white,ink,2)
  }
  if(t===3)sword(3,1,.72,.92);
  oval(1,3,7,7,'#ffbd80',ink);
  pop();pop()
}

function critter(e){
  const t=e.type,b=e.phase+now*(t===1?10:5),f=e.face;
  const x=e.x,y=e.y;
  oval(x,y+e.r*.8,e.r*1.12,e.r*.42,'#090c2266');
  if(e.born>0){
    oval(x,y,26,12,'#471758aa','#feabff',3);star(x,y,14+sin(b*3)*7,'#ffeaff');return
  }
  const s=e.hit>0?1.12:1;
  at(x,y-abs(sin(b))*4,f*s,0,s);
  if(!t){
    path('M-21 10 Q-20 -17 -5 -18 Q13 -21 19 2 Q29 20 0 17 Q-22 18 -21 10Z',grad(-17,34,'#dcff70','#57df75','#1f9162'),ink,3);
    oval(-9,-10,6,3,'#fffebc')
  }
  if(t===1){
    for(const i of [-1,1]){
      at(i*8,0,i,sin(b)*.48*i,1);
      path('M0 -6 Q11 -24 26 -16 Q18 -12 20 -1 Q12 -4 9 6 L0 4Z','#a26cf2',ink);
      pop()
    }
    path('M-16 -3 L-16 -21 L-7 -14 L7 -14 L17 -22 L16 1 Q16 15 0 15 Q-16 15 -16 -3Z','#7044b8',ink);
    poly([-4,6,-1,11,1,6],'white')
  }
  if(t===2){
    box(0,10,36,25,9,'#af4f41',ink);
    box(0,-3,45,35,14,'#ffb253',ink);
    path('M-23 -5 Q-33 -26 -29 -29 L-15 -23 Q1 -30 13 -23 L28 -29 L22 -4Z','#dd5544',ink);
    oval(-8,-16,5,4,white);oval(9,-18,3,3,white);
    box(20,8,7,29,3,'#914939',ink);box(20,0,23,16,4,'#bfb2ad',ink)
  }
  if(t===4){
    path('M-20 18 L-19 -5 Q-18 -24 0 -24 Q19 -24 19 -5 L23 17 L13 12 L3 20 L-8 13Z',grad(-20,37,'#fff','#69f1ff','#5894e4'),ink);
    oval(0,1,16,10,'#393b6d');
    gem(0,-14,.48,'#ef73ff');
    for(const i of [-1,1])oval(i*7+1,1,4,6,'#f7fe78')
  }
  if(t===3){
    for(const i of [-1,1]){
      at(26*i,3,i,sin(b)*.19*i,1);
      path('M0 -6 Q8 -46 42 -45 L50 -10 Q28 -14 28 4 Q8 -6 5 16Z','#fc7060',ink,4);
      poly([6,-10,32,-36,26,-1],null,'#962d52',3);
      pop()
    }
    oval(-2,14,35,32,'#de3545',ink,4);oval(3,20,22,24,'#ffbf59',ink);
    for(const i of [-1,1]){
      oval(i*26,34,14,11,'#f35a42',ink);
      path('M'+(25*i)+' -21 q'+(20*i)+' -14 '+(12*i)+' -43 q'+(-6*i)+' 20 '+(-28*i)+' 20Z',gold,ink,4)
    }
    box(0,-14,78,65,28,grad(-46,65,'#ff9351','#ef3949'),ink,4);
    for(const i of [-1,1]){
      oval(i*17,-17,10,12,'#ffe682',ink);oval(i*17+1,-16,4,9,ink);
      poly([i*29,-31,i*8,-24],null,ink,5)
    }
    box(3,4,48,22,11,'#ffad68',ink);
    for(const i of [-1,1]){
      oval(3+i*9,3,3,4,'#8b3634');poly([3+i*16,14,3+i*10,15,3+i*14,22],white,ink,2)
    }
    poly([-14,-44,-19,-61,-7,-56,0,-68,8,-56,18,-62,14,-44],gold,ink);
    gem(0,-50,.56,'#ff4b83')
  }else if(t!==4){
    for(const i of [-1,1]){
      oval(i*7+1,1,2.9,4.4,ink);
      if(t)poly([i*11,-6,i*4,-3],null,ink,2.5)
    }
  }
  if(e.hit>0)star(0,0,20,'#fffff8aa');
  pop();
  if(t!==3&&e.hp<e.maxHP)meter(x,y-e.r-16,38,6,e.hp/e.maxHP,'#ff6460')
}
function telegraph(e){
  if(!e.wind)return;
  const p=1-e.wind/e.duration,f='#ff483b66',b='#ffb784';
  at(e.x,e.y,1,e.a);
  if(e.action==='rush'){
    box(110,0,234,2*e.r+12,15,f,b,2);box(110*p,0,221*p,2*e.r+10,14,'#ff62547c')
  }else if(e.action==='fan'||e.action==='bolt'){
    const a=e.action==='bolt'?.048:e.fanCount===5?.67:.38;
    c.beginPath();c.moveTo(0,0);c.arc(0,0,355,-a,a);c.closePath();paint(f,b,2)
  }else if(e.action==='nova'){
    for(let j=0;j<e.rays;j++){
      c.rotate(TAU/e.rays);
      poly([40,0,197,0],null,f,14);
      oval(56+p*108,0,5,5,b)
    }
  }else{
    const r=e.radius;
    oval(0,0,r,r,f,b,2);oval(0,0,r*p,r*p,null,'#ff624b',4)
  }
  pop();label('!',e.x,max(85,e.y-e.r-(e.type===3?48:29)),27,'#ffe270','#8e2232',5)
}
function projectileArt(s){
  at(s.x,s.y,1,s.a);
  if(!s.type){
    path('M-10 -33 Q32 0 -10 33 Q11 0 -10 -33Z','#c6ffff','#41cbff',2)
  }else if(s.type===1||s.type===4){
    const col=s.type===1?'#e366ff':'#ff5a2e';
    glow(0,0,21,col);poly([-27,0,0,-9,0,9],col);
    oval(0,0,10,10,col,s.type===1?'#fff':'#ffde62',2);star(0,0,8,'#fff4ac')
  }else{
    poly([-23,0,7,0],null,s.type===2?'#aeff66':'#ff9292',4);
    poly([11,0,-3,-6,-1,6],'#f4ffff',ink,1.5)
  }
  pop()
}
function scenic(menu){
  let seed=1320;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const theme=menu?0:room;
  const hues=[211,253,193,335,349],h=hues[theme];
  const tint=(l,s=27)=>'hsl('+h+' '+s+'% '+l+'%)';
  c.fillStyle=tint(14);c.fillRect(0,0,W,H);
  for(let j=0;j<H/61+1;j++)for(let i=-1;i<W/83+1;i++){
    const x=i*83+(j%2)*41,y=j*61;
    box(x,y,82,60,7,tint(23+rnd()*5));
    box(x,y-2,80,57,6,tint(28+rnd()*4));
    if(rnd()<.34)poly([x-21,y-30,x-12,y-18,x-15,y-14,x-11,y-10],null,'#12183745',2);
    for(let k=0;k<3;k++)oval(x+rnd()*68-34,y+rnd()*46-21,1+rnd()*4,1+rnd(),tint(25))
  }
  const wall=menu?H*.75:83;
  for(let j=0;j<wall/40;j++)for(let i=-1;i<W/96+1;i++){
    const x=i*96+(j%2)*48,y=wall-20-j*40;
    box(x,y,95,40,6,tint(15),ink,3);box(x,y-4,92,31,5,tint(23+rnd()*6));
    box(x,y-16,76,2,1,tint(36))
  }
  if(menu)for(let i=0;i<5;i++){
    const x=W*(.1+i*.2);
    box(x,H*.48,W*.15,H*.6,W*.075,'#0e162f',tint(15),15);
    box(x,H*.5,W*.125,H*.58,W*.06,grad(H*.15,H*.6,'#172039','#175a7f'))
  }
  for(let i=0;i<2;i++){
    const x=i?W-10:10;
    for(let j=0;j<=H/52+1;j++){
      box(x,j*52,28,51,5,tint(17),ink,2);box(x,j*52-5,24,38,3,tint(28))
    }
    for(let j=0;j<60;j++){
      const y=rnd()*H,d=rnd()*31;
      if(abs(y-H*.5)<H*.3&&d>15)continue;
      oval(i?W-d:d,y,4+rnd()*6,3+rnd()*5,theme<3?'#23605b':'#823648','#132337',1.6)
    }
  }
  for(let x=0;x<W+60;x+=56)box(x,H-6,55,24,4,tint(23),ink,2);
  const g=c.createRadialGradient(W/2,H*.54,H*.18,W/2,H*.54,W*.6);
  g.addColorStop(0,'#13112d00');g.addColorStop(1,'#080922b8');c.fillStyle=g;c.fillRect(0,0,W,H);
  if(menu){c.fillStyle='#10123488';c.fillRect(0,0,W,H)}
  else ornaments(theme,rnd)
}
function ornaments(theme,rnd){
  const accent=['#81d59b','#b494ff','#6efbff','#ff9f78','#ffbb49'][theme];
  // Recessed inlaid compass and chipped border stones.
  at(W/2,H*.56);
  c.globalAlpha=.14;
  for(const r of [78,88,144,149])oval(0,0,r,r,null,accent,3);
  for(let i=0;i<8;i++){
    c.rotate(TAU/8);poly([0,-135,18,-91,0,-103,-18,-91],accent);
    star(45,-109,9,accent)
  }
  star(0,0,75,accent,8);
  pop();
  for(let j=0;j<2;j++){
    at(j?W:0,0,j?-1:1,0,1);
    for(let n=0;n<4;n++){
      const y=92+n*(H-110)/3;
      box(13,y,41,62,6,'#23243c',ink,3);
      box(13,y-6,36,35,6,'#454569',ink,2);
      poly([-1,y-19,26,y-19,28,y-14,3,y-14],'#68739a');
      gem(13,y-5,.69,accent)
    }
    for(const yy of [114,H-17]){
      at(42,yy);
      glow(0,-8,85,accent+'48');
      if(!theme){
        for(let n=0;n<13;n++){
          at(rnd()*46-12,rnd()*14,.48+rnd()*.72,rnd()*1.8-.65);
          path('M0 0 Q-15 -12 0 -30 Q17 -12 0 0Z',n%2?'#397e63':'#4b9976','#172339',2);
          poly([0,0,0,-20],null,'#9dc861',2);pop()
        }
        for(let n=0;n<2;n++){
          box(n*19,-3,8,13,3,'#ffd697',ink,2);
          oval(n*19,-10,10,7,'#fa643d',ink,2);oval(n*19-3,-12,3,2,'#fffad6')
        }
      }else{
        for(let n=0;n<3;n++){
          at(n*13,0,n===1?1:.7,n*.44-.32);
          poly([0,0,-13,-30,-3,-48,10,-32,9,-8],accent,ink);
          poly([-3,-46,8,-31,7,-9,0,-3],'#2d206681');
          poly([-3,-45,-10,-29,-3,-24],'#ffffffe6');pop()
        }
      }
      pop()
    }
    // Hanging standards mark the entrance wall.
    const x=W*.117;
    poly([x-23,65,x+23,65,x+23,105,x,120,x-23,105],['#22585a','#513383','#245a81','#872d56','#923439'][theme],ink,3);
    poly([x-18,67,x-18,102,x,113,x+18,102,x+18,67],null,accent,2);
    star(x,88,12,accent,theme+4,-Math.PI/2);
    pop()
  }
}
function torch(x,y,s){
  at(x,y,s);glow(0,0,98+sin(now*6)*5,'#ff8b21ba');
  box(0,23,12,36,4,'#7e453e',ink);box(0,10,24,12,3,'#a35b32',ink);
  at(0,0,1,.06*sin(now*8),.95+.08*cos(now*7));
  path('M-3 6 Q-22 4 -11 -25 L-6 -15 Q4 -29 1 -42 Q23 -15 12 0 Q9 8 -3 6Z','#ff6d2b','#ffb32a',2);
  path('M0 6 Q-11 4 0 -17 Q14 5 0 6Z','#fff797');pop();pop()
}
