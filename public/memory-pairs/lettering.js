// Hand-cut capitals. Widths are for the untrimmed paper, at a nominal height of 34.
(() => {
  'use strict';
  const type = {
    A:[26,'M0 34L9 1 18 0 26 33 16 34 16 27 9 27 8 34ZM10 21L15 20 13 9Z'],
    B:[24,'M2 34L1 1 13 0Q23 0 22 9Q22 14 17 16Q24 17 24 24Q23 35 11 34ZM10 6L10 14Q16 13 15 9Q15 5 10 6ZM10 20L10 28Q16 28 16 24Q16 19 10 20Z'],
    C:[24,'M23 3L20 12C6 0 5 32 18 26L22 23 24 31Q17 36 9 33C-4 29-2 6 8 2Q16-2 23 3Z'],
    D:[25,'M2 34L1 1Q23-4 24 15Q26 35 2 34ZM10 7L11 27Q16 25 16 16Q16 9 10 7Z'],
    E:[22,'M1 1L22 0 21 8 10 7 10 14 19 13 18 21 10 20 10 27 22 25 21 34 2 33Z'],
    F:[21,'M1 2L21 0 21 8 10 8 10 15 19 14 18 22 10 21 11 33 2 34Z'],
    G:[26,'M23 3L20 11Q9 3 9 18Q9 29 17 27L17 21 13 21 13 15 25 14 24 32C10 38-1 32 0 17Q2-6 23 3Z'],
    H:[25,'M1 2L10 0 10 14 16 13 16 1 24 0 25 34 15 33 16 20 10 21 11 33 2 34Z'],
    I:[13,'M1 1L12 0 11 5 10 5 11 28 13 28 12 34 0 34 0 29 2 28 2 6 0 6Z'],
    J:[21,'M3 1L21 0 20 24Q19 37 3 34L0 26Q11 29 11 23L12 7 4 8Z'],
    K:[26,'M1 1L10 0 10 14 17 0 26 2 16 17 26 32 16 34 10 21 11 34 2 33Z'],
    L:[21,'M1 1L11 0 10 27 21 25 20 34 1 34Z'],
    M:[33,'M0 33L3 1 11 0 17 15 23 1 30 0 33 34 23 33 23 16 16 29 10 16 10 34Z'],
    N:[25,'M1 2L9 0 17 18 16 1 24 0 25 33 17 34 9 17 10 33 2 34Z'],
    O:[26,'M13 0Q26-2 26 16Q26 34 13 34Q-1 36 0 17Q1 1 13 0ZM13 7Q8 7 9 18Q9 28 13 27Q17 27 17 16Q17 7 13 7Z'],
    P:[24,'M1 1Q24-4 24 11Q24 23 10 23L11 33 2 34ZM10 7L10 17Q16 16 16 11Q16 6 10 7Z'],
    Q:[27,'M13 0Q26-2 26 16Q26 27 22 30L27 35 19 38 16 34Q-1 37 0 17Q1 1 13 0ZM13 7Q8 7 9 18Q9 28 13 27Q17 27 17 16Q17 7 13 7Z'],
    R:[26,'M1 1Q24-4 23 11Q23 17 17 20L26 32 16 34 10 22 11 34 2 33ZM10 7L10 16Q16 15 15 10Q15 6 10 7Z'],
    S:[22,'M21 2L19 10Q11 5 9 9C7 13 24 14 22 25Q19 39 0 32L2 24Q11 29 13 26C16 21-2 20 1 8Q4-3 21 2Z'],
    T:[25,'M1 1L24 0 25 9 17 8 18 33 8 34 9 8 0 9Z'],
    U:[25,'M1 1L11 0 10 21Q10 28 13 27Q17 27 16 20L16 2 25 0 24 22Q24 35 12 34Q0 34 1 23Z'],
    V:[26,'M0 2L10 0 13 22 18 0 26 1 17 33 9 34Z'],
    W:[35,'M0 2L10 0 11 20 16 6 21 6 24 20 26 0 35 1 29 33 21 34 17 21 13 33 6 34Z'],
    X:[25,'M0 2L10 0 13 11 18 1 25 0 17 17 25 33 16 34 12 23 8 34 0 33 8 17Z'],
    Y:[25,'M0 2L10 0 14 13 18 0 25 1 17 20 18 33 8 34 9 20Z'],
    Z:[23,'M1 1L22 0 23 7 10 28 23 25 22 34 1 34 0 28 13 7 2 9Z'],
    '!':[11,'M0 1L11 0 8 22 3 23ZM1 27L9 25 10 33 1 34Z']
  };

  function word(text, hero = false) {
    let w = 0, parts = '';
    for (const [i,ch] of [...text.toUpperCase()].entries()) {
      if (!type[ch]) { w += 10; continue; }
      const [width,d] = type[ch], tilt = [-5,2,-1,4,-3,5][i % 6] * (hero ? 1 : .54);
      const y = [2,-1,1,-2,0][i % 5] * (hero ? 1 : .4);
      parts += `<path transform="translate(${w} ${y}) rotate(${tilt} ${width/2} 17)" d="${d}"/>`;
      w += width + (hero ? 3.5 : 3);
    }
    return `<svg aria-hidden="true" class="cut-type${hero ? ' title-type' : ''}" viewBox="-3 -5 ${w+4} ${hero ? 48 : 44}" fill-rule="evenodd">
      ${hero ? `<g fill="#9b2940" transform="translate(.8 4)">${parts}</g><g fill="#ff823a" transform="translate(.5 2)">${parts}</g>` : ''}
      <g fill="currentColor">${parts}</g></svg>`;
  }

  // Little bits of pulp. Reuse one paper tile, in register on every back.
  function fibre() {
    const canvas = document.createElement('canvas');
    const n = canvas.width = canvas.height = 224;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const data = ctx.createImageData(n,n);
    let state = 3451;
    const random = () => ((state = Math.imul(state,1664525) + 1013904223 >>> 0) / 4294967296);
    for (let i=0; i<data.data.length; i+=4) {
      const light = random() < .5;
      data.data[i] = light ? 255 : 73;
      data.data[i+1] = light ? 251 : 12;
      data.data[i+2] = light ? 203 : 39;
      data.data[i+3] = 30 * random() ** 1.55;
    }
    ctx.putImageData(data,0,0);
    for (let i=0; i<1140; i++) {
      const x = n * random(), y = n * random(), angle = 5 * random(), len = .8 + 10.5 * random() ** 3;
      ctx.strokeStyle = random() < .55 ? '#fff5c953' : '#5c102c26';
      ctx.lineWidth = .2 + random() * .7;
      ctx.beginPath(); ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x + len * Math.cos(angle) * .45 + random(),y + len * Math.sin(angle) * .45,
        x + len * Math.cos(angle), y + len * Math.sin(angle));
      ctx.stroke();
    }
    document.documentElement.style.setProperty('--pulp','url("' + canvas.toDataURL() + '")');
  }
  window.Paper = { word, fibre };
})();
