'use strict';
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
const TAU = Math.PI*2, {sin,cos,hypot,abs,min,max,round,floor,random} = Math;
const clamp = (v,a,b)=>max(a,min(b,v)), dist=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const colors=['#43e7ff','#ff80bc'], gold='#ffdc56';
const heroes=[
  ['Knight','Sweeping slash','#46b8ff',125,.84,24],
  ['Wizard','Bursting fireballs','#b584ff',98,1.12,29],
  ['Archer','Piercing arrows','#69db65',104,.51,15],
  ['Rogue','Twin daggers','#ff6367',110,.68,10]
];
const rooms=['Mossy Gate','Bat Hollow','Crystal Keep','Ember Hall','Dragon’s Den'];
const saves='dungeon-duo-v1';
let data={picks:[0,1],wins:0,gems:0,best:0,mute:false};
try{
  const s=JSON.parse(localStorage.getItem(saves));
  if(s && Array.isArray(s.picks) && s.picks.length===2 && s.picks.every(n=>Number.isInteger(n)&&heroes[n]))
    data={...data,...s};
}catch{}
function save(){try{localStorage.setItem(saves,JSON.stringify(data))}catch{}}
let audio;
function unlock(){
  try{audio ||= new (window.AudioContext||window.webkitAudioContext)();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function tone(freq=530,duration=.1,delay=0,wave='sine',volume=.05){
  if(!audio||data.mute||audio.state!=='running')return;
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+delay;
  o.type=wave;o.frequency.value=freq;
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(volume,t+.009);
  v.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(v).connect(audio.destination);o.start(t);o.stop(t+duration+.01);
}
function chime(){[523,659,784,1046].forEach((n,i)=>tone(n,.4,i*.11))}
function mute(){data.mute=!data.mute;save();tone()}
let W=960,H=540,mode='pick',previous='pick',now=0,age=0,room=0,loot=0,players=[],foes=[],shots=[],fx=[],drops=[],trails=[];
let power,speed,spell,burst,linked=false,spawn,budget,total,notice='',noticeTime=0;
let choices=[],selection=0,ready=[false,false],buttons=[],hover=null;
const keys=new Set(),sticks=[null,null];
const active=()=>mode==='fight'||mode==='trace';
function clearInput(){
  keys.clear();
  for(const s of sticks)if(s&&canvas.hasPointerCapture(s.id))canvas.releasePointerCapture(s.id);
  sticks.fill(null);hover=null;
}
function screen(next){clearInput();mode=next;age=0;buttons=[]}
function pause(){
  if(active()){previous=mode;screen('pause')}
  else if(mode==='pause')screen(previous);
}
function blurGame(){clearInput();if(active())pause()}
window.addEventListener('blur',blurGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden)blurGame()});
window.addEventListener('pagehide',blurGame);
function point(e){
  const b=canvas.getBoundingClientRect();
  return {x:(e.clientX-b.left)*W/b.width,y:(e.clientY-b.top)*H/b.height};
}
function hitButton(p){
  return buttons.find(b=>abs(p.x-b.x)<=b.w/2&&abs(p.y-b.y)<=b.h/2)
}
canvas.onpointerdown=e=>{
  e.preventDefault();unlock();
  const p=point(e),b=hitButton(p);
  if(b){tone(580,.08);b.act();return}
  const i=+(p.x>=W/2);
  if(active()&&!sticks[i]){
    canvas.setPointerCapture(e.pointerId);
    sticks[i]={...p,id:e.pointerId,dx:0,dy:0};
  }
};
canvas.onpointermove=e=>{
  const p=point(e);
  if(e.pointerType==='mouse')hover=p;
  for(const s of sticks)if(s?.id===e.pointerId){
    const x=p.x-s.x,y=p.y-s.y,d=max(1,hypot(x,y)/45);
    s.dx=x/d;s.dy=y/d;
    s.x=p.x-s.dx;s.y=p.y-s.dy;
  }
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  const i=sticks.findIndex(s=>s?.id===e.pointerId);
  if(i>=0)sticks[i]=null;
};
function pick(i,n){data.picks[i]=(n+4)%4;save();tone(420+80*data.picks[i])}
function select(n){if(selection!==n){selection=n;ready.fill(false)}}
function confirmChoice(i){
  if(mode!=='upgrade')return;
  ready[i]=true;tone(780);
  if(ready.every(Boolean)){choices[selection][2]();room++;enterRoom()}
}
window.onkeyup=e=>keys.delete(e.code);
window.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||innerWidth/innerHeight<=1.1)return;
  const k=e.code;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(k))e.preventDefault();
  if(e.repeat)return;
  unlock();keys.add(k);
  if(k==='KeyM')return mute();
  if(k==='Escape'||k==='KeyP'){
    if(mode==='help')screen('pick');else pause();return
  }
  const enter=k==='Enter'||k==='Space', i=+k.startsWith('Arrow');
  const delta=['KeyA','ArrowLeft'].includes(k)?-1:['KeyD','ArrowRight'].includes(k)?1:0;
  if(mode==='pick'){if(delta)pick(i,data.picks[i]+delta);if(enter)start()}
  else if(mode==='upgrade'){
    if(delta)select((selection+delta+3)%3);
    if(k==='KeyW'||k==='ArrowUp')confirmChoice(i);
  }else if(mode==='pause'&&enter)pause();
  else if(['win','lose'].includes(mode)&&enter)start();
  else if(k==='KeyR'&&['win','lose','pause'].includes(mode))start();
};
function start(){
  room=loot=spell=0;power=speed=1;
  players=data.picks.map((type,i)=>({type,i,hp:heroes[type][3],maxHP:heroes[type][3],face:i?-1:1,
    hurt:0,step:0,rev:0,swing:0,cd:0,aim:0}));
  save();enterRoom();
}
function announce(msg,t=2){notice=msg;noticeTime=t}
function resetField(){
  foes=[];shots=[];fx=[];drops=[];trails=[];
  linked=false;noticeTime=0;
}
function position(p,x,y){p.x=x;p.y=y;p.walk=false}
function enterRoom(){
  resetField();screen('fight');
  data.best=max(data.best,room+1);save();
  players.forEach((p,i)=>{
    position(p,W/2+(i?42:-42),H*(room===4?.74:.59));
    p.hp=min(p.maxHP,max(p.hp,p.maxHP*.5)+p.maxHP*.27);
    p.hurt=0;p.rev=p.cd=p.swing=0;
  });
  spawn=1;burst=4;
  total=budget=[36,44,48,56,1][room];
  announce(room===0?'Stay close for stronger attacks!':rooms[room],2.6);
  if(room===4){enemy(3,W/2,154);budget=0}
  chime();
}
function end(result){
  screen(result);fx=[];
  if(result==='win'){data.wins++;chime();spray(W/2,H/2,gold,80,245)}
  else [392,330,262].forEach((n,i)=>tone(n,.35,.18*i));
  save()
}
const gifts=[
  ['Power','+25% damage',()=>power*=1.25,'#ff8d50'],
  ['Speed','+20% attack speed',()=>speed*=1.2,'#65deff'],
  ['Hearts','+35 health & full heal',()=>players.forEach(p=>p.hp=p.maxHP+=35),'#ff7394'],
  ['Starlight','More star magic',()=>spell++,'#c68aff']
];
function upgrade(){
  screen('upgrade');selection=1;ready.fill(false);
  choices=gifts.filter((_,i)=>i!==[1,3,0,2][room]);chime()
}
function spray(x,y,color,n=10,s=85){
  for(let j=0;j<n;j++){
    const a=random()*TAU,v=random()*s,t=.28+random()*.5;
    fx.push({x,y,vx:v*cos(a),vy:v*sin(a),t,max:t,color,r:2+random()*5})
  }
}
function ring(x,y,color,r){
  fx.push({x,y,color,r,t:.46,max:.46,vx:0,vy:0,ring:true})
}
function effects(dt){
  for(const f of fx){f.x+=f.vx*dt;f.y+=f.vy*dt;f.t-=dt}
  fx=fx.filter(f=>f.t>0).slice(-350);
}
function move(p,dt){
  p.hurt-=dt;p.swing-=dt;
  if(p.hp<=0)return;
  const s=sticks[p.i],k=p.i?['ArrowRight','ArrowLeft','ArrowDown','ArrowUp']:['KeyD','KeyA','KeyS','KeyW'];
  let x=+keys.has(k[0])-keys.has(k[1]), y=+keys.has(k[2])-keys.has(k[3]);
  if(s){x=s.dx/36;y=s.dy/36}
  const d=hypot(x,y);p.walk=d>.1;
  if(!p.walk)return;
  const v=(mode==='trace'?156:184)*dt/max(d,1);
  p.x=clamp(p.x+x*v,31,W-31);p.y=clamp(p.y+y*v,125,H-36);
  if(abs(x)>.1)p.face=Math.sign(x);
  p.step+=dt*14;
}
function hurt(p,dmg){
  if(p.hurt>0||!p.hp)return;
  p.hp=max(0,p.hp-dmg);p.hurt=1;
  ring(p.x,p.y,'#ff7277',38);tone(135,.2,0,'triangle',.11);
  if(!p.hp){p.walk=false;announce('Stand beside your friend to revive!',3)}
}
function team(dt){
  const d=dist(...players);
  linked=d<=134 && players.every(p=>p.hp>0);
  for(const p of players)if(!p.hp){
    if(!players[1-p.i].hp)return end('lose');
    p.rev=clamp(p.rev+dt*(d<90?1/2:-.12),0,1);
    if(p.rev>=1){
      p.hp=p.maxHP*.6;p.hurt=2.5;p.rev=0;chime();spray(p.x,p.y,colors[p.i],28);announce('Back together!')
    }
  }
}
function enemy(type,x,y){
  const boss=type===3;
  const hp=boss?6650:[54,41,109,0,66][type]*(1+room*.24);
  foes.push({type,x,y,hp,maxHP:hp,r:[18,16,22,42,19][type],v:[43,67,34,37,57][type]+room*5,
    face:1,born:.6,hit:0,phase:random()*6,cd:boss?2:1+random()*1.8,wind:0,dash:0,turn:0});
}
function wave(dt){
  spawn-=dt;
  if(spawn>0||!budget||foes.length>=8)return;
  const n=min(budget,room===0&&budget>30?2:3+floor(room/2));
  for(let j=0;j<n;j++){
    let x,y;
    for(let k=0;k<12;k++){
      x=42+random()*(W-84);y=112+random()*(H-160);
      if(random()<.5)x=random()<.5?42:W-42;else y=random()<.5?112:H-48;
      if(players.every(p=>dist({x,y},p)>194))break;
    }
    if(room===0&&budget===total){x=W/2+(j?281:-281);y=174+j*174}
    const t=random();
    enemy(!room?0:room>=2&&j===0?4:t<.26+room*.04?2:t<.68?1:0,x,y);
  }
  budget-=n;spawn=[4.45,4.25,4.5,4.2][room];
}
function nearest(o,list){
  let target,d=Infinity;
  for(const p of list)if(p.hp>0&&!(p.born>0)&&dist(o,p)<d){d=dist(o,p);target=p}
  return target;
}
function damage(e,n){
  if(e.hp<=0||e.born>0)return;
  e.hp-=n;e.hit=.11;
  if(e.hp<=0){
    spray(e.x,e.y,['#85ed97','#df96ff','#ff9d59',gold,'#76eeff'][e.type],14,105);
    drops.push({x:e.x,y:e.y,t:0,value:e.type===3?50:e.type+1});
    tone(660,.11,0,'sine',.025)
  }
}
function fire(o,a,v,type,dmg,life=1.25){
  shots.push({x:o.x,y:o.y,vx:v*cos(a),vy:v*sin(a),a,type,dmg,life,seen:new Set()})
}
function attack(p,dt){
  p.cd-=dt;
  if(p.cd>0||!p.hp)return;
  const e=nearest(p,foes);
  if(!e||dist(p,e)>(e.type===3?505:390))return;
  const a=Math.atan2(e.y-p.y,e.x-p.x),h=heroes[p.type],d=h[5]*power*(linked?1.42:1);
  p.face=Math.sign(cos(a))||1;p.aim=a;p.swing=.22;p.cd=h[4]/speed;
  if(p.type===3){fire(p,a,510,3,d);fire(p,a,400,3,d)}
  else fire(p,a,[400,345,555][p.type],p.type,d);
  tone([210,380,515,290][p.type],.086,0,'triangle',.032)
}
function cast(){
  for(const e of foes)if(e.born<=0){
    ring(e.x,e.y,gold,62);spray(e.x,e.y,gold,12);damage(e,40+spell*24)
  }
  for(const p of players)if(p.hp>0)ring(p.x,p.y,gold,176);
  tone(880,.25);tone(1318,.28,.07)
}
function monster(e,dt){
  e.born-=dt;e.hit-=dt;
  if(e.born>0||e.hp<=0)return;
  const p=nearest(e,players);if(!p)return;
  const d=dist(e,p),a=Math.atan2(p.y-e.y,p.x-e.x),boss=e.type===3,rage=boss&&e.hp<e.maxHP*.48;
  if(rage&&!e.enraged){
    e.enraged=true;announce('Dragon flurry! Dodge the sparks!');
    spray(e.x,e.y,gold,34,180)
  }
  if(e.dash>0){
    e.dash-=dt;e.x+=cos(e.a)*dt*410;e.y+=sin(e.a)*dt*410;
  }else if(e.wind>0){
    e.wind-=dt;
    if(e.wind<=0){
      if(e.action==='rush')e.dash=.54;
      if(e.action==='slam'){
        ring(e.x,e.y,'#ff7154',e.radius);
        players.forEach(q=>{if(dist(q,e)<e.radius)hurt(q,boss?26:18)});
      }
      if(e.action==='bolt')fire(e,e.a,162,4,14,3);
      if(e.action==='fan'){
        const n=e.fanCount;
        for(let j=-floor(n/2);j<=floor(n/2);j++)fire(e,e.a+j*.29,177,4,19,4)
      }
      if(e.action==='nova'){
        const n=e.rays;
        for(let j=0;j<n;j++)fire(e,e.a+TAU*j/n,136,4,17,4.5)
      }
      e.cd=boss?(rage?1.05:1.55):2.7;
    }
  }else{
    e.face=cos(a)<0?-1:1;e.cd-=dt;
    if(e.cd<=0&&(boss||e.type===2&&d<100||e.type===1&&d<260||e.type===4&&d<335)){
      e.a=a;e.action=boss?['fan','rush','nova','slam'][e.turn++%4]:e.type===2?'slam':e.type===4?'bolt':'rush';
      e.fanCount=rage?5:3;
      if(boss&&e.action==='slam'&&d>130)e.action='fan';
      e.radius=boss?148:94;e.wind=boss?.95:.82;e.duration=e.wind;
      if(e.action==='nova')e.rays=rage?16:11;
    }else if(d>(boss?112:e.type===4?245:e.r+6)){
      const v=e.v*dt*(rage?1.35:1);
      e.x+=cos(a)*v;e.y+=sin(a)*v;
    }
  }
  e.x=clamp(e.x,e.r+9,W-e.r-9);e.y=clamp(e.y,(boss?105:84)+e.r,H-e.r-16);
  if(!e.wind)for(const q of players)if(dist(e,q)<e.r+14)hurt(q,boss?22:[12,14,16,0,12][e.type]);
}
function projectile(s,dt){
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;
  if(s.type===4){
    for(const p of players)if(p.hp&&dist(p,s)<23){hurt(p,s.dmg);s.life=0;break}
    return;
  }
  for(const e of foes){
    if(e.hp<=0||e.born>0||s.seen.has(e)||dist(s,e)>e.r+[29,15,10,12][s.type])continue;
    damage(e,s.dmg);s.seen.add(e);spray(s.x,s.y,heroes[s.type][2],4);
    if(s.type===1){
      ring(s.x,s.y,'#f992ff',82);
      for(const b of foes)if(b!==e&&dist(b,s)<82)damage(b,s.dmg*.85)
    }
    if(s.type===1||s.type===3){s.life=0;break}
  }
}
function collect(dt){
  for(const g of drops){
    g.t+=dt;
    const p=nearest(g,players);
    if(!p)continue;
    const k=min(1,dt*(2+g.t*7));
    g.x+=(p.x-g.x)*k;g.y+=(p.y-g.y)*k;
    if(dist(g,p)<23||g.t>1){loot+=g.value;data.gems+=g.value;g.value=0}
  }
  drops=drops.filter(g=>g.value)
}
function fight(dt){
  team(dt);if(!active())return;
  wave(dt);
  for(const p of players)attack(p,dt);
  if(spell&&(burst-=dt)<=0&&foes.some(e=>e.born<=0)){cast();burst=9-spell}
  for(const e of foes)monster(e,dt);
  for(const s of shots)projectile(s,dt);
  shots=shots.filter(s=>s.life>0&&s.x>-40&&s.x<W+40&&s.y>0&&s.y<H+40);
  foes=foes.filter(e=>e.hp>0);
  if(!players.some(p=>p.hp))return end('lose');
  collect(dt);
  if(!budget&&!foes.length){
    shots=[];
    if(!drops.length){
      save();
      if(room===4)end('win');
      else if(room===0||room===2)trace();else upgrade()
    }
  }
}

