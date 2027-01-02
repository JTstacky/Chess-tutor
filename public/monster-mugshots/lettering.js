// The two words have their own wonky wood type. Counters are punched out.
(function (A) {
  'use strict';
  const blocks = {
    M: [70, 'M0 78L3 2L24 1L36 31L48 0L68 3L70 77L48 79L50 38L35 65L21 38L21 79Z'],
    O: [63, 'M0 22L13 3L47 0L61 12L63 61L51 77L16 80L2 64Z M24 21L22 58L39 59L40 20Z'],
    N: [61, 'M2 79L0 3L20 1L40 37L37 0L60 1L61 78L42 80L22 43L24 78Z'],
    S: [58, 'M1 73L4 51L33 61L35 50L4 37L0 17L12 2L56 0L51 23L24 18L25 26L55 38L58 61L45 77L21 80Z'],
    T: [60, 'M2 1L59 0L60 23L41 21L42 77L18 79L20 22L0 24Z'],
    E: [53, 'M3 1L51 0L53 20L25 18L24 31L46 28L46 48L23 47L23 60L53 57L51 77L0 79Z'],
    R: [62, 'M3 79L0 3L41 0L58 12L56 38L44 48L62 73L39 80L22 48L25 77Z M22 18L22 35L35 32L36 20Z'],
    U: [61, 'M1 3L24 0L21 56L37 59L39 2L61 0L59 62L46 78L15 79L0 62Z'],
    G: [63, 'M1 18L15 1L58 3L55 24L25 19L23 58L40 60L40 49L31 50L30 34L62 32L60 70L45 79L13 77L0 63Z'],
    H: [61, 'M1 2L23 1L24 30L39 29L37 2L59 0L61 77L38 79L39 49L22 51L23 77L0 79Z']
  };
  function word(str, colour) {
    let x = 9, glyphs = '', cut = '';
    for (let i = 0; i < str.length; i++) {
      const [w,d] = blocks[str[i]], tilt = [-3, 4, -2, 3, -4, 3, -2, 3][i];
      const t = `translate(${x} ${i % 2 ? 9 : 13}) rotate(${tilt} 30 39)`;
      cut += A.group(t, A.p(d, A.ink, 12));
      const chip = i % 2 ? 'M7 8l11 -2 -8 4Z M12 11l4 -1 -5 3Z' : 'M5 62l7 7 -5 1Z M8 57l3 2 -1 3Z';
      glyphs += A.group(t, A.p(d, colour) + A.p(chip));
      x += w + 6;
    }
    return A.svg(`0 0 ${x + 10} 111`, `<g fill-rule="evenodd">${A.group('translate(1 7)', cut)}${cut}${glyphs}</g>`);
  }
  A.logo = () => word('MONSTER', A.milk) + word('MUGSHOTS', A.dyes[1][1]);
})(globalThis.MugArt);
