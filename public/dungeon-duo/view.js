'use strict';
let back,backKey='',D=1;
function resize(){
  const el=canvas.parentElement,ww=el.clientWidth,hh=el.clientHeight;
  if(!ww||!hh||innerWidth/innerHeight<=1.1){blurGame();return}
  const oldW=W,oldH=H;
  W=round(clamp(540*ww/hh,800,1300));H=round(max(540,W*hh/ww));
  const k=min(ww/W,hh/H);
  D=clamp(k*devicePixelRatio,1,1.85);
  canvas.style.width=W*k+'px';canvas.style.height=H*k+'px';
  canvas.width=round(W*D);canvas.height=round(H*D);
  c.setTransform(D,0,0,D,0,0);c.lineJoin='round';c.lineCap='round';
  if(oldW!==W||oldH!==H){
    clearInput();buttons=[];
    for(const a of [...players,...shots,...drops,...foes,...fx]){
      a.x*=W/oldW;a.y=86+(a.y-86)*(H-86)/(oldH-86)
    }
    for(const t of trails)for(const a of t.pts){
      a.x*=W/oldW;a.y=150+(a.y-150)*(H-218)/(oldH-218)
    }
  }
  backKey=''
}
window.onresize=resize;
function scene(menu){
  const key=menu?'menu':room;
  if(backKey!==key){
    backKey=key;scenic(menu);
    back=document.createElement('canvas');back.width=canvas.width;back.height=canvas.height;
    back.getContext('2d').drawImage(canvas,0,0)
  }
  c.drawImage(back,0,0,W,H);
  const x=menu?max(39,W/2-426):W*.22;
  if(!menu||W>931)for(const i of [x,W-x])torch(i,menu?H*.42:80,menu?1.08:.68);
  for(let i=0;i<(menu?63:18);i++){
    const a=(i*157.71+17*sin(now+i))%W,b=H-((now*(7+i%9)+i*43)%H);
    star(a,b,1.2+1.6*abs(sin(i+now)),'#ffd77caa')
  }
}
function meter(x,y,w,h,v,col){
  box(x,y,w,h,h/2,'#16142b',ink,2);
  if(v>0){
    const n=max(h-4,(w-4)*min(1,v)),l=x-w/2+2+n/2;
    box(l,y,n,h-4,h/2,col);if(h>9)box(l,y-h*.15,n-5,3,2,'#ffffff60')
  }
}
function tap(x,y,w,h,act){
  buttons.push({x,y,w,h,act});
  return hover&&abs(hover.x-x)<w/2&&abs(hover.y-y)<h/2
}
function panel(x,y,w,h,edge='#62638a',fill='#222341',r=18){
  box(x,y+4,w,h,r,'#100f28',ink,5);
  box(x,y,w,h,r,fill,edge,3)
}
function button(x,y,w,h,str,act,col=gold,size=23){
  const over=tap(x,y,w,h+6,act);
  box(x,y+5,w,h,16,col===gold?'#b86523':'#34304e',ink,5);
  box(x,y,w,h,16,over?'#fff6bb':col,ink,3);
  box(x,y-h/2+5,w-22,4,2,'#ffffff73');
  label(str,x,y,size,'#271932',null,0,w-14)
}
function utility(x,y,kind,act){
  const on=tap(x,y,52,52,act);panel(x,y,41,41,on?gold:'#716c96','#282844',13);
  at(x,y);
  if(kind==='sound'){
    poly([-13,-5,-8,-5,-1,-11,-1,11,-8,5,-13,5],white);
    if(data.mute){poly([5,-5,13,5],null,white,3);poly([5,5,13,-5],null,white,3)}
    else path('M4 -5 Q9 0 4 5 M9 -9 Q17 0 9 9',null,white,2.5)
  }else if(kind==='pause'){
    for(const i of [-5,5])box(i,0,6,19,2,white)
  }else label('?',0,-1,25);
  pop()
}
function title(x,y){
  for(const i of [-1,1]){
    at(x+i*236,y,-i,0,1);
    poly([5,3,-22,-15,-60,-18,-40,-1,-48,0,-30,13,-35,14,-16,21],gold,ink,4);
    poly([-17,-8,-50,-13,-33,-5],white);gem(-6,3,1.23);pop()
  }
  at(x,y,1,-.035);
  for(const [word,dx,w,top,bottom,base] of [
    ['Dungeon',-70,282,'#fffde7','#ffcc4e','#b66030'],['Duo',150,134,'#e2ffff','#47e4ff','#276ac1']]){
    label(word,dx,6,72,base,ink,13,w);
    label(word,dx,4,72,base,base,4,w);
    label(word,dx,-2,72,grad(-34,56,top,top,bottom),ink,4,w)
  }
  star(-166,-30,10,'#fff');star(190,-36,7,'#fff');pop()
}
function pickScreen(){
  scene(true);
  const x=W/2,m=H/2,gap=min(203,W*.238),w=2*gap-23;
  at(x,59+(H-540)*.19,min(1,W/945));title(0,0);pop();
  panel(77,37,123,37,'#55567a','#191b34',13);gem(40,37,.87);
  label(data.gems,90,37,19,white,null,0,76);
  utility(W-39,37,'sound',mute);utility(W-93,37,'help',()=>screen('help'));
  label('CHOOSE YOUR HEROES',x,m-153,17,'#ecebff',ink,4);
  for(let i=0;i<2;i++){
    const a=x+(i?gap:-gap),y=m+10,t=data.picks[i],color=colors[i],h=heroes[t];
    panel(a,y,w,278,color,grad(y-136,268,i?'#502c59':'#154462','#1a1c39'),23);
    box(a,y,w-11,267,19,null,'#ffffff21',1.7);
    glow(a,y-45,130,i?'#fd62bc55':'#39ddff55');
    box(a,y-128,162,34,13,color,ink,3);
    label('PLAYER '+(i+1),a,y-129,19,ink);
    for(let j=0;j<10;j++)star(a+sin(j*15)*116,y-57+cos(j*7)*39,3.5+sin(now*3+j)*2,color);
    oval(a,y-5,85,14,'#111329');oval(a,y-9,82,13,'#313452',ink);
    oval(a,y-13,81,13,i?'#874776':'#387797',color,2);
    oval(a,y-14,50,9,'#12132a79');
    hero(t,a,y-14+sin(now*3+i)*1.7,.91,i?-1:1);
    label(h[0],a,y+18,26,white,ink,5);
    label(h[1],a,y+44,17,'#e1deff');
    for(let j=0;j<4;j++){
      const sep=min(81,(w-20)/4),l=a+(j-1.5)*sep,b=y+92;
      const on=tap(l,b,sep-2,74,()=>pick(i,j)),chosen=t===j;
      box(l,b,sep-9,62,12,chosen?'#745131':'#11152c',ink,4);
      box(l,b-2,sep-10,60,11,chosen?'#624633':'#303350',chosen?gold:on?white:'#4b5075',chosen?4:2);
      hero(j,l,b+23,.51,i?-1:1);
      if(chosen){
        oval(l+sep*.35,b-24,11,11,gold,ink,2);
        poly([l+sep*.35-5,b-24,l+sep*.35-1,b-20,l+sep*.35+6,b-28],null,ink,3)
      }
    }
  }
  button(x,m+195,292,55,'Start adventure',start,gold,27);
  label('Drag on your side to move   •   Attacks are automatic',x,m+246,16,'#d1d8ed',ink,4);
  if(W>=920){
    label('W A S D',x-gap-56,m+194,16,colors[0],ink);
    label('Arrow keys',x+gap+56,m+194,16,colors[1],ink)
  }
}
function hud(){
  const m=W/2;
  box(m,32,W+12,70,6,'#111328ee','#464465',3);
  for(const p of players){
    const i=p.i,x=i?W-125:125,col=colors[i],a=i?W-39:39;
    oval(a,33,25,25,'#35375b',col,2);hero(p.type,a,55,.46,i?-1:1);
    label('P'+(i+1)+'  '+heroes[p.type][0],x+(i?-13:13),21,17,col);
    meter(x+(i?-13:13),45,133,17,p.hp/p.maxHP,'#5be185');
    heart(x+(i?50:-50),45,.78)
  }
  label(mode==='trace'?'Twin trails':(room+1)+' / 5   '+rooms[room],m,20,20,white,ink,3,245);
  if(mode==='fight'&&room===4)meter(m,46,210,16,foes.length?foes[0].hp/foes[0].maxHP:0,'#fc5868');
  else{
    gem(m-49,46,.73);label(loot,m-15,46,17,gold);
    if(mode==='fight'){
      meter(m+55,46,88,12,1-(budget+foes.length)/total,gold);
    }else label('+25',m+39,46,16,gold)
  }
  const offset=min(175,m-240);
  utility(m+offset,32,'pause',pause);utility(m-offset,32,'sound',mute)
}
function trailArt(t,i){
  const col=colors[i],p=t.pts[t.idx];
  function line(end,w,color){
    c.beginPath();for(let j=0;j<=end;j++)c.lineTo(t.pts[j].x,t.pts[j].y);
    paint(null,color,w)
  }
  const end=t.pts.length-1;
  line(end,66,'#12102cbb');line(end,60,col);line(end,55,i?'#673866':'#1d5272');
  line(end,3,col+'88');line(t.idx,51,col+'99');line(t.idx,6,'#fffad2');
  for(const k of t.marks){
    const a=t.pts[k];oval(a.x,a.y,13,13,k<=t.idx?gold:ink,col,3);
    star(a.x,a.y,9,k<=t.idx?white:col)
  }
  oval(p.x,p.y,26+3*sin(now*7),26+3*sin(now*7),null,t.away?'#ff8933':'#fff',4);
  const b=t.pts[end];star(b.x,b.y,22,gold,5,-1.57);
  if(t.done)label('Ready!',b.x,b.y+40,21,gold,ink,5)
}
function playerArt(p){
  let x=p.x,y=p.y;
  const other=players[1-p.i],gap=abs(x-other.x);
  if(gap<43&&abs(y-other.y)<82){
    const side=x===other.x?(p.i?1:-1):Math.sign(x-other.x);
    x=clamp((x+other.x)/2,47,W-47)+side*21.5;
  }
  const col=colors[p.i],traceMode=mode==='trace';
  oval(x,y+6,25,11,'#1314268c',col,3);
  if(!p.hp){
    heart(x,y-13,1.3);meter(x,y+15,66,11,p.rev,col);
    label('Help!',x,max(81,y-43),16,white,ink);return
  }
  at(x,y);
  if(p.hurt>0&&sin(now*25)>.1)c.globalAlpha=.63;
  hero(p.type,0,4,.585,p.face,p.walk?p.step:0,p.swing>0?sin(p.swing*14):0);
  pop();
  const badgeY=y<144?y+22:y-62;
  box(x,badgeY,33,20,8,col,ink,2);label('P'+(p.i+1),x,badgeY,14,ink);
  if(!traceMode&&p.hp<p.maxHP)meter(x,y+(badgeY<y?14:9),43,7,p.hp/p.maxHP,'#69f17b')
}
function particles(){
  for(const f of fx){
    const k=f.t/f.max;c.globalAlpha=k;
    if(f.ring)oval(f.x,f.y,(1-k)*f.r,(1-k)*f.r,null,f.color,5*k+1);
    else star(f.x,f.y,f.r*(.5+k),f.color,4,now*3)
  }
  c.globalAlpha=1
}
function field(){
  scene(false);
  if(mode==='trace')trails.forEach(trailArt);
  if(linked){
    const [a,b]=players;
    poly([a.x,a.y,b.x,b.y],null,'#ffde6499',10);poly([a.x,a.y,b.x,b.y],null,white,3);
    for(const p of players){
      const r=68+sin(now*4)*3;oval(p.x,p.y,r,r,'#ffde411c','#ffe36ec9',2);
      for(let j=0;j<5;j++)star(p.x+cos(now+j*TAU/5)*r,p.y+sin(now+j*TAU/5)*r,6,gold)
    }
  }
  foes.forEach(telegraph);
  drops.forEach(g=>gem(g.x,g.y,1));
  foes.forEach(critter);shots.forEach(projectileArt);
  players.forEach(playerArt);particles();
  if(mode==='trace')label('Trace both glowing paths together',W/2,96,23,white,ink,6);
  else if(noticeTime>0){
    box(W/2,H-35,389,39,17,'#101229e6');
    label(notice,W/2,H-35,19,white,ink,3,368)
  }else if(linked){
    label('★  Team power  +42%',W/2,H-25,17,gold,ink,5)
  }
  for(let i=0;i<2;i++){
    const s=sticks[i];
    if(s){
      oval(s.x,s.y,47,47,'#11122f80',colors[i],3);
      oval(s.x+s.dx,s.y+s.dy,23,23,colors[i]+'aa',white,2)
    }else if(room===0&&age<6&&mode==='fight'){
      oval(i?W-100:100,H-87,44,44,'#14193755',colors[i]+'aa',2);
      label('Drag',i?W-100:100,H-87,16,colors[i],ink)
    }
  }
  hud();
  if(mode==='trace'&&reward)spellPrize()
}

