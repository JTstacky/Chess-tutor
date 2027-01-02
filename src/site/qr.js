// A QR code for a short text (up to 84 bytes, versions 2 to 5, level M), as an SVG: for a phone's camera: the link to a room.
(function () {
  'use strict';
  var exp = [], log = []; for (var i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); } var mul = function (a, b) { return a && b ? exp[(log[a] + log[b]) % 255] : 0; };
  function check(data, n) {   // Reed-Solomon
    var g = [1]; for (var i = 0; i < n; i++) { var h = g.concat(0); for (var j = 0; j < g.length; j++) h[j + 1] ^= mul(g[j], exp[i]); g = h; }
    var r = data.concat(new Array(n).fill(0)); for (i = 0; i < data.length; i++) { var c = r[i]; if (c) for (j = 1; j < g.length; j++) r[i + j] ^= mul(g[j], c); } return r.slice(data.length);
  }
  var KINDS = { 2: [28, 1, 16], 3: [44, 1, 26], 4: [64, 2, 18], 5: [86, 2, 24] }, MASK = [function (r, c) { return (r + c) % 2; }, function (r) { return r % 2; }, function (r, c) { return c % 3; }, function (r, c) { return (r + c) % 3; }, function (r, c) { return ((r >> 1) + Math.floor(c / 3)) % 2; }, function (r, c) { return r * c % 2 + r * c % 3; }, function (r, c) { return (r * c % 2 + r * c % 3) % 2; }, function (r, c) { return ((r + c) % 2 + r * c % 3) % 2; }];
  function build(bytes, v, mask) {
    var k = KINDS[v], size = 17 + 4 * v, bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map(function (b) { return b.toString(2).padStart(8, '0'); }).join(''), data = [], m = [], i, j, r, c;
    bits = (bits + '0000').slice(0, k[0] * 8); while (bits.length % 8) bits += '0'; for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.substr(i, 8), 2)); for (i = 0; data.length < k[0]; i++) data.push(i % 2 ? 17 : 236);
    var each = k[0] / k[1], blocks = [], all = []; for (i = 0; i < k[1]; i++) blocks.push(data.slice(i * each, (i + 1) * each)); var ec = blocks.map(function (b) { return check(b, k[2]); });
    for (i = 0; i < each; i++) blocks.forEach(function (b) { all.push(b[i]); }); for (i = 0; i < k[2]; i++) ec.forEach(function (b) { all.push(b[i]); });
    for (r = 0; r < size; r++) m.push(new Array(size).fill(null));
    [[0, 0], [0, size - 7], [size - 7, 0]].forEach(function (p) { for (r = -1; r < 8; r++) for (c = -1; c < 8; c++) if (m[p[0] + r] && m[p[0] + r][p[1] + c] !== undefined) m[p[0] + r][p[1] + c] = +(r >= 0 && r < 7 && c >= 0 && c < 7 && (r === 0 || r === 6 || c === 0 || c === 6 || (r > 1 && r < 5 && c > 1 && c < 5))); });
    for (i = 8; i < size - 8; i++) m[6][i] = m[i][6] = +(i % 2 === 0); var a = size - 7; for (r = -2; r < 3; r++) for (c = -2; c < 3; c++) m[a + r][a + c] = +(Math.max(Math.abs(r), Math.abs(c)) !== 1);
    var f = mask, d = f << 10; for (i = 14; i > 9; i--) if (d >> i & 1) d ^= 1335 << (i - 10); f = (f << 10 | d) ^ 21522;   // level M is 00
    for (i = 0; i < 15; i++) { var b = f >> i & 1; if (i < 6) m[i][8] = b; else if (i < 8) m[i + 1][8] = b; else m[size - 15 + i][8] = b; if (i < 8) m[8][size - 1 - i] = b; else m[8][i < 9 ? 7 : 14 - i] = b; } m[size - 8][8] = 1;
    var n = 0, up = true; for (c = size - 1; c > 0; c -= 2) { if (c === 6) c--; for (i = 0; i < size; i++) { r = up ? size - 1 - i : i; for (j = 0; j < 2; j++) if (m[r][c - j] === null) { var bit = n < all.length * 8 ? all[n >> 3] >> (7 - n % 8) & 1 : 0; n++; m[r][c - j] = bit ^ +(MASK[mask](r, c - j) === 0); } } up = !up; }
    return m;
  }
  function cost(m) {   // how hard a camera finds it: long runs, blocks, and too much of one colour
    var n = m.length, s = 0, dark = 0; for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) { dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) s += 3; }
    [0, 1].forEach(function (t) { for (var r = 0; r < n; r++) { var l = ''; for (var c = 0; c < n; c++) l += t ? m[c][r] : m[r][c]; (l.match(/0{5,}|1{5,}/g) || []).forEach(function (x) { s += x.length - 2; }); s += 40 * (l.match(/(?=10111010000|00001011101)/g) || []).length; } });
    return s + 10 * Math.floor(Math.abs(dark * 20 / (n * n) - 10));
  }
  function matrix(text, mask) {
    var bytes = Array.prototype.slice.call(new TextEncoder().encode(text)), v = [2, 3, 4, 5].filter(function (v) { return bytes.length <= KINDS[v][0] - 2; })[0]; if (!v) return null; if (mask !== undefined) return build(bytes, v, mask);
    return MASK.map(function (x, i) { return build(bytes, v, i); }).sort(function (a, b) { return cost(a) - cost(b); })[0];
  }
  window.TGQR = { matrix: matrix, svg: function (text) { var m = matrix(text), n = m.length, d = ''; m.forEach(function (row, r) { row.forEach(function (x, c) { if (x) d += 'M' + (c + 4) + ' ' + (r + 4) + 'h1v1h-1z'; }); }); return '<svg viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" shape-rendering="crispEdges" role="img" aria-label="QR code"><path fill="#fff" d="M0 0h' + (n + 8) + 'v' + (n + 8) + 'H0z"/><path fill="#000" d="' + d + '"/></svg>'; } };
})();
