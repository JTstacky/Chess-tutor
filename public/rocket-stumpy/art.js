// A full cycle covers 112 track units. Stance is exactly one unit
// backwards per unit of track. Hermite recovery matches both endpoint speeds.
function robotStep(distance) {
  const phase=(distance%112)/112;
  function foot(p) {
    if (p<=.36) return {x:(.18-p)*112,y:0,angle:0,contact:true};
    const k=(p-.36)/.64, lift=Math.sin(Math.PI*k);
    return {
      x:112*(-.18+.36*k*k*(3-2*k)-.64*k*(1-k)*(1-2*k)),
      y:-13*lift, angle:.46*Math.sin(2*Math.PI*k), contact:false
    };
  }
  return {near:foot(phase),far:foot((phase+.5)%1),
    swing:-Math.cos(2*Math.PI*(phase+.07)),
    bounce:3*Math.cos(4*Math.PI*(phase-.16))};
}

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
    B:"M2 1H28Q48 1 48 18Q48 28 40 31Q50 34 50 46Q50 63 28 63H2ZM20 15V26H25Q31 26 31 20Q31 15 25 15ZM20 38V49H26Q33 49 33 43Q33 38 26 38Z"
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
      start(1,70,1.2,1); word("ROBOT",true); end();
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
  // Each stop has its own skyline, toy landmarks, foreground and track.
  // The opening meadow retains its original windmills.
  const palettes=[
    ["#41bbff","#72e1f5","#fff7c1","#3bb845","#8adf35","#e6fc60"],
    ["#f57988","#ffb977","#ffebaf","#d45051","#ff9053","#ffe08c"],
    ["#242260","#585cca","#fc9fc5","#405bbd","#65bdf8","#a0fff7"],
    ["#267dbb","#7be2dc","#ffe8d8","#4ca8cb","#a6e6fc","#ffffff"],
    ["#2bcfc9","#428ccb","#37529c","#cc4d80","#ff91a2","#ffebbe"]
  ];
  function balloon(x,y,z,color) {
    start(x,y,z);
    for(const a of [-1,1]) line(a*17,38,a*9,62,"#995977",3);
    box(-13,57,26,18,5,"#b45747","#8f5059",3);
    box(-16,55,32,7,3,"#ffdb75");
    draw("M-11 46C-16 30-46 21-46-12C-46-68 46-68 46-12C46 21 16 30 11 46Z",color,"#aa5771",3);
    draw("M-5 46C-9 24-35-27-6-53Q0-56 6-53C35-27 9 24 5 46Z","#fff1b4",null);
    draw("M-44-8Q0 18 44-8L42 1Q0 26-42 1Z","#fa835a",null);
    star(0,6,11,cream);
    oval(-28,-26,5,10,"#ffffff8f");
    end();
  }
  function planet(x,y,z) {
    start(x,y,z,z,-.27);
    oval(0,0,120,24,null,"#fcbb99",9);
    dot(0,0,66,gradient(-65,65,"#fff3ab","#ff9f6e","#be609b"));
    draw("M-61-19Q-8 3 61-19M-52 34Q-9 50 52 34",null,"#ffdb97",9);
    dot(-32,-32,9,"#fff5b9");
    draw("M-120 0C-120 32 120 32 120 0",null,"#ffe491",10);
    star(80,23,12,cream);
    end();
  }
  function sub(x,y,z) {
    start(x,y,z);
    draw("M-7-24V-44Q-7-50 0-50H11",null,"#305a92",10);
    box(7,-57,10,14,4,"#ffd968");
    draw("M-46-7L-67-22V22L-46 7Z","#f69371","#346995",4);
    box(-51,-31,110,62,31,"#ffca56","#346995",4);
    draw("M-36 19H42",null,"#ee854f",8);
    for(const dx of [-22,15]) {
      dot(dx,-4,15,"#53bdd9","#346995",5);
      dot(dx-4,-9,5,"#d1ffff");
    }
    for(const [dx,dy,r] of [[-75,-16,6],[-90,-32,9],[-73,-51,4]]) dot(dx,dy,r,null,"#c0ffff",3);
    end();
  }
  function skyline(zone,d,t) {
    if(!zone) {meadow(d,t);return;}
    if(zone===1) {
      dot(W*.76,ground*.48,90,"#fff7bc");
      repeat(620,d*.09,(x)=>{
        cloud(x,ground*.4,.55,"#ffd7a3");
        cloud(x+305,ground*.63,.94,"#ffdaa9");
      });
      repeat(800,d*.21,(x,i)=>{
        balloon(x+95,ground*.38+17*sin(t+i),.83,"#ed526c");
        balloon(x+377,ground*.55+12*sin(t+i*3),.47,"#58c6cc");
      });
    } else if(zone===2) {
      repeat(222,d*.05,(x,i)=>{
        for(let j=0;j<8;j++) {
          const y=ground*(.4+.31*sin(i*12+j*2.2));
          star(x+j*28,y,2+j%4,"#fffbe7");
        }
      });
      repeat(712,d*.15,(x,i)=>{
        const y=ground*(.42+.12*sin(i*2));
        dot(x,y,32,"#abafff");
        dot(x-9,y-8,10,"#8a85e7");
        dot(x+11,y+10,6,"#8a85e7");
        star(x+53,y-29,10,cream);
      });
      planet(W*.76,ground*.41,.93);
    } else if(zone===3) {
      repeat(345,d*.08,(x,i)=>{
        start(x,ground,1,1+.15*sin(i*8));
        draw("M-238 0L-15-290Q0-312 15-290L238 0Z","#82c4de",null);
        draw("M0-301L58-142L66-172L174 0H238L14-290Z","#65aece",null);
        draw("M-91-191L-15-290Q0-312 15-290L92-190L31-215L4-174L-20-218Z","#fffdf9",null);
        end();
      });
      repeat(139,d*.22,(x,i)=>{
        for(let j=0;j<4;j++) dot(x+j*32,(i*i*73+j*127+t*34)%ground,2+j%3,"#ffffffaa");
      });
    } else {
      repeat(282,d*.09,(x)=>{
        start(x,0,1,ground/500);
        draw("M0 0H75L-104 452H-245Z","#ccffff25",null);
        draw("M85 0H100L-55 393H-89Z","#ccffff25",null);
        end();
      });
      repeat(660,d*.18,(x,i)=>{
        sub(x+92,ground*.42+15*sin(t+i),.76);
        for(let j=0;j<5;j++) {
          start(x+312+j*38,ground*.48+sin(t+j*4)*23,.65);
          draw("M-14 0L-29-12V12ZM-14 0Q0-21 20 0Q0 21-14 0Z","#7eece4",null);
          dot(9,-1,2,"#386392");
          end();
        }
      });
    }
    const [far,near,front]=[[],["#ed906b","#d57260","#ac5961"],
      ["#777aca","#5757a6","#343979"],["#a0dfed","#6fbacc","#338cac"],
      ["#4574b0","#32599a","#234480"]][zone];
    repeat(230,d*.27,(x,i)=>{
      const h=110+50*sin(i*5);
      if(zone===2) {
        for(let j=0;j<4;j++) {
          const y=ground-h-33*sin(j*8+i);
          box(x+j*58,y,55,231,10,far);
          for(let k=0;k<3;k++) box(x+j*58+8,y+15+k*21,35,7,3,"#b7c6ff");
        }
      } else oval(x,ground+45,170,h+45,far);
    });
    repeat(140,d*.43,(x,i)=>{
      const y=ground-55-22*sin(i*8);
      oval(x,y+99,158,112,near);
      start(x,y,1+.18*cos(i),1+.24*sin(i*7));
      if(zone===1) {
        draw("M0 0V-63M0-21Q-26-17-26-43M0-34Q23-30 23-55",null,front,15);
        dot(1,-72,7,"#ffde75");
      } else if(zone===3) {
        for(let j=0;j<3;j++) {
          start(0,-j*30,1-j*.18);
          draw("M-46 0L0-74L46 0Z",front,null);
          draw("M-33-21L0-74L33-21Q0-32-33-21Z","#f5feff",null);
          end();
        }
      } else if(zone===4) {
        draw("M0 4Q-9-40 6-79M-1-18Q28-27 27-48M-2-32Q-31-36-27-66",null,"#8582cd",13);
        for(const [dx,dy] of [[6,-78],[27,-48],[-27,-66]])dot(dx,dy,7,"#f7a4cb");
      } else {
        draw("M-33 13L-16-65L8-79L24-14L47-37L56 13Z",front,null);
        draw("M-16-65L8-79L-1-21Z","#9795f1",null);
      }
      end();
    });
    repeat(112,d*.6,(x,i)=>{
      oval(x,ground+27,93,59+14*sin(i),front);
      dot(x,ground-12,5,near);
      dot(x+14,ground-18,3,near);
    });
  }
  function landscape(s,d,t) {
    const z=s.stage%palettes.length, age=s.time-s.stageStart;
    const mix=!s.stage || reduced ? 1 : Math.min(1,age/1.2);
    const prev=(z+palettes.length-1)%palettes.length;
    const skyFor=i=>gradient(0,ground,...palettes[i].slice(0,3));
    if(mix<1) rect(0,0,W,H,skyFor(prev));
    c.globalAlpha=mix;
    rect(0,0,W,H,skyFor(z));
    c.globalAlpha=Math.abs(mix*2-1);
    skyline(mix<.5 ? prev : z,d,t);
    c.globalAlpha=1;
    return mix<.5 ? prev : z;
  }
  function station(s) {
    const age=s.time-s.stageStart;
    if(!s.stage || age>2.05) return;
    start(W/2,ground+Math.min(69,(H-ground)*.62));
    c.globalAlpha=Math.min(1,age*4,(2.05-age)*4);
    const name=s.stage+1+"   "+Runner.worlds[s.stage%palettes.length];
    c.font="900 23px Arial, sans-serif";
    c.textAlign="center"; c.textBaseline="middle";
    const w=c.measureText(name).width/2;
    box(-w-39,-22,2*w+78,44,22,ink,cream,3);
    for(const dx of [-w-19,w+19])star(dx,0,10,gold);
    c.fillStyle=cream; c.fillText(name,0,1);
    end();
  }
  function meadow(distance,t) {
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
  function terrain(left,right,distance,zone) {
    const [,,,edge,top,shine]=palettes[zone];
    if (right<0 || left>W) return;
    const l=Math.max(-30,left), r=Math.min(W+30,right);
    start(0,ground);
    c.beginPath(); c.rect(l, -70, r-l, H-ground+70); c.clip();
    if(!zone) repeat(184,distance,(x,i)=>{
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
    if(zone) rect(l,0,r-l,H-ground,edge+"b8");
    rect(l,15,r-l,30,"#ac4c37a0");
    rect(l,0,r-l,34,"#194354");
    repeat(75,distance,(x,i)=>{
      if (x<l-85 || x>r+10) return;
      const len=15+9*sin(i*13.13);
      box(x-3,11,44,len+23,21,"#ac4c37a0");
      box(x-4,8,44,len+23,21,"#194354");
      box(x,6,36,len+21,18,edge);
      box(x+4,3,28,len+15,14,top);
    });
    rect(l,0,r-l,30,edge);
    rect(l,0,r-l,22,top);
    rect(l,-2,r-l,6,ink);
    rect(l,4,r-l,6,shine);
    repeat(66,distance,(x,i)=>{
      line(x+7,15,x+14,15,shine,5);
      line(x+31,22,x+36,18,edge,4);
      line(x+41,22,x+46,18,edge,4);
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
  function mover(o,t) {
    const b=Runner.moverBody(o,t), x=b.x-o.x;
    // Guide to the side, never a solid stem across the underpass.
    start(x,0);
    oval(0,-3,25-b.y*.045,4,"#14254266");
    for(let y=b.min;y<=b.max;y+=13) dot(37,-y,2.5,cream,ink,1.5);
    for(const y of [b.min,b.max]) line(31,-y,43,-y,ink,3);
    start(37,-b.y,1,b.up ? 1 : -1);
    draw("M-9 1L0-10L9 1H4V10H-4V1Z",gold,ink,3);
    end();
    if(o.under) {
      for (const dx of [-22,0,22]) {
        start(dx,15);
        draw("M-5-6L2 0L-5 6",null,ink,7);
        draw("M-5-6L2 0L-5 6",null,cream,3);
        end();
      }
    }
    // Leave the robot silhouette clear as it passes the instruction.
    if (t<o.at-.28) caption(0,-b.max-b.radius-36,
      o.under ? "RUN UNDER" : "JUMP!",o.under ? "#f9dcff" : cream);
    start(0,-b.y,b.radius/24);
    start(0,0,1,1,reduced ? 0 : t*1.8);
    for (let i=0;i<8;i++) {
      c.rotate(tau/8);
      draw("M-7-14L0-23L7-14Z","#ffb6fa",ink,3);
    }
    end();
    dot(0,0,17,"#a742ec",ink,3);
    draw("M-13-8Q-4-17 11-10",null,"#fb98ff",4);
    draw("M-12 9Q0 18 12 9",null,"#662790",4);
    box(-16,-7,32,15,7,ink);
    line(-10,-2,-4,2,cream,4);
    line(10,-2,4,2,cream,4);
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
  function overhead(o,t) {
    const w=o.w, {bottom,housing}=Runner.spikes;
    const teeth=Math.round(w/23);
    start(0,-housing);
    // A solid, full-width piston continues off the top in either orientation.
    const ceiling=housing-ground-8;
    box(0,ceiling,w,18-ceiling,2,"#62389c",ink,4);
    rect(6,ceiling,w-16,10-ceiling,"#9054d7");
    rect(9,ceiling,5,10-ceiling,"#c18aff");
    for(let y=-76;y>ceiling-18;y-=96) {
      box(-1,y,w+2,15,4,"#67339e",ink,3);
      line(4,y+4,w-4,y+4,"#ce92ff",3);
      for(const x of [9,w-9]) dot(x,y+8,2.5,cream);
      start(w/2,y+43);
      draw("M-13-6L0 3L13-6",null,"#6534a1",7);
      end();
    }
    for(let i=0;i<teeth;i++) {
      start(w*(i+.5)/teeth,0,w/teeth/24,(housing-bottom)/79);
      draw("M-12 32H12L1 79Z","#b555ff",ink,3.5);
      draw("M-7 40L1 62L0 40Z","#f9c4ff",null);
      end();
    }
    box(-3,0,w+6,38,9,"#6b34b0",ink,4);
    line(5,6,w-5,6,"#da90ff",5);
    for (const x of [8,w-8]) dot(x,20,4,"#ffbaf9",ink,2);
    for (let i=-1;i<=1;i++) {
      start(w/2+i*20,18+2*sin(t*6));
      draw("M-6-1L0 5L6-1",null,gold,5);
      end();
    }
    caption(w/2,-28,"RUN UNDER","#f9dcff");
    end();
    for (let i=-1;i<=1;i++) {
      start(w/2+i*22,15);
      draw("M-5-6L2 0L-5 6",null,ink,7);
      draw("M-5-6L2 0L-5 6",null,cream,3);
      end();
    }
  }
  function cargo(o) {
    const w=o.w,h=o.height;
    box(0,-h,w,h,5,"#eb6b22",ink,5);
    box(6,6-h,w-12,h-12,3,"#b64627","#753640",3);
    for(const [a,b] of [[10,w-10],[w-10,10]]) {
      line(a,-h+10,b,-10,"#783335",12);
      line(a,-h+10,b,-10,"#ffb638",7);
    }
    for(const x of [6,w-6]) for(const y of [-6,6-h]) dot(x,y,2.5,cream);
  }
  function train(o,t) {
    const w=o.w;
    line(15,-15,w-15,-15,ink,9);
    for(let i=0;i<2;i++) {
      const a=(w-10)/2;
      start(i*(a+10),0);
      box(0,-34,a,24,7,i ? "#1da7d5" : red,ink,4);
      box(2,-41,a-4,10,4,i ? "#71f2f8" : gold,ink,3);
      if(i===0) {
        box(4,-30,a-8,13,5,ink);
        for(const dx of [a*.34,a*.66])dot(dx,-24,3,cream);
      } else star(a/2,-22,9,cream);
      for(const dx of [10,a-10]) {
        start(dx,-9,1,1,reduced ? 0 : -t*8);
        dot(0,0,9,"#5d6084",ink,3);
        dot(0,0,4,gold);
        dot(4,0,2,cream);
        end();
      }
      end();
    }
    if(t<o.at-.28) caption(w/2,-98,"JUMP!",cream);
  }
  function gate(o,t) {
    const {bottom,top}=Runner.gate, w=o.w;
    // A pale column of light connects the two pads without obscuring the runner.
    rect(5,-top,w-10,top-bottom,"#abffff50");
    for(const x of [7,w-7]) {
      for(let y=bottom+9;y<top-8;y+=25) line(x,-y,x,-y-10,"#e5ffffcc",3);
    }
    // Two separate emitter pads with an open window between them.
    for(const upper of [false,true]) {
      start(0,upper ? -top : -bottom,1,upper ? -1 : 1);
      const h=upper ? 43 : bottom;
      box(2,0,w-4,h,9,"#db3a65",ink,4);
      box(-3,0,w+6,13,6,"#ff8f47",ink,4);
      line(3,5,w-3,5,"#fff391",4);
      star(w/2,28,11,gold,ink,2);
      if(!upper) stripes(0,44,w,h-44,red);
      end();
    }
    for(let j=0;j<3;j++) {
      start(w/2,-bottom-49-j*28);
      draw("M-14 10L0-1L14 10",null,ink,8);
      draw("M-14 10L0-1L14 10",null,cream,4);
      end();
    }
    if(t<o.at-.28) caption(w/2,-bottom-172,"JUMP ONCE",cream);
  }
  function wheel(o,t) {
    start(o.w/2,-o.height/2,o.height/64,o.height/64,-t*4);
    dot(0,0,30,"#e54534",ink,4);
    for(let i=0;i<8;i++) {
      c.rotate(tau/8);
      box(-5,-29,10,11,2,gold);
    }
    dot(0,0,16,"#677893",ink,4);
    dot(0,0,7,cream,ink,3);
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

  // Icon master artwork. Coordinates cover a 100-unit square, with the
  // origin at its centre. No fonts or external sprite assets are needed.
  const ice="#8afcff", sunny="#fff477", steel="#7896bf";
  const colors={shield:"#55efff",magnet:"#ff7faf",extra:"#ffbd3e",slow:"#bc96ff"};
  function shine(d,w=4) { draw(d,null,"#fffde9",w); }
  function eyes(x,y,gap,height) {
    for (const sign of [-1,1]) {
      oval(x+gap*sign,y,height*.56,height,ice);
      dot(x+gap*sign-1,y-height*.48,height*.22,"white");
    }
  }
  function shieldArt() {
    const crest="M0 -44Q21 -32 40 -33Q45 20 0 45Q-45 20 -40 -33Q-21 -32 0 -44Z";
    draw(crest,gradient(-40,36,"#ecffff","#42f2ff","#1765d4"),ink,6);
    draw("M0-33Q14-25 31-24Q32 13 0 34Q-32 13-31-24Q-14-25 0-33Z",
      gradient(-25,29,"#1685ee","#2743a7"),"#1754ad",3);
    draw("M0-32L0 32Q-29 12-30-23Z","#287be7",null);
    shine("M-34-20L-34-27Q-15-29-2-37",3.5);
    box(-25,-17,50,28,13,ink,"#89fbff",3);
    eyes(0,-3,11,7.8);
    draw("M-8 17L0 23L8 17",null,ice,4);
    for (const x of [-33,33]) dot(x,-11,2.3,cream);
  }
  function boostArt() {
    start(0,-2,1,1,.39);
    draw("M-13 19Q-19 36 0 50Q19 36 13 19Z","#ff502e",ink,5);
    draw("M-9 22Q-10 33 0 43Q10 33 9 22Z",sunny,null);
    draw("M-21-3Q-39 5-35 29L-15 17H15L35 29Q39 5 21-3Z","#ff4625",ink,5);
    box(-16,11,32,14,5,steel,ink,5);
    box(-13,-45,26,17,5,steel,ink,5);
    line(-7,-40,5,-40,cream,4);
    box(-24,-34,48,51,12,gradient(-33,18,"#ffe934","#ff9824","#f55026"),ink,6);
    box(-17,-27,34,38,7,"#ae3023");
    draw("M-4-24H13L4-8H15L-11 11L-5-3H-16Z",sunny,"#803813",2.5);
    shine("M-17-22Q-17-28-9-28H0",3.5);
    line(-13,17,13,17,ink,4);
    end();
  }
  function magnetArt() {
    start(0,0,.95,.95,.41);
    const u="M-39-32V5C-39 56 39 56 39 5V-32H14V5C14 24-14 24-14 5V-32Z";
    draw(u,gradient(-29,40,"#ff88c6","#ff316d","#bb1860"),ink,6);
    draw("M-32 7Q-31 34 0 36Q30 34 32 8Q24 29 0 28Q-24 28-32 7Z","#992253",null);
    shine("M-31-3Q-32 9-27 17",5);
    for(const x of [-27,27]) {
      box(x-13,-37,26,23,4,steel,ink,5);
      box(x-10,-34,20,12,2,"#ddffff");
      line(x-6,-29,x+1,-29,"white",4);
    }
    draw("M-2-46H12L4-30H12L-10-6L-5-23H-14Z",gold,ink,4);
    end();
  }
  function timeArt() {
    // A brass wind-up key, purple rails and a pinched glass sand chamber.
    start(0,5,1,1,-.12);
    line(0,-25,0,-40,ink,12);
    line(0,-25,0,-40,gold,6);
    for(const x of [-9,9]) {
      dot(x,-40,10,gold,ink,4.5);
      dot(x,-40,3.7,ink);
    }
    const glass="M-27-22Q-26-6-9 1V4Q-26 11-27 30H27Q26 11 9 4V1Q26-6 27-22Z";
    draw(glass,gradient(-21,28,"#a2efff","#faffff","#59d1f5"),ink,5);
    draw("M-17-13H17Q11-4 2 0L0 16L-2 0Q-11-4-17-13Z","#fc7b17",null);
    draw("M-20 27Q-12 17 0 12Q13 17 20 27Z",gold,"#e68023",2);
    shine("M-21-18Q-20-11-13-6",3);
    for(const y of [-29,25]) {
      box(-34,y,68,14,6,"#8250e2",ink,5);
      line(-26,y+4,19,y+4,"#d3aeff",4);
      dot(25,y+7,3,sunny);
    }
    end();
  }
  function starArt() {
    const shape="M0-43Q3-44 16-16L43-12Q48-10 42-4L23 14L28 38Q29 45 21 40L0 29L-21 40Q-29 45-28 38L-23 14L-42-4Q-48-10-43-12L-16-16Z";
    draw(shape,gradient(-34,40,"#fff981","#ffda23","#ff8621"),ink,7);
    draw("M-20 32L0 8L21 32L0 22Z","#ff9c12",null);
    shine("M-30-6L-12-9L-3-27",5);
    for(const x of [-9,9]) oval(x,3,4.1,7.5,ink);
  }
  function flagArt() {
    start(1,0,1,1,.11);
    box(-42,29,38,13,5,"#ff6b35",ink,6);
    line(-25,-32,-25,29,ink,11);
    draw("M-23-33C1-49 19-15 42-34V12C20 30 0-2-23 13Z",cream,ink,7);
    draw("M-22-32Q-12-39-2-35V-13Q-13-16-22-10ZM-2-13L19-6V16L-2 10ZM19-28Q30-22 41-33V-11Q32-3 19-6Z","#087eb6",null);
    draw("M-20-9Q-9-17 9-9Q29 0 40-11",null,ink,3);
    dot(-26,-36,8,red,ink,5);
    dot(-28,-38,3,cream);
    end();
  }
  function cupArt() {
    for(const side of [-1,1]) {
      start(0,0,side,1);
      const handle="M20-24H43Q43 3 19 3";
      draw(handle,null,ink,16);
      draw(handle,null,gold,6);
      end();
    }
    box(-9,7,18,25,4,gold,ink,6);
    box(-25,26,50,16,5,"#eb5536",ink,6);
    line(-12,33,12,33,sunny,5);
    draw("M-29-36H29Q30 14 0 16Q-30 14-29-36Z",gradient(-32,16,"#fff880",gold,"#ef8020"),ink,6);
    box(-34,-42,68,12,5,"#ffc323",ink,5);
    shine("M-20-22Q-20-11-16-6",5);
    star(3,-10,13,cream,"#e78116",2);
  }
  function speakerArt(muted) {
    box(-42,-17,31,34,8,"#ffac22",ink,6);
    line(-35,-8,-35,4,cream,4);
    draw("M-24-16L2-34Q8-39 8-28V28Q8 39 2 34L-24 16Z",
      gradient(-30,32,"#8efcff","#11c4ed","#2466c6"),ink,6);
    shine("M-17-13L-1-23",4);
    if (muted) {
      for (const w of [17,8]) for (const sign of [-1,1])
        line(20,sign*11,39,-sign*11,w===17?ink:red,w);
    } else {
      draw("M20-11Q29 0 20 11M32-23Q53 0 32 23",null,ink,7);
    }
  }
  function buttonArt(kind) {
    if (kind==="pause") {
      for (const x of [-18,18]) {
        box(x-12,-34,24,68,8,gradient(-33,33,"#96ffff","#37cdf8","#3979da"),ink,7);
        line(x-5,-23,x-5,5,cream,4);
        dot(x,21,4,"#194779");
      }
    } else if (kind==="restart") {
      draw("M-36-37L-25-25C3-50 43-29 41 5C40 39 1 52-24 31L-11 15C3 27 19 18 20 4C21-11 4-20-10-10L2 1H-40Z",
        gradient(-34,37,"white","#c4ffff","#53e0ff"),ink,6);
      draw("M-32-21L-15-6H-33Z",gold,null);
      shine("M-10-23Q12-35 27-15",4);
    } else {
      start(kind==="resume" ? -10 : 5,0,kind==="resume" ? .84 : 1,1);
      draw("M-26-32Q-26-44-15-38L35-7Q44 0 35 7L-15 38Q-26 44-26 32Z",
        gradient(-33,36,"white","#fff9c9","#ffca39"),ink,6);
      draw("M-18 20L20 0L-18 31Z","#ffad22",null);
      shine("M-17 0V-25L5-12",5);
      end();
      if (kind==="resume") box(24,-34,15,68,6,ice,ink,6);
      else for(const y of [-11,11]) line(-39,y,-32,y,cream,7);
    }
  }
  // A larger portrait for the catalog. Keep the antenna, scarf and rim
  // inside the transparent square, including the dark perimeter stroke.
  function catalogArt() {
    start(0,0,.95,.95,-.105);
    draw("M-17 17Q-37 9-50 26L-37 27L-44 39Q-29 39-13 29Z",
      gradient(14,37,"#ff9d25","#fa4334","#be2242"),ink,4);
    draw("M-41 24Q-34 18-24 21",null,"#ffbc66",3);
    box(-23,21,54,20,9,gradient(21,41,"#ff8146","#ff4331","#c72549"),ink,4);
    line(-12,36,15,36,"#fc6044",2.4);
    line(-10,-20,-17,-39,ink,7);
    line(-10,-20,-17,-39,"#91a6c3",3);
    dot(-17,-39,9,gradient(-47,-30,"#ff9661","#ff4733","#bc2247"),ink,4);
    dot(-20,-42,2.7,cream);
    box(33,-7,14,26,6,"#f0951b",ink,4);
    box(-37,-26,79,56,19,gradient(-24,29,"#ffef54","#ffbf1e","#eb6319"),ink,4.5);
    box(-30,-24,69,46,16,gradient(-23,22,"#fff079","#ffca22","#ffac18"));
    shine("M-24-11Q-22-20-10-20H8",3.3);
    dot(15,-20,1.7,cream);
    box(-23,-13,66,37,15,"#d47614");
    box(-22,-14,65,36,15,gradient(-13,22,"#43527d","#202747","#101c3c"),ink,4);
    draw("M-18 1Q-18-11-6-11H17L6 0Z","#51668c",null);
    draw("M-14-6Q-11-10-4-10",null,"#adbedd",1.6);
    eyes(12,2,15,7.4);
    draw("M6 9Q12 17 18 9",null,ice,3);
    for(const x of [-6,29]) line(x-2,12,x+2,12,"#fe8792",2.8);
    dot(-34,5,13,gradient(-8,16,"#ffd62b","#f47019"),ink,4);
    dot(-34,5,8.4,gold,ink,2.5);
    line(-37,2,-31,8,"#fff388",3);
    end();
    star(32,-35,10,"#ffdf27",ink,2.8);
    star(42,-23,3.8,cream,ink,4);
  }
  function toy(kind,x,y,size) {
    start(x,y,size/100);
    if (kind==="shield") shieldArt();
    else if (kind==="extra") boostArt();
    else if (kind==="magnet") magnetArt();
    else if (kind==="slow") timeArt();
    else if (kind==="star") starArt();
    else if (kind==="cup") cupArt();
    else if (kind==="flag") flagArt();
    else if (kind==="sound" || kind==="muted") speakerArt(kind==="muted");
    else if (kind==="catalog") catalogArt();
    else buttonArt(kind);
    end();
  }

  // Use the same vector originals for fixed controls and high-resolution export.
  function illustrate(surface,kind) {
    const scene=c;
    c=surface.getContext("2d");
    try {
      c.lineJoin=c.lineCap="round";
      toy(kind,surface.width/2,surface.height/2,Math.min(surface.width,surface.height));
    } finally { c=scene; }
  }
  for(const surface of canvas.ownerDocument?.querySelectorAll("canvas[data-toy]") || []) {
    // Keep the final downscale small on low-density phone displays.
    surface.width=surface.height=Math.min(128,Math.ceil(32*devicePixelRatio));
    illustrate(surface,surface.dataset.toy);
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
        star(x+36,y-30,10,cream,ink,1.8);
        star(x-37,y+20,7,colors[item.kind],ink,2.3);
      }
      toy(item.kind,x,y,power ? 82 : 37);
    }
  }
  function effect(s,anim) {
    const kind=anim.notice ? anim.symbol : s.power;
    if (!kind) return;
    const seconds=Math.ceil((s.until-s.ticks)*Runner.stepDuration(s));
    const names={slow:"Slow motion",extra:"Extra boost",magnet:"Star magnet"};
    const label=anim.notice ? anim.message : names[kind]+"  "+seconds+"s";
    start(W*.53,H*(phoneWide ? .215 : .185),phoneWide ? 1.17 : 1);
    c.font="900 21px Arial, sans-serif";
    const accent=colors[kind], timed=s.power===kind;
    const textWidth=c.measureText(label).width;
    const width=textWidth+(accent ? 78 : 32), left=-width/2;
    box(left,-22,width,46,23,gradient(-22,24,"#424879","#222947","#1b2041"),ink,4);
    line(left+33,-18,-left-24,-18,"#6572a2",2);
    if (accent) {
      toy(kind,left+17,0,60);
      dot(-left-13,0,3,accent);
    }
    if (timed) {
      const portion=(s.until-s.ticks)*Runner.DT/Runner.duration[s.power];
      const x=left+52;
      line(x,16,x+textWidth,16,"#0e1434",5);
      line(x,16,x+textWidth*portion,16,accent,4);
    }
    c.fillStyle=cream;
    c.textBaseline="middle"; c.textAlign="center";
    c.fillText(label,accent ? 13 : 0,timed ? -1 : 2);
    end();
  }

  function leg(foot,far,bend) {
    const hip=far ? 4 : -6;
    const knee=(foot.x+hip)*.5+5;
    const shin=-17+bend*.45+foot.y*.4;
    for(const [color,w] of [[ink,14],[far?"#526383":"#93b3cc",8]]) {
      line(hip,-28+bend,knee,shin,color,w);
      line(knee,shin,foot.x,foot.y-7,color,w);
    }
    start(foot.x,foot.y-2,1,1,foot.angle);
    draw("M-12-12H3Q15-12 18-4Q18 0 12 0H-11Q-14 0-12-12Z",far?"#b6353b":red,ink,3.5);
    line(-9,-3,14,-3,far?"#e67837":"#ffcb47",3);
    line(3,-9,8,-8,cream,2);
    end();
  }
  function arm(swing,far,air,bend) {
    const sx=far ? 10 : -13, sy=-42+bend;
    const ex=sx-4+16*swing, ey=sy+14-3*swing*swing;
    const x=sx+7+29*swing, y=sy+15-10*swing*swing-7*swing-air*5;
    for(const [color,w] of [[ink,14],[far?"#536891":"#89a9c9",8]]) {
      line(sx,sy,ex,ey,color,w);
      line(ex,ey,x,y,color,w);
    }
    dot(sx,sy,9,gold,ink,3);
    dot(sx,sy,3,"#e08314");
    dot(x,y,10,far?"#78a1c2":"#ade7f6",ink,3.6);
    oval(x+2,y-4,5,3,cream);
  }
  function bot(s,t,mode,pose) {
    const idle=mode==="ready", hurt=!!s.dead;
    const flame=pose.boost>0;
    const footY=ground-s.y;
    const size=idle ? Math.min(phoneWide?1.42:1.29, W/650) : 1;
    const step=robotStep(s.x);
    const mix=(a,b,k)=>a+(b-a)*k;
    const f=Math.min(1,Math.max(0,s.y/76));
    const air=f*f*(3-2*f);
    const thrust=sin(Math.PI*pose.boost), compression=sin(Math.PI*pose.land);
    const bend=idle ? sin(t*3)*1.4 : reduced ? 0 :
      step.bounce*(1-air)+compression*4-sin(Math.PI*pose.jump)*3;
    const puff=reduced ? 0 : compression*.10 - sin(Math.PI*pose.jump)*.09;
    const tilt=hurt ? -.26 : idle ? .055 : reduced ? .12 :
      mix(.14,.015-.085*pose.pitch,air)-thrust*.08;
    // Collected stars light up a cosmetic comet tail, one colour at a time.
    const tail=Math.min(3,Math.floor(s.stars/5));
    for(let j=0;j<tail;j++) {
      const x=hero-76-j*23, y=footY-57+(reduced ? 0 : 7*sin(t*7-j));
      const color=[gold,"#69fff6","#ff96cf"][j];
      line(x-15,y,x,y,color,4);
      star(x,y,11-j,color,ink,2.5);
      dot(x,y,2.5,cream);
    }
    if (s.ground) oval(hero,ground+1,38*size,6,"#2024456b");
    if (s.shield) {
      dot(hero,footY-57,70,"#55ddff47","#0968b7",6);
      dot(hero,footY-57,67,null,"#84ffff",4);
      start(hero,footY-57);
      draw("M-53-27Q-47-43-29-52",null,cream,6);
      star(53,35,10,cream);
      end();
    }
    start(hero,footY,size);
    function foot(p,far) {
      if (idle) return {x:far?12:-11,y:0,angle:0};
      return {x:mix(p.x,far?19:-15,air),y:mix(p.y,far?-14:-5,air),
        angle:mix(p.angle,far?-.28:.48,air)};
    }
    const swing=idle ? -.54 : mix(step.swing,-.91,air);
    leg(foot(step.far,true),true,bend);
    arm(-swing,true,air,bend);
    leg(foot(step.near,false),false,bend);
    // Only the sprung torso tilts and squashes. The soles stay in track space.
    start(0,-25+bend,1+puff,1-puff,tilt);
    c.translate(0,25);
    if (flame) {
      start(-34,-32,1,1,.61);
      const l=10+54*thrust+4*sin(t*49);
      oval(0,l*.46,16,l*.68,"#fff6a474");
      c.beginPath(); c.moveTo(-11,0);
      c.quadraticCurveTo(-17,l*.38,-1,l);
      c.quadraticCurveTo(19,l*.44,10,0);
      paint("#ff7122",ink,3);
      oval(0,l*.3,8,l*.34,"#ffe823");
      oval(0,l*.21,5,l*.25,cream);
      end();
    }
    box(-39,-44,18,15,4,"#91b5d7",ink,4);
    box(-42,-65,21,31,9,red,ink,4);
    line(-38,-56,-38,-48,"#ffad5e",3);
    box(-21,-55,44,34,11,"#f3911b",ink,4);
    box(-17,-54,38,27,8,gold);
    box(5,-42,14,12,4,ink);
    box(8,-39,8,6,2,s.power==="extra"?gold:s.boosted?"#74729c":"#61ffeb");
    start(-16,-50,1,1,.06+.09*sin(t*14));
    draw("M0 0Q-25-12-49 3L-36 6L-43 15Q-20 4 0 10Z",red,ink,3);
    end();
    box(-23,-55,48,10,5,red,ink,3.5);
    start(4,-76,1,1,idle ? .03*sin(t*2) : -.035);
    line(-13,-20,-23,-37,ink,4.8);
    dot(-23,-38,6.3,red,ink,3.4);
    dot(-25,-40,2,cream);
    box(-36,-26,70,51,17,"#ed801e",ink,4.6);
    box(-27,-24,60,44,15,gold);
    draw("M-22-12Q-20-21-10-21H16",null,"#fff08a",4);
    // Side panel, one visible ear and a visor wrapping around the leading edge.
    box(-11,-17,49,36,13,"#11203c",ink,3.6);
    box(-8,-14,43,29,10,"#20304e");
    draw("M-6-4Q-6-13 4-13H23L10 0H-6Z","#30476a",null);
    dot(-25,1,13,"#ec7623",ink,3.6);
    dot(-25,1,8.5,gold,ink,2.4);
    line(-28,-1,-22,3,"#fff18e",2.5);
    const blink=!reduced && t%3.8>3.68;
    const eyes="#79fffa";
    for(const x of [8,29]) {
      if(hurt) {
        line(x-3,-4,x+3,3,eyes,2.8);
        line(x+3,-4,x-3,3,eyes,2.8);
      } else if(blink) line(x-3,0,x+3,0,eyes,3);
      else oval(x,-1,x===8?4.2:3,6.1,eyes);
    }
    if (hurt || flame) oval(20,8,3.5,3.6,eyes);
    else draw("M15 6Q20 13 25 6",null,eyes,2.5);
    end();
    end();
    arm(swing,false,air,bend);
    end();
  }

  function render(s,mode,anim) {
    reduced = anim.reduced;
    const t=reduced ? 0 : anim.time;
    c.setTransform(scale,0,0,scale,0,0);
    c.lineCap=c.lineJoin="round";
    c.imageSmoothingQuality="high";
    const zone=landscape(s,reduced?0:s.x,t);
    const offset=s.x-hero;
    let left=-10;
    for (const o of s.obstacles) {
      if(o.kind!=="gap") continue;
      const x=o.x-offset;
      if(x>W+20) break;
      if(x+o.w<-20) continue;
      terrain(left,x,offset,zone);
      left=x+o.w;
    }
    terrain(left,W+10,offset,zone);
    if(mode!=="ready") goodies(s,offset,t);
    for (const o of s.obstacles) {
      const x=o.x-offset;
      if(x>W+100) break;
      if(x+o.w<-100) continue;
      if(o.saved && o.kind!=="gap") continue;
      start(x,ground);
      if(o.kind==="barrier") barrier(o,t);
      if(o.kind==="gap") chasm(o,t);
      if(o.kind==="mover") mover(o,s.time);
      if(o.kind==="overhead") overhead(o,t);
      if(o.kind==="cargo") cargo(o);
      if(o.kind==="train") train(o,s.time);
      if(o.kind==="gate") gate(o,s.time);
      if(o.kind==="wheel") wheel(o,t);
      if(mode==="running" && o.kind!=="overhead" && o.kind!=="mover" && o.at<=20 && o.at-s.time<.58 && s.time<o.at && !s.jumped) {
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
      station(s);
      effect(s,anim);
      if (anim.award>0 && !anim.notice) caption(W/2,H*(s.power?.33:.24),anim.awardText,gold);
    }
  }
  return {resize,render,illustrate};
}
