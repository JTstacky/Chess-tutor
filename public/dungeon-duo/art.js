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

const images={};
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const assetsReady=Promise.all(['heroes','beasts','icons',...rooms.map((_,i)=>'hall'+i)].map(name=>{
  const sprite=images[name]=new Image();
  sprite.src=name+'.webp';return sprite.decode()
}));
function sprite(sheet,row,pose,x,y,size){
  const im=images[sheet],n=im.width/4;
  c.drawImage(im,n*pose,n*row,n,n,x-size/2,y-size,size,size)
}
function icon(id,x,y,s){
  sprite('icons',floor(id/4),id%4,x,y+s*.47,s)
}
function gem(x,y,s=1){icon(8,x,y,34*s)}
function heart(x,y,s=1){icon(6,x,y,32*s)}
function hero(t,x,y,s,face=1,pose=0){
  at(x,y,face,0,1);sprite('heroes',t,pose,0,0,119*s);pop()
}
function portrait(t,x,y,r,col,side=1){
  oval(x,y,r+2,r+2,'#151429',ink,3);
  oval(x,y,r,r,grad(y-r,r*2,col,'#342242'),'#ffd983',2);
  c.save();c.clip();
  hero(t,x-side*r*.16,y+r*1.97,r*.032,side);pop()
}
// Register the foot pivot and ease into each new stance without fading the body.
function poseArt(p,sheet,pose,x,y,s,angle,lift){
  if(p.pose!==pose){
    p.old=p.pose??pose;p.pose=pose;p.switched=now;
    p.tiltFrom=p.tilt||0;p.liftFrom=p.lift||0;
  }
  const u=motion.matches?1:clamp((now-p.switched)/.09,0,1),blend=1-(1-u)**3;
  p.tilt=p.tiltFrom+(angle-p.tiltFrom)*blend;
  p.lift=p.liftFrom+(lift-p.liftFrom)*blend;
  at(x,y-p.lift,p.face,p.tilt*p.face,1);
  if(u<.55&&p.old!==pose){
    c.save();c.globalAlpha*=.24*(1-u/.55);
    sprite(sheet,p.type,p.old,0,0,s);pop()
  }
  sprite(sheet,p.type,pose,0,0,s);
  pop()
}
// Layered cel illustrations. Feet, horns and wings pivot independently.
function guardian(e,fall=0){
  const beetle=e.type===5,beat=motion.matches?0:sin(now*(e.wind>0?12:5)+e.phase);
  const brass=grad(-53,60,'#fff4ac','#ffc13d','#ad5529','#ffbc3c');
  at(e.x,e.y,e.face,-fall*.64*e.face,1);
  c.globalAlpha=1-fall;
  oval(0,19,40,12,'#0a0d2f80');
  c.translate(0,fall*24+(beetle?beat*2:beat*6)-6);
  if(beetle){
    for(let i=-1;i<=1;i++){
      at(i*25-6,11+4*beat*(i===0?-1:1),1,.14*i);
      path('M-10 0 Q-19 7 -14 23 L2 21 L9 0Z',grad(0,21,'#4ba588','#17434e'),ink,3);
      box(-5,14,19,6,3,brass,ink,2);pop()
    }
    path('M-42 6 Q-62 -20 -46 -38 Q-43 -25 -26 -25Z',brass,ink,3);
    path('M-46 8 Q-48 -44 -12 -49 Q23 -56 36 -9 L32 9 Q-9 25 -46 8Z',grad(-50,60,'#abffb4','#279a80','#0d3551'),ink,4);
    path('M-40 -14 Q-32 -41 -11 -42 L-23 -27Z','#b3ffd186');
    path('M-40 -5 Q-37 -32 -19 -40 M-17 -23 Q-14 -36 -5 -40',null,'#e2ffbdab',2.6);
    oval(-32,-26,4,2,'#fffee6');
    path('M-34 10 Q-30 -31 -9 -48 L0 -47 Q-20 -23 -18 14Z',brass,ink,2);
    path('M-45 3 Q-10 16 28 3 L36 10 Q-4 29 -47 10Z',brass,ink,3);
    for(const x of [-36,-21,-6])oval(x,12-(x+6)**2*.004,3,3,'#ffed8b','#673426',1);
    at(17,e.wind?-9:-4,1,e.hit>0?-.21:0);
    path('M-19 -16 L-28 -43 Q-5 -39 4 -25 L26 -47 Q30 -21 20 -9Z',brass,ink,3);
    path('M-22 -7 Q-22 -32 5 -29 Q30 -29 27 5 L6 24 L-19 12Z',grad(-31,55,'#baffc5','#229678','#113955'),ink,4);
    path('M-18 -8 L3 -2 L23 -10 L21 3 Q7 18 -15 6Z',ink);
    for(const x of [-5,14])oval(x,2,3.5,e.hit>0?1:5,'#ffef72');
    poly([-17,-12,2,-7,24,-15,23,-10,4,-1,-17,-7],brass,ink,1.4);
    path('M-14 -19 Q-7 -25 -1 -25 M10 -24 L16 -20',null,'#cfffc7',2);
    gem(2,-18,.52);pop()
  }else{
    // Moon owl with swept, jointed flight feathers.
    for(const i of [-1,1]){
      at(i*14,-12,i,i*(beat*.24-(e.wind?.55:0)),1);
      path('M0 -5 Q26 -8 55 -39 Q59 -17 43 -7 L52 -10 Q47 4 31 7 L40 8 Q29 24 0 14Z',grad(-29,48,'#a2fdff','#607be3','#4c287c'),ink,3);
      path('M4 -3 Q28 -9 50 -29 Q37 -6 8 4Z','#8ce6ff');
      path('M5 6 Q26 0 41 -4 Q28 9 8 11Z','#beb4ff');pop()
    }
    path('M-18 6 L-29 39 L-9 33 L1 46 L12 30 L26 36 L15 4Z',grad(7,33,'#7754c3','#97fdff'),ink,3);
    oval(0,3,25,26,grad(-22,44,'#2a1846','#8757c4'),ink,3);
    path('M-28 -18 L-32 -47 L-11 -36 Q0 -42 12 -36 L34 -48 L29 -10 Q22 8 2 9 Q-26 7 -28 -18Z',grad(-46,52,'#ab93ff','#57338c','#291756'),ink,3.5);
    for(const i of [-1,1]){
      at(i*13,-14,i,0,1);
      oval(0,0,14,15,'#c1fdff',ink,2);
      oval(1,0,9,e.hit>0?1:11,'#271749');
      if(e.hit<=0){oval(-2,-5,3,3,white);oval(5,4,1.7,2,'#76dbff')}
      poly([-12,-6,14,-19,16,-14,-9,-2],brass,ink,1.5);pop()
    }
    poly([-5,-6,6,-6,0,4],brass,ink,2);
    path('M-8 -45 Q0 -35 10 -47 Q11 -30 0 -29 Q-12 -29 -8 -45Z',brass,ink,2);
    path('M-18 10 Q-14 23 0 27 Q15 23 19 10 L15 20 Q0 38 -15 20Z',brass,ink,1.5);
    glow(0,16,22,'#90efffc2');star(0,16,10,'#92ffff')
  }
  pop();
  if(!fall&&!seal)meter(e.x,max(77,e.y-91),82,10,e.hp/e.maxHP,'#ff745d')
}
function critter(e){
  if(e.type>=5)return guardian(e);
  const t=e.type,b=e.phase+now*(t===1?13:9),x=e.x,y=e.y;
  const size=[77,84,91,195,83][t],flying=t===1||t===4;
  oval(x,y+e.r*.74,e.r*1.24,e.r*.46,'#06062183');
  if(e.born>.26){
    glow(x,y,49,'#db57ffbe');oval(x,y,32,13,'#3c115b','#ffb4ff',2.7);
    star(x,y,17+sin(b*3)*7,'#ffeaff');return
  }
  const action=e.dash>0||e.wind>0||e.turn>0&&e.cd>2.48||t===0&&players.some(q=>dist(e,q)<50);
  const run=(sin(b)+1)*.5,pose=e.hit>.01&&!e.wind?3:action?2:run>.47?1:0;
  const lift=motion.matches?0:run*(flying?9:5);
  const popIn=clamp(1-e.born/.27,0,1);
  const base=y+e.r*.85-(flying?6:0);
  if(e.enraged)glow(x,y,106,'#ff571881');
  poseArt(e,'beasts',pose,x,base,size*popIn,action?-.05:0,lift);
  if(e.hit>0){
    glow(x,y,40,'#fff9b2da');star(x+e.r*.48,y-4,12,'#fff9bd')
  }
  if(t!==3&&e.hp<e.maxHP)meter(x,max(73,y-e.r-31),43,8,e.hp/e.maxHP,'#ff6460')
}
function finishArt(e){
  const k=e.t/e.max,u=1-k;
  if(e.type>=5)return guardian(e,u);
  at(e.x,e.y+e.r*.7,e.face,-e.face*u*.59,1);
  c.globalAlpha=min(1,k*1.6);
  sprite(e.player?'heroes':'beasts',e.type,3,0,-(motion.matches?0:sin(u*Math.PI)*19),(e.player?84:[77,84,91,195,83][e.type])*(1-u*u*.76));
  pop()
}
function telegraph(e){
  if(!e.wind||e.action==='trap')return;
  const p=1-e.wind/e.duration,f='#ff332e83',b='#ffeca1';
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
  pop();label('!',e.x,max(84,e.y-e.r-(e.type===3?74:49)),27,'#ffe270','#8e2232',5)
}

