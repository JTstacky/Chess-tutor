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
  c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px "Arial Black", "Trebuchet MS", system-ui, sans-serif';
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
  c.drawImage(litCel(sheet,p.type,pose),-s/2,-s,s,s);
  pop()
}
// Layered cel illustrations. Feet, horns and wings pivot independently.
function guardian(e,fall=0){
  const beetle=e.type===5,beat=motion.matches?0:sin(now*(e.wind>0?12:5)+e.phase);
  const brass=grad(-53,60,'#fff4ac','#ffc13d','#ad5529','#ffbc3c');
  at(e.x,e.y,e.face,-fall*.64*e.face,1);
  c.globalAlpha=1-fall;
  footing(0,19,39,!beetle);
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
  if(e.type>=5){guardian(e);if(e.hit>0)impact(e);return}
  const t=e.type,b=e.phase+now*(t===1?13:9),x=e.x,y=e.y;
  const size=[77,84,91,195,83][t],flying=t===1||t===4;
  footing(x,y+e.r*.74,e.r*1.22,flying);
  if(e.born>.26){
    glow(x,y,49,'#db57ffbe');oval(x,y,32,13,'#3c115b','#ffb4ff',2.7);
    star(x,y,17+sin(b*3)*7,'#ffeaff');return
  }
  const action=e.dash>0||e.wind>0||t===0&&players.some(q=>dist(e,q)<50);
  const run=(sin(b)+1)*.5,pose=e.hit>.01&&!(e.wind>0)?3:action?2:run>.47?1:0;
  const hold=e.wind>0?ease(1-e.wind/e.duration):0;
  const cooldown=t===3?(e.enraged?1.05:1.55):2.7;
  const land=e.action==='slam'&&e.wind<=0?ease(1-(cooldown-e.cd)/.26):0;
  if(land>0&&!motion.matches){
    at(x,y+e.r*.7,1,0,.45);c.globalAlpha=land;
    const r=e.radius*(1-land*.84);
    for(let j=0;j<8;j++){
      c.rotate(TAU/8);
      sweep(r,.1,.64,5,'#ffbd6d');
      poly([r,0,r+17,-9,r+4,3],white)
    }
    pop()
  }
  const lift=motion.matches?0:(run*(flying?9:5))*(1-hold)+hold*(t===2?14:-5)-land*5;
  const recoil=motion.matches?0:(e.hit>0?e.hit*1.1:0);
  const lean=motion.matches?0:e.dash>0?.19:land*.32-hold*.164-recoil;
  if(e.dash>0&&!motion.matches){
    at(x,y,1,e.a);
    for(const i of [-1,1])poly([-e.r,12*i,-e.r-62,18*i,-e.r,16*i],'#ffb48caa');
    pop()
  }
  if(hold>0&&(t===3||t===4))pool(x+e.face*e.r*.74,y-e.r*.66,53,48,'#ff6b23',hold);
  const popIn=clamp(1-e.born/.27,0,1);
  const base=y+e.r*.85-(flying?6:0);
  if(e.enraged)glow(x,y,106,'#ff571881');
  poseArt(e,'beasts',pose,x,base,size*popIn,lean,lift);
  if(e.hit>0){
    impact(e)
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
  if(!(e.wind>0)||e.action==='trap')return;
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
// Bake a directional edge light, cooler bounce and foot occlusion into each cel.
// Only the live light sources and attack poses need drawing per frame.
const litFrames=new Map();
const halls=[
  ['#ffce74','#35536e','#131434'],['#cb92ff','#533f93','#080829'],
  ['#94faff','#2358a2','#090e35'],['#ff8954','#803050','#220d35'],
  ['#ffab50','#852849','#160c30']
];
function layer(w,h){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;return el.getContext('2d')
}
function litCel(sheet,row,pose){
  const key=sheet+'-'+row+'-'+pose;
  if(litFrames.has(key))return litFrames.get(key);
  const im=images[sheet],n=im.width/4,b=layer(n,n),rim=layer(n,n);
  b.drawImage(im,pose*n,row*n,n,n,0,0,n,n);
  rim.drawImage(b.canvas,0,0);
  rim.globalCompositeOperation='destination-out';
  rim.drawImage(b.canvas,-3,4);
  rim.globalCompositeOperation='source-in';rim.fillStyle='#ffecac';
  rim.fillRect(0,0,n,n);
  const g=b.createLinearGradient(n*.67,0,n*.3,n);
  g.addColorStop(0,'#fff8c14a');g.addColorStop(.46,'#ffdb7c00');
  g.addColorStop(.82,'#2c206634');g.addColorStop(1,'#15113e70');
  b.globalCompositeOperation='source-atop';b.fillStyle=g;b.fillRect(0,0,n,n);
  b.globalAlpha=.62;b.drawImage(rim.canvas,0,0);
  litFrames.set(key,b.canvas);return b.canvas
}
const pools=new Map();
function pool(x,y,rx,ry,color,strength=1){
  let img=pools.get(color);
  if(!img){
    const b=layer(128,128),g=b.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,color);g.addColorStop(.42,color+'83');g.addColorStop(1,color+'00');
    b.fillStyle=g;b.fillRect(0,0,128,128);
    img=b.canvas;pools.set(color,img)
  }
  const alpha=c.globalAlpha;c.globalAlpha*=clamp(strength,0,1);
  c.drawImage(img,x-rx,y-ry,rx*2,ry*2);c.globalAlpha=alpha
}
function footing(x,y,r,flying=false){
  const cast=(x-W*.5)/W;
  pool(x+cast*r*.5,y+5,r*1.8,r*.61,'#07071f',flying?.46:.68);
  pool(x,y+1,r*1.06,r*.32,'#050319',flying?.28:.91)
}
let lightMap;
function atmosphere(n,b,h){
  const [torch,cool,dark]=halls[n],key=[n,W,h].join('-');
  if(lightMap?.key!==key){
    const l=layer(W,h);
    const g=l.createRadialGradient(W*.5,h*.44,h*.2,W*.5,h*.44,W*.61);
    g.addColorStop(0,'#00000000');g.addColorStop(.64,dark+'47');g.addColorStop(1,dark+'b8');
    l.fillStyle=g;l.fillRect(0,0,W,h);
    const bounce=l.createLinearGradient(0,0,0,h);
    bounce.addColorStop(0,torch+'1a');bounce.addColorStop(.27,dark+'09');
    bounce.addColorStop(.8,cool+'25');bounce.addColorStop(1,dark+'66');
    l.fillStyle=bounce;l.fillRect(0,0,W,h);
    lightMap={key,img:l.canvas}
  }
  c.drawImage(lightMap.img,0,b);
  c.save();c.globalCompositeOperation='screen';
  for(const side of [-1,1]){
    const x=W*(.5+side*[.106,.148,.147,.134,.167][n]);
    const a=motion.matches?1:1+.055*sin(now*7+side)+.04*sin(now*13);
    pool(x,b+h*.104,114,112,torch,.57*a);
    pool(x,b+h*.24,77,121,torch,.2*a);
    pool(x,b+h*.21,70,8,torch,.19*a)
  }
  if(b)for(const s of shots)pool(s.x,s.y+8,47,18,shotColors[s.type],.34);
  if(b)for(const p of players)if(p.hp)pool(p.x,p.y,71,30,p.guard>0?gold:colors[p.i],.33);
  pop()
}
const shotColors=['#30cbff','#cb78ff','#9eff55','#ff517f','#ff632e'];
const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
function sweep(r,a,b,width,color){
  c.beginPath();c.arc(0,0,r,a,b);c.arc(0,0,r-width,b,a,true);
  c.closePath();paint(color)
}
// Normalised attack timeline. Anticipation reads cooldowns, release reads the
// actual swing clock, so the renderer can't change combat or consume randomness.
function actionFrame(p){
  if(mode!=='fight'||seal||!p.hp||p.flinch>0)return null;
  const t=p.type,long=p.flare>.47&&p.swing>0;
  if(p.swing>0){
    const elapsed=long?.86-p.flare:.25-p.swing;
    return {t,prep:0,age:max(0,elapsed),special:long,face:p.face,
      a:long?(magic.find(m=>m.type===t&&m.max-m.t<.4)?.a??p.aim):p.aim}
  }
  const target=nearest(p,foes);
  if(!target)return null;
  const d=dist(p,target),skill=d<=(t===0?295:430)&&p.charge>0?p.charge:Infinity;
  const left=min(skill,d<=(target.type===3?505:390)&&p.cd>0?p.cd:Infinity);
  const lead=[.18,.235,.15,.128][t];
  if(left>lead)return null;
  const a=Math.atan2(target.y-p.y,target.x-p.x);
  const drive=ease(1-left/(t===2?.034:.068));
  const prep=ease((lead-left)/(lead-.06))*(1-drive);
  return {t,prep,drive,age:0,special:left===skill,a,face:cos(a)<0?-1:1}
}
function bowArm(draw){
  // The bow bends towards the nock as the string is pulled back.
  const x=22-4*draw,k=6-12*draw;
  poly([x,-19,k,0,x,19],null,'#fffcdc',.94);
  for(const side of [-1,1]){
    at(0,0,1,0,side);
    const d='M27 0 Q30 7 '+(x+1)+' 12 Q'+(x-3)+' 16 '+x+' 19';
    path(d,null,'#321632',4.6);path(d,null,'#e99436',2.95);path(d,null,'#fff39f',.92);
    pop()
  }
  box(27,0,5,10,2,'#35753e',ink,1.3);
  if(draw>.01){
    poly([k,0,k+32,0],null,'#fff3ae',1.7);
    poly([k+36,0,k+29,-3,k+30,0,k+29,3],'#a8ff64','#236c34',.9);
    oval(k,0,4,3,'#84452b',ink,1)
  }
}
function weapon(t,prep,time){
  const follow=ease(time/.15);
  if(t===2){bowArm(prep);return}
  if(t===1){
    c.rotate(-.42-prep*.86+.17*follow);
    poly([-4,0,21,0],null,ink,4);poly([-4,0,21,0],null,'#f9ac43',2);
    pool(21,0,14+prep*16,14+prep*16,'#60ffed',.68);
    star(21,0,7,'#1d4c57',5);star(21,0,5.6,'#68fff6',5);star(21,0,3,white);return
  }
  c.rotate(t===0?-1.87*prep-.22+follow*.75:prep*1.26-.18-follow*.6);
  const end=t===0?31:21;
  poly([-6,0,6,0],null,ink,5);poly([-6,0,5,0],null,'#be773e',2);
  poly([3,-4,end-7,-4,end,0,end-7,4,3,4],grad(-4,8,'#e4fbff','#92baff','#41437b'),ink,1.4);
  poly([4,0,end,0,end-7,-3,5,-3],white);
  box(4,0,3.8,t===0?15:10,2,'#ffcc5d','#68301f',1);
  oval(4,0,1.8,1.8,t===0?'#30ceff':'#ff487e')
}
function heroStrike(p,x,y,act){
  const {t,age:t0,special,face}=act;
  const prep=motion.matches?0:act.prep,release=act.prep?0:1-ease(t0/(special?.36:.245));
  const reach=motion.matches?0:act.drive??release;
  const pitch=clamp(Math.atan2(sin(act.a),abs(cos(act.a))),-.52,.52);
  const lead=[9,4,2,10][t]*reach-(t===2?1:5)*prep;
  const color=special?skills[t][3]:shotColors[t];
  at(x,y+5,face,0,1);
  // Keep boots planted while the torso leans through the attack.
  c.transform(1,0,.068*prep-.043*reach,1,lead*.44,0);
  const im=litCel('heroes',t,2),unit=86/208;
  c.save();c.scale(unit,unit);c.translate(-104,-208);
  // Hide the painted weapons at the grip, retaining the character and costume.
  const masks=['M0 0H208V105H155L144 140 161 148V208H0Z',
    'M0 0H208V116H165L134 150V208H0Z',
    'M0 0H160L145 97 123 117 129 134 145 140 152 208H0Z',
    'M0 0H208V119H166L149 147 126 150 116 161 159 178V208H0Z'];
  c.clip(new Path2D(masks[t]));c.drawImage(im,0,0);pop();
  const armY=[-24,-22,-28,-24][t],armX=[-2,1,-3,-5][t];
  at(armX,armY,1,pitch*.62);
  const len=[17,15,0,15][t]+reach*3-prep*3;
  if(t===2)bowArm(prep);
  else{
    const elbow=len*.4,dy=prep*4+1;
    const contour=[0,0,elbow,dy,len,-1];
    poly(contour,null,ink,9);poly(contour,null,['#6673b0','#a460c8','','#73455c'][t],6.2);
    poly([elbow,dy-2,len, -3],null,'#ffdfaa',1.6);
    at(len,-1);weapon(t,prep,t0);
    oval(0,0,4,4,grad(-4,8,'#e2b188','#673746'),ink,1.2);pop()
  }
  pop();
  const tx=lead*.48+31,ty=armY+sin(pitch)*20;
  const bright=act.prep?prep*.55:1-ease(t0/.175);
  if(bright>0){
    pool(tx,ty,37,37,color,bright*.88);
    at(tx,ty,bright,0);star(0,0,11,white);pop()
  }
  if(!motion.matches&&!act.prep&&t0<.18&&(t===0||t===3)){
    const u=t0/.18;
    at(1,armY,1,pitch,t===0?1:-1);
    c.globalAlpha=1-u*u;
    const a=-1.9+u*2.85,b=a+1.5*(1-u)+.06;
    sweep(46,a,b,8*(1-u),color+'9c');sweep(47,a,b,2,white);pop()
  }
  pop()
}
// A quick follow-through from the grip to the simulation path. Only the first
// fraction of a shot is lifted; by contact the art tracks the physics centre.
function launchPoint(s){
  const speed=hypot(s.vx,s.vy),hostile=s.type===4;
  const life=hostile?(speed>170?4:speed<150?4.5:3):s.volley?1.35:1.25;
  const age=max(0,life-s.life),f=1-ease(age/(hostile?.18:.13));
  const flank=cos(s.a)<0?-1:1;
  const height=hostile?(speed<150?42:speed>170?54:23):[24,31,29,22][s.type];
  const reach=hostile?(speed>170?32:10):[36,31,26,26][s.type];
  return [s.x+flank*reach*f*(.46+.54*abs(cos(s.a))),s.y-height*f+sin(s.a)*12*f,age]
}
function missile(s){
  const [x,y,age]=launchPoint(s),type=s.type,col=shotColors[type];
  at(x,y,1,s.a);
  const len=motion.matches?16:min(74,age*380+7);
  const trail=c.createLinearGradient(-len,0,0,0);
  trail.addColorStop(0,col+'00');trail.addColorStop(1,col+'ce');
  pool(0,0,35,26,col,.64);
  if(type===0){
    const fan=c.createLinearGradient(-22,0,13,0);
    fan.addColorStop(0,'#00d8ff00');fan.addColorStop(.8,'#49f7ffdc');fan.addColorStop(1,white);
    path('M-25 -35 Q14 -27 12 0 Q12 25 -25 35 Q7 4 -25 -35',fan);
    path('M-25 -35 Q12 -25 12 0 Q12 25 -25 35',null,'#f3fffe',2);
    path('M-22 -29 Q24 -4 -13 27',null,'#8ceeff',1.6);
    star(10,-3,6,white)
  }else if(type===1||type===4){
    for(let j=-1;j<=1;j++){
      const wave=motion.matches?0:sin(age*25+j)*6;
      const a=-(j===0?len:len*.67);
      c.beginPath();c.moveTo(0,j*6-6);
      c.bezierCurveTo(-15,j*14,a*.6,wave+j*6,a,wave+j*10);
      c.quadraticCurveTo(-12,wave+j*8,2,j*6+5);paint(trail)
    }
    const g=c.createRadialGradient(-3,-3,1,0,0,13);
    g.addColorStop(0,'#ffffff');g.addColorStop(.48,type===1?'#ffdcff':'#ffff92');
    g.addColorStop(.82,type===1?'#d04aff':'#ff8c27');g.addColorStop(1,col);
    oval(0,0,12,11,g,type===1?'#ffbafa':'#ffdc62',1.5);
    star(-3,-2,8,white,4,motion.matches?0:age*4)
  }else{
    poly([-len,0,-2,-4,8,0,-2,4],trail);
    if(type===2){
      if(s.volley)c.scale(1.24,1.24);
      poly([-23,0,8,0],null,'#283028',4);poly([-23,0,8,0],null,'#ffec94',2);
      poly([-17,0,-24,-6,-18,-6,-11,0,-18,6,-24,6],'#47faaa',ink,1);
      poly([15,0,0,-7,3,0,0,7],'#79f565','#0c563a',1.6);
      poly([14,0,0,-6,3,0],white)
    }else{
      c.rotate((s.vx*s.vx+s.vy*s.vy>220000?1:-1)*(motion.matches?0:age*21));
      sweep(18,0,2,2.4,'#ffd5ecad');blade(0,0,.88,0,'#fc7997')
    }
  }
  pop()
}
function impact(e){
  const u=clamp(1-e.hit/.11,0,1),r=min(32,e.r+4);
  at(e.x,e.y-e.r*.44);
  pool(0,0,r*1.8,r*1.4,'#ffbb63',.87*(1-u));
  c.globalAlpha*=1-u;
  if(!motion.matches)for(let j=0;j<5;j++){
    c.rotate(TAU/5);const b=6+u*r;
    poly([b,-1,b+12,0,b,2],'#fff1af')
  }
  star(0,0,13*(1-u),white);pop()
}
function sunGuard(x,y){
  at(x,y-30,1,0,1.08);
  const g=c.createRadialGradient(0,0,23,0,0,50);
  g.addColorStop(0,'#fff39004');g.addColorStop(.77,'#ffd12d27');g.addColorStop(1,'#ffdb5588');
  oval(0,0,50,50,g,'#fff7b8',1.6);
  const angle=motion.matches?0:now*.75;
  for(let i=0;i<4;i++){
    const a=i*TAU/4+angle;
    sweep(51,a+.16,a+1.39,2,'#ffcc58');
    star(50*cos(a),50*sin(a),5,white,4,a)
  }
  path('M-40 -15 Q-34 -34 -14 -39 Q-29 -30 -40 -15','#fffde6d6');
  pop();
  icon(0,x+32,y-4,35)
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
