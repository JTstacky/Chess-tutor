// A day at the bay. Cards are 180 × 252. The little posters inside the border
// have their own 156 × 188 drawing space. All drawings, including type, live here.
(function () {
  'use strict';
  const ink = '#15394b', sea = '#087f80', pool = '#71c9c4', sky = '#b9e3d9',
        paper = '#fff5d9', white = '#fffcf0', sun = '#ffbd39', gold = '#ec8635',
        red = '#df4937', blush = '#f7ab98', rose = '#ab3444';
  const path = (color, d) => `<path fill="${color}" d="${d}"/>`;
  const pen = (color, size, d) => `<path fill="none" stroke="${color}" stroke-width="${size}" stroke-linejoin="round" stroke-linecap="round" d="${d}"/>`;
  const dot = (color, x, y, r, ry = r) => `<ellipse fill="${color}" cx="${x}" cy="${y}" rx="${r}" ry="${ry}"/>`;
  const box = (color, x, y, w, h, r = 0) => `<rect fill="${color}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const group = (transform, shapes) => `<g transform="${transform}">${shapes}</g>`;
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const turn = (angle, x, y, shapes) => group(`rotate(${angle} ${x} ${y})`, shapes);
  const at = (x, y, scale, shapes) => group(`translate(${x} ${y}) scale(${scale})`, shapes);
  const fleck = (c, x, y, r) => at(x, y, r, path(c, 'M0-1Q.12-.1.76 0Q.1.08 0 1Q-.12.1-.76 0Q-.1-.12 0-1Z'));
  const flower = (c, x, y, r, heart) => at(x, y, r / 10, repeat(6, i => turn(i * 60, 0, 0, dot(c, 0, -5.8, 3.3, 5))) + dot(heart, 0, 0, 3.9));
  const gull = (x, y, scale, c = ink) => at(x, y, scale, path(c, 'M-16-4Q-6-7 0 0Q5-10 15-9Q3-5 1 5L-1 6Q-5-1-16-4Z'));
  const wave = (c, y, offset = 0) => path(c, `M${offset - 24} ${y} ${'q6 7 12 0t12 0'.repeat(9)}v74h-216Z`);
  const cloud = (x, y, k) => at(x, y, k, path(white, 'M0 0Q-1-8 10-8C10-23 35-25 38-11Q48-14 49-6Q58-7 59 0Z'));
  const rays = (x, y, r, color) => repeat(12, i => turn(i * 30, x, y, path(color, `M${x - 1.7} ${y - r}l1.7 -9 1.7 9Z`)));
  const sand = () => path(sun, 'M0 147C49 158 128 130 156 139V190H0Z') +
    path(gold, 'M-2 179Q36 168 66 177T159 165V191H-2Z') +
    pen(paper, 2, 'M10 161h3m3 5h1m10 1h4m93-14h6m9-4h2M93 183l3-1m-24-8h3');
  const shell = (x, y, k, c = red) => at(x, y, k,
    path(c, 'M0 9Q-18 3-13-6Q-11-9-7-7Q-5-14 0-11Q6-15 8-7Q14-9 14-3Q14 3 4 9L5 12H-2Z') +
    pen(paper, 1.7, 'M-8-4L-2 5M-2-7L0 4M5-7L3 5M10-3L6 5'));
  // Signwriter's capitals with individually fitted widths and counterforms.
  const letters = {
    A: [12, 'M0 16L3.9.2L8.2 0L12 16H8.4L7.8 12.8H4L3.4 16ZM4.6 10H7.2L5.9 3.6Z'],
    B: [11, 'M.3.3Q10-1 10 4Q10 6.6 7.7 7.4Q10.8 8 10.7 11.3Q10.8 17 0 16ZM3.5 2.9V6.6Q6.6 6.7 6.6 4.6Q6.6 2.5 3.5 2.9ZM3.4 9V13.2Q7.1 13.5 7.1 11Q7.1 8.7 3.4 9Z'],
    C: [11, 'M10.8 2L8.7 4.4Q4-0.1 3.8 8Q3.6 15.6 9 11.6L10.8 14.5C7.4 18 .1 17.1.1 8.3C.1-.5 6.9-1.8 10.8 2Z'],
    D: [11.5, 'M.3.2C8-1 11.2 1.6 11.2 7.8C11.2 14.7 7.6 16.6.1 16ZM3.7 3L3.6 13.2Q7.6 13.6 7.5 8Q7.6 2.7 3.7 3Z'],
    E: [9.5, 'M.1 0H9.2V3L3.7 3.1L3.6 6.4H8.2V9.3L3.6 9.4V13L9.4 12.9L9.3 16.1L0 16Z'],
    F: [9.4, 'M.2 0L9.2.1V3L3.7 3.1V6.6H8.5V9.7H3.7L3.6 16H0Z'],
    G: [12, 'M11 1.6L9.2 4.3C6.1 1.7 3.6 3.1 3.6 8.2Q3.6 14.3 8 12.9V10H5.8V7.2H11.4V15.2Q.1 19.3.1 8.4C.1.8 5.3-2.2 11 1.6Z'],
    H: [11.8, 'M0 .2L3.6 0V6.2H8L8.1.1L11.6 0L11.4 16H7.9V9.3H3.6L3.5 16H0Z'],
    I: [4, 'M.2 0H3.8L3.7 16H0Z'],
    J: [8.7, 'M5 0H8.6L8.5 10.7Q8.5 17.9.1 15.9L.5 12.8Q5.2 14.2 5 10Z'],
    K: [11.8, 'M0 .1L3.5 0V6.6L7.7 0H11.7L6.9 7.2L11.8 16H7.6L4.6 10L3.5 11.5V16H0Z'],
    L: [9, 'M.2 0H3.8L3.6 12.9H9V16H0Z'],
    M: [15, 'M.8 0H4.7L7.6 9L10.5 0H14.2L15 16L11.6 16.1L11.3 6L8.6 14.4H6.3L3.6 6L3.3 16H0Z'],
    N: [12, 'M.1.1L3.5 0L8.4 9.4L8.2.1H11.6V16H8.2L3.4 6.7L3.5 16H0Z'],
    O: [12.5, 'M6.5-.2Q12.5-.2 12.3 8Q12.3 16.3 6.1 16.3Q0 16.3.1 8Q.1-.2 6.5-.2ZM6.3 2.8Q3.7 2.8 3.8 8Q3.6 13.3 6.1 13.3Q8.8 13.3 8.6 8Q8.8 2.8 6.3 2.8Z'],
    P: [10.6, 'M.1.2Q10.7-1.3 10.5 5.3Q10.6 11 3.6 10.6V16H0ZM3.6 2.9V7.8Q7.1 8.1 7 5.3Q7.1 2.7 3.6 2.9Z'],
    Q: [13, 'M6.4 0Q12.3 0 12.3 8Q12.4 12 10.4 14.1L13 16L10.8 18.2L8 16Q0 17 .1 8Q.1 0 6.4 0ZM6.2 2.9Q3.7 2.9 3.7 8Q3.7 13 6.1 13Q8.9 13 8.7 8Q8.7 2.9 6.2 2.9Z'],
    R: [11.3, 'M.2.2Q10.7-1.4 10.4 5Q10.4 8.3 7.6 9.4L11.4 16H7.3L4.4 10.2H3.6L3.5 16H0ZM3.5 2.9V7.4Q7.1 7.7 7 5.1Q7.1 2.5 3.5 2.9Z'],
    S: [10.3, 'M9.7 1.4L8.2 4C6.5 2.8 3.9 2.5 3.9 4.3C3.8 6.4 10.2 6.5 10.1 11.3Q9.9 18.9 0 15L1.3 12Q6.6 14.7 6.6 11.8C6.6 9.6.1 9.4.4 4.5Q.8-2.4 9.7 1.4Z'],
    T: [11.2, 'M0 .1L11.2 0L11.1 3.1H7.4L7.3 16H3.8V3.2H0Z'],
    U: [11.6, 'M.1.1H3.7V10.3Q3.5 13.3 5.8 13.2Q8 13.3 7.9 10.3L8 0L11.5.1L11.4 10.4Q11.6 16.2 5.7 16.2Q0 16.3 0 10.4Z'],
    V: [11.6, 'M0 .1L3.7 0L5.9 11.9L8.2 0H11.7L8 16H3.8Z'],
    W: [16, 'M0 .1H3.6L5.1 10.7L6.6 2H9.5L11.2 10.7L12.6 0H16L13.3 16H9.7L8 7.8L6.4 16H2.7Z'],
    X: [11.7, 'M0 0H4.1L6 4.9L8 0H11.7L8 7.6L11.7 16H7.8L5.7 10.6L3.7 16H0L3.9 7.7Z'],
    Y: [11.7, 'M0 0H3.9L6 6.1L8.2 0H11.7L7.6 9.6V16H4V9.6Z'],
    Z: [10.3, 'M.4 0H10V2.6L4.2 13H10V16H0V13.4L5.9 3H.4Z'],
    ' ': [4.8, ''],
  };
  function lettering(text, c = ink, limit = 148, height = 21) {
    const glyphs = [...text.toUpperCase()].map(s => letters[s] || letters[' ']);
    const gap = 1.85, w = glyphs.reduce((n, [width]) => n + width + gap, -gap);
    let x = -w / 2;
    return `<g fill-rule="evenodd" transform="scale(${Math.min(height / 16, limit / w)})">` +
      glyphs.map(([width, d], i) => {
        const glyph = d ? group(`translate(${x} -8) rotate(${[-1, .65, -.3, .9][i % 4]} 5 8)`, path(c, d)) : '';
        x += width + gap;
        return glyph;
      }).join('') + '</g>';
  }

  // Twelve costumed animals around the bay, one species for each pair.
  // Reuse a tiny catchlight so every gaze reads on the smallest hand.
  const pupil = (x, y, r = 4.3) => dot(ink, x, y, r, r * 1.33) + dot(white, x + r * .28, y - r * .5, r * .31);
  const bubble = (x, y, r) => at(x, y, r / 12, dot(pool, 0, 0, 12) +
    dot(sea, 0, 0, 10.5) + pen(white, 2.4, 'M-7-3Q-5-8 0-8') + dot(sky, 6, 4, 2));

  function skipper() {
    const cap = turn(-6, 79, 62,
      path(white, 'M27 63Q13 60 12 44C10 22 45 11 75 11C105 9 141 15 144 34Q147 53 127 60L113 78L38 81Z') +
      path(sky, 'M15 40Q15 54 33 54Q77 35 129 48Q138 46 143 37Q143 52 127 60L113 78L38 81L27 63Q13 60 15 40Z') +
      path(ink, 'M26 54Q74 35 130 50L127 66Q144 83 94 80Q52 72 29 81L31 67Z') +
      pen(sun, 3, 'M33 65Q75 50 124 61') + dot(sun, 33, 65, 4) + dot(sun, 124, 61, 4) +
      dot(ink, 83, 41, 20) + dot(sun, 83, 41, 17) + dot(ink, 83, 41, 14.5) +
      dot(paper, 83, 34, 4) + dot(ink, 83, 34, 1.7) +
      pen(paper, 2.8, 'M83 37V52M77 40H89M73 45Q82 58 93 45') +
      path(paper, 'M71 42L77 45L72 48ZM95 42L89 45L94 48Z'));
    return dot(sun, 19, 61, 16) + cloud(-22, 80, 1) + gull(134, 15, .58) +
      wave(pool, 108) + wave(sea, 127, 6) +
      path(ink, 'M-4 191Q-1 142 55 143H104Q152 145 162 194Z') +
      path(white, 'M42 150L75 191L121 149Z') + path(red, 'M56 158L76 174L99 158L84 179L90 192H63L68 177Z') +
      pen(pool, 3, 'M27 160L46 165L41 172L60 189M126 158L109 166L113 174L94 188') +
      dot(sun, 19, 177, 5) + dot(sun, 137, 176, 5) +
      turn(5, 78, 105,
        path(ink, 'M19 88L5 22Q8 13 56 56L106 52Q142 6 145 22L137 86Q157 114 139 127L149 131Q133 149 109 149Q77 174 40 151Q16 148 6 131L16 126Q1 117 19 88Z') +
        path(blush, 'M22 72L13 35L45 64ZM114 59L139 30L132 73Z') +
        path(white, 'M78 67C72 98 60 106 35 110Q14 132 43 145Q74 164 109 145Q144 129 116 105Q92 96 78 67Z') +
        pen(sky, 3, 'M41 89Q48 81 59 85M95 80Q109 74 115 84') +
        dot(sun, 53, 101, 13, 14) + dot(sun, 102, 97, 13, 14) +
        pupil(56, 101, 8.2) + pupil(105, 97, 8.2) +
        dot(red, 31, 111, 8, 5) + dot(red, 124, 105, 8, 5) +
        path(ink, 'M55 130L77 118L102 126C99 152 66 158 55 130Z') +
        path(red, 'M68 145Q81 132 94 140Q84 154 68 145Z') +
        dot(paper, 62, 119, 20, 14) + dot(paper, 94, 117, 20, 14) +
        path(rose, 'M66 109Q77 104 89 108Q82 124 79 122Q73 121 66 109Z') +
        pen(ink, 2.6, 'M79 120Q76 130 61 131M79 120Q84 130 97 127') +
        pen(white, 2.4, 'M47 117L3 111M47 122L1 123M49 127L11 137M109 112L149 101M110 117L154 114M108 122L149 129') +
        dot(ink, 54, 117, 1.6) + dot(ink, 59, 122, 1.6) + dot(ink, 103, 116, 1.6)) +
      group('translate(14 5) scale(.83 .97)', cap);
  }

  function scoops() {
    const cone = turn(13, 132, 149,
      path(gold, 'M104 138H153L129 199Z') + path(sun, 'M104 138H139L128 196Z') +
      pen(rose, 1.5, 'M112 153L134 175M118 145L139 166M131 145L143 157M122 178L144 156M118 167L139 146M114 158L126 146') +
      dot(blush, 128, 130, 24, 18) + path(red, 'M105 131Q121 146 151 132Q164 147 144 146Q142 156 133 150L133 160Q129 166 126 159L126 151Q118 154 114 147Q97 148 105 131Z') +
      path(white, 'M107 126Q110 109 127 109Q145 108 150 128Q143 123 140 129Q132 137 126 128Q119 133 115 127Z') +
      pen(sea, 2.5, 'M116 122l3-4m19 2l-2-2m-9 14l-3 1m17 4l2-3') +
      pen(ink, 2.5, 'M129 107Q131 96 140 94') + dot(red, 128, 107, 7.5) + dot(white, 126, 105, 2));
    return rays(76, 91, 78, gold) + fleck(white, 142, 18, 9) + fleck(white, 15, 125, 12) +
      path(white, 'M-2 192Q4 147 51 144L94 142Q136 144 146 195Z') +
      path(sea, 'M27 194L32 149L43 146L45 171L97 170L96 144L107 147L115 195Z') +
      dot(sun, 38, 176, 4) + dot(sun, 103, 175, 4) +
      turn(-8, 71, 96,
        dot(ink, 26, 56, 30) + dot(ink, 119, 57, 32) +
        dot(blush, 26, 56, 23) + dot(blush, 119, 57, 24) +
        pen(red, 3, 'M10 57Q12 39 26 40M127 41Q137 46 136 57') +
        path(ink, 'M27 101Q13 72 44 57Q68 40 106 56Q127 70 117 105Q130 137 88 151L87 157Q71 170 55 157L54 149Q14 135 27 101Z') +
        path(paper, 'M32 96Q29 66 51 69Q67 68 72 94Q81 59 101 69Q119 76 113 102Q136 128 98 140Q70 163 44 141Q12 130 32 96Z') +
        pen(ink, 3.8, 'M40 97Q48 85 57 94M86 92Q95 81 102 94') +
        pen(ink, 2.1, 'M41 95l-5-3m65-1l5-4') + dot(blush, 39, 113, 11, 8) + dot(blush, 102, 110, 10, 7) +
        pen(ink, 1.9, 'M47 110L12 101M48 114L10 115M93 107L131 95M92 112L122 111') +
        dot(rose, 72, 104, 11, 8) + dot(blush, 69, 101, 3.5, 2) +
        path(ink, 'M47 119Q69 124 96 113C93 142 58 148 47 119Z') +
        path(white, 'M61 120L78 118L79 129L63 130Z') + pen(ink, 1.4, 'M70 122L71 130') +
        path(red, 'M61 136Q72 129 85 135Q73 144 61 136Z') +
        pen(ink, 2.3, 'M49 119Q70 122 72 111Q73 120 95 114') +
        path(white, 'M28 27L111 11L114 59Q71 54 37 66Z') +
        path(red, 'M34 24L45 22L56 59L45 61ZM58 21L70 19L77 56L66 57ZM83 17L95 14L99 55L88 56Z') +
        path(paper, 'M28 27L111 11L114 21L31 36Z') +
        path(white, 'M33 54Q79 42 116 48L116 65Q74 60 36 70Z') +
        pen(red, 2.8, 'M37 65Q74 56 112 61') + flower(red, 75, 54, 11, sun)) + cone;
  }

  function bubbles() {
    const mask = path(ink, 'M10 89Q11 70 32 69L99 67Q123 65 125 91L122 108Q119 127 95 126Q77 127 70 115Q67 110 62 117Q48 133 24 125Q9 120 10 89Z') +
      path(sun, 'M15 90Q15 74 32 74L100 72Q119 70 120 92L117 108Q112 124 90 120Q78 120 71 111Q67 106 60 112Q48 126 25 120Q14 117 15 90Z') +
      box(pool, 22, 80, 39, 35, 13) + box(pool, 73, 78, 40, 35, 13) +
      dot(white, 43, 97, 14, 16) + dot(white, 91, 95, 14, 16) +
      pupil(48, 94, 8) + pupil(96, 92, 8) +
      pen(white, 2.6, 'M26 94L37 83M26 101L31 96M103 107L109 101');
    return path(pool, 'M0 0H156V21Q127 9 94 24T0 30Z') +
      pen(sky, 2.2, 'M0 18Q31 31 66 20M103 12Q121 7 138 11') +
      bubble(21, 40, 11) + bubble(11, 60, 5) + bubble(139, 95, 13) + bubble(149, 73, 5) +
      path(ink, 'M-4 196Q5 150 59 149L98 146Q141 146 161 194Z') +
      path(sun, 'M2 188Q7 165 30 160L47 190ZM154 190Q147 160 119 157L109 190Z') +
      pen(pool, 4, 'M35 157Q68 185 106 156M71 170L73 188') +
      turn(-6, 73, 100,
        path(pool, 'M12 99C1 56 49 28 67 66Q102 22 122 75L125 101C147 116 119 162 70 163C23 165-9 132 12 99Z') +
        path(sky, 'M7 119Q66 104 127 117C129 143 103 160 68 162Q19 159 7 119Z') +
        pen(ink, 4, 'M20 70Q31 50 51 59M82 54Q100 42 112 61') +
        path(ink, 'M4 86L128 81L128 98L4 104Z') + mask +
        dot(sea, 14, 113, 4) + dot(sea, 9, 123, 2.3) + dot(sea, 121, 112, 3) +
        dot(sea, 62, 121, 2.5) + dot(sea, 74, 120, 2.5) +
        dot(red, 25, 128, 7, 4) + dot(red, 110, 123, 7, 4) +
        path(ink, 'M20 132Q73 143 116 124Q71 180 20 132Z') +
        path(red, 'M49 146Q74 135 91 143Q74 155 49 146Z') +
        pen(ink, 2.8, 'M18 136Q16 131 23 130M112 124L117 123L118 127') +
        pen(ink, 16, 'M88 143Q131 148 130 116L130 35') +
        pen(red, 12, 'M88 143Q131 148 130 116L130 35') +
        box(sun, 121, 21, 18, 23, 6) + box(ink, 120, 37, 20, 6, 2) +
        pen(paper, 2.6, 'M127 26V33M127 49V61M127 66V68') +
        box(ink, 119, 81, 21, 15, 4) + box(sun, 123, 85, 13, 7, 2)) +
      bubble(41, 147, 8) + bubble(23, 135, 5);
  }

  function mango() {
    const board = turn(10, 133, 102,
      path(white, 'M97 198Q94 57 130 12Q134 6 138 12Q172 45 169 196Z') +
      path(sea, 'M98 114L133 76L170 118V145L133 103L98 145Z') +
      path(red, 'M96 103L133 65L170 104V112L133 75L97 113Z') +
      pen(sun, 3.2, 'M133 13V191') + flower(ink, 133, 51, 10, paper));
    return dot(sun, 30, 36, 22) + gull(94, 16, .66) + cloud(-24, 55, .95) +
      wave(white, 114) + wave(pool, 122, -5) + wave(sea, 141) + board +
      path(sea, 'M-8 194Q-4 152 52 142L91 144Q137 149 142 193Z') +
      path(sun, 'M23 154L48 140L76 180L35 167L44 161ZM76 180L89 139L120 153L104 159L114 164Z') +
      flower(paper, 21, 180, 11, red) + flower(paper, 116, 176, 9, red) +
      turn(10, 70, 99,
        path(rose, 'M7 92Q-9 68 9 56Q11 26 45 29L72 23Q105 9 117 45Q145 52 124 88L132 99L119 108Q129 135 110 136Q109 153 84 153L78 163L59 153Q27 154 26 137Q7 139 12 119L1 118Z') +
        path(red, 'M9 97Q-4 58 26 51Q42 15 76 41Q104 12 113 51Q139 63 119 88L128 97L115 102Q123 130 106 127L95 144L77 150L48 144Q27 147 26 126Q8 128 17 107Z') +
        dot(gold, 28, 69, 17) + dot(rose, 28, 69, 10) +
        dot(gold, 111, 59, 16) + dot(rose, 111, 59, 10) +
        path(sun, 'M30 85Q25 58 67 54Q113 44 114 86Q112 138 73 140Q30 143 30 85Z') +
        path(gold, 'M22 60Q5 59 3 35Q14 50 43 26Q70 6 102 20Q119 29 108 48Q100 78 57 71Q36 89 22 60Z') +
        path(sun, 'M26 55Q7 45 6 17Q20 38 51 17C98-7 119 23 110 39Q105 23 91 30Q78 34 72 48Q55 72 26 55Z') +
        pen(paper, 3.2, 'M22 38Q34 41 58 25Q72 15 88 20M45 47Q60 46 65 37') +
        pen(ink, 4.1, 'M40 86Q47 78 58 83M84 72Q94 65 103 73') +
        pupil(54, 96, 5.5) + pupil(94, 86, 5.5) +
        path(gold, 'M74 79L90 105L64 108Z') + pen(white, 5, 'M66 92L82 88') +
        dot(red, 42, 108, 8, 5) + dot(red, 104, 98, 7, 5) +
        path(ink, 'M45 117Q77 120 103 104C104 136 69 151 45 117Z') +
        path(red, 'M64 133Q77 123 92 128Q80 140 64 133Z') +
        path(white, 'M49 119L97 110Q95 123 76 125Q57 128 49 119Z') +
        dot(paper, 62, 112, 17, 10) + dot(paper, 89, 106, 16, 11) +
        path(ink, 'M61 103Q74 94 89 98Q84 110 77 111Q66 110 61 103Z') +
        pen(ink, 2.5, 'M57 112h.2m7 4h.1m30-9h.1m-4 6h.1')) +
      path(paper, 'M45 151L53 146L78 173L74 179Z') + shell(75, 177, .62, red);
  }

  function hocus() {
    const scarf = path(sea, 'M23 92Q-2 27 51 20Q71 0 103 18Q143 14 141 68L127 100L75 61Z') +
      path(pool, 'M34 36Q48 11 79 14Q117 18 138 55L131 77Q79 27 34 36Z') +
      path(sea, 'M16 71Q36 32 95 20Q119 13 128 33Q74 42 27 91Z') +
      pen(sun, 3, 'M23 80Q53 39 122 28M93 42Q122 55 132 74') +
      pen(sky, 2.2, 'M23 63Q42 38 95 24M62 21Q71 18 88 22') +
      fleck(white, 36, 41, 7) + fleck(white, 117, 47, 5) +
      dot(sun, 74, 56, 20) + dot(ink, 74, 56, 16.8) +
      path(sun, 'M78 44C68 50 74 64 86 59C81 72 62 68 62 56Q63 44 78 44Z') +
      fleck(white, 81, 51, 6) + dot(sun, 74, 78, 3.5);
    return fleck(white, 16, 21, 10) + fleck(sun, 139, 14, 6) + fleck(pool, 143, 98, 11) +
      dot(paper, 29, 13, 2) + dot(paper, 142, 35, 2) + dot(paper, 9, 89, 2) +
      path(rose, 'M-4 196Q-3 145 55 133L98 130Q155 143 161 190Z') +
      path(red, 'M-4 190Q2 154 37 143L80 181L118 139Q154 154 161 190Z') +
      turn(-7, 79, 105,
        path(sea, 'M28 71C19 107 1 110 23 134Q11 143 36 152L123 146Q141 141 129 123Q146 110 119 76Z') +
        path(gold, 'M20 86Q12 53 72 53Q132 31 131 87L121 120Q103 149 74 159Q50 152 34 134Z') +
        path(paper, 'M25 99C13 71 56 57 74 91C87 56 139 64 122 107Q105 137 74 144Q34 134 25 99Z') +
        dot(ink, 49, 100, 22) + dot(ink, 100, 97, 22) +
        dot(sun, 49, 100, 19) + dot(sun, 100, 97, 19) +
        pupil(46, 102, 11) + pupil(97, 99, 11) +
        path(sea, 'M29 94Q35 73 50 79Q64 77 70 95Q48 85 29 94ZM79 94Q89 68 110 79Q120 84 121 91Q100 81 79 94Z') +
        pen(ink, 3.2, 'M69 95Q48 85 29 94L21 86M34 92L27 83M79 94Q100 81 120 91L126 81M114 88L119 81') +
        dot(white, 49, 97, 3.2) + dot(white, 100, 94, 3.2) +
        path(red, 'M62 113L74 104L87 112L74 133Z') +
        path(sun, 'M62 113L74 104L87 112L74 120Z') + pen(ink, 2.6, 'M65 116Q74 123 84 115') +
        dot(blush, 43, 125, 8, 4) + dot(blush, 105, 122, 8, 4) +
        pen(gold, 2.5, 'M58 132l4 4l3-3m20-2l4 4l3-5') +
        scarf +
        dot(sun, 28, 115, 5) + dot(sun, 122, 113, 5) +
        pen(sun, 4, 'M28 119C7 119 15 151 29 145C44 140 39 118 28 119M122 117C108 114 107 142 120 143C137 145 139 118 122 117')) +
      pen(sun, 3.8, 'M42 147Q68 171 109 145M43 158Q77 182 115 150') +
      dot(paper, 79, 165, 5) + dot(sky, 78, 184, 30) + dot(pool, 78, 184, 27) +
      fleck(white, 85, 171, 11) + pen(white, 4, 'M57 174Q61 164 71 162') + fleck(paper, 68, 182, 6) +
      fleck(sun, 22, 168, 9) + fleck(sun, 127, 174, 12);
  }

  function bolts() {
    const whiskers = path(gold, 'M74 98Q97 78 124 106L137 133Q124 138 110 130L111 136Q86 133 74 117Q61 134 36 138L37 133Q24 138 13 133Q24 90 53 91Z') +
      pen(paper, 2.3, 'M53 105L22 110M54 111L30 122M58 117L45 128M92 105L124 110M92 112L120 124M90 117L102 127') +
      dot(ink, 74, 97, 20, 12) + dot(sea, 68, 93, 7, 3);
    const wrench = turn(16, 134, 146,
      path(ink, 'M127 198V146Q101 124 128 105V126H140V105Q166 121 142 146V198Z') +
      path(sky, 'M131 191V142Q109 129 124 113V130H144V113Q159 130 138 142V192Z') +
      pen(sea, 2, 'M134 146L134 188'));
    return path(sky, 'M0 74L156 51V119H0Z') +
      cloud(-12, 77, .83) + gull(137, 24, .66) + gull(145, 43, .37) +
      wave(pool, 101) + wave(sea, 123, 6) +
      path(rose, 'M-8 198Q-4 162 20 146L15 111C4 16 136 16 134 102L129 146Q154 165 162 191Z') +
      path(red, 'M15 110C3 39 128 27 134 102Q128 154 78 154Q29 150 15 110Z') +
      path(ink, 'M-3 197L15 149L37 155L33 172H110L108 151L128 144L151 196Z') +
      dot(sun, 24, 162, 4.5) + dot(sun, 119, 159, 5) +
      turn(-10, 75, 67,
        dot(red, 73, 16, 13) + pen(blush, 2.5, 'M68 8L73 18M77 7L76 15') +
        path(ink, 'M24 65Q21 25 69 20Q110 13 123 56Z') +
        pen(sea, 3, 'M41 55Q39 39 55 29M57 55Q60 34 67 27M78 26Q91 37 90 48M96 29Q109 33 114 52') +
        path(ink, 'M13 52Q68 32 129 46L133 69Q66 56 14 77Z') +
        pen(pool, 3, 'M19 56Q71 38 124 50M21 69Q69 51 127 62') +
        dot(sun, 78, 54, 10) + dot(ink, 78, 54, 6) + dot(paper, 78, 54, 3)) +
      dot(white, 46, 88, 10, 11) + dot(white, 101, 80, 10, 11) + pupil(42, 90, 6) + pupil(97, 82, 6) +
      pen(ink, 3.5, 'M33 81Q36 74 45 74M95 65Q106 61 113 69') +
      path(ink, 'M40 122Q79 102 109 120Q88 160 60 143Z') + dot(red, 79, 137, 12, 6) +
      path(white, 'M36 117Q29 154 54 174Q59 178 59 168Q50 141 59 120ZM89 116Q98 143 87 165Q84 174 92 170Q114 151 112 116Z') +
      pen(sky, 2.5, 'M40 133Q42 147 49 157M108 132Q105 148 99 155') + whiskers + wrench;
  }

  function puddle() {
    const lamp = turn(8, 33, 154,
      pen(ink, 4, 'M12 147C0 112 56 106 54 148') + pen(sun, 2.2, 'M15 138Q13 120 28 120') +
      box(ink, 10, 140, 44, 50, 4) + box(sun, 15, 145, 34, 38) +
      dot(white, 32, 163, 13, 17) + fleck(sun, 32, 163, 10) +
      pen(gold, 2, 'M16 145L48 181M49 145L16 182') +
      path(red, 'M4 145L18 133H45L59 145Z') + box(rose, 5, 144, 53, 4, 2) +
      dot(sun, 31, 131, 4) + box(red, 7, 181, 50, 9, 4));
    return path(sea, 'M0 75L156 17V42L0 126Z') + wave(sea, 140) + wave(pool, 155, 7) +
      pen(sky, 2.4, 'M8 40l8-14m3 35l6-10m83-23l7-13m10 36l8-11m-2 37l12-19m-2 73l11-16M9 112l10-16') +
      path(sun, 'M15 196Q16 154 73 141Q142 147 157 197Z') +
      path(gold, 'M36 144L69 140L91 170L136 137Q149 158 128 164L92 178Z') +
      pen(ink, 2.7, 'M88 162V189M126 163L150 184') + dot(ink, 98, 180, 4) +
      turn(-5, 83, 109,
        path(white, 'M52 83C48 53 17 8 41 1C61-4 73 39 77 71ZM88 65Q111-20 144 20Q151 30 144 41Q140 52 126 32Q118 27 109 75Z') +
        path(blush, 'M60 61Q27 8 45 9Q55 9 67 58ZM97 56Q117 3 136 22Q122 14 106 60Z') +
        path(sun, 'M31 80Q34 46 76 43Q113 40 131 74L147 100L20 101Z') +
        path(gold, 'M29 69Q74 45 128 61L134 75L31 89Z') +
        pen(paper, 2.8, 'M47 58Q54 52 65 51') +
        path(white, 'M41 95Q41 65 83 66Q127 69 123 108Q148 142 105 153Q77 165 47 149Q22 135 41 105Z') +
        path(sun, 'M13 97Q13 76 76 66Q130 58 151 82L150 91Q107 72 16 106Z') +
        pen(paper, 2.8, 'M25 90Q66 69 116 74') +
        pen(ink, 3.4, 'M53 104Q55 96 66 97M95 95Q100 88 110 93') +
        pupil(61, 113, 5) + pupil(101, 109, 5) +
        dot(blush, 49, 127, 10, 6) + dot(blush, 116, 121, 9, 6) +
        pen(ink, 1.9, 'M57 123L28 117M58 128L24 132M105 120L138 108M107 125L143 123') +
        path(ink, 'M60 130Q72 132 81 124Q91 130 103 125Q89 160 60 130Z') +
        path(paper, 'M72 128L89 126L89 137L74 139Z') + pen(ink, 1.5, 'M80 128L81 138') +
        path(red, 'M73 117Q81 111 90 116Q87 124 81 125Q76 123 73 117Z')) +
      lamp + fleck(white, 61, 160, 10) + fleck(sun, 12, 120, 7);
  }

  function toot() {
    const feather = path(ink, 'M76 39Q100-3 134 8L124 15L142 13Q139 38 103 34Z') +
      pen(pool, 3, 'M77 35Q94 24 126 16');
    return fleck(white, 20, 27, 12) + fleck(paper, 135, 56, 7) +
      pen(ink, 3.5, 'M128 86V71L146 66V82') + dot(ink, 123, 86, 7, 5) + dot(ink, 141, 82, 7, 5) +
      path(red, 'M-6 192Q4 144 66 136Q133 131 153 195Z') +
      path(rose, 'M10 160L47 140L55 155L17 171ZM96 143L112 139L140 155L122 166Z') +
      pen(sun, 4, 'M9 161L38 147M113 144L138 157M47 167L89 166M48 180L88 179') +
      repeat(2, i => dot(sun, 47, 167 + 13 * i, 4) + dot(sun, 89, 166 + 13 * i, 4)) +
      turn(7, 72, 99,
        path(ink, 'M16 143Q-2 47 62 46Q114 39 123 92L111 141Q89 167 16 143Z') +
        path(paper, 'M30 131Q15 110 38 85Q67 62 87 94Q104 80 117 104L105 145Q58 160 30 131Z') +
        path(sea, 'M31 107Q33 84 59 88L69 103L58 126Z') +
        dot(ink, 55, 105, 13, 15) + dot(white, 56, 104, 10, 12) + pupil(60, 103, 6.3) +
        pen(ink, 3, 'M42 87Q51 81 63 86') + dot(blush, 46, 125, 9, 5) +
        path(ink, 'M72 116Q87 71 120 94Q147 106 149 144L126 140Q99 154 72 116Z') +
        path(sun, 'M78 114Q91 84 115 96Q140 100 145 140Q107 126 78 114Z') +
        path(red, 'M113 95Q141 100 145 140L119 130Q123 112 113 95ZM80 119Q107 133 127 135Q105 151 80 119Z') +
        path(sea, 'M78 114Q84 102 95 97L104 123Z') +
        pen(paper, 2.2, 'M120 101Q131 107 134 117') +
        dot(gold, 79, 117, 6)) +
      turn(-10, 63, 56, feather +
        path(ink, 'M31 74L19 22Q60 11 99 26L93 72Z') +
        path(red, 'M35 70L23 25Q60 16 95 28L90 69Z') +
        pen(sun, 3, 'M28 31Q59 24 91 33M31 52Q61 60 91 51') +
        path(ink, 'M22 67Q59 53 107 65Q126 80 82 77Q56 74 22 80Z') +
        dot(sun, 62, 50, 14) + dot(rose, 62, 50, 10) + fleck(paper, 62, 50, 10)) +
      turn(28, 126, 161, pen(ink, 5, 'M119 193V106') + pen(paper, 2.3, 'M119 193V106') +
        dot(ink, 119, 105, 10) + dot(sun, 119, 104, 8) + dot(paper, 116, 101, 3)) +
      path(ink, 'M140 194L136 164Q130 146 115 155L106 161L115 164Q105 172 121 185L127 194Z');
  }

  function orbit() {
    const planet = turn(-24, 127, 23,
      dot(sun, 127, 23, 13) + pen(paper, 3, 'M115 18C86 19 113 36 143 26Q155 22 140 20') +
      dot(gold, 124, 19, 3.5));
    return planet + fleck(white, 19, 22, 11) + fleck(sun, 42, 11, 5) + fleck(white, 149, 135, 11) +
      dot(sky, 102, 12, 1.8) + dot(sky, 145, 49, 2) + dot(sky, 28, 138, 2.5) +
      path(white, 'M-6 195Q1 145 78 139Q159 144 165 200Z') +
      pen(ink, 5, 'M16 108L9 41') + dot(ink, 9, 41, 8) + dot(sun, 9, 40, 6) +
      box(ink, 1, 82, 154, 40, 9) + box(sun, 1, 86, 154, 29, 7) +
      dot(white, 78, 92, 69, 71) + dot(sky, 78, 96, 65, 68) +
      dot(sea, 78, 92, 61) + dot(pool, 78, 92, 57) +
      turn(-12, 78, 100,
        dot(ink, 44, 70, 18) + dot(ink, 110, 67, 18) +
        path(white, 'M30 102C30 40 126 36 126 104C136 157 20 159 30 102Z') +
        turn(32, 54, 97, dot(ink, 54, 97, 15, 19)) +
        turn(-32, 100, 95, dot(ink, 100, 95, 15, 19)) +
        dot(white, 57, 94, 8, 9) + dot(white, 97, 92, 8, 9) +
        pupil(59, 91, 5.5) + pupil(99, 89, 5.5) +
        dot(blush, 47, 118, 8, 4) + dot(blush, 109, 114, 8, 4) +
        path(ink, 'M68 109Q78 103 87 108Q89 112 78 117Q67 114 68 109Z') +
        dot(ink, 79, 125, 7, 6) + dot(red, 80, 128, 4, 2)) +
      pen(white, 4, 'M31 65Q40 48 62 41M70 39L76 38M122 122L127 112') +
      fleck(paper, 114, 63, 10) +
      path(ink, 'M18 134Q78 167 137 134L132 158Q78 179 22 158Z') +
      pen(red, 6, 'M25 147Q77 172 132 146') +
      box(ink, 46, 167, 61, 27, 6) + box(pool, 52, 173, 27, 10, 2) + dot(red, 93, 178, 6) +
      pen(red, 5, 'M15 164L7 186M139 165L148 187');
  }

  function moo() {
    return path(sun, 'M0 60Q26 8 71 32Q122 55 156 12V154H0Z') +
      path(sky, 'M0 100Q50 57 105 107Q132 57 156 72V190H0Z') +
      path(pool, 'M0 122Q33 66 104 127Q139 96 156 103V191H0Z') +
      flower(white, 16, 138, 10, sun) + flower(white, 145, 127, 8, sun) +
      path(ink, 'M13 198Q17 156 57 142H110Q145 149 151 193Z') +
      path(sea, 'M18 190Q19 149 65 156Q129 143 144 191Z') +
      repeat(5, i => flower(i % 2 ? sun : paper, 31 + i * 26, 175 + (i % 2) * 9, 9, red)) +
      turn(-6, 78, 95,
        path(gold, 'M59 49Q32 54 29 10Q20 8 18 32Q13 63 44 66ZM97 49Q127 44 127 9Q140 22 138 38Q137 64 113 65Z') +
        path(ink, 'M47 74Q26 49 0 68Q4 108 40 95ZM107 70Q140 47 156 68Q146 101 112 94Z') +
        path(blush, 'M38 79Q20 66 8 73Q20 96 38 91ZM115 80Q134 64 149 72Q138 91 116 90Z') +
        path(white, 'M33 78Q29 39 76 37Q122 35 122 75L118 127H36Z') +
        path(ink, 'M35 64Q52 54 70 88Q72 114 50 120L35 115Q29 83 35 64ZM84 41L113 45L122 61L121 76Q111 86 102 71Z') +
        dot(white, 53, 92, 11, 13) + pupil(50, 94, 7) +
        pen(ink, 4.7, 'M88 97Q96 83 106 93') +
        pen(ink, 2.5, 'M104 91L109 84M108 94L114 91') +
        dot(blush, 76, 129, 52, 29) + dot(red, 50, 120, 7, 5) + dot(red, 97, 119, 7, 5) +
        pen(ink, 3, 'M50 135Q73 153 106 130M101 129Q108 127 111 132') +
        path(red, 'M90 139Q111 136 112 144Q111 162 93 152L87 141Z') + pen(rose, 2.2, 'M98 139L101 147') +
        pen(sea, 5, 'M29 66Q67 9 125 56') +
        flower(red, 36, 55, 16, sun) + flower(paper, 56, 39, 13, gold) +
        flower(sun, 80, 40, 20, rose) + flower(red, 105, 43, 16, white) + flower(paper, 120, 57, 12, gold)) +
      pen(red, 7, 'M41 152Q71 174 116 151') +
      path(gold, 'M67 178Q68 159 79 160Q92 160 92 177L98 183H60Z') +
      path(sun, 'M65 181L71 168Q78 156 85 167L86 176Z') + dot(ink, 79, 185, 4.8);
  }

  function pudding() {
    const whisk = turn(19, 129, 147,
      pen(ink, 13, 'M129 150V198') + pen(sun, 8, 'M129 157V193') +
      pen(ink, 2.9, 'M129 147C68 85 192 79 129 147C100 91 157 86 129 147M129 147V104') +
      pen(white, 2, 'M116 130Q110 118 117 111M132 130L133 118') +
      box(ink, 120, 144, 18, 9, 3));
    return path(sea, 'M0 0H156V20L0 51Z') +
      fleck(white, 20, 53, 8) + fleck(white, 145, 85, 9) +
      path(white, 'M-5 195Q6 153 61 147H97Q141 152 158 197Z') +
      pen(ink, 2.5, 'M31 163L44 189M77 173V188') + dot(ink, 60, 182, 3.6) + dot(ink, 90, 182, 3.6) +
      path(red, 'M27 150L101 144L120 154Q101 164 81 165Q76 175 67 171L47 191L45 168Z') +
      turn(7, 73, 100,
        path(blush, 'M26 92Q1 76 10 50Q37 40 47 68Q75 53 99 65Q116 37 137 48Q143 65 121 90C171 174-26 181 26 92Z') +
        path(rose, 'M26 82Q14 67 16 57Q32 56 36 73ZM111 70Q117 53 131 54Q131 69 120 79Z') +
        pen(ink, 4, 'M32 102Q41 111 52 101M86 100Q96 108 104 98') +
        pen(rose, 3.3, 'M30 94Q39 86 47 93M90 91Q96 86 104 90') +
        dot(red, 33, 119, 10, 6) + dot(red, 108, 117, 11, 7) +
        path(ink, 'M46 135Q81 143 108 126Q95 156 69 148Q55 145 46 135Z') +
        path(red, 'M70 146Q80 140 91 144Q82 150 70 146Z') +
        dot(rose, 68, 122, 26, 17) + dot(red, 68, 119, 25, 16) +
        dot(ink, 58, 120, 4.8, 7) + dot(ink, 77, 119, 4.8, 7) +
        pen(blush, 2.5, 'M55 110Q63 106 73 108') +
        path(white, 'M31 80L26 59C-14 49 4 4 35 21Q51-7 81 12Q110 0 113 27Q145 29 129 56Q125 64 114 63L109 84Q70 70 31 80Z') +
        path(sky, 'M25 55Q45 60 66 55Q88 67 119 57L113 72Q77 63 29 71Z') +
        pen(sky, 3, 'M35 36Q33 50 45 55M74 36L73 52M103 42L96 55') +
        path(red, 'M28 68Q74 59 113 70L111 80Q66 70 31 77Z')) + whisk;
  }

  function zoom() {
    return cloud(-12, 69, 1.15) + cloud(114, 38, .95) + cloud(98, 121, 1.4) +
      pen(white, 3, 'M8 90H40M20 99H35M110 59H153M135 68H148') +
      path(rose, 'M90 168Q133 136 167 145L145 159L170 171L99 180Z') +
      path(ink, 'M17 191Q37 163 68 163L105 163Q132 172 135 193Z') +
      turn(-10, 82, 109,
        path(sun, 'M51 194L62 117L104 104L97 192Z') +
        path(gold, 'M55 157L66 138L78 150L71 167ZM83 133L105 121L102 145L92 148Z') +
        pen(gold, 11, 'M58 58L50 13M91 57L102 13') + dot(rose, 50, 14, 10) + dot(rose, 102, 13, 10) +
        path(sun, 'M47 68Q37 34 4 42Q6 74 38 80ZM110 61Q132 32 154 46Q146 75 108 76Z') +
        path(blush, 'M37 67Q22 49 11 48Q17 66 37 67ZM117 64Q142 44 147 51Q135 67 117 64Z') +
        path(ink, 'M34 113Q10 44 66 34Q130 22 129 99L115 129L87 103Z') +
        path(sun, 'M35 82Q78 36 109 69L110 106L93 131L32 126Z') +
        path(gold, 'M37 88L47 75L58 80L51 92ZM91 105L102 94L110 103L103 115Z') +
        dot(white, 56, 95, 9, 12) + dot(white, 89, 90, 10, 13) + pupil(52, 95, 5.8) + pupil(85, 91, 6.5) +
        dot(paper, 57, 123, 46, 24) + dot(gold, 31, 116, 5, 4) + dot(gold, 58, 112, 5, 4) +
        pen(ink, 3.1, 'M34 131Q62 148 85 120M81 119Q85 117 89 122') +
        path(ink, 'M28 68Q74 38 116 58L117 72Q64 59 27 82Z') +
        pen(red, 6, 'M32 66Q77 47 115 58') +
        repeat(2, i => at(49 + 43 * i, 59 - 5 * i, 1,
          dot(paper, 0, 0, 21) + dot(ink, 0, 0, 18) + dot(sea, 0, 0, 14) +
          path(pool, 'M-13 1Q-12-14 4-13L-8 9Z') + pen(white, 2, 'M-4 6L6-6'))) +
        box(ink, 103, 69, 24, 43, 11) + dot(sea, 116, 90, 10, 15) + dot(sun, 116, 89, 5)) +
      path(red, 'M47 154Q77 166 108 149L119 172L105 174Q84 188 43 173Z') +
      pen(blush, 3, 'M52 163Q71 173 92 163') + dot(red, 108, 162, 11);
  }

  function oldMaid() {
    // A matriarch at afternoon tea. The ear rims have weathered differently.
    const shade = '#356478', grey = '#70aeb2', light = '#acd7ce', fold = '#467f8b';
    const ears =
      path(ink, 'M67 62C55 30 19 7 5 39L9 42L4 43Q-1 49 1 70L7 67L1 77L5 95L10 94L8 101Q17 135 39 139Q62 140 67 62ZM84 59C97 28 126 5 148 27L145 32L152 30Q159 43 154 60L148 64L155 65L151 86L146 85L148 92Q131 129 112 125Z') +
      path(shade, 'M59 58C48 33 21 15 8 38L14 43L6 45Q2 53 4 65L16 59L5 77L8 91L16 88L11 101Q21 131 38 134L57 100ZM94 54C107 29 127 11 144 28L137 37L150 34L151 58L140 66L151 69L147 81L139 81L144 92Q128 125 111 119Z') +
      path(grey, 'M6 55Q20 10 49 50Q22 30 6 55ZM107 39Q130 9 148 42Q132 25 107 39Z') +
      path(fold, 'M43 56C12 13 5 96 32 116L43 120L28 91Q18 61 43 56ZM105 48Q140 19 142 51L130 68L139 67Q123 83 119 102Z') +
      path(blush, 'M40 57Q16 41 21 78Q22 90 33 99Q22 74 40 57ZM112 48Q140 28 133 54Q130 62 123 66Q128 53 112 48Z') +
      pen(ink, 2.4, 'M31 65Q24 79 36 86M124 57Q118 59 116 73M16 83Q17 97 22 101M143 70L138 76');
    const cheeks =
      path(ink, 'M33 79C25 49 38 15 60 15Q72 8 83 13C109 11 121 40 115 71L118 86Q118 106 101 118Q95 135 77 139Q53 138 45 122Q26 117 28 91Z') +
      path(grey, 'M37 76C29 40 45 16 65 18Q77 12 85 17Q114 14 112 66L114 86Q114 106 98 115Q94 129 75 136Q58 132 47 118Q27 113 32 90Z') +
      path(light, 'M39 63Q34 23 62 18L72 16Q60 22 60 30C76 19 89 8 103 31Q74 19 54 40L58 29Q43 36 39 63Z') +
      path(fold, 'M37 64Q55 52 73 69Q56 66 57 92L52 106L48 91Q40 87 34 80L40 80L34 74ZM84 65Q96 52 110 54L113 73L107 70Q109 82 92 90L99 89L87 104Z') +
      path(shade, 'M33 88Q33 104 51 110L56 105Q83 119 104 103Q92 130 74 134Q56 132 49 117Q30 112 33 88Z') +
      pen(fold, 2.4, 'M50 47Q69 36 91 40M55 51Q74 43 98 48M65 55Q74 51 85 54M71 31Q82 26 92 30M44 54L41 61M104 35Q109 41 108 49') +
      pen(light, 2.5, 'M58 41Q69 35 88 36M67 49Q75 46 86 47M36 92Q36 102 44 106M109 84L105 91') +
      pen(shade, 2.1, 'M36 84Q39 93 48 94M37 95Q38 99 43 101M103 92Q112 86 112 80M47 93L50 98');
    const gaze =
      path(ink, 'M36 76Q46 65 61 76Q60 83 51 85Q42 85 36 76ZM88 71Q98 59 110 68Q104 83 94 80Q89 78 88 71Z') +
      path(paper, 'M40 77Q49 73 58 77Q51 88 40 77ZM91 72Q99 67 107 69Q101 83 91 72Z') +
      dot(ink, 52, 78, 5.1) + dot(white, 53, 76.5, 1.6) +
      dot(ink, 101, 73, 5.4) + dot(white, 102, 71.5, 1.7) +
      path(grey, 'M36 73Q45 57 61 73Q50 67 36 73ZM87 66Q92 48 109 64Q96 60 87 66Z') +
      pen(shade, 2.4, 'M37 70Q46 60 58 69M90 61Q97 53 106 60M41 86Q50 92 58 85M93 83Q101 86 108 78') +
      pen(ink, 1.7, 'M39 76L33 72M40 79L34 80M107 68L112 63M107 71L112 69') +
      pen(light, 2.4, 'M40 71Q45 66 51 69M92 64Q96 59 101 61M44 90Q51 94 55 90M96 87L101 86');
    const tusks =
      path(paper, 'M46 107Q46 121 30 132Q28 135 34 135Q57 134 60 112Q56 102 46 107ZM89 103Q92 124 111 124Q115 124 112 121Q103 112 102 101Q95 97 89 103Z') +
      path(white, 'M49 109Q50 120 36 130Q49 128 55 109ZM97 103Q98 113 108 121Q95 116 92 103Z') +
      path(fold, 'M42 109Q47 97 60 107L59 113Q53 103 42 109ZM88 107Q97 98 105 105Q101 92 89 99Z');
    const shawl =
      path(rose, 'M-6 191Q-4 145 43 132L102 127Q151 137 162 199Z') +
      path(red, 'M0 174Q12 143 40 136L78 160L71 193H64ZM113 131Q148 141 160 184L102 194Z') +
      pen(sun, 5, 'M9 159Q39 161 73 190M138 152L102 189') +
      pen(paper, 2, 'M13 154Q32 155 51 167M57 171L68 179') +
      path(sun, 'M8 171L20 168L28 178L15 182ZM30 181L43 180L48 190H36ZM125 182L136 171L147 176L138 186Z');
    const trunk =
      path(ink, 'M61 86Q58 105 56 126C51 199 134 198 139 145L124 141C113 174 80 152 88 119Q93 94 88 82Z') +
      path(grey, 'M60 82Q74 65 88 79C95 94 79 127 89 145C96 162 117 163 125 140L136 143C129 193 54 193 59 124Z') +
      path(fold, 'M84 90C82 123 69 158 101 164Q129 167 135 144L137 145C130 188 80 180 72 147Q69 128 84 90Z') +
      path(light, 'M63 87L70 82Q62 126 68 146Q74 171 105 177C71 177 56 152 63 87Z') +
      pen(shade, 2.5, 'M64 79Q74 74 84 76M68 88Q79 84 89 87M61 99Q70 94 78 96M70 106Q80 103 86 106M59 116Q67 113 76 115M67 125Q76 122 83 125M60 136L74 134M67 146L83 141M72 156L83 150M83 165L91 157M95 170L98 163M110 173L109 164M123 167L118 162M129 158L125 155') +
      pen(light, 2.6, 'M68 82L77 80M68 91L78 89M62 102L71 99M66 111L73 109M91 168L94 169');
    const tea =
      pen(paper, 5, 'M137 128C153 112 157 138 136 137') +
      path(white, 'M107 122H144Q142 145 126 145Q111 145 107 122Z') +
      dot(gold, 125.5, 122, 18.5, 4.5) + dot(paper, 125.5, 122, 17, 3.4) + dot(rose, 125, 123, 14, 2.1) +
      flower(red, 125, 134, 6, sun) + pen(gold, 2.4, 'M103 143Q124 151 147 143') +
      pen(white, 2.5, 'M119 115C126 106 112 104 120 95M132 112C140 104 121 98 132 86');
    return dot(sun, 77, 58, 72) + fleck(paper, 14, 16, 9) + fleck(white, 117, 11, 6) +
      path(shade, 'M0 190Q-1 133 58 112H106Q144 116 160 196Z') +
      ears + shawl + cheeks + gaze + tusks + trunk + tea;
  }

  // The back has half-turn symmetry. A compass rose, twin suns and the tide.
  function reverse() {
    const segment = path(ink, 'M90 119L90 73L104 108L97 126Z') +
      path(paper, 'M90 126L90 73L76 108Z') +
      path(sun, 'M90 126L90 73L104 108Z') +
      path(red, 'M90 126L103 113L117 99L109 126Z') +
      path(blush, 'M90 126L117 99L103 118Z');
    const end = pen(pool, 2.2, 'M14 115V36Q34 35 35 15H145Q146 35 166 36V115') +
      pen(paper, 1.6, 'M20 103V42Q37 40 41 21H139Q143 40 160 42V103') +
      flower(sun, 19, 20, 9, red) + flower(sun, 161, 20, 9, red) +
      dot(red, 90, 50, 12) + rays(90, 50, 16, sun) +
      path(ink, 'M63 54H117V68H63Z') +
      pen(pool, 3, 'M34 56q8 7 16 0t16 0t16 0t16 0t16 0t16 0t16 0M46 66q7 6 14 0t14 0t14 0t14 0t14 0t14 0') +
      pen(paper, 1.4, 'M42 61h12m68 0h12') +
      gull(54, 41, .79, paper) + gull(126, 41, .79, paper) +
      fleck(sun, 33, 82, 10) + fleck(sun, 147, 82, 10) +
      dot(paper, 49, 80, 2) + dot(paper, 131, 80, 2) +
      path(red, 'M24 104Q38 92 50 91L30 110Z M156 104Q142 92 130 91L150 110Z') +
      pen(sea, 1.6, 'M26 113L42 106M154 113L138 106');
    // One broad sea-glass band separates the dark field from the paper.
    return box(paper, 0, 0, 180, 252, 13) + box(pool, 6, 6, 168, 240, 9) +
      box(ink, 11, 11, 158, 230, 6) +
      end + turn(180, 90, 126, end) +
      dot(sea, 90, 126, 54) + dot(ink, 90, 126, 49) +
      repeat(24, i => turn(i * 15, 90, 126, dot(paper, 90, 82, 1.7))) +
      dot(pool, 90, 126, 37) + dot(ink, 90, 126, 35) +
      repeat(4, i => turn(i * 90, 90, 126, segment)) +
      dot(ink, 90, 126, 13) + flower(red, 90, 126, 10, paper) +
      fleck(sun, 20, 126, 12) + fleck(sun, 160, 126, 12);
  }

  // These three extra pictures support a 15-pair grid. The first twelve
  // alone are dealt here, so Old Maid keeps its original 25-card set.
  function pinwheel() {
    const blade = (angle, c, shade, stripe) => turn(angle, 78, 79,
      path(c, 'M78 79L78 16L140 16Q111 38 116 59Q121 86 78 79Z') +
      path(shade, 'M140 16L78 79Q100 70 114 76Q125 54 140 16Z') +
      path(stripe, 'M78 33H121L112 42H78Z') +
      pen(paper, 1.6, 'M84 22H119'));
    return cloud(105, 159, .93) + cloud(-16, 137, .87) + gull(30, 159, .61) +
      pen(ink, 8, 'M78 79L102 190') + pen(sun, 3, 'M77 79L101 190') +
      turn(12, 78, 79, at(11.7, 11.85, .85,
        blade(0, red, rose, paper) + blade(90, sun, gold, white) +
        blade(180, paper, blush, red) + blade(270, sea, ink, paper))) +
      dot(ink, 78, 79, 12) + dot(sun, 78, 79, 8) + dot(red, 78, 79, 4) +
      pen(white, 2.6, 'M13 47Q7 65 14 79M125 116Q120 128 105 134M63 19Q77 13 91 19') +
      fleck(white, 141, 85, 7);
  }
  function pail() {
    const shovel = turn(21, 94, 81,
      path(ink, 'M90 104V35H99V104Z') +
      path(sea, 'M77 11H112V24L99 41H90L77 24Z') +
      path(sky, 'M83 17H106V22L94 34L83 22Z') +
      pen(pool, 3, 'M93 45V91'));
    return dot(sun, 28, 29, 15) + cloud(-9, 45, .76) + gull(66, 35, .65) +
      wave(pool, 119) + wave(sea, 133, 3) + sand() +
      dot(gold, 90, 165, 50, 6) +
      dot(rose, 74, 77, 59, 13) + shovel +
      path(sun, 'M20 78Q30 67 43 68Q60 38 92 62Q111 58 127 80Z') +
      pen(paper, 2.3, 'M54 64h4m7-5h10m9 8h4m11 1h2') +
      path(red, 'M20 78H130L113 159Q95 171 38 161Z') +
      path(rose, 'M110 78H130L113 159L97 165Z') +
      path(paper, 'M27 111Q71 120 123 111L118 137Q73 147 33 138Z') +
      box(ink, 15, 74, 120, 13, 5) + box(red, 14, 71, 121, 12, 4) +
      pen(blush, 2.5, 'M24 75h43m6 0h9') +
      pen(ink, 3.5, 'M33 96C28 148 123 167 124 96') +
      dot(sun, 33, 96, 6) + dot(sun, 124, 96, 6) +
      turn(15, 72, 136, box(sea, 57, 134, 37, 11, 5)) +
      flower(sun, 76, 108, 12, paper) + shell(21, 159, .75, sea) + shell(127, 171, .69);
  }
  function melon() {
    const pip = (x, y, a) => turn(a, x, y, at(x, y, 1, path(ink, 'M0-7Q-8 5 0 6Q8 5 0-7Z')));
    return dot(paper, 81, 102, 63) +
      turn(13, 79, 96,
        path(ink, 'M78 17L149 132Q79 198 6 132Z') +
        path(sea, 'M78 17L149 126Q79 194 6 126Z') +
        path(sky, 'M78 17L144 118Q79 178 11 118Z') +
        path(white, 'M78 17L139 112Q77 170 16 112Z') +
        path(red, 'M78 17L135 106Q80 164 20 106Z') +
        path(blush, 'M78 17L85 28L35 116L20 106Z') +
        pip(76, 60, -3) + pip(60, 83, 19) + pip(94, 82, -19) +
        pip(45, 103, 26) + pip(75, 105, 0) + pip(111, 103, -22) +
        pen(pool, 3, 'M24 130L30 134M43 142L52 145M68 149L77 150M94 148L104 145M120 139L126 135')) +
      fleck(white, 33, 45, 11) + fleck(white, 19, 62, 5) + fleck(white, 133, 81, 8) +
      path(red, 'M137 54Q119 62 125 70Q137 70 137 54ZM116 41Q108 58 115 59Q122 55 116 41Z');
  }

  const editions = [
    ['Skipper', sky, skipper],
    ['Scoops', sun, scoops],
    ['Bubbles', sea, bubbles],
    ['Mango', blush, mango],
    ['Hocus', ink, hocus],
    ['Bolts', sun, bolts],
    ['Puddle', ink, puddle],
    ['Toot', blush, toot],
    ['Orbit', rose, orbit],
    ['Moo Moo', paper, moo],
    ['Pudding', pool, pudding],
    ['Zoom', gold, zoom],
  ];
  const kinds = editions.map((_, i) => 'p:' + i);
  const faces = new Map(kinds.map((key, i) => [key, editions[i]]));
  faces.set('pinwheel', ['Pinwheel', pool, pinwheel]);
  faces.set('bucket', ['Bucket', sky, pail]);
  faces.set('melon', ['Watermelon', sun, melon]);
  const allPictures = Object.freeze([...faces.keys()]);
  faces.set('maid', ['Old Maid', gold, oldMaid]);

  // Thin, broken flecks of paper in the solid inks. The exact same plate
  // is used for every impression, so no back can acquire a unique mark.
  function paperGrain() {
    let seed = 81;
    const rand = n => (seed = (seed * 16807) % 2147483647) % n;
    return `<g opacity=".23">${path(white, repeat(380, () =>
      `M${rand(156)} ${rand(188)}l${rand(3) + 1} -.5-.7 1Z`))}</g>`;
  }
  const grain = paperGrain();
  const svg = (view, content) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" aria-hidden="true">${content}</svg>`;
  const art = new Map(), prints = new Map();
  function poster(k) {
    if (!art.has(k)) {
      const [, tint, draw] = faces.get(k);
      art.set(k, box(tint, 0, 0, 156, 188) + draw() + grain);
    }
    return art.get(k);
  }
  function paperCard(content, padded) {
    // A little clear space around the trim lets a tilted edge be sampled
    // on both sides. Keep the exported print at its original 180 by 252.
    return padded ? svg('-5 -7 190 266', box('#ded3b2', 0, 2.3, 180, 252, 13) + content)
                  : svg('0 0 180 252', content);
  }
  function card(k, label = true, padded = false) {
    const key = k + (label ? '' : '-plain') + (padded ? '-screen' : '');
    if (!prints.has(key)) {
      const inset = label ? 12 : 32;
      const picture = `<svg x="12" y="${inset}" width="156" height="188" viewBox="0 0 156 188" overflow="hidden">` +
        poster(k) + path(paper, 'M0 0H11Q11 11 0 11ZM156 0H145Q145 11 156 11ZM0 188V177Q11 177 11 188ZM156 188V177Q145 177 145 188Z') +
        '</svg>';
      const caption = label ? at(90, 222, 1, lettering(faces.get(k)[0])) : '';
      prints.set(key, paperCard(box(paper, 0, 0, 180, 252, 13) + picture + caption, padded));
    }
    return prints.get(key);
  }
  const reversePlate = reverse(), back = paperCard(reversePlate, false);
  // Measure the untransformed image, including its clear gutter. A shared
  // observer sees slot changes, never individual animation or drag frames.
  // Cache a few resolutions per illustration, not one bitmap per card.
  const images = new Map(), plates = new Map(), wanted = new WeakMap(), waiting = [];
  const widths = [15, 20, 30, 40, 55, 75, 105, 145, 200, 275, 380, 525, 760];
  let printing = false, enrolling = false;
  const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(entries => {
    for (const { target: img, contentRect } of entries) {
      if (!img.isConnected) { sizes.unobserve(img); continue; }
      const source = img.getAttribute('src'), variants = plates.get(source);
      if (!variants || !contentRect.width) continue;
      // Round up from 1.3 physical pixels per output pixel, staying under
      // 2x even for the little pile. Leave extreme enlargements as vectors.
      const px = contentRect.width * devicePixelRatio;
      const width = widths.find(w => w >= px * 1.3) || widths.at(-1);
      if (px > width || width > px * 2) {
        wanted.delete(img);
        img.removeAttribute('srcset');
        continue;
      }
      if (!variants.has(width)) {
        const job = { source, width, copies: new Set() };
        variants.set(width, job);
        waiting.push(job);
        schedule();
      }
      const job = variants.get(width);
      if (wanted.get(img) === job) continue;
      wanted.set(img, job);
      if (job.url) img.srcset = job.url;
      else {
        img.removeAttribute('srcset');
        job.copies?.add(img);
      }
    }
  });
  function enroll() {
    enrolling = false;
    for (const img of document.querySelectorAll('img.face,img.back')) {
      if (!wanted.has(img)) sizes.observe(img);
    }
  }
  function schedule() {
    if (printing || !waiting.length) return;
    printing = true;
    if (window.requestIdleCallback) requestIdleCallback(printNext, { timeout: 250 });
    else setTimeout(printNext, 16);
  }
  async function printNext() {
    const job = waiting.shift();
    let url;
    try {
      const img = new Image();
      img.src = job.source;
      await img.decode();
      const paper = document.createElement('canvas');
      paper.width = job.width;
      paper.height = job.width * 1.4;
      paper.getContext('2d').drawImage(img, 0, 0, paper.width, paper.height);
      const blob = await new Promise(resolve => paper.toBlob(resolve));
      paper.width = paper.height = 0;
      if (!blob) return;
      url = URL.createObjectURL(blob);
      img.src = url;
      await img.decode();
      job.url = url;
      for (const copy of job.copies) {
        if (copy.isConnected && wanted.get(copy) === job) copy.srcset = url;
      }
    } catch {
      if (url) URL.revokeObjectURL(url);
    } finally {
      job.copies = null;
      printing = false;
      schedule();
    }
  }
  function image(cls, id, draw) {
    const cache = cls + id;
    if (!images.has(cache)) {
      const uri = 'data:image/svg+xml;base64,' + btoa(draw());
      images.set(cache, `<img alt="" draggable="false" class="${cls}" src="${uri}">`);
      plates.set(uri, new Map());
    }
    // The vector is always available. Register the whole hand once the
    // caller has placed the images, without forcing a synchronous layout.
    if (sizes && !enrolling) { enrolling = true; queueMicrotask(enroll); }
    return images.get(cache);
  }
  // A self-contained SVG can be printed, used inline or decoded once per
  // design as an image. Face keys identify artwork, never a particular copy.
  window.BayDeck = Object.freeze({
    pairs: kinds.length, pairKinds: Object.freeze(kinds), kinds: allPictures,
    name: k => faces.get(k)[0], tint: k => faces.get(k)[1],
    face: card, back: () => back,
    svg: k => svg('0 0 156 188', poster(k)),
    // Image markup for table games. face(k, false) omits the word for small grids.
    images: Object.freeze({
      face: (k, label = true) => image('face', k + (label ? '' : '-plain'), () => card(k, label, true)),
      back: () => image('back', '', () => paperCard(reversePlate, true)),
    }),
    title: (text, color = ink) => svg('0 0 184 42', at(92, 21, 1, lettering(text, color, 180, 31))),
  });
})();
