// The shared table still owns settings and seats. Old Maid uses only
// names and card counts. A seat key never requests a portrait.
(function () {
  'use strict';
  const deck = BayDeck;
  const faceKey = k => k === 'maid' || deck.kinds.includes(k);
  window.TGArt = {
    ...deck,
    name: k => faceKey(k) ? deck.name(k) : '',
    tint: k => faceKey(k) ? deck.tint(k) : '',
    svg: k => k === 'maid' ? deck.images.face(k) : '',
    face: deck.images.face, back: deck.images.back,
  };
  const shapes = {
    back: 'M19 3L9 14L19 25M9 14H28',
    mix: 'M3 8C13 8 16 21 28 21M24 16L29 21L24 26M3 21Q9 21 12 17M19 11Q22 7 28 7M24 2L29 7L24 12',
    tick: 'M4 14L12 22L28 5',
    sound: 'M3 10H9L16 4V25L9 19H3ZM21 10Q25 14.5 21 19M25 5Q34 14.5 25 24',
    muted: 'M3 10H9L16 4V25L9 19H3ZM22 11L29 18M22 18L29 11',
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 32 28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="${shapes[name]}"/></svg>`;
  const $ = selector => document.querySelector(selector);
  let signature, opening = true;
  function scores(seats, me, v) {
    opening = false;
    const current = v.phase === 'mix' ? v.from : v.turn;
    const key = JSON.stringify([seats.map(s => [s.name, s.away]), me, v.counts, current]);
    if (signature === key) return;
    signature = key;
    const line = $('#lineup');
    line.classList.toggle('four', seats.length === 4);
    line.replaceChildren(...seats.map(({ name, away }, i) => {
      const item = document.createElement('div');
      item.className = 'nameplate' + (i === current ? ' active' : '') + (away ? ' away' : '');
      const who = document.createElement('span'), count = document.createElement('small');
      who.textContent = name + (i === me && name !== 'You' ? ' (you)' : '');
      count.textContent = v.counts[i];
      const unit = document.createElement('span');
      unit.textContent = v.counts[i] === 1 ? ' card' : ' cards';
      count.append(unit);
      item.append(who, count);
      item.setAttribute('aria-label', who.textContent + ', ' + count.textContent);
      return item;
    }));
  }
  function deal() {
    const crowd = $('.lobby .crowd'), go = $('.lobby .go');
    if (!go || go.disabled) return;
    if (!crowd) {
      // Only skip the first setup. Change how to play still opens the options.
      if (opening) go.click();
      return;
    }
    if ($('.lobby .opts button').disabled) {
      // Joining is the ready action. A late arrival's button stays disabled.
      if (!go.classList.contains('done')) go.click();
      else go.disabled = true;
      return;
    }
    if (!opening) return;
    // Don't cut a three- or four-seat game short when the first guest arrives.
    // With no roster the host can start once the right people are present.
    const lan = window.TGLan;
    const invited = lan.mem?.('tg.for')?.split(',').filter(Boolean).length || lan.mates?.().length;
    if (invited && crowd.children.length - 1 >= invited) go.click();
  }
  function lobby() {
    const h = $('.lobby h1');
    if (!h || h.classList.contains('printed')) return;
    signature = null;
    $('#lineup').innerHTML = '<span class="edition">A day at the bay</span>';
    h.className = 'printed';
    h.setAttribute('aria-label', 'Old Maid');
    h.innerHTML = `<span class="sample">${TGArt.face('p:0')}${TGArt.back()}${TGArt.face('maid')}</span>` + deck.title('Old Maid');
    const choices = $('.lobby .pals');
    choices.previousElementSibling.remove();
    choices.remove();
    // The original runner prefixes Ready with a text tick.
    document.querySelectorAll('.crowd .on, .go.done').forEach(item => {
      const node = item.lastChild;
      if (node?.nodeType !== Node.TEXT_NODE || !/^\u2713 /.test(node.data)) return;
      node.data = node.data.slice(2);
      const mark = document.createElement('span');
      mark.innerHTML = icon('tick');
      mark.firstChild.classList.add('sign');
      node.before(mark.firstChild);
    });
    deal();
  }
  function install() {
    const home = $('header a'), button = $('#mute'), toggle = button.onclick;
    home.innerHTML = icon('back') + '<span>Teng Games</span>';
    home.setAttribute('aria-label', 'Back to Teng Games');
    $('#seats').insertAdjacentHTML('afterend', '<div id="lineup"></div>');
    function sound() {
      const muted = MaidSound.quiet();
      button.innerHTML = icon(muted ? 'muted' : 'sound');
      button.setAttribute('aria-label', muted ? 'Turn sound on' : 'Mute sound');
      button.setAttribute('aria-pressed', String(!!muted));
    }
    button.onclick = () => { MaidSound.toggle(); toggle.call(button); sound(); };
    sound();
    new MutationObserver(lobby).observe($('#main'), { childList: true });
    lobby();
  }
  window.BayLook = { scores, icon, install };
})();