function blade(x,y,s,r,col){
  at(x,y,s,r);
  poly([-17,0,-13,-5,-9,-3,-9,3,-13,5],gold,ink,2);
  poly([-9,-6,6,-4,21,0,-3,6,-9,4],col,ink,1.7);
  poly([-7,-4,4,-3,18,0,-6,1],white);pop()
}
function projectileArt(s){
  at(s.x,s.y,1,s.a);
  if(!s.type){
    glow(-3,0,45,'#4fcfff8a');
    path('M-17 -36 Q35 0 -17 36 Q7 0 -17 -36Z','#75f8ff','#0087ea',2);
    path('M-14 -34 Q25 0 -14 34',null,'#fffbe5',3)
  }else if(s.type===1||s.type===4){
    const col=s.type===1?'#a368ff':'#ff492e';
    glow(0,0,35,col);
    path('M-47 0 Q-12 -4 -9 -15 L-8 -10 Q15 -15 12 0 Q10 14 -3 11 L-27 8 L-18 5Z',col,s.type===1?'#ffe3ff':'#ffcd6b',2);
    star(0,0,11,'#fffedf',5,now*5);oval(0,0,4,4,'#fff')
  }else if(s.type===2){
    if(s.volley)c.scale(1.4,1.4);
    glow(-6,0,24,'#93ff4ea3');
    poly([-57,0,0,-4,14,0,0,4],'#b6ff7385');
    poly([-23,0,8,0],null,'#fffed2',3);
    poly([-17,0,-24,-6,-18,-6,-11,0,-18,6,-24,6],'#36e790',ink,1);
    poly([17,0,0,-7,3,0,0,7],'#97ff89','#0c563a',1.5)
  }else{
    poly([-48,0,-7,-6,8,0,-7,6],'#fa4f88c4');blade(0,0,.86,0,'#fd7898')
  }
  pop()
}
function spellArt(m){
  const u=1-m.t/m.max,k=min(m.t*4,1);
  c.save();c.globalAlpha=k;
  if(m.type===0){
    const r=m.radius;
    if(r>3){
      const g=c.createRadialGradient(m.x,m.y,r*.67,m.x,m.y,r);
      g.addColorStop(0,'#ffd42d00');g.addColorStop(1,'#ffd42d73');
      oval(m.x,m.y,r,r,g,'#ffb429',8);oval(m.x,m.y,r,r,null,'#fffacb',3);
      for(let i=0;i<14;i++){
        const a=i*TAU/14+u*.13;
        star(m.x+cos(a)*r,m.y+sin(a)*r,11,white)
      }
    }
  }else if(m.type===1){
    for(let i=1;i<m.path.length;i++){
      const a=m.path[i-1],b=m.path[i],points=[a.x,a.y];
      for(let j=1;j<11;j++){
        const t=j/11,v=motion.matches?0:round(u*9);
        points.push(a.x+(b.x-a.x)*t+14*cos(j*27+v),a.y+(b.y-a.y)*t+16*sin(j*16+v))
      }
      points.push(b.x,b.y);
      poly(points,null,'#417bff73',19);poly(points,null,'#20dfff',8);poly(points,null,'#eaffff',3);
      glow(b.x,b.y,63,'#70ecff');star(b.x,b.y,28,'#fff')
    }
  }else if(m.type===2){
    for(const i of [-1,0,1]){
      at(m.x,m.y,1,m.a+i*.108);
      const end=min(395,u*400),len=min(end,158);
      poly([end-len,0,end,-4,end+9,0,end,4],'#95ff66a1');star(end,0,10,'#eeff9c');pop()
    }
  }else{
    const orbit=m.target.type===3?94:68;
    oval(m.x,m.y,orbit+9,orbit+9,'#c116491f','#ff65ae',2);
    for(let i=0;i<4;i++){
      at(m.x,m.y,1,u*(motion.matches?2:9)+i*TAU/4);
      c.translate(orbit-68,0);
      path('M62 0 Q64 -48 10 -70 Q73 -53 73 0Z','#ff85b8');
      blade(67,0,1.14,1.57,'#ff6896');pop()
    }
  }
  pop()
}
