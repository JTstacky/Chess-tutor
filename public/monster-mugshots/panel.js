// Local presentation for the shared table's options and host clock.
(function (out, A, R) {
  'use strict';
  const fmt = seconds => Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0');
  const dial = A.svg('0 0 40 44',
    A.p('M14 2H26V8H14Z M29 10L34 5L39 10L34 15Z') +
    A.p('M20 8C42 7 44 41 21 42C-4 43 -3 9 20 8Z',A.milk,4) +
    A.p('M20 12Q32 13 33 26L20 25Z','#fa5544') +
    A.line('M20 14V25L12 30',3.8) + A.p('M18 22L23 23L22 28L17 27Z'));
  const customKey='monster-mugshots.custom';
  function recall() {
    let saved;
    try { saved=JSON.parse(localStorage.getItem(customKey)); } catch {}
    return R.settings(saved ? {...saved,mode:'custom'} : {mode:'custom',...R.presets.tricky,choices:'5'});
  }
  function pick(opts,key) {
    if (key==='mode') {
      Object.assign(opts,opts.mode==='custom' ? recall() : R.presets[opts.mode]);
      return;
    }
    const wasCustom=opts.mode==='custom';
    opts.mode=R.levelFor(opts);
    if (key!=='rounds' || wasCustom) {
      try { localStorage.setItem(customKey,JSON.stringify(R.settings(opts))); } catch {}
    }
  }
  function defaults() {
    // Upgrade a saved Build 11 level that predates the three new choices.
    let stored;
    try { stored = JSON.parse(localStorage.getItem('tg.monster-mugshots')); } catch {}
    const opts = R.settings(stored || {});
    return R.options.map(o => ({...o,def:opts[o.k]}));
  }
  function attach(expire) {
    const main = document.getElementById('main');
    const badge = document.createElement('div');
    badge.className = 'watch';
    badge.hidden = true;
    badge.innerHTML = dial + '<b role="timer" aria-label="Time left"></b><small aria-live="polite"></small>';
    document.getElementById('mute').before(badge);
    let id, until, probe, timer, previous;
    const seconds = () => Math.max(0,Math.ceil((until-R.now())/1000));
    function tick() {
      clearTimeout(timer);
      if (!id) return;
      const n = seconds();
      if (previous !== n) {
        previous=n;
        MugAudio.change(n===0 ? 'quiet' : n<=10 ? 'hurry' : 'hunt');
        badge.querySelector('b').textContent=fmt(n);
        badge.classList.toggle('soon',n<=10);
        badge.querySelector('small').textContent=n===10 ? 'Ten seconds left' : n ? '' : 'Time’s up';
      }
      const copy = main.querySelector('dialog .remaining');
      if (copy) copy.textContent=fmt(n);
      if (n===0) { expire(); return; }
      timer=setTimeout(tick, Math.max(1,until-R.now()-(n-1)*1000));
    }
    function clear() {
      clearTimeout(timer);
      id = until = probe = previous = undefined;
      badge.hidden=true;
      document.body.classList.remove('timed');
    }
    function track(ctx,v) {
      if (v.phase!=='build') { clear(); return; }
      const at=R.now();
      if (id!==v.id) {
        clear();
        id=v.id;
        until=at+v.left;
        badge.hidden=false;
        document.body.classList.add('timed');
        // Only the guest's own monotonic timestamp comes back. No need to
        // set the tablets' clocks alike, and a resize can never add time.
        if (ctx.me!==0) {
          probe=at;
          queueMicrotask(()=>{ if (id===v.id && probe===at) ctx.send({t:'sync',id,sent:at}); });
        }
      }
      const match=probe!==undefined && probe===v.echo;
      // A stale echo after reconnect is a later projection, not a ping reply.
      const travel=match && at-probe<=2000 ? Math.floor((at-probe)/2) : 0;
      if (match) probe=undefined;
      until=Math.min(until,at+v.left-travel);
      tick();
    }
    document.addEventListener('visibilitychange',tick);
    addEventListener('pageshow',tick);
    // Current tablets lack pick/is. Use the same handlers before the native
    // save on those tablets. Later tables can call pick directly.
    let page=0;
    main.addEventListener('click',e=>{
      const b=e.target.closest('button[data-field-key]');
      if (!b || b.disabled) return;
      const {fieldKey:key,value}=b.dataset;
      if (key==='mode' && value==='custom') page=1;
      const table=out.__table.state();
      if (table.host===undefined) {
        table.opts[key]=value;
        pick(table.opts,key);
      }
    },true);
    function arrange() {
      const panel=main.querySelector('.lobby .panel:nth-child(2)');
      if (!panel) { page=0; return; }
      clear();
      document.body.classList.remove('inround');
      MugAudio.change('lobby');
      if (panel.dataset.arranged) return;
      const rows=Array.from(panel.querySelectorAll('.opts'));
      if (rows.length<R.options.length) return;
      panel.dataset.arranged='yes';
      const opts=R.settings(out.__table.state().opts);
      const level=R.levelFor(opts);
      const more=document.createElement('button'), flip=document.createElement('button');
      more.className='more';
      flip.className='flip';
      const controls=rows.map((row,i)=>{
        const option=R.options[i], title=row.previousElementSibling;
        row.dataset.field=option.k;
        for (const [j,b] of Array.from(row.children).entries()) {
          const value=option.values[j][0];
          b.dataset.fieldKey=option.k;
          b.dataset.value=value;
          if (i===0) b.classList.toggle('on',value===level);
          b.setAttribute('aria-pressed',String(b.classList.contains('on')));
          if (i!==0) continue;
          b.dataset.mode=value;
          if (value==='custom') {
            b.innerHTML=A.svg('0 0 36 32', A.line('M3 7H33M3 16H33M3 25H33',3)+
              A.p('M9 2H16V11H9Z M22 12H28V20H22Z M13 21H19V30H13Z',A.milk,3))+
              '<b>Custom</b><small>'+(level==='custom' ? opts.kinds+' parts · '+fmt(+opts.time) : 'Your settings')+'</small>';
            continue;
          }
          const features=[['eyes',0,0],['mouth',0,2],['eyes',2,3],['horns',6,4]][j];
          b.innerHTML=A.thumb(...features) + `<b>${b.textContent}</b><small>${R.presets[value].kinds} parts · ${fmt(+R.presets[value].time)}</small>`;
        }
        return [title,row];
      });
      function toggle() {
        controls.forEach((pair,i)=>pair.forEach(el=>{el.hidden=page!==(i===0 ? 0 : i<=4 ? 1 : 2);}));
        panel.classList.toggle('editing',!!page);
        panel.dataset.page=page;
        more.setAttribute('aria-expanded',String(!!page));
        more.textContent=page ? '‹ Levels' : 'More options +';
        flip.textContent=page===1 ? 'Parts & colours ›' : '‹ Time & help';
        flip.hidden=!page;
        if (!page) rows[0].append(more);
        else panel.querySelector('.go').before(more);
      }
      more.onclick=()=>{page=page ? 0 : 1;toggle();};
      flip.onclick=()=>{page=page===1 ? 2 : 1;toggle();};
      panel.prepend(flip);
      toggle();
    }
    new MutationObserver(arrange).observe(main,{childList:true});
    arrange();
    return {track,tick,expired:()=>!!id && R.now()>=until};
  }
  out.MugPanel={pick,defaults,attach,fmt};
})(window,MugArt,MugRules);
