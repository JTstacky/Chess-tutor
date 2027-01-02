'use strict';
let D=1;
function resize(){
  const el=canvas.parentElement,ww=el.clientWidth,hh=el.clientHeight;
  if(!ww||!hh||innerWidth/innerHeight<=1.1){blurGame();return}
  const oldW=W,oldH=H;
  W=round(clamp(540*ww/hh,800,1300));H=round(max(540,W*hh/ww));
  if(window.duoNet&&duoNet.size)[W,H]=duoNet.size;
  const k=min(ww/W,hh/H);
  D=clamp(k*devicePixelRatio,1,1.85);
  canvas.style.width=W*k+'px';canvas.style.height=H*k+'px';
  canvas.width=round(W*D);canvas.height=round(H*D);
  c.setTransform(D,0,0,D,0,0);c.lineJoin='round';c.lineCap='round';
  if(oldW!==W||oldH!==H){
    clearInput();buttons=[];
    for(const a of [...players,...shots,...drops,...foes,...fx,...fallen,...magic,...hazards,...bursts]){
      a.x*=W/oldW;a.y=86+(a.y-86)*(H-86)/(oldH-86)
    }
    for(const t of trails)for(const a of t.pts){
      a.x*=W/oldW;a.y=150+(a.y-150)*(H-218)/(oldH-218)
    }
  }

}
window.onresize=resize;