// Sample each stroke in order. The next bead alone can advance the trail.
function makeTrail(i){
  const shape=room===0?[[.7,.96],[.18,.96],[.18,.44],[.51,.04],[.83,.44],[.83,.65],[.49,.65]]:
    [[.52,.98],[.14,.69],[.14,.14],[.45,.04],[.83,.34],[.83,.94],[.47,.62],[.47,.39]];
  const pts=[],marks=[0];
  let last;
  for(const [u,v] of shape){
    const x=(i?2-u:u)*W*.5,y=150+v*(H-218);
    if(last){
      const n=Math.ceil(hypot(x-last.x,y-last.y)/9);
      for(let j=1;j<=n;j++)pts.push({x:last.x+(x-last.x)*j/n,y:last.y+(y-last.y)*j/n});
      marks.push(pts.length-1)
    }else pts.push({x,y});
    last={x,y};
  }
  return {pts,marks,idx:0,check:0,away:0,done:false}
}
let reward=0;
function trace(){
  resetField();screen('trace');reward=0;
  trails=[makeTrail(0),makeTrail(1)];
  players.forEach((p,i)=>{
    const a=trails[i].pts[0];position(p,a.x,a.y);p.hp=max(p.hp,p.maxHP/2);p.hurt=p.swing=0
  })
}
function traceStep(dt){
  if(reward){
    reward+=dt;
    if(reward>3.4)upgrade();
    return;
  }
  for(const p of players){
    const t=trails[p.i],pts=t.pts;
    if(t.done)continue;
    while(t.idx<pts.length-1&&dist(p,pts[t.idx+1])<31){
      t.idx++;
      if(t.marks.includes(t.idx)){
        t.check=t.idx;tone(440+t.idx*4,.19);spray(p.x,p.y,colors[p.i],12)
      }
    }
    t.done=t.idx===pts.length-1;
    if(t.done){chime();ring(p.x,p.y,gold,80);continue}
    if(dist(p,pts[t.idx])>65){
      t.away+=dt;
      if(t.away>.72){
        t.idx=t.check;t.away=0;
        position(p,pts[t.idx].x,pts[t.idx].y);
        spray(p.x,p.y,colors[p.i]);tone(305,.17)
      }
    }else t.away=0
  }
  if(trails.every(t=>t.done)){
    reward=.001;spell++;loot+=25;data.gems+=25;save();chime();
    for(const p of players){ring(p.x,p.y,gold,220);spray(p.x,p.y,gold,42,225)}
    spray(W/2,H/2,'#fff49a',100,420);clearInput()
  }
}
function tick(dt){
  now+=dt;age+=dt;noticeTime-=dt;effects(dt);
  if(!active())return;
  for(const p of players)if(mode==='fight'||(!reward&&!trails[p.i].done))move(p,dt);
  if(mode==='fight')fight(dt);else traceStep(dt)
}
