// No badge to choose: each player is a name and a colour, the same colour as in the app's waiting room.
// The shared table asks for a picture by seat, and gets the first letter on that colour.
(function (A) {
  'use strict';
  const dyes = ['#ffb43b', '#4fc3f2', '#77d67f', '#ff8db4'];
  const first = name => (String(name || '').trim()[0] || '?').toUpperCase().replace(/[&<>]/g, '?');
  window.TGArt = { plain: true, name: () => '', tint: () => A.milk,
    svg: (pal, seat, name) => A.svg('0 0 100 100', '<rect x="4" y="4" width="92" height="92" rx="16" fill="' + dyes[(seat || 0) % 4] + '" stroke="' + A.ink + '" stroke-width="7"/>' +
      '<text x="50" y="73" text-anchor="middle" font-size="64" font-weight="900" style="font-family:var(--block)" fill="' + A.ink + '">' + first(name) + '</text>') };
})(MugArt);
