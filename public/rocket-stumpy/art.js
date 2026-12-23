// All illustration is drawn in local coordinates. The ground line is y = 0
// for characters, obstacles and turf. Positive y points down on the canvas.
function Studio(canvas) {
  "use strict";
  let c = canvas.getContext("2d", {alpha: false});
  const ink = "#202445", cream = "#fffbe7", gold = "#ffcb28", red = "#ff4a35";
  const tau = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  let W, H, ground, hero, scale, reduced, phoneWide;
  const cache = new Map();
  function path(d) {
    if (!cache.has(d)) cache.set(d, new Path2D(d));
    return cache.get(d);
  }
  function paint(fill, stroke, w, shape) {
    if (fill) {
      c.fillStyle = fill;
      if (shape) c.fill(shape, "evenodd"); else c.fill();
    }
    if (stroke && w) {
      c.strokeStyle = stroke; c.lineWidth = w;
      if (shape) c.stroke(shape); else c.stroke();
    }
  }
  function draw(d, fill, stroke = ink, w = 3) {
    paint(fill, stroke, w, path(d));
  }
  function start(x, y, sx = 1, sy = sx, angle = 0) {
    c.save(); c.translate(x, y);
    if (angle) c.rotate(angle);
    if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  }
  function end() { c.restore(); }
  function oval(x, y, rx, ry, fill, stroke, w) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, tau); paint(fill, stroke, w);
  }
  function dot(x, y, r, fill, stroke, w) { oval(x, y, r, r, fill, stroke, w); }
  function box(x, y, w, h, r, fill, stroke, size) {
    c.beginPath(); c.roundRect(x, y, w, h, r); paint(fill, stroke, size);
  }
  function rect(x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
  function line(x, y, x2, y2, color, w) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); paint(null, color, w);
  }
  function gradient(y, bottom, ...colors) {
    const g = c.createLinearGradient(0, y, 0, bottom);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function star(x, y, size, fill, stroke, w = 2) {
    start(x, y, size / 10);
    draw("M0-11Q2-2 10 0Q2 2 0 11Q-2 2-10 0Q-2-2 0-11Z", fill, stroke, stroke ? w : 0);
    end();
  }
  function repeat(step, offset, fn) {
    const base = Math.floor(offset / step);
    for (let i = base - 1; i <= base + W / step + 1; i++) fn(i * step - offset, i);
  }
  function resize() {
    const vw = canvas.clientWidth, vh = canvas.clientHeight;
    if (!vw || !vh) return;
    const ratio = vw / vh;
    phoneWide=ratio>1.35 && vh<=540;
    W = Math.max(650, 585 * ratio);
    H = W / ratio;
    hero = Math.min(W * (phoneWide ? .235 : .217), 338);
    ground = H * (ratio < .76 ? .72 : phoneWide ? .807 : .788);
    const dpi = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3500000 / (vw * vh)));
    canvas.width = Math.round(vw * dpi); canvas.height = Math.round(vh * dpi);
    scale = canvas.width / W;
  }

  // Hand-lettered two-line wordmark, with its own little toy rocket.
  const type = {
    R:"M1 63V1H26Q49 1 49 22Q49 35 39 40L51 63H31L22 44H19V63ZM19 16V30H25Q32 30 32 23Q32 16 25 16Z",
    O:"M25 0Q50 0 50 32Q50 64 25 64Q0 64 0 32Q0 0 25 0ZM25 16Q18 16 18 32Q18 48 25 48Q32 48 32 32Q32 16 25 16Z",
    C:"M49 8L41 21Q19 7 19 32Q19 56 42 42L49 56Q42 64 27 64Q1 64 1 32Q1 0 27 0Q42 0 49 8Z",
    K:"M1 1H19V24L31 1H51L33 31L51 63H30L19 40V63H1Z",
    E:"M3 1H48V16H22V24H44V39H22V48H48V63H3Z",
    T:"M0 1H50V18H34V63H16V18H0Z",
    S:"M48 6L42 20Q22 11 20 18C19 24 49 22 49 43Q49 64 23 64Q9 64 0 58L6 43Q27 54 29 47C31 40 2 42 2 21Q2 0 26 0Q40 0 48 6Z",
    U:"M1 1H19V40Q19 48 25 48Q31 48 31 40V1H49V40Q49 64 25 64Q1 64 1 40Z",
    M:"M0 63V1H17L25 22L33 1H50V63H34V34L27 51H23L16 34V63Z",
    P:"M2 1H26Q50 1 50 24Q50 47 26 47H20V63H2ZM20 16V32H25Q32 32 32 24Q32 16 25 16Z",
    Y:"M-1 1H18L25 21L32 1H51L34 40V63H16V40Z"
  };
  function word(str, yellow) {
    const letters = [...str].map((key, i) => {
      const p = new Path2D();
      p.addPath(path(type[key]), new DOMMatrix().translate(i * 56, [1,-1,0,1,-1,0][i]));
      return p;
    });
    const layer = (y, fill, edge, w) => {
      start(0, y);
      for (const p of letters) paint(fill, edge, w, p);
      end();
    };
    layer(8, ink, ink, 15);
    layer(0, ink, ink, 15);
    layer(5, yellow ? "#e56519" : "#78c9f6", yellow ? "#e56519" : "#78c9f6", 2.7);
    layer(0, cream, yellow ? "#fff89b" : "white", 2.2);
    layer(1.6, yellow ? gradient(0,62,"#ffef58","#ffcf24","#ffae20") :
      gradient(0,62,"#fffefa","#fffbea","#ffecc5"), null, 0);
  }
  function rocket() {
    draw("M-10 23Q-16 40 0 60Q16 40 10 23Z", "#ff7926", ink, 4);
    draw("M-5 22Q-8 38 0 45Q8 38 5 22Z", gold, null);
    draw("M-14-3Q-34 3-30 32L-10 19H10L30 32Q34 3 14-3Z", red, ink, 4);
    box(-12,15,24,13,4,"#8597bb",ink,4);
    draw("M-12 20Q-29-20 0-49Q29-20 12 20Z",cream,ink,4);
    draw("M-15-23Q-10-40 0-49Q10-40 15-23Q0-18-15-23Z",red,ink,3);
    dot(0,-4,10,"#32c9ed",ink,4); dot(-3,-7,3,cream);
  }
  let logo;
  function title() {
    // Cache the many letter outlines at high resolution.
    if (!logo) {
      logo = document.createElement("canvas");
      logo.width = 1440; logo.height = 720;
      const b = logo.getContext("2d");
      b.scale(3,3); b.translate(75,48);
      b.lineJoin = b.lineCap = "round";
      const main = c;
      c = b;
      start(0,0);
      draw("M241 53Q329 37 349 1Q352 44 301 73Z",cream,ink,5);
      start(348,9,1,1,.65); rocket(); end();
      start(8,0,.925); word("ROCKET",false); end();
      start(0,70); word("STUMPY",true); end();
      star(-22,25,15,gold,ink,2.8);
      star(-37,106,10,cream,ink,2.5);
      star(360,104,15,gold,ink,2.6);
      star(382,71,8,cream,ink,2.8);
      draw("M-24 62L-50 49M-27 77L-44 78M341 130L363 140",null,cream,7);
      end();
      c = main;
    }
    const size = Math.min(H * (phoneWide ? .395 : .38) / 211, W * .98 / 480);
    start(W/2, H * (W/H < .76 ? .297 : .284), size, size, -.065);
    c.drawImage(logo,-240,-118,480,240);
    end();
  }


  function cloud(x, y, z, shade) {
    start(x, y, z);
    const puff = "M-119 0Q-133-16-100-21Q-89-57-55-48C-48-113 47-120 53-49Q93-61 99-24Q143-18 126 0Z";
    draw(puff,shade,null);
    start(0,-10);
    draw(puff, "#fffde9", null);
    draw("M-117-3Q-99-19-76-10Q-49-40-16-24Q4-57 44-29Q66-34 87-14L119-8V0H-117Z","#fff4d6",null);
    end();
    box(-154,-10,58,10,5,shade);
    box(80, -6, 75, 6, 3,shade);
    end();
  }
  function mill(x,y,z,t) {
    start(x,y,z);
    draw("M-19 0L-9-103H9L19 0Z","#ffedc1","#508896",3);
    draw("M3-99L9-98L17-2H6Z","#e5b793",null);
    box(-6,-46,12,19,6,"#518095");
    start(0,-104,1,1,t*.42);
    for (let i=0; i<4; i++) {
      c.rotate(Math.PI/2);
      draw("M-3 0L-10-70L11-70L5-24Z","#fffbe4","#45889a",2.5);
      draw("M-8-67H9L8-54H-6Z","#ff724c",null);
    }
    dot(0,0,11,"#ff6944","#46798b",3);
    dot(-2,-3,4,"#fff0b2");
    end();
    end();
  }
  function sky(distance,t) {
    rect(0,0,W,H,gradient(0,ground,"#41bbff","#72e1f5","#fff7c1"));
    const sunX = W*.82, sunY=H*.236;
    const sun = Math.min(53,W*.063);
    dot(sunX,sunY,sun*1.53,"#fff3a02b");
    dot(sunX,sunY,sun*1.26,"#fff6bd55");
    dot(sunX,sunY,sun,"#fffcc3");
    for (let i=0;i<12;i++) {
      const a = i*tau/12;
      line(sunX+cos(a)*sun*1.5,sunY+sin(a)*sun*1.5,
        sunX+cos(a)*sun*1.68,sunY+sin(a)*sun*1.68,"#fffbd8",4);
    }
    repeat(224,distance*.048 + t*2,(x,i)=>{
      const y= H*(.16+.19*(1+sin(i*14)));
      box(x,y,59,4,2,"#ffffff8c");
      box(x+66,y,12,4,2,"#ffffff8c");
      star(x+138,y-35,5,cream);
      dot(x+171,y+40,2.7,cream);
    });
    repeat(700,distance*.092 + t*5,(x,i)=>{
      cloud(x+60, ground*.51, .94,"#f5edcd");
      cloud(x+364,ground*.323,.42,"#fff3d6");
      cloud(x+538,ground*.737,1.22,"#f7e9c9");
      cloud(x+236,ground*.81,.64,"#f9eeca");
    });
    // Distant spires, dotted with glints on the sun-facing side.
    repeat(123,distance*.16,(x,i)=>{
      const h = Math.min(ground*.55,160 + 83*cos(i*1.87) + (H-585)*.14);
      const y = ground-h, r=53+10*sin(i*3.74);
      box(x-r,y,2*r,h+140,r,"#82d8d8");
      box(x-r+9,y+8,2*r-23,h+120,r-12,"#9ce5d5");
      box(x+r-30,y+34,12,35,6,"#cbf3da");
      dot(x+r-24,y+81,5,"#cbf3da");
      oval(x-r+18,y+h*.61,7,14,"#80d7d4");
      oval(x-r+37,y+h*.63,5,9,"#80d7d4");
    });
    repeat(315,distance*.257,(x,i)=>{
      const h=115+42*cos(i*2)+(H-585)*.075;
      oval(x,ground+85,225,h+85,"#51bfc1");
      oval(x+4,ground+100,222,h+79,"#49b6bb");
      for(let j=0;j<4;j++) oval(x+40+j*21,ground-h+50+j*7,6,11,"#67ced0");
    });
    repeat(810, distance*.32, (x,i)=>{
      mill(x+93,ground-65,.89,t);
      mill(x+656,ground-50,.52,t+2);
    });
    repeat(271,distance*.46,(x,i)=>{
      const y=ground-46-23*sin(i*9.1);
      oval(x,y+127,196,133,"#188f9b");
      oval(x,y+116,169,114,"#31ac9f");
      for(let j=0;j<6;j++) {
        const u = x+j*48, v = y+35+24*sin((i*6+j)*3.7);
        line(u,v+11,u,v+124,"#218e94",9);
        oval(u,v,23,35,"#228f96");
        oval(u,v-6,21,29,"#39c19e");
        oval(u+6,v-17,6,10,"#76df9f");
      }
    });
    repeat(103,distance*.68,(x,i)=>{
      const y=ground+10*sin(i*1.97);
      for(let j=0;j<3;j++) {
        const u=x+j*38;
        dot(u,y+6,27+j*5,"#187b83");
        dot(u,y+4,23+j*5,"#24a77e");
        oval(u+6,y-11-j*5,8,4,"#59cc75");
      }
      rect(x,ground+20,104,H-ground,"#187b83");
    });
  }

  function daisy(x,y,z) {
    start(x,y,z);
    line(0,1,0,-20,"#138359",4);
    oval(-5,-8,7,3,"#8add36");
    for(let i=0;i<5;i++) dot(6*sin(i*tau/5),-20+6*cos(i*tau/5),4,cream);
    dot(0,-20,4,"#ff9724");
    end();
  }
  function terrain(left,right,distance) {
    if (right<0 || left>W) return;
    const l=Math.max(-30,left), r=Math.min(W+30,right);
    start(0,ground);
    c.beginPath(); c.rect(l, -70, r-l, H-ground+70); c.clip();
    repeat(184,distance,(x,i)=>{
      if(x<left+18 || x>right-30) return;
      start(x,1,.9+.17*sin(i*4));
      draw("M-23 0L-30-17L-10-10L-12-28Q4-24 6-12L21-19L17 0Z","#75ce41","#20634a",3);
      if (i%3!==0) daisy(17,0,1);
      end();
    });
    rect(l,0,r-l,H-ground,gradient(0,Math.max(170,H-ground),"#ffbe53","#e58143","#aa4a46"));
    // Sandstone blocks and small fossils.
    for(let row=0; row<(H-ground)/62; row++) {
      const y=row*62+34;
      const off = distance + (row%2)*64;
      const first = Math.floor((off+l)/129);
      for (let i=first; i*129-off<r; i++) {
        const x=i*129-off;
        box(x+1,y,127,60,12,"#ffd16040","#90393246",3);
        box(x+6,y+5,115,47,10,"#fba44b55");
        const a=sin(i*3.5+row*12);
        oval(x+62+a*31,y+29,9,6,"#b251375f");
        oval(x+79+a*31,y+21,4,3,"#a43e3459");
        box(x+13,y+8,26,5,2,"#ffe49177");
      }
    }
    rect(l,15,r-l,30,"#ac4c37a0");
    rect(l,0,r-l,34,"#194354");
    repeat(75,distance,(x,i)=>{
      if (x<l-85 || x>r+10) return;
      const len=15+9*sin(i*13.13);
      box(x-3,11,44,len+23,21,"#ac4c37a0");
      box(x-4,8,44,len+23,21,"#194354");
      box(x,6,36,len+21,18,"#3bb845");
      box(x+4,3,28,len+15,14,"#8adf35");
    });
    rect(l,0,r-l,30,"#3bb845");
    rect(l,0,r-l,22,"#8adf35");
    rect(l,-2,r-l,6,ink);
    rect(l,4,r-l,6,"#e6fc60");
    repeat(66,distance,(x,i)=>{
      line(x+7,15,x+14,15,"#c0f841",5);
      line(x+31,22,x+36,18,"#63c637",4);
      line(x+41,22,x+46,18,"#63c637",4);
    });
    if(left>-15) rect(left,-2,5,H-ground,ink);
    if(right<W+15) rect(right-5,-2,5,H-ground,ink);
    end();
  }


  function stripes(x,y,w,h,color) {
    start(x,y);
    box(0,0,w,h,4,color,ink,5);
    c.clip();
    for(let i=-h;i<w+h;i+=24) {
      line(i, h+5, i+h*.65+6,-5,cream,10);
    }
    rect(0, h-7,w,7,"#67274040");
    end();
    box(x,y,w,h,4,null,ink,4);
  }
  function barrier(o,t) {
    const w=o.w, h=o.height;
    for(const x of [7,w-7]){
      box(x-5,-h+13,10,h-16,3,"#8892ac",ink,4);
      box(x-10,-9,20,9,3,"#485577",ink,4);
    }
    box(w/2-8,-h-1,16,13,6,sin(t*5)>0?"#fff890":gold,ink,4);
    box(-2,-h+10,w+4,h-24,4,red,ink,5);
    stripes(-2,-h+10,w+4,h-24,red);
    for (const x of [6,w-6]) dot(x,(-h-4)/2,2.6,ink);
  }
  function mover(o,t,phase) {
    const r = 23;
    const y = -Runner.heightAt(o,t) + r;
    oval(o.w/2,-3,o.w*.48,4,"#14254266");
    start(o.w/2,y);
    const w=Math.min(1.2,o.w/53);
    start(0,0,w,1,phase);
    for (let i=0;i<8;i++) {
      c.rotate(tau/8);
      draw("M-7-16L0-26L7-16Z","#ff9fe5",ink,3);
    }
    end();
    start(0,0,w,1);
    dot(0,0,20,"#e63d96",ink,4);
    draw("M-17-8Q-4-23 14-11",null,"#ff90e8",5);
    draw("M-14 9Q0 20 13 9",null,"#90268e",5);
    box(-19,-7,38,16,7,ink);
    line(-11,-2,-5,2,cream,4);
    line(11,-2,5,2,cream,4);
    end();
    start(0,-39);
    draw("M-7 4L0-2L7 4",null,ink,6);
    draw("M-7 4L0-2L7 4",null,"#ff76bc",3);
    end();
    end();
  }
  function caption(x,y,text,color) {
    start(x,y);
    c.font=phoneWide ? "1000 20px Arial, sans-serif" : "1000 16px Arial, sans-serif";
    const w=c.measureText(text).width+27;
    box(-w/2,-16,w,32,16,color,ink,3);
    draw("M-6 16L0 22L6 16",ink,ink,2);
    c.fillStyle=ink; c.textAlign="center"; c.textBaseline="middle";
    c.fillText(text,0,1);
    end();
  }
  function chasm(o,t) {
    const w=o.w;
    rect(0,0,w,H-ground,gradient(0,H-ground,"#145c7080","#202445db"));
    for (const x of [0,w]) {
      const dx = x===0 ? -1 : 1;
      stripes(x+(dx<0 ? -36 : 1),1,35,17,gold);
      start(x,20,dx,1);
      draw("M2 0H15V43Q9 48 8 36V23H2Z","#48ad51","#20514b",2);
      end();
    }
    if (o.saved) {
      box(-3,-4,w+6,15,6,"#4debff",ink,3);
      line(0,0,w,0,cream,3);
      for(let x=10;x<w;x+=32) star(x,8,5,cream);
      return;
    }
    if (o.rocket) {
      for(const x of [-9,w+8]){
        line(x,-3,x,-54,ink,5);
        start(x,-55);
        draw("M0 0L29 9L0 18Z",red,ink,3);
        dot(0,0,4,gold,ink,2);
        end();
      }
      caption(w*.44,-137,"BOOST!",gold);
    }
    const count=o.rocket ? 9 : 5;
    for (let i=0;i<count;i++) {
      const k=(i+.5)/count;
      const y= (o.rocket ? -34 : -16) - (o.rocket ? 55 : 47)*sin(k*Math.PI);
      dot(k*w,y,4.5+sin(t*5-i)*.7,"#ffeb6e",ink,1.8);
    }
  }

  const colors={shield:"#39dfff",magnet:"#fd78ba",extra:"#ff9144",slow:"#ad96ff"};
  function token(kind,x,y,z) {
    start(x,y,z);
    if (kind==="star") {
      draw("M0-16L5-5L16-4L8 5L10 16L0 10L-10 16L-8 5L-16-4L-5-5Z",gold,ink,3);
      draw("M-8-1L-2-2L0-7",null,cream,3);
      end(); return;
    }
    dot(0,0,31,colors[kind],ink,4);
    dot(0,0,26,null,cream,2);
    if (kind==="shield") {
      draw("M0-19Q7-14 17-14Q18 11 0 20Q-18 11-17-14Q-7-14 0-19Z","#1468da",ink,3);
      draw("M-8-1L-2 6L9-7",null,cream,4.5);
    } else if (kind==="magnet") {
      start(0,0,1,1,.53);
      draw("M-17-16V1C-17 24 17 24 17 1V-16H6V0C6 9-6 9-6 0V-16Z",red,ink,3);
      for(const u of [-17,6]) box(u,-16,11,8,1,cream,ink,2);
      end();
    } else if (kind==="extra") {
      for (const v of [-8,6]) {
        start(0,v);
        draw("M-15 1L0-10L15 1V11L0 1L-15 11Z",gold,ink,3);
        end();
      }
    } else {
      dot(0,0,17,cream,ink,3);
      draw("M0-11V0L-8 5",null,ink,4);
      dot(0,0,3,red);
    }
    end();
  }
  function goodies(s,offset,t) {
    let offered=false;
    for (const item of s.items) {
      const x=item.x-offset;
      if (x>W+50 || x<-50) continue;
      const power=item.kind!=="star";
      if (power && offered) continue;
      if (power) offered=true;
      const y=ground-item.y+sin(t*4+item.at*6)*4;
      if (power) {
        oval(x,ground,28,4,"#16344265");
        dot(x,y,40,"#fffad774");
        star(x+29,y-29,8,cream);
        star(x-34,y+17,6,cream);
      }
      token(item.kind,x,y,1);
    }
  }
  function effect(s,anim) {
    const kind=anim.notice ? anim.symbol : s.power;
    if (!kind) return;
    const seconds=Math.ceil((s.until-s.ticks)*Runner.stepDuration(s));
    const names={slow:"Slow motion",extra:"Extra boost",magnet:"Star magnet"};
    const label=anim.notice ? anim.message : names[kind]+"  "+seconds+"s";
    start(W*.53,H*(phoneWide?.215:.185),phoneWide?1.17:1);
    c.font="900 21px Arial, sans-serif";
    const width=c.measureText(label).width+(colors[kind]?72:32);
    box(-width/2,-22,width,46,23,ink);
    if (colors[kind]) token(kind,-width/2+23,1,.56);
    c.fillStyle=cream;
    c.textBaseline="middle"; c.textAlign="center";
    c.fillText(label,colors[kind]?16:0,2);
    end();
  }

  function boot(x,y,angle) {
    start(x,y,1,1,angle);
    box(-7,-20,14,14,4,"#737e9d",ink,4);
    draw("M-11-12H4Q17-12 17-3Q17 1 11 1H-9Q-13 1-13-3Z",red,ink,3.6);
    line(-9,-3,13,-3,"#ffac43",3);
    end();
  }
  function hand(x,y,a) {
    start(x,y,1,1,a);
    box(-6,-19,12,19,5,"#7284a5",ink,3.8);
    box(-9,-10,18,12,4,gold,ink,3.4);
    dot(0,4,10,"#aedce7",ink,3.5);
    oval(2,0,5,3,cream);
    end();
  }
  function bot(s,t,mode,pose) {
    const running = mode !== "ready" && s.ground && !s.dead;
    const idle = mode==="ready";
    const cycle = running ? s.x*.084 : 0;
    const stride = sin(cycle), bend = idle ? sin(t*3)*1.4 : running ? 2*cos(2*cycle) : 0;
    const flame = pose.boost>0;
    const hurt = !!s.dead;
    const footY = ground-s.y;
    const puff = reduced ? 0 : pose.land*.22 - pose.jump*.17;
    const size = idle ? Math.min(phoneWide?1.42:1.29, W/650) : 1;
    const tilt = hurt ? -.28 : running ? .07 : !idle && !reduced ? Math.min(.13,-s.vy*.00018) : -.026;
    if (s.ground) oval(hero,ground+1,38*size,6,"#2024456b");
    if (s.shield) {
      dot(hero,footY-54,68,"#55ddff47","#0968b7",6);
      dot(hero,footY-54,65,null,"#84ffff",4);
      start(hero,footY-54);
      draw("M-53-27Q-47-43-29-52",null,cream,6);
      star(53,35,10,cream);
      end();
    }
    start(hero,footY,size*(1+puff),size*(1-puff),tilt);
    if (flame) {
      start(-29,-32,1,1,0.42);
      const l=32+30*pose.boost+5*sin(t*49);
      oval(0,l*.46,16,l*.68,"#fff6a474");
      c.beginPath(); c.moveTo(-11,0);
      c.quadraticCurveTo(-17,l*.38,-1,l);
      c.quadraticCurveTo(19,l*.44,10,0);
      paint("#ff7122",ink,3);
      oval(0,l*.3,8,l*.34,"#ffe823");
      oval(0,l*.21,5,l*.25,cream);
      end();
    }
    const airborne = !s.ground;
    boot(11+stride*11,airborne ? -11 : -Math.max(0,-cos(cycle))*8,airborne ? -.27 : stride*.27);
    hand(26-12*stride,-33+bend,airborne ? -1.2 : -.46+stride*.6);
    boot(-10-stride*11,airborne ? -2 : -Math.max(0,cos(cycle))*8,airborne ? .42 : -stride*.27);
    start(0,bend);
    // Rocket pack, scarf and chassis
    box(-38,-44,18,15,4,"#91b5d7",ink,4);
    box(-41,-65,21,31,9,red,ink,4);
    line(-37,-56,-37,-48,"#ffad5e",3);
    box(-22,-54,45,37,12,"#f3911b",ink,4);
    box(-18,-53,39,30,8,gold);
    box(0,-40,15,12,4,ink);
    box(4,-37,7,6,2,s.power==="extra"?gold:s.boosted?"#74729c":"#61ffeb");
    draw("M-23-45Q-40-60-54-48L-48-43L-53-37Q-35-43-21-37Z",red,ink,3);
    box(-23,-52,48,10,5,red,ink,3.5);
    hand(-23-stride*10,-32,airborne ? .86 : .32-stride*.48);
    start(0,-70,1,1,idle?.03*sin(t*2):0);
    line(-9,-20,-13,-38,ink,4.8);
    dot(-14,-39,6.3,red,ink,3.4);
    dot(-16,-41,2,cream);
    box(26,-12,13,24,5,"#f58d1b",ink,4);
    box(-36,-26,70,51,17,"#fa9220",ink,4.6);
    box(-34,-24,66,43,15,gold);
    draw("M-29-11Q-27-21-17-21H8",null,"#fff08a",4);
    box(-25,-16,57,35,13,"#11203c",ink,3.4);
    box(-22,-14,51,29,10,"#20304e");
    draw("M-21-4Q-21-13-10-13H14L-2 1H-21Z","#283e5d",null);
    dot(-32,1,11.5,"#ec7623",ink,3.4);
    dot(-32,1,7.5,gold,ink,2.4);
    line(-34,-1,-30,3,"#fff18e",2);
    const blink = !reduced && t%3.8>3.68;
    const eyes = "#79fffa";
    for(const x of [-7,18]) {
      if(hurt) {
        line(x-3,-4,x+3,3,eyes,2.8);
        line(x+3,-4,x-3,3,eyes,2.8);
      } else if(blink) line(x-3,0,x+3,0,eyes,3);
      else oval(x,-1,3.9,6.1,eyes);
    }
    if (hurt || flame) oval(6,8,3.5,3.6,eyes);
    else draw("M1 6Q6 13 11 6",null,eyes,2.5);
    end();
    end();
    end();
  }

  function render(s,mode,anim) {
    reduced = anim.reduced;
    const t=reduced ? 0 : anim.time;
    c.setTransform(scale,0,0,scale,0,0);
    c.lineCap=c.lineJoin="round";
    c.imageSmoothingQuality="high";
    sky(reduced?0:s.x,t);
    const offset=s.x-hero;
    let left=-10;
    for (const o of s.obstacles) {
      if(o.kind!=="gap") continue;
      const x=o.x-offset;
      if(x>W+20) break;
      if(x+o.w<-20) continue;
      terrain(left,x,offset);
      left=x+o.w;
    }
    terrain(left,W+10,offset);
    if(mode!=="ready") goodies(s,offset,t);
    for (const o of s.obstacles) {
      const x=o.x-offset;
      if(x>W+100) break;
      if(x+o.w<-100) continue;
      if(o.saved && o.kind!=="gap") continue;
      start(x,ground);
      if(o.kind==="barrier") barrier(o,t);
      if(o.kind==="gap") chasm(o,t);
      if(o.kind==="mover") mover(o,s.time,t*1.8);
      if(mode==="running" && o.at<=20 && o.at-s.time<.58 && s.time<o.at && !s.jumped) {
        caption(o.w/2,-118,"JUMP!",cream);
      }
      end();
    }
    for(const p of anim.bits) {
      const k=p.life/p.max;
      const x=hero+p.x-s.x,y=ground+p.y;
      if (p.star) star(x,y,p.size*k,p.color);
      else dot(x,y,p.size*k,p.color);
    }
    bot(s,t,mode,anim);
    if(mode==="ready") title();
    else if(mode!=="running") rect(0,0,W,H,"#24285442");
    else {
      effect(s,anim);
      if (anim.award>0 && !anim.notice) caption(W/2,H*(s.power?.33:.24),anim.awardText,gold);
    }
  }
  return {resize,render};
}