function scene(menu){
  const n=menu?0:room,b=menu?0:62,h=H-b;
  c.drawImage(images['hall'+n],0,b,W,h);
  atmosphere(n,b,h);
  const warm=n===2?'#93faff8c':'#ffae2966';
  for(const sign of [-1,1]){
    const x=W*(.5+sign*[.106,.148,.147,.134,.167][n]);
    glow(x,b+h*.092,78+6*sin(now*6+sign),warm);
    for(let i=0;i<5;i++){
      const a=(now*29+17*i)%50;
      star(x+6*sin(i+now*3),b+h*.12-a,2.5*(1-a/50),n===2?'#c7ffff':'#ffdf6a')
    }
  }
  if(menu)box(W/2,H/2,W,H,0,grad(0,H,'#090d2d66','#100f298c','#080e29db'));
  else if(mode==='trace')box(W/2,H/2,W,H,0,'#0e0e335f');
  for(let i=0;i<(menu?47:21);i++){
    const a=(i*157.71+17*sin(now+i))%W,b=H-((now*(7+i%9)+i*43)%H);
    star(a,b,1.3+1.9*abs(sin(i+now)),n===2?'#c7ffffaa':'#ffda7ea0')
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
  box(x,y,w,h,16,over?'#fff6bb':grad(y-h/2,h,'#fff5cd',col,col,col===gold?'#ee8b1e':col),ink,3);
  box(x,y,w-9,h-9,12,null,'#fffcce8e',2);
  box(x,y-h/2+5,w-22,4,2,'#ffffff73');
  label(str,x,y,size,'#271932',null,0,w-14)
}

function utility(x,y,kind,act){
  const on=tap(x,y,51,54,act);
  oval(x,y,22,22,grad(y-21,42,'#634469','#1c162c'),ink,4);
  oval(x,y,20,20,null,on?white:'#bc864c',2);
  if(kind==='wide'){
    for(const i of [-1,1])for(const j of [-1,1]){
      at(x,y,i,0,j);
      poly(full()?[4,12,4,4,12,4]:[4,12,12,12,12,4],null,gold,3);pop()
    }
  }else icon(kind==='sound'?12:kind==='pause'?13:14,x,y,33);
  if(kind==='sound'&&data.mute){
    poly([x-13,y+13,x+13,y-13],null,ink,6);
    poly([x-13,y+13,x+13,y-13],null,'#ff6870',3)
  }
}
function title(x,y){
  for(let i of [-1,1]){
    at(x+i*237,y,-i,.12*i,1);
    icon(4,0,3,68);pop()
  }
  icon(9,x-6,y-31,64);
  for(const [word,dx,w,base] of [['Dungeon',-72,283,'#a9461e'],['Duo',150,127,'#7d331c']]){
    label(word,x+dx,y+7,71,base,ink,15,w);
    label(word,x+dx,y+5,71,base,base,5,w);
    label(word,x+dx,y-2,71,grad(y-36,56,'#fff8c9','#fff3ad','#ffb325'),ink,4,w);
  }
  star(x-168,y-23,10,'#fff');star(x+176,y-30,7,'#fff')
}
function pickScreen(){
  scene(true);
  const x=W/2,m=H/2,gap=min(224,W*.24),w=2*gap-20;
  at(x,60+(H-540)*.19,min(1,(W-352)/548));title(0,0);pop();
  panel(77,37,123,37,'#bb884a','#231b32',13);gem(40,37,1.1);
  label(data.gems,90,37,19,white,null,0,76);
  utility(W-39,37,'sound',mute);utility(W-93,37,'help',()=>showScene('help'));
  utility(W-147,37,'wide',toggleWide);
  label('CHOOSE YOUR HEROES',x,m-153,17,'#fff5ce',ink,4);
  for(let i=0;i<2;i++){
    const a=x+(i?gap:-gap),y=m+10,t=data.picks[i],color=colors[i],h=heroes[t];
    panel(a,y,w,278,'#eab561',grad(y-136,268,i?'#462040':'#112e4f',i?'#742f51':'#17607a','#1a1329'),23);
    box(a,y,w-12,266,17,null,'#ffde8e89',1.5);
    const px=a-w*.235,tx=a+w*.205;
    glow(px,y-28,139,i?'#ff879e92':'#63edffae');
    for(let j=0;j<10;j++)star(px+sin(j*15)*w*.195,y-30+cos(j*7)*57,3.5+sin(now*3+j)*2,color);
    box(a,y-129,154,34,12,grad(y-146,34,white,color,color),ink,3);
    label(window.duoNet?(duoNet.me===i?'You':duoNet.names[i]):'PLAYER '+(i+1),a,y-129,18,ink,null,0,146);
    oval(px,y+41,w*.162,12,'#0d092ba1',color,2);
    hero(t,px,y+44+sin(now*3+i)*1.7,min(1.52,w/279));
    label(h[0],tx,y-78,32,white,ink,5,w*.47);
    label(h[1],tx,y-46,18,'#e1deff',ink,3,w*.48);
    for(const j of [0,1]){
      const row=y-9+35*j;
      icon(j?talents[t][3]:t,tx-w*.19,row,37);
      label(j?talents[t][0]:skills[t][0],tx+w*.04,row,18,j?talents[t][2]:gold,ink,4,w*.36)
    }
    for(let j=0;j<4;j++){
      const sep=min(91,(w-13)/4),l=a+(j-1.5)*sep,b=y+92;
      const on=tap(l,b,sep-2,74,()=>pick(i,j)),chosen=t===j;
      box(l,b,sep-9,62,13,chosen?'#745131':'#11152c',ink,4);
      box(l,b-2,sep-10,60,11,chosen?'#825234':'#303350',chosen?gold:on?white:'#706386',chosen?4:2);
      c.save();c.clip();hero(j,l-4,b+57,.91);pop();
      if(chosen){
        oval(l+sep*.35,b-24,11,11,gold,ink,2);
        poly([l+sep*.35-5,b-24,l+sep*.35-1,b-20,l+sep*.35+6,b-28],null,ink,3)
      }
    }
  }
  if(window.duoNet)button(x,m+195,292,55,duoNet.go(),duoNet.press,duoNet.color(),25);else button(x,m+195,292,55,'Start adventure',start,gold,27);
  label(window.duoNet?duoNet.hint:'Drag on your side to move   •   Attacks and skills are automatic',x,m+246,17,'#f8eac4',ink,4);
  if(W>=920&&!window.duoNet){
    label('W A S D',x-gap-56,m+194,16,colors[0],ink);
    label('Arrow keys',x+gap+56,m+194,16,colors[1],ink)
  }
}
function hud(){
  const m=W/2;
  box(m,31,W+12,66,5,grad(0,62,'#312339','#121121'),'#b48346',3);
  const offset=min(197,m-276);
  for(const p of players){
    const i=p.i,d=i?-1:1,x=i?W-128:128,col=colors[i],a=i?W-39:39;
    portrait(p.type,a,32,25,col,d);
    label((window.duoNet?duoNet.names[i]:'P'+(i+1))+'  '+heroes[p.type][0],x,17,17,col,null,0,170);
    meter(x,42,113,16,p.hp/p.maxHP,'#5cdd80');heart(x-54*d,42,.75);
    const z=i?W-216:216;
    if(mode==='fight'){
      const [,duration,tint]=talents[p.type];
      meter(x,57,99,7,1-p.talent/duration,tint);
      if(p.talent<=0)star(x+51*d,56,6,tint);
      const [name,cd,base,color]=skills[p.type];
      oval(z,30,25,25,'#080819','#6d5361',3);
      c.beginPath();c.arc(z,30,25,-Math.PI/2,TAU*clamp(1-p.charge/cd,.001,1)-Math.PI/2);
      paint(null,p.charge>0?color:gold,4);
      icon(p.type,z,29,40);
      if(p.charge>0){
        box(z+13,47,27,20,7,ink,color,1.5);label(Math.ceil(p.charge),z+13,47,15,white)
      }else star(z-15,13,10,gold);
    }
  }
  const width=offset*2-114;
  at(-27,0);
  label(mode==='trace'?'Twin trails':(room+1)+' / 5   '+rooms[room],m,18,19,white,ink,3,min(249,width));
  if(mode==='fight'&&room===4){
    const w=min(216,width),boss=foes.find(e=>e.type===3);
    meter(m,43,w,14,boss?boss.hp/boss.maxHP:0,'#fc5868');
    if(boss)for(let j=boss.stage;j<2;j++)icon(j?7:0,m+w*(j?-.15:.2),43,24)
  }
  else{
    const dx=min(66,width/2-16);
    gem(m-dx,43,.89);label(loot,m-dx+36,43,17,gold);
    if(mode==='fight')meter(m+32,43,2*dx-44,11,1-(budget+foes.length)/total,gold);
    else label('+25',m+32,43,16,gold)
  }
  pop();
  utility(m+offset-54,31,'wide',toggleWide);
  utility(m+offset,31,'pause',pause);utility(m-offset,31,'sound',mute)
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
  const other=players[1-p.i],gap=abs(p.x-other.x),y=p.y;
  let x=p.x;
  if(gap<59&&abs(y-other.y)<92){
    const side=x===other.x?(p.i?1:-1):Math.sign(x-other.x);
    x=clamp((x+other.x)/2,63,W-63)+side*29.5;
  }
  const col=colors[p.i],traceMode=mode==='trace';
  const pace=p.walk&&!motion.matches?abs(sin(p.step)) : 0;
  const pose=!p.hp||p.flinch>0?3:p.swing>0?2:p.walk&&(motion.matches||pace>.48)?1:0;
  const windup=motion.matches?0:sin(p.step)*pace*.046;
  footing(x,y,34);
  oval(x,y,30,10,'#110a26a1',col,3);
  if(!p.hp){
    if(p.down<.42)finishArt({...p,x,r:12,t:.42-p.down,max:.42,player:true});
    else hero(p.type,x,y+1,.38,p.face,3);
    heart(x,y-53,.94);meter(x,y+14,67,11,p.rev,col);
    label('Help!',x,max(79,y-78),16,white,ink);
    oval(p.x,p.y,89,89,'#f0657d22',col,2);
    return
  }
  if(p.guard>0)sunGuard(x,y);
  const bob=motion.matches?0:pace*6+(!p.walk?1.4*sin(now*4+p.i):0);
  const act=actionFrame(p);
  if(act)heroStrike(p,x,y,act);
  else poseArt(p,'heroes',pose,x,y+5,86,pose===3?-.11:windup,bob);
  if(p.flinch>0)star(x,y-45,16,'#ffb6ad');
  if(abs(x-p.x)>4)poly([x,y,p.x,y],null,col,2);
  // Feet indicate the true collision center when the heroes overlap.
  oval(p.x,p.y,4,3,col,white,1);
  const badgeY=y<164?y+23:y-84;
  box(x,badgeY,36,20,8,col,ink,2);label('P'+(p.i+1),x,badgeY,14,ink);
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
function warning(a){
  const f='#ff372e80',edge='#ffe48c',pulse=1-a.t/a.duration;
  if(a.kind==='cross'){
    box(a.x,H/2,50,H,0,f,edge,2);box(W/2,a.y,W,50,0,f,edge,2);
    box(a.x,H/2,50*pulse,H,0,'#ff472466');box(W/2,a.y,W,50*pulse,0,'#ff472466')
  }else{
    oval(a.x,a.y,87,87,f,edge,3);oval(a.x,a.y,87*pulse,87*pulse,null,edge,4)
  }
  label('!',a.x,a.y,35,white,'#a42324',6)
}
function groundRunes(){
  const rally=seal.kind==='rally';
  for(const a of pads()){
    const count=players.filter(p=>onPad(a,p)).length,lit=count>=(rally?2:1);
    const tint=lit?'#95ffae':rally?gold:'#87fbff';
    glow(a.x,a.y,a.r*1.72,tint+'c2');
    oval(a.x,a.y,a.r,a.r,'#161538ac',ink,9);
    oval(a.x,a.y,a.r,a.r,null,tint,5);
    oval(a.x,a.y,a.r-11,a.r-11,null,tint,1.6);
    for(let i=0;i<8;i++){
      const ang=TAU*i/8+(motion.matches?0:now*.22);
      star(a.x+cos(ang)*a.r,a.y+sin(ang)*a.r,10,tint)
    }
    icon(rally?15:7,a.x,a.y,49);
    label(lit?'Ready!':rally?(count?'One more!':'Both here!'):'Stand here',a.x,a.y+a.r+20,19,tint,ink,5)
  }
  const e=seal.e;
  oval(e.x,e.y-15,88,88,'#7efeff2b','#9afaff',3);
  icon(0,e.x+68,e.y-42,53)
}
function instruction(){
  const a=seal.e,m=W/2,fallenFriend=players.find(p=>!p.hp);
  const line=fallenFriend?'Stay by your friend to revive!':seal.kind==='rally'?'Duo Power • Both in the gold ring!':'Split up • One on each star!';
  box(m,108,440,77,20,'#131229f5',gold,2);
  label(line,m,94,21,white,ink,3,412);
  const text=fallenFriend?'Reviving':a.type===3?'Dragon lock':a.type===5?'Shield Beetle':'Rune Owl';
  label(text,m-128,124,17,gold,ink,3,143);
  meter(m+73,125,244,16,fallenFriend?fallenFriend.rev:seal.fill,fallenFriend?'#88ffb1':gold)
}
function talentArt(){
  for(const a of bursts){
    const u=1-a.t/.82,r=[175,165,54,153][a.type];
    c.globalAlpha=min(1,a.t*3);oval(a.x,a.y,r*u,r*u,null,talents[a.type][2],4);
    for(let j=0;j<8;j++){
      const angle=j*TAU/8,x=a.x+cos(angle)*r*u,y=a.y+sin(angle)*r*u;
      if(a.type===0)heart(x,y,.7);
      else if(a.type===3)oval(x,y,24,19,'#cf9eff70');
      else star(x,y,13,talents[a.type][2],a.type===1?6:4)
    }
    c.globalAlpha=1
  }
  for(const e of foes){
    if(e.mark>0){
      oval(e.x,e.y,e.r+9,e.r+9,null,'#baff72',2.5);
      star(e.x+e.r,e.y-e.r,12,'#caff78')
    }
    if(e.frost>0){
      oval(e.x,e.y+9,e.r+9,15,'#58eaff65','#afffff',2);
      star(e.x-e.r,e.y-11,13,'#cbffff',6)
    }
  }
  for(const p of players){
    if(p.veil>0)for(let i=0;i<5;i++){
      const a=i*TAU/5+(motion.matches?0:now*2);
      oval(p.x+cos(a)*37,p.y+sin(a)*14,15,11,'#d484ff7d','#edceff',1)
    }
    if(p.bell>0)label('+'+Math.ceil(p.recovered),p.x+40,p.y-63,19,'#a5ff8b',ink,4)
  }
}
function field(){
  scene(false);
  if(mode==='trace')trails.forEach(trailArt);
  if(seal)groundRunes();
  if(linked&&!seal){
    const [a,b]=players;
    poly([a.x,a.y,b.x,b.y],null,'#ffde6499',10);poly([a.x,a.y,b.x,b.y],null,white,3);
    for(const p of players){
      const r=62+sin(now*4)*3;oval(p.x,p.y,r,r*.64,'#ffde411c','#ffe36ec9',2);
      for(let j=0;j<5;j++)star(p.x+cos(now+j*TAU/5)*r,p.y+sin(now+j*TAU/5)*r*.64,6,gold)
    }
  }
  hazards.forEach(warning);foes.forEach(telegraph);
  drops.forEach(g=>gem(g.x,g.y,1));
  fallen.forEach(finishArt);foes.forEach(critter);magic.forEach(spellArt);shots.forEach(missile);
  talentArt();players.forEach(playerArt);particles();
  if(mode==='trace')label('Trace both glowing paths together',W/2,96,23,white,ink,6);
  else if(!seal&&noticeTime>0){
    box(W/2,H-35,389,39,17,'#101229e6');
    label(notice,W/2,H-35,19,white,ink,3,368)
  }else if(linked&&!seal){
    box(W/2,H-24,218,32,16,'#211529de','#eebd69',2);icon(15,W/2-83,H-24,30);label('Team power +42%',W/2+16,H-24,17,gold,ink,4)
  }
  for(let i=0;i<2;i++){
    const s=sticks[i];
    if(s){
      oval(s.x,s.y,47,47,'#11122f80',colors[i],3);
      oval(s.x+s.dx,s.y+s.dy,23,23,colors[i]+'aa',white,2)
    }else if(room===0&&age<6&&mode==='fight'&&(!window.duoNet||duoNet.me===i)){
      oval(i?W-100:100,H-87,44,44,'#14193755',colors[i]+'aa',2);
      label('Drag',i?W-100:100,H-87,16,colors[i],ink)
    }
  }
  hud();
  if(seal)instruction();
  if(!seal&&hazards.length){
    label(hazards[0].kind==='cross'?'Dodge the red cross!':'Leave the red circle!',W/2,93,20,white,'#782036',6)
  }
  if(mode==='fight'&&!seal)for(const p of players)if((p.flare>0||p.callout>0)&&p.hp){
    const extra=p.callout>0,t=talents[p.type];
    const side=p.i?W-125:125;
    c.globalAlpha=min(1,(extra?p.callout:p.flare)*5);
    box(side,86,208,34,14,'#160e28ed',extra?t[2]:skills[p.type][3],2);
    icon(extra?t[3]:p.type,side-84,86,31);label(extra?t[0]:skills[p.type][0],side+14,86,17,white,null,0,162);
    c.globalAlpha=1
  }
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
  icon(10,x,y-40,142);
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
    icon(4+gifts.indexOf(choices[i]),a,b-38,99);
    label(name,a,b+23,25,col,ink);label(desc,a,b+60,17,white,null,0,203);
    if(chosen)label('✓',a+82,b-79,26,gold)
  });
  label('Both players confirm the same gift',x,y+122,19,white,ink);
  for(let i=0;i<2;i++){
    const a=x+(i?149:-149);
    button(a,y+183,268,55,(window.duoNet?(duoNet.me===i?'':duoNet.names[i]+': '):'P'+(i+1))+(ready[i]?'  Ready!':window.duoNet&&duoNet.me!==i?'choosing…':'  Confirm'),()=>confirmChoice(i),ready[i]?'#83fcab':colors[i]);
    if(!window.duoNet)label(i?'←  →   choose     ↑   confirm':'A  D   choose     W   confirm',a,y+236,15,'#c5cee7',ink)
  }
}
function overlay(){
  scene(true);const x=W/2,y=H/2;
  if(mode==='help'){
    panel(x,y,630,458);
    label('How to play',x,y-174,35,gold,ink);
    ['Drag on your half or use WASD and arrow keys.',
     'All attacks are automatic. Dodge the red zones!',
     'Stay close for +42% damage. Revive a friend in 2s.',
     'Trace both paths to earn star magic.',
     'Gold ring? Stand together. Two stars? Split up.'].forEach((t,j)=>label(t,x,y-126+j*32,19,j===4?gold:white));
    for(let i=0;i<4;i++){
      const a=x+(i%2?147:-147),b=y+48+floor(i/2)*46;
      hero(i,a-102,b+18,.39);
      label(talents[i][0],a+10,b-8,16,talents[i][2]);
      label(['Heal nearby allies','Slow enemies','Mark for +35% damage','Hide friends from hits'][i],a+10,b+11,14)
    }
    label('Best room  '+data.best+'/5     •     Victories  '+data.wins,x,y+141,18,'#9ee8ff');
    button(x,y+190,220,47,'Got it',()=>showScene('pick'));return
  }
  if(mode==='pause'){
    panel(x,y,440,388);label('Paused',x,y-132,40,white,ink,6);
    button(x,y-48,300,54,'Resume',pause);
    if(!window.duoNet||!duoNet.me)button(x,y+32,300,54,'Restart',start,colors[0]);
    button(x,y+112,300,54,'Choose heroes',()=>showScene('pick'),colors[1]);
    utility(W-39,37,'sound',mute);utility(W-93,37,'wide',toggleWide);return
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
  button(x,y+207,292,50,'Choose heroes',()=>showScene('pick'),colors[0],21)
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
resize();
label('Lighting the torches…',W/2,H/2,22,gold);
assetsReady.then(()=>{resize();requestAnimationFrame(frame)}).catch(err=>{
  label('Check your connection and reload',W/2,H/2+45,19,white);console.error(err)
});
