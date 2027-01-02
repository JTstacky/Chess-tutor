// Cut and print. Everything is drawn in local coordinates around a movable pin.
// The thumbnails and the big portraits use the very same plates.
(function (out) {
  'use strict';
  const ink = '#211831', milk = '#fff4d6', paper = '#ffe5ad', red = '#fa5544';
  const dyes = [
    ['Red', red, '#bd3142'], ['Yellow', '#ffca30', '#f18925'],
    ['Blue', '#39c9e8', '#287ab2'], ['Green', '#b4d834', '#51983b'],
    ['Pink', '#ff83b7', '#d44877'], ['Purple', '#b08bf6', '#7c54ba']
  ];
  const labels = {
    eyes: ['One eye', 'Sleepy', 'Three eyes', 'Angry', 'Wink', 'Cat eyes', 'Flip wink', 'Twin slits'],
    nose: ['Pig', 'Beak', 'Trunk', 'Button', 'Hook', 'Block', 'Piglet', 'Split beak'],
    mouth: ['Fangs', 'Grin', 'Tongue', 'Whistle', 'Tusks', 'Gap', 'One fang', 'Forked'],
    ears: ['Pointy', 'Round', 'Fins', 'Floppy', 'Wings', 'Furry', 'Notched', 'Hoops'],
    horns: ['Stripes', 'Curly', 'Antlers', 'Bolts', 'Feelers', 'Ridges', 'Spots', 'Stars'],
    hair: ['Flame', 'Curls', 'Spikes', 'Quiff', 'Fringe', 'Sprouts', 'Twin tips', 'Buds'],
    extra: ['Star', 'Plaster', 'Heart', 'Flash', 'Flower', 'Moon', 'Hollow star', 'Stitched']
  };
  const names = { eyes: 'Eyes', nose: 'Nose', mouth: 'Mouth', ears: 'Ears', horns: 'Horns', hair: 'Hair', extra: 'Extra' };
  const pins = { eyes: [200, 168], nose: [200, 227], mouth: [200, 287], ears: [200, 198],
    horns: [200, 91], hair: [200, 86], extra: [106, 245] };
  const svg = (box, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const group = (t, body) => `<g transform="${t}">${body}</g>`;
  const both = body => body + group('scale(-1 1)', body);
  const p = (d, c = ink, w = 0, k = ink) => `<path d="${d}" fill="${c}"${w ? ` stroke="${k}" stroke-width="${w}"` : ''}/>`;
  const line = (d, w = 5, c = ink) => p(d, 'none', w, c);
  const oval = (x, y, a, b, c = ink, w = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"${w ? ` stroke="${ink}" stroke-width="${w}"` : ''}/>`;
  const dot = (x, y, a, c) => oval(x, y, a, a, c);
  const cut = (d, c = milk) => p(d, c, 7);
  const hatch = d => line(d, 3.5);
  const nick = (d, c = milk) => p(d, c);
  const star = 'M0 -26L7 -9 26 -9 11 3 16 21 0 11 -17 22 -12 4 -26 -8 -7 -9Z';
  // A small rosette of screen dots, drawn as one path instead of a filter.
  const dots = (x, y, a, colour = ink) => group(`translate(${x} ${y}) rotate(${a})`,
    p('M0 0h3v3H0z M10 0h3v3h-3z M20 0h3v3h-3z M30 0h3v3h-3z M5 6h3v3H5z M15 6h3v3h-3z M25 6h3v3h-3z M11 12h3v3h-3z M21 12h3v3h-3z M16 18h3v3h-3z', colour));

  function eyes(i, c, shade) {
    if (i===6) return group('scale(-1 1)', eyes(4,c,shade));
    if (i===7) return cut('M-72 3Q-31 -48 18 -35Q50 -30 71 -3Q35 39 -7 36Q-43 35 -72 3Z') +
      both(oval(-19,0,17,27,c,5) + p('M-19 -20Q-10 1 -19 19Q-27 4 -19 -20Z')) +
      line('M-29 -33l-6 -10M-3 -37l-1 -12M23 -36l4 -9',6) + hatch('M-45 26l-5 6M-35 30l-3 7');
    const lid = 'M-89 -9Q-62 -32 -22 -19Q-5 -11 -7 5Q-10 31 -47 31Q-81 29 -89 -9Z';
    const slit = 'M-83 -9Q-52 -40 -20 -17L-7 1Q-20 32 -53 26Q-73 22 -83 -9Z';
    const lashes = both(line('M-81 -12L-91 -21M-70 -18L-77 -30', 6));
    switch (i) {
      case 0: return cut('M-72 3Q-31 -48 18 -35Q50 -30 71 -3Q35 39 -7 36Q-43 35 -72 3Z') +
        oval(0, 0, 30, 34, c, 6) + p('M-3 -25Q17 -4 3 27Q-18 3 -3 -25Z') +
        line('M-27 -32L-33 -43M-5 -37L-7 -49M18 -35L23 -46', 6) + hatch('M-58 20l-6 6M-48 27l-5 7M-36 31l-2 6');
      case 1: return lashes + both(cut(lid) + oval(-38, 5, 11, 18) +
        cut('M-89 -9Q-87 -29 -54 -31Q-12 -35 -6 0L-84 6Z', c) + line('M-69 -14L-47 -18', 4, shade) +
        hatch('M-67 32l-7 5M-57 35l-3 6'));
      case 2: {
        const eye = (x, y, s) => group(`translate(${x} ${y}) scale(${s})`,
          cut('M-29 -6Q-23 -34 2 -32Q30 -34 29 1Q27 33 0 31Q-32 30 -29 -6Z') +
          oval(2, 1, 16, 22, c, 4) + p('M-2 -13H6L8 12L-3 14Z') + line('M-3 -32l-3 -8', 5));
        return eye(-59, 10, .89) + eye(58, 7, .86) + eye(-2, -6, 1.07);
      }
      case 3: return both(cut('M-84 -14L-9 1Q-15 37 -52 30Q-80 23 -84 -14Z') +
        oval(-34, 10, 12, 15) + cut('M-92 -16L-80 -31L-4 -4L-10 9L-69 -6Z', c) +
        p('M-84 -22l16 -1 -6 6Z', milk) + hatch('M-73 22l-6 5M-64 28l-4 6'));
      case 4: return cut('M-82 -8Q-74 -35 -42 -32Q-8 -34 -10 4Q-13 34 -46 32Q-83 31 -82 -8Z') +
        oval(-41, 0, 21, 29, c, 5) + oval(-37, 1, 9, 17) + line('M-65 -29l-6 -10M-52 -34l-3 -10', 6) +
        cut('M13 10L61 -18L84 -10L62 1L83 11L74 24L45 11L16 23Z', c) + hatch('M69 -27l6 -8M80 -21l9 -4');
      case 5: return both(cut(slit) + oval(-44, -2, 21, 26, c, 5) +
        p('M-46 -23Q-33 -6 -41 20Q-56 2 -46 -23Z') + p('M-84 0L-97 -19L-71 -15Z') +
        line('M-68 -30L-30 -39', 6) + hatch('M-78 17l-7 4M-69 24l-5 5'));
    }
  }

  function nose(i, c, shade) {
    if (i===6) return cut('M-44 0Q-39 -24 -13 -25L22 -24Q48 -20 43 9Q36 31 9 25L-23 24Q-47 19 -44 0Z',c) +
      p('M-40 4Q-6 26 39 3Q32 25 6 22L-23 20Q-37 18 -40 4Z',shade) +
      both(p('M-28 4L-17 -13L-8 9L-27 11Z')) + nick('M-32 -13L-16 -21L-13 -17Z');
    if (i===7) return cut('M-42 -1L-3 -30L37 -13L44 3L1 34Z',c) +
      p('M-36 0L42 -1L1 29Z',shade) + line('M-38 0L6 7L40 0',6) + dot(-5,-12,4) +
      nick('M-25 -9L-4 -25L7 -21Z');
    switch (i) {
      case 0: return cut('M-44 4Q-43 -24 -18 -26L20 -24Q45 -22 44 7Q42 27 12 27L-16 25Q-43 25 -44 4Z', c) +
        p('M-38 9Q-8 24 38 6Q33 25 -5 22Q-31 23 -38 9', shade) + both(oval(-16, 2, 7, 12)) + nick('M-31 -12L-24 -19L-8 -20L-13 -15Z');
      case 1: return cut('M-39 -9Q-17 -38 15 -26L42 -9L7 34L-10 31Z', c) +
        p('M9 25L24 -11L36 -8Z M-28 1L4 11L6 24L-10 23Z', shade) + p('M-30 1L5 7L32 0L9 14L-9 13Z') +
        both(oval(-13, -10, 4, 6)) + nick('M-27 -13L-14 -23L-9 -20Z');
      case 2: return cut('M-22 -27Q-4 -36 15 -27L21 5Q27 14 34 4L31 -3L51 -12Q65 16 40 28Q16 40 -4 27Q-22 15 -22 -27Z', c) +
        p('M-17 -5Q-8 27 34 22Q3 42 -10 13Z', shade) + line('M-20 -10l19 -3M-16 5l14 -3M-5 22l9 -7M33 3l15 -6') + nick('M6 -21L12 -24L15 -7L9 -10Z');
      case 3: return cut('M-30 -9Q-17 -35 10 -28Q33 -21 31 6Q26 34 -10 28Q-40 20 -30 -9Z', c) +
        p('M-26 6Q4 26 26 -6Q27 22 4 24Q-19 26 -26 6Z', shade) + nick('M-22 -6L-18 -16L-5 -23L-8 -15Z') + hatch('M13 9l4 -5M18 12l4 -6');
      case 4: return cut('M-24 -20Q-9 -36 5 -30Q32 -23 39 19L34 30Q20 12 -2 16L-31 21L-41 8Z', c) +
        p('M-34 6Q14 3 30 12Q4 7 -30 17Z', shade) + p('M-21 7Q-17 -12 -7 4Z') + nick('M0 -25Q16 -20 22 -10L5 -16Z');
      case 5: return cut('M-32 -28L28 -24L37 19L22 28L-39 20Z', c) +
        p('M21 -22L31 15L21 23L-32 17L17 12Z', shade) + p('M-23 -1l12 -1 -1 13 -13 -1Z M6 -3l11 1 -2 13 -12 -2Z') + nick('M-27 -20L-5 -21L-14 -15L-28 -12Z');
    }
  }

  function mouth(i, c, shade) {
    if (i===6) return cut('M-72 -15Q-9 -5 72 -22Q60 31 -10 32Q-55 29 -72 -15Z',c) +
      p('M-59 -8Q3 -1 59 -16Q44 20 -7 22Q-44 21 -59 -8Z') +
      cut('M-44 -11L-14 -9L-29 23Z') + hatch('M-70 4l-6 6M-64 11l-5 5');
    if (i===7) return line('M-68 -17Q-14 18 68 -20',14) +
      cut('M-30 -3L30 -6Q41 21 23 40L0 23L-20 40Q-37 24 -30 -3Z',c) +
      p('M19 -2L27 -3Q35 20 23 34L17 30Z',shade) + line('M0 2L0 22',5) +
      line('M-72 -11l8 -12M62 -25l10 12',6);
    const wide = 'M-80 -16Q-5 -4 77 -23Q71 27 23 32Q-50 43 -80 -16Z';
    const inside = 'M-67 -8Q0 2 65 -13Q42 26 4 23Q-42 26 -67 -8Z';
    const teeth = 'M-67 -14L-34 -10L-41 21Z M31 -12L62 -17L42 17Z';
    switch (i) {
      case 0: return cut(wide, c) + p(inside) + p('M-23 18Q-14 1 1 10Q15 1 25 17Q1 25 -23 18Z', c) +
        p(teeth, milk, 5) + line('M-84 -8l7 -14M74 -26l7 10', 5);
      case 1: return cut('M-80 -24Q-8 1 80 -23Q70 31 9 32Q-55 35 -80 -24Z', c) +
        p('M-59 -8Q-3 10 61 -9Q51 20 6 21Q-42 20 -59 -8Z', milk, 5) +
        hatch('M-43 -4l7 16M-19 0l3 19M5 2l-1 19M27 1l-3 19M48 -5l-6 19') + line('M-83 -14l7 -16M76 -27l7 10', 6);
      case 2: return cut('M-67 -14Q-41 -37 -1 -27Q44 -45 65 -9Q25 26 -8 20Q-44 18 -67 -14Z', c) +
        p('M-49 -12Q-1 -24 45 -11Q27 12 -3 10Q-29 12 -49 -12Z') +
        cut('M-17 -3L30 -7L33 20Q37 48 7 45Q-14 44 -14 22Z', c) +
        p('M-9 24Q13 42 28 15Q29 41 9 41Q-6 40 -9 24Z', shade) + line('M6 -4l4 25', 5);
      case 3: return cut('M-39 -5Q-31 -32 -5 -30Q25 -35 37 -7Q34 30 1 34Q-32 30 -39 -5Z', c) +
        oval(-1, 0, 17, 21) + p('M-16 11Q0 2 13 12Q-3 26 -16 11Z', shade) +
        line('M-51 -10l-13 -7M-50 4l-18 2M48 -9l13 -8M51 7l15 4', 5) + nick('M-31 -6L-25 -18L-12 -23L-21 -13Z');
      case 4: return cut(wide, c) + p(inside) + p('M-65 7L-51 -30L-32 23Z M28 22L53 -36L60 6Z', milk, 5) +
        line('M-25 14Q0 5 18 11', 6, c) + dot(-82, -16, 6) + dot(80, -24, 6);
      case 5: return cut('M-72 -2Q-43 -32 6 -24Q49 -27 69 -2Q44 26 -3 27Q-41 29 -72 -2Z', c) +
        p('M-56 -1Q-21 -27 52 -3Q23 22 -19 15Z') +
        p('M-41 -9L-14 -15L-12 4L-35 9Z M10 -14L39 -8L33 8L10 6Z', milk, 5) + hatch('M-71 6l-9 6M67 6l9 5');
    }
  }

  // The wide pieces are printed as a pair on the head. A tray shows one
  // member of each pair, large enough to recognise its outline.
  function ears(i, c, shade) {
    if (i===6) return cut('M-94 -14L-186 -60L-172 -12L-151 -9L-170 1Q-143 64 -99 34Z',c) +
      p('M-164 -38L-130 -15L-117 22L-143 7L-133 -11L-155 -15Z',shade) +
      line('M-161 -34L-123 -7L-122 13',6)+nick('M-177 -50l32 18 -24 -7Z');
    if (i===7) return cut('M-95 -11C-112 -79 -189 -51 -179 10Q-172 51 -104 35Z',c) +
      oval(-142,-4,22,27,shade,5) + line('M-142 11L-128 -2L-142 -13',6) +
      oval(-151,45,14,20,milk,7) + oval(-151,45,5,10,ink) + nick('M-172 -15Q-162 -39 -143 -40Z');
    switch (i) {
      case 0: return cut('M-103 -21Q-135 -19 -183 -52Q-169 36 -119 40L-91 22Z', c) +
        p('M-164 -27Q-145 -13 -116 -6L-118 29Q-154 18 -164 -27Z', shade) + line('M-158 -20Q-135 -10 -115 6L-136 13') +
        nick('M-171 -38L-146 -26L-157 -25Z');
      case 1: return cut('M-96 -28Q-135 -60 -166 -38Q-198 -15 -171 28Q-142 60 -99 25Z', c) +
        p('M-124 -24Q-177 -39 -167 7Q-160 34 -126 22L-118 -5Z', shade) +
        line('M-125 -18Q-161 -34 -163 -5Q-166 10 -149 16L-139 3') + nick('M-174 -22L-166 -33L-151 -36L-163 -29Z');
      case 2: return cut('M-106 -38L-150 -65L-144 -35L-183 -45L-165 -9L-188 -9L-166 22L-172 37L-107 42Z', c) +
        p('M-160 -26L-118 -6L-126 28L-155 18L-161 -3L-147 -3Z', shade) + line('M-149 -35L-112 2M-164 -9L-114 14M-162 22L-123 26', 5) +
        nick('M-173 -36l16 6 -7 4Z');
      case 3: return cut('M-99 -33Q-143 -55 -165 -22Q-198 35 -166 61Q-138 83 -126 32L-113 3L-86 -8Z', c) +
        p('M-155 59Q-141 44 -148 7Q-145 -19 -124 -22L-130 22Q-136 61 -155 59Z', shade) +
        line('M-159 38Q-171 -2 -133 -20', 5) + nick('M-174 6Q-165 -28 -144 -32L-160 -18Z');
      case 4: return cut('M-103 -16Q-146 -55 -185 -45Q-159 -26 -180 1Q-144 -8 -152 27Q-133 16 -119 46L-98 29Z', c) +
        p('M-172 -38L-119 -18L-114 18L-143 3Z', shade) + line('M-175 -40Q-144 -30 -117 5M-163 -11L-128 -6M-143 9L-125 4', 4);
      case 5: return cut('M-112 -15L-126 -43L-139 -30L-172 -57L-173 -19L-186 -23L-171 7L-181 16L-137 29L-145 43L-106 30Z', c) +
        p('M-158 -28L-125 2L-121 20L-157 9L-148 4Z', shade) + hatch('M-162 -10l14 13 -13 -1M-166 13l25 6') +
        nick('M-167 -43L-151 -29L-158 -27Z');
    }
  }
  function horns(i, c, shade) {
    if (i===6) return cut('M-63 -1Q-108 -19 -137 -75Q-161 9 -105 47L-60 24Z',c) +
      p('M-137 -53Q-131 -2 -87 23L-107 40Q-143 5 -137 -53Z',shade) +
      dot(-130,-30,6) + dot(-120,-8,9) + dot(-103,13,10) + dot(-84,1,5) +
      nick('M-134 -56l-1 12 5 -3Z');
    if (i===7) return line('M-76 26Q-84 -46 -144 -53',16) + line('M-76 26Q-84 -46 -144 -53',6,c) +
      group('translate(-142 -51)', cut(star,c) + group('scale(.44)',p(star)));
    switch (i) {
      case 0: return cut('M-63 -1Q-108 -19 -137 -75Q-161 9 -105 47L-60 24Z', c) +
        p('M-137 -56Q-130 -3 -88 24L-106 40Q-146 7 -137 -56Z', shade) +
        p('M-141 -35L-122 -47L-114 -36L-140 -19Z M-137 -3L-100 -23L-87 -13L-129 12Z M-120 26L-73 -2L-66 12L-110 38Z') +
        nick('M-134 -56l-1 12 5 -3Z');
      case 1: return cut('M-64 19C-70 -52 -136 -77 -165 -36C-192 7 -146 43 -121 20Q-109 9 -118 -6Q-96 -6 -104 50Z', c) +
        p('M-79 7Q-92 -48 -138 -46Q-90 -58 -68 7Z M-169 -10Q-158 22 -129 13Q-147 35 -169 -10Z', shade) +
        line('M-118 -6C-128 -36 -161 -17 -144 -2L-136 0', 7) + hatch('M-117 -50l-4 10M-100 -43l-6 10M-86 -34l-7 7M-164 -35l8 6') +
        nick('M-165 -20Q-158 -41 -140 -44L-154 -34Z');
      case 2: return cut('M-62 9L-99 -12L-92 -54L-112 -62L-122 -24L-139 -36L-144 -73L-163 -69L-161 -37L-180 -34L-174 -14L-149 -14L-101 44Z', c) +
        p('M-161 -28L-134 -16L-83 20L-101 35L-143 -18L-168 -19Z', shade) + hatch('M-128 -1l12 -9M-119 9l14 -11M-111 17l12 -9') +
        nick('M-157 -62l7 -4 -1 22Z');
      case 3: return group('rotate(-34 -106 6)', cut('M-126 -44L-88 -44L-88 40L-125 40Z', c) +
        p('M-124 -27H-110V32H-124Z', shade) + line('M-126 -10l39 -9M-126 6l39 -9M-126 22l39 -9', 6) +
        cut('M-140 -61L-74 -61L-70 -36L-141 -33Z', c) + p('M-114 -64h13v20h-13z') + nick('M-134 -54h14l-12 5Z'));
      case 4: return line('M-76 26Q-84 -46 -144 -53', 16) + line('M-76 26Q-84 -46 -144 -53', 6, c) +
        cut('M-165 -64L-144 -78L-123 -66L-120 -46L-139 -30L-160 -38Z', c) + p('M-160 -54L-144 -42L-126 -50L-139 -35L-156 -41Z', shade) +
        nick('M-157 -61l12 -11 5 4Z');
      case 5: return cut('M-61 3L-91 -10L-93 -20L-113 -32L-119 -48L-146 -70L-141 -36L-146 -29L-135 -5L-140 1L-106 47Z', c) +
        p('M-139 -53L-121 -9L-89 22L-105 40L-135 1L-130 -6L-140 -29L-135 -36Z', shade) +
        line('M-143 -29l23 -13M-135 -2l33 -21M-120 21l38 -26', 6) + nick('M-135 -54l10 9 -4 3Z');
    }
  }
  function hair(i, c, shade) {
    if (i===6) return cut('M-83 25L-63 -46L-44 -11L-25 -64L1 -17L36 -64L41 -12L82 -42L73 28L30 10L11 37L-31 13Z',c) +
      p('M-68 16L-55 -20L-46 1L-30 -30L-21 5L8 26L31 -2L66 16L74 -23L70 21L29 5L11 31L-31 8Z',shade) +
      hatch('M-44 2l7 9M-35 -4l9 13M39 -2l-4 10') + nick('M-27 -51l7 32 -10 -8Z');
    if (i===7) return line('M-23 27Q-49 11 -55 -31M19 24Q-12 -7 7 -54M35 22L57 -31',15) +
      line('M-23 27Q-49 11 -55 -31M19 24Q-12 -7 7 -54M35 22L57 -31',5,c) +
      oval(-58,-32,17,16,c,7) + oval(7,-54,17,18,c,7) + oval(58,-32,15,16,c,7) +
      cut('M-59 27L-36 6L-17 14L1 -3L22 10L47 6L58 24L20 32L-16 21Z',c) +
      hatch('M-66 -29l8 7M-57 -36l9 7M4 -51l6 6M55 -34l6 6');
    switch (i) {
      case 0: return cut('M-58 20Q-85 -6 -53 -45Q-53 -18 -37 -17Q-41 -52 5 -75Q-8 -46 17 -28Q30 -39 37 -54Q70 -30 58 3L74 -1Q64 35 26 32L13 43L-7 31Q-39 45 -58 20Z', c) +
        p('M-44 6L-25 14L-19 -18L-3 3L13 -16L22 13L48 -5Q37 26 16 24L10 35L-2 23Q-28 31 -44 6Z', shade) +
        line('M-23 20L-8 11L-4 24L9 17L23 25', 4) + nick('M-28 -30L-18 -48L-8 -53L-18 -29Z');
      case 1: return cut('M-76 7Q-98 -24 -60 -34Q-53 -64 -24 -49Q6 -83 27 -46Q64 -60 66 -28Q103 -15 76 12Q74 41 44 32Q26 47 4 31Q-24 52 -43 29Q-70 39 -76 7Z', c) +
        p('M-76 -5Q-54 12 -39 5Q-13 27 4 9Q26 28 39 9Q55 19 79 -5Q73 30 43 24Q27 41 4 24Q-25 42 -42 22Q-70 31 -76 -5Z', shade) +
        line('M-58 -32Q-32 -32 -43 -12M-13 10Q-32 -15 -5 -20Q17 -21 8 -8M31 -43Q17 -34 27 -26M51 8Q70 -18 45 -15', 5) +
        nick('M-18 -40Q-7 -60 10 -53L-4 -48Z');
      case 2: return cut('M-80 20L-92 -26L-54 -12L-62 -54L-22 -26L-8 -71L13 -25L52 -57L48 -15L91 -28L73 23L39 17L13 38L-3 24L-41 35L-46 21Z', c) +
        p('M-80 6L-83 -12L-41 7L-46 -16L-16 8L-7 -34L7 6L36 -19L34 2L77 -12L68 14L38 9L12 29L-3 14L-37 28L-42 11Z', shade) + hatch('M-65 6l-7 -10M-57 6l-4 -5M16 17l15 -12M29 15l4 -4') + nick('M-10 -50L-12 -23L-18 -18Z');
      case 3: return cut('M-69 22Q-91 -4 -66 -35Q-49 -61 5 -58Q56 -47 82 -63Q96 -19 54 -8L78 -7Q56 14 22 13Q-7 49 -39 26Z', c) +
        p('M-64 11Q-49 -17 -10 -14Q43 -6 82 -41Q68 -16 35 -8L54 -3Q17 8 9 11Q-8 41 -41 19Z', shade) +
        line('M-60 10Q-64 -19 -25 -30Q34 -40 19 -8Q14 5 -3 3', 6) + nick('M-51 -37Q-36 -55 13 -50L-21 -45Z') + hatch('M34 -34l15 -3M28 -25l9 -1');
      case 4: return cut('M-85 25L-74 -24L-51 -21L-41 -45L-10 -40L6 -56L35 -43L65 -46L85 24L58 17L45 -1L47 27L8 22L-4 -4L-12 34L-33 16L-48 29Z', c) +
        p('M-77 18L-64 -9L-61 13L-39 -2L-31 8L-21 -10L-15 23L-33 10L-50 22Z M8 -26L23 12L38 -3L38 19L13 16Z M57 -23L74 14L64 10Z', shade) +
        line('M-49 -16L-54 11M21 -34L29 -9M56 -26L63 -11', 5) + nick('M-32 -34l-6 20 12 -16Z');
      case 5: return cut('M-39 28Q-59 20 -78 -14Q-37 -21 -20 -4Q-48 -32 -38 -65Q-3 -64 11 -17Q23 -53 68 -47Q57 -23 35 -7Q68 -16 80 13Q53 26 35 21Q9 42 -4 27L-24 37Z', c) +
        p('M-65 -10L-19 15L-26 -4L-5 10L-27 -50L5 -7L16 -10L46 -33L23 5L52 4L36 13L11 25L-3 19L-21 28L-44 19Z', shade) +
        line('M-43 6l19 8M16 12L34 0M-5 0L-21 -34', 5) + nick('M-32 -57l10 6 -8 11Z');
    }
  }

  function extra(i, c, shade) {
    if (i===6) return cut(star,c) + group('scale(.49)',p(star));
    if (i===7) return cut('M-25 -11Q-21 -30 0 -16Q21 -31 26 -12Q31 7 -1 26Q-31 4 -25 -11Z',c) +
      p('M-21 1L-1 13L20 1L-1 21Z',shade) + hatch('M-2 -13L3 13M-7 -5L6 -8M-5 4L9 2');
    const d = [star, 'M-26 5L4 -24Q10 -29 17 -23L25 -13Q29 -8 23 -2L-6 24Q-11 29 -18 23L-27 11Z',
      'M-1 25L-23 1Q-34 -18 -14 -22Q-4 -23 0 -14Q10 -29 21 -19Q34 -6 16 9Z',
      'M-3 -27L20 -25L5 -5L22 -4L-9 29L-4 6L-21 7Z',
      'M-9 -15C-12 -37 15 -33 10 -14C30 -28 35 1 17 2C38 17 12 32 7 15C5 36 -21 27 -13 10C-33 17 -34 -12 -14 -7Z',
      'M12 -26Q-6 0 24 10C2 41 -32 11 -20 -12Q-11 -27 12 -26Z'][i];
    const marks = [p('M-14 -4L-1 1L-11 14L-7 3Z M2 0L10 14L-2 7Z', shade),
      p('M-14 -1L0 -13L13 1L-2 13Z', milk, 3) + dot(11, -13, 2.5) + dot(-14, 12, 2.5),
      p('M-19 -8L1 10L17 -1L0 18Z', shade) + nick('M-18 -11l5 -6 5 4Z'),
      p('M-4 1L11 0L0 11L2 3Z', shade), dot(0, 0, 9) + dot(0, 0, 5, milk),
      p('M-16 -7Q-9 10 15 12Q-11 24 -16 -7Z', shade) + dot(12, -9, 4)][i];
    return p(d, c, 5) + marks;
  }

  // Six public blanks. The head is part of the board, independent of the secret.
  const heads = [
    [3, 'M80 114L71 105L93 105L87 84L113 91Q196 67 282 90L312 80L309 100L329 99L319 123L331 262L320 256L331 289L314 286L313 311Q269 351 185 346Q107 341 79 307L80 276L65 283L74 244L66 250Z',
      'M87 278L99 298Q168 340 267 311L299 282L306 162L320 244L310 239L321 278L306 274L305 305Q238 367 87 312Z',
      'M89 131l12 -21 26 -6 -22 15 -1 18Z M86 152l12 -10 -6 28Z'],
    [0, 'M104 123Q113 76 187 74Q278 60 295 129L313 208Q352 236 335 294Q316 348 204 352Q88 358 63 299Q43 247 85 211Z',
      'M67 262Q91 335 217 326Q317 319 311 245L319 251L299 188L327 234Q373 348 194 346Q64 350 67 262Z',
      'M102 182L111 135Q116 109 145 102L128 122L123 153Z M84 234l14 -15 -10 22Z'],
    [2, 'M71 203Q43 178 82 145L73 132L96 130Q71 97 126 98Q133 65 174 84Q204 56 229 79Q274 61 282 95Q332 90 313 131L336 120L328 150Q356 187 327 207L344 237L327 236Q356 270 322 286L335 293L314 303Q323 333 277 329Q243 361 211 342Q174 365 147 336Q97 352 91 316Q49 302 71 269L52 273L69 239L51 227Z',
      'M86 286L111 307L145 301L160 319L199 310L235 327L256 309L294 313L288 288L323 269L310 251L329 258L308 222L328 225L313 196L332 177L320 143Q350 178 317 207L335 231L313 228Q349 265 310 283L321 294L303 296Q325 327 270 319Q253 354 212 334Q169 357 151 325Q103 349 98 308Z',
      'M87 175l-13 8 16 -29 16 -8 -10 16 10 -1 -16 21Z M101 122l11 -12 21 -1 -21 9Z'],
    [1, 'M63 143L52 122L76 123L70 96L93 106Q174 59 294 94L322 84L316 110L342 104L332 146L324 211L340 228L322 231L333 256L305 250Q292 305 246 331L244 347L221 342L200 360L173 343L158 349L153 336Q102 309 91 248L67 259L75 236L59 234L77 210Z',
      'M93 252L117 294L155 313L169 329L177 326L200 346L219 329L236 333L232 316L263 299L293 244L312 197L313 139L327 122L316 215L328 222L310 226L321 245L300 240Q277 310 240 324L238 340L219 335L200 352L175 337L163 340L159 331Q104 300 93 252Z',
      'M82 156l2 -25 41 -24 -16 23 -13 2 -6 32Z M90 203l-6 -19 10 -10Z'],
    [5, 'M70 163Q80 91 173 82L230 76Q325 78 332 171L331 225Q361 287 325 305L307 303Q319 346 269 340L249 331Q214 369 178 340Q127 360 115 324Q68 345 64 302Q39 272 70 219Z',
      'M69 267Q71 310 111 300L138 326L175 320L208 340L240 316L286 322L298 285Q327 292 326 263L313 208L316 134L327 177L324 231Q368 315 297 295Q313 353 249 323Q218 359 179 332Q122 357 121 315Q70 339 69 267Z',
      'M87 153Q102 113 129 110L108 131L97 166Z M84 184l5 -17 9 5 -7 22Z'],
    [4, 'M67 147L48 115L83 130L60 84L122 102L131 74L161 88L195 68L233 83L277 74L279 100L340 79L318 126L348 117L327 157L319 221L347 248L326 250L337 281L305 272L310 303L280 297L274 322L241 337L213 355L191 345L171 354L148 332L121 335L115 305L85 311L93 280L58 288L75 255L49 252L77 219Z',
      'M85 266L110 262L102 289L130 283L135 316L163 314L181 336L196 330L215 342L236 323L265 309L270 285L296 287L294 258L318 265L309 236L328 238L303 209L321 145L310 221L332 244L315 244L325 271L298 262L303 296L275 287L269 317L238 331L213 349L194 339L174 347L151 324L126 329L121 298L95 302L102 273L72 278Z',
      'M84 111l37 4 -24 11 10 10 -17 4Z M80 152l16 -6 -4 30Z']
  ];

  function head(n, skin) {
    const [dye, d, shadow, shine] = heads[n], [, c, dark] = dyes[skin ?? dye];
    const marks = [
      line('M292 120l17 62M288 136l18 -6M293 150l16 -5M295 165l18 -6', 4),
      oval(292, 223, 8, 13, dark) + dot(300, 244, 5, dark),
      line('M88 204l-10 6 12 4 -7 9M303 146l8 -6 -2 15 9 -3', 4),
      hatch('M170 317l8 9M184 321l7 9M218 323l-8 9M230 318l-6 9'),
      oval(284, 123, 17, 8, dark) + dot(303, 141, 7, dark) + dot(287, 149, 4, dark),
      hatch('M79 241l20 -12M83 248l21 -10M303 236l17 10M299 245l13 8')
    ][n];
    return p(d, c, 9) + p(shadow, dark) + nick(shine) + marks +
      dots(111, 132, -26, dark) + dots(270, 260, -26, dark) +
      hatch('M107 278l-4 8M117 281l-4 10M285 207l5 6M292 202l5 6') +
      p(d, 'none', 4);
  }

  const plates = { eyes, nose, mouth, ears, horns, hair, extra };
  const bounds = { eyes: '-103 -54 206 108', nose: '-62 -44 126 88', mouth: '-90 -53 180 106',
    ears: '-196 -76 112 156', horns: '-190 -86 140 144', hair: '-99 -80 198 133', extra: '-37 -37 74 74' };
  function part(key, { id, dye, x, y, size = 100, tilt = 0 }) {
    const [, c, shade] = dyes[dye], unit = plates[key](id, c, shade);
    // A large quiff grows sideways to keep its tip below the top of the photo.
    const art = key === 'ears' || key === 'horns' ? both(unit) :
      key === 'eyes' || (key === 'hair' && size > 100) ? group('scale(1 .87)', unit) :
      key === 'nose' ? group('scale(.94 .9)', unit) : unit;
    return `<g data-piece="${key}" transform="translate(${x} ${y}) rotate(${tilt}) scale(${size / 100})">${art}</g>`;
  }
  function thumb(key, id, dye) {
    const [, c, shade] = dyes[dye];
    return svg(bounds[key], plates[key](id, c, shade));
  }
  const coat = cut('M49 410L67 365L145 320H252L331 357L359 408Z') +
    p('M51 400L71 365L111 343L286 342L329 360L340 379L67 386L58 403Z M92 397L344 391L356 408L82 412Z') +
    line('M138 338Q182 389 266 341', 9, milk) + line('M142 330Q188 374 260 332', 8);
  const back = ['#ff984c', '#5adac3', '#f9c842', '#aa8ae6', '#ff9681', '#61cadd'];
  function chart(n) {
    let d = '', ticks = '';
    for (let y = 30; y < 400; y += 60) {
      d += `M0 ${y}h400`;
      ticks += `M0 ${y}h43 M357 ${y}h43 M0 ${y + 30}h22 M378 ${y + 30}h22`;
    }
    return p('M0 0H400V400H0Z', back[n]) + `<g opacity=".38">${line(d, 3)}</g>` + line(ticks, 5) +
      dots(23, 50, -32, milk) + dots(357, 325, -28, milk);
  }
  function portrait(n, face, backdrop = true, skin) {
    const put = key => face[key] ? part(key, face[key]) : '';
    return svg('0 0 400 400', (backdrop ? chart(n) : '') + coat + put('ears') + put('horns') + head(n,skin) +
      put('hair') + put('eyes') + put('mouth') + put('nose') + put('extra'));
  }
  const api = { ink, milk, paper, dyes, labels, names, pins, svg, group, line, p, dots, star, thumb, part, portrait };
  out.MugArt = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