function rays(x,y){
  glow(x,y,320,'#ffbe4388');
  at(x,y,1,now*.24);
  for(let i=0;i<16;i++){
    c.rotate(TAU/16);poly([0,0,360,-27,360,27],'#ffdb6620')
  }
  pop();
  for(let i=0;i<42;i++){
    const r=50+(now*90+i*83)%245;
    star(x+cos(i*51)*r,y+sin(i*51)*r,4+sin(i+now*4)*3,gold)
  }
}
function spellPrize(){
  const x=W/2,y=H/2;
  box(x,y,W,H,0,'#111028bd');rays(x,y);
  for(let j=0;j<10;j++)gem(x+cos(now+j*TAU/10)*179,y+sin(now+j*TAU/10)*91,.95);
  star(x,y-44,72,'#ffac21',5,-1.57);star(x,y-50,63,'#fff578',5,-1.57);
  star(x,y-48,32,'#fff');
  label('Starburst '+(spell>1?'powered up!':'unlocked!'),x,y+51,38,gold,ink,7);
  label('Magic hits every enemy  •  +25 gems',x,y+97,21,white,ink,5)
}
function upgradeScreen(){
  scene(true);const x=W/2,y=H/2;
  label('Room '+(room+1)+' clear!',x,y-219,25,gold,ink,6);
  label('Pick a gift to share',x,y-171,38,white,ink,6);
  choices.forEach(([name,desc,act,col],i)=>{
    const a=x+(i-1)*244,b=y-21,chosen=selection===i;
    const over=tap(a,b,221,214,()=>select(i));
    panel(a,b,220,213,chosen?gold:over?white:'#61658c',chosen?'#453452':'#222343');
    glow(a,b-40,94,col+'66');
    if(name==='Hearts')heart(a,b-40,2.8);
    if(name==='Starlight')star(a,b-39,44,gold,5,-1.57);
    if(name==='Power')sword(a-12,b-23,1.42,.68);
    if(name==='Speed'){
      at(a,b-37);poly([2,-39,-28,5,-7,5,-16,37,29,-9,7,-9,20,-39],gold,ink);pop()
    }
    label(name,a,b+23,25,col,ink);label(desc,a,b+60,17,white,null,0,203);
    if(chosen)label('✓',a+82,b-79,26,gold)
  });
  label('Both players confirm the same gift',x,y+122,19,white,ink);
  for(let i=0;i<2;i++){
    const a=x+(i?149:-149);
    button(a,y+183,268,55,'P'+(i+1)+(ready[i]?'  Ready!':'  Confirm'),()=>confirmChoice(i),ready[i]?'#83fcab':colors[i]);
    label(i?'←  →   choose     ↑   confirm':'A  D   choose     W   confirm',a,y+236,15,'#c5cee7',ink)
  }
}
function overlay(){
  scene(true);const x=W/2,y=H/2;
  if(mode==='help'){
    panel(x,y,630,458);
    label('How to play',x,y-174,35,gold,ink);
    ['Drag anywhere on your half to move.','P1 uses WASD  •  P2 uses arrow keys','Heroes attack nearby monsters automatically.',
     'Stay close for +42% damage. Stand by a fallen','friend for 2 seconds to bring them back.',
     'Trace both glowing paths to earn star magic.','Watch for red zones and dodge together!'].forEach((t,j)=>label(t,x,y-112+j*35,19,j===1?gold:white));
    label('Best room  '+data.best+'/5     •     Victories  '+data.wins,x,y+141,18,'#9ee8ff');
    button(x,y+190,220,47,'Got it',()=>screen('pick'));return
  }
  if(mode==='pause'){
    panel(x,y,440,388);label('Paused',x,y-132,40,white,ink,6);
    button(x,y-48,300,54,'Resume',pause);
    button(x,y+32,300,54,'Restart',start,colors[0]);
    button(x,y+112,300,54,'Choose heroes',()=>screen('pick'),colors[1]);
    utility(W-39,37,'sound',mute);return
  }
  const won=mode==='win';
  if(won)rays(x,y-58);
  particles();
  label(won?'Dungeon champions!':'So close!',x,y-194,48,gold,ink,9);
  for(let i=0;i<2;i++){
    const a=x+(i?73:-73);
    oval(a,y-16,54,12,'#131125aa');
    hero(data.picks[i],a,y-18-(won?abs(sin(now*4+i))*17:0),1.23,i?-1:1)
  }
  label(won?'All five rooms cleared together!':'You reached room '+(room+1)+' of 5',x,y+22,24,white,ink,6);
  label(loot+(loot===1?' gem':' gems')+' earned    •    '+data.wins+(data.wins===1?' victory':' victories'),x,y+65,20,gold,ink);
  button(x,y+131,292,56,won?'Play again':'Try again',start);
  button(x,y+207,292,50,'Choose heroes',()=>screen('pick'),colors[0],21)
}
function draw(){
  buttons=[];
  if(mode==='pick')pickScreen();else if(active())field();else if(mode==='upgrade')upgradeScreen();else overlay();
  canvas.style.cursor=hover&&hitButton(hover)?'pointer':'default'
}
let last=0;
function frame(ms){
  let dt=min(.09,(ms-last)/1000);last=ms;
  if(!document.hidden&&innerWidth/innerHeight>1.1){
    while(dt>0){const step=min(dt,1/60);tick(step);dt-=step}
    draw()
  }
  requestAnimationFrame(frame)
}
resize();requestAnimationFrame(frame);
