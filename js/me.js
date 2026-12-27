// What belongs to the visitor: saved places, the trip, the Morocco passport, what is near, and pictures to share.
// It is all kept on the phone. Nothing here is sent anywhere.
window.KhfiMe = (() => {
  const C = window.KhfiCity, P = window.KhfiPlan, { el, icon, km } = C, { t: T, number } = window.KhfiLang, $ = s => document.querySelector(s);
  const { page, button, placeRow } = P;
  const REGIONS = ['tangier', 'chefchaouen', 'fes', 'marrakech', 'essaouira', 'merzouga', 'agadir', 'dakhla'];
  const FULL = 5; // stamps that fill a region with colour
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let me = { saved: [], stamps: [], done: {} };
  try { const kept = JSON.parse(localStorage.getItem('khfi-me')); if (Array.isArray(kept?.saved) && Array.isArray(kept?.stamps)) me = { done: {}, ...kept }; } catch { /* no storage here */ }
  const keep = () => { try { localStorage.setItem('khfi-me', JSON.stringify(me)); } catch { /* kept until the app closes */ } };
  const region = id => window.KHFI_REGIONS.find(r => r.id === id);

  const worker = () => { if (window.KhfiApp) return null; /* the Android app already holds every file */ try { return window.caches && navigator.serviceWorker; } catch { return null; } }; // a closed-off frame refuses even the question

  const same = (a, b) => a.name === b.name && a.at[0] === b.at[0] && a.at[1] === b.at[1];
  const slim = (p, id) => ({ region: id, name: p.name, at: p.at, kind: p.kind, photo: p.photo, more: p.more?.slice(0, 1), activity: p.activity, town: p.town, type: p.type });
  const isSaved = p => me.saved.some(q => same(p, q)), stamped = p => me.stamps.some(q => same(p, q));
  function flip(list, p, id, more) {
    const i = me[list].findIndex(q => same(p, q));
    if (i < 0) me[list].unshift({ ...slim(p, id), ...more }); else me[list].splice(i, 1);
    keep();
    for (const b of document.querySelectorAll(`[data-${list}]`)) if (same(b.place, p)) b.paint();
    return i < 0;
  }
  // A button that is on or off, and follows every other button of the same place.
  function toggle(list, p, id, cls, mark, paint) {
    const b = el('button', cls);
    b.type = 'button'; b.place = p; b.dataset[list] = '';
    b.append(icon(mark));
    b.paint = () => { const on = list === 'saved' ? isSaved(p) : stamped(p); b.setAttribute('aria-pressed', on); paint(b, on); };
    b.paint();
    b.addEventListener('click', e => {
      e.stopPropagation();
      const on = flip(list, p, id, list === 'stamps' ? { day: new Date().toLocaleDateString('en-CA') } : {});
      if (on && !calm.matches) b.animate(list === 'saved' ? [{ scale: 1 }, { scale: 1.25 }, { scale: 1 }] : [{ scale: 1.5, rotate: '-9deg', opacity: .3 }, { scale: .95, rotate: '3deg', opacity: 1, offset: .6 }, { scale: 1, rotate: '0deg' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
      if (list === 'stamps') b.dispatchEvent(new CustomEvent('stamp', { detail: on }));
    });
    return b;
  }
  const heart = (p, id) => toggle('saved', p, id, 'heart', 'heart', (b, on) => b.setAttribute('aria-label', T(on ? 'Remove {place} from my trip' : 'Save {place}', { place: T(p.name) })));

  /* ---------- On the card of a place ---------- */
  function actions(p, id) {
    const box = el('div', 'do'), text = (on, off) => (b, is) => { b.querySelector('span')?.remove(); b.append(el('span', '', is ? on : off)); };
    box.append(toggle('saved', p, id, 'act', 'heart', text('Saved', 'Save')));
    if (p.kind !== 'stay') {
      const b = toggle('stamps', p, id, 'act stamp', 'pass', text('Stamped', 'I was here')), say = el('p', 'got');
      say.setAttribute('role', 'status');
      b.addEventListener('stamp', e => {
        const n = me.stamps.filter(s => s.region === id).length, name = region(id).name;
        say.textContent = !e.detail ? '' : n === FULL ? T('{region} is full of colour in your passport.', { region: name }) : T('A new stamp in your passport: {n} in {region}.', { n, region: name });
      });
      box.append(b, say);
    }
    return box;
  }

  /* ---------- Report a mistake ---------- */
  const WRONG = ['It is closed for good', 'It is in the wrong spot', 'The phone, hours or price is wrong', 'It did not feel safe', 'Something else'];
  function report(p, id, updated) {
    const box = el('section', 'report'), start = button('Report a mistake', 'line', ask);
    box.append(start);
    function ask() {
      const grid = el('div', 'options');
      for (const w of WRONG) grid.append(button(w, '', () => write(w)));
      box.replaceChildren(el('h4', '', 'What is wrong?'), grid);
      grid.firstChild.focus({ preventScroll: true });
      box.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    }
    function write(wrong) {
      const more = el('textarea'), say = el('p', 'fine'), to = window.KHFI_CONTACT || {};
      more.rows = 3; more.maxLength = 500; more.setAttribute('aria-label', T('Tell us more, if you like')); more.placeholder = T('Tell us more, if you like');
      say.setAttribute('role', 'status');
      // The report is in English, so that whoever repairs the list can read the kind of mistake at a glance.
      const words = () => ['Morocco Spots report', wrong, `${p.name}${p.town ? ', ' + p.town : ''} (${id}, ${p.kind})`, `https://www.google.com/maps/search/?api=1&query=${p.at[1]},${p.at[0]}`, `List of ${updated}`, more.value.trim()].filter(Boolean).join('\n');
      const thanks = () => { say.textContent = T('Thank you. Every report makes Morocco Spots better.'); };
      const go = url => { const a = el('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.append(a); a.click(); a.remove(); thanks(); };
      const send = [];
      if (to.whatsapp) send.push(button('Send by WhatsApp', 'main', () => go(`https://wa.me/${to.whatsapp}?text=${encodeURIComponent(words())}`)));
      if (to.mail) send.push(button('Send by email', to.whatsapp ? 'line' : 'main', () => go(`mailto:${to.mail}?subject=${encodeURIComponent('Morocco Spots: ' + p.name)}&body=${encodeURIComponent(words())}`)));
      if (!send.length && navigator.share) send.push(button('Share the report', 'main', () => navigator.share({ text: words() }).then(thanks, e => { if (e.name !== 'AbortError') copy(); })));
      if (!send.length || !to.whatsapp && !to.mail) send.push(button('Copy the report', send.length ? 'line' : 'main', copy));
      async function copy() {
        try { await navigator.clipboard.writeText(words()); say.textContent = T('Copied. Paste it in a message.'); } catch { more.value = words(); more.rows = 7; more.select(); say.textContent = T('Copy this text into a message.'); }
      }
      box.replaceChildren(el('h4', '', wrong), more, ...send, say, el('p', 'fine', 'Do not write anything private. Morocco Spots adds only the place, not your name or location.'));
      more.focus({ preventScroll: true });
    }
    return box;
  }

  /* ---------- The row of photos on a region ---------- */
  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  function strip(id, best, town) {
    const gems = window.KHFI_PLACES[id].places.filter(p => p.kind === 'gem' && p.photo && !p.warn && (!town || window.KhfiCityOf(id, p) === town)), gem = gems.length ? gems[today() % gems.length] : null;
    const row = $('#best');
    row.replaceChildren(...[...(gem ? [gem] : []), ...best.filter(p => p.photo && !(gem && same(p, gem)))].map(p => {
      const li = el('li', p === gem ? 'pic today' : 'pic'), b = el('button', 'open'), t = el('span'), img = C.small(p);
      b.type = 'button';
      if (p === gem) t.append(el('em', '', 'Today’s hidden gem'));
      t.append(el('b', '', p.name));
      b.append(img, t);
      b.addEventListener('click', () => C.reveal(p.name, p.at));
      li.append(b, heart(p, id));
      return li;
    }));
    const w = week();
    if (w) {
      const li = el('li', 'pic quest'), b = el('button', 'open'), t = el('span');
      b.type = 'button'; t.append(el('em', '', 'This week’s challenge'), el('b', '', w.name)); b.append(icon('star'), t);
      b.addEventListener('click', () => { P.sheet($('#pass-open'), 'My Morocco passport'); passport(); });
      li.append(b); row.children[1]?.after(li);
    }
    row.scrollLeft = 0;
  }

  /* ---------- Near me ---------- */
  const TOWNS = [['Marrakech', -7.9889, 31.6258], ['Fes', -4.9777, 34.0647], ['Tangier', -5.8128, 35.7847], ['Chefchaouen', -5.2624, 35.1688], ['Casablanca', -7.6188, 33.5950], ['Rabat', -6.8361, 34.0242], ['Essaouira', -9.7706, 31.5130], ['Agadir', -9.6000, 30.4220], ['Merzouga', -4.0122, 31.0994], ['Ouarzazate', -6.9063, 30.9200], ['Meknes', -5.5650, 33.8930], ['Dakhla', -15.9310, 23.6920]];
  function near(note) {
    const grid = el('div', 'options small'), use = button('Use my location', 'main', locate);
    for (const [name, x, y] of TOWNS) grid.append(button(name, 'town', () => around([x, y], name)));
    page('Near me now', null, el('p', '', 'See what you can walk to from where you stand.'), note && el('p', 'note', note), use, el('p', 'fine', 'Your location stays on this phone. Morocco Spots never sends it.'), el('h4', '', 'Or choose a town'), grid);
  }
  function locate() {
    if (!navigator.geolocation) return near('This phone does not share its location with Morocco Spots. Choose a town instead.');
    page('Near me now', near, el('p', 'wait', 'Looking for where you are.'));
    const waiting = $('#plan .page');
    navigator.geolocation.getCurrentPosition(p => {
      if (!waiting.isConnected || !P.isOpen()) return;
      const at = [p.coords.longitude, p.coords.latitude];
      if (at[0] < -17.5 || at[0] > -.9 || at[1] < 20.7 || at[1] > 36.1) return near('You are not in Morocco yet. Choose a town to look around it.');
      C.stand(at);
      around(at);
    }, e => { if (waiting.isConnected && P.isOpen()) near(e.code === 1 ? 'Morocco Spots may not use your location. You can allow it in the settings of your phone, or choose a town.' : 'Your location could not be found. Try again outdoors, or choose a town.'); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }
  async function around(at, town) {
    const title = town ? T('Around {town}', { town: T(town) }) : 'Near me now';
    page(title, near, el('p', 'wait', 'Looking around.'));
    const waiting = $('#plan .page'), got = await Promise.allSettled(REGIONS.map(r => C.script(`js/places/${r}.js`)));
    if (!waiting.isConnected || !P.isOpen()) return;
    const all = REGIONS.flatMap((r, i) => got[i].status === 'fulfilled' ? window.KHFI_PLACES[r].places.filter(p => !p.warn).map(p => [km(p.at, at), p, r]) : []).sort((a, b) => a[0] - b[0]);
    // Among places at a similar distance, the ones worth a detour come first.
    const pick = (from, to, most) => all.filter(([d]) => d >= from && d < to).sort((a, b) => !!b[1].top - !!a[1].top || a[0] - b[0]).slice(0, most).sort((a, b) => a[0] - b[0]);
    const TEN = 10 / 60 * 4.5 / 1.35, HALF = TEN * 3, groups = [['Within a 10-minute walk', pick(0, TEN, 12)], ['Up to 30 minutes on foot', pick(TEN, HALF, 12)], ['A short drive away', pick(HALF, 30, 10)]].filter(g => g[1].length);
    const body = groups.flatMap(([name, list]) => [el('h4', '', name), ...list.map(([d, p, r]) => placeRow({ ...p, region: r }, d < HALF ? T('{n} min on foot', { n: Math.max(1, Math.round(d * 1.35 / 4.5 * 60)) }) : C.long(d)))]);
    if (!body.length && all.length) body.push(el('p', '', 'Nothing within 30 km. These are the nearest places:'), ...all.slice(0, 8).map(([d, p, r]) => placeRow({ ...p, region: r }, C.long(d))));
    if (!all.length) body.push(el('p', '', 'The places could not load. Check your connection and try again.'));
    page(title, near, ...body, el('p', 'fine', 'Walking times are estimates.'));
  }

  /* ---------- My trip ---------- */
  function trip() {
    const days = P.days(), body = [];
    if (days) {
      const b = button('', 'ticket', P.result), t = el('span');
      t.append(el('b', '', 'Open my plan'), el('small', '', P.about()), el('small', '', route(days).join(', ')));
      b.append(icon('trip'), t);
      body.push(b, button('Make a new plan', 'line', P.ask));
    } else body.push(el('p', '', 'Answer seven quick questions and get a plan for every day.'), button('Plan my trip', 'main', P.ask));
    body.push(el('h4', '', 'Saved places'));
    if (me.saved.length) for (const p of me.saved) { const r = el('div', 'kept'); r.append(placeRow({ ...p }), heart(p, p.region)); body.push(r); }
    else body.push(el('p', 'empty', 'Press the heart on any place to keep it here. Your plan will use the places you saved.'));
    page('My trip', null, ...body, el('h4', '', 'Language'), languages(), offline(), el('h4', '', 'Support Morocco Spots'), button('See how you can help', 'line', () => support(trip)), ...yours());
  }
  const route = days => days.map(d => T(d.town)).filter((t, i, all) => t !== all[i - 1]);
  function languages() {
    return window.KhfiLang.pick(el('div', 'options small'));
  }
  // What is kept, the way to delete it, and the small print.
  function yours() {
    const say = el('p', 'fine'), b = button('Delete everything I saved', 'line', () => {
      if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = T('Press again to delete your places, stamps and plan'); return; }
      me = { saved: [], stamps: [], done: {} };
      window.KhfiPeople.forget();
      P.forget();
      try { for (const k of Object.keys(localStorage)) if (k.startsWith('khfi-')) localStorage.removeItem(k); } catch { /* nothing was kept */ }
      for (const h of document.querySelectorAll('[data-saved],[data-stamps]')) h.paint();
      trip();
    }), a = el('a', '', 'Privacy'), p = credits();
    const terms = el('a', '', 'Terms');
    for (const [x, file] of [[a, 'privacy'], [terms, 'terms']]) { x.href = `${file}.html#${window.KhfiLang.lang}`; x.target = '_blank'; x.rel = 'noopener'; }
    p.prepend(terms, ' · ', a, ' · ');
    say.textContent = T('Your places, stamps and plan are kept only on this phone. Ideas you send are read by the Morocco Spots team.');
    return [el('h4', '', 'Your data'), say, me.saved.length || me.stamps.length || Object.keys(me.done).length || P.days() || window.KhfiPeople.any() ? b : null, p];
  }
  function credits() { const p = el('p', 'fine'), a = el('a', '', 'Photo and map credits'); a.href = 'CREDITS.md'; a.target = '_blank'; a.rel = 'noopener'; p.append(a); return p; }
  // Everything for use without a connection: the pages opened before are kept by sw.js, this button fetches the rest.
  function offline() {
    const box = el('section');
    if (!worker()?.controller) return box;
    const say = el('p', 'fine', 'Maps, photos and advice then work without internet.');
    say.setAttribute('role', 'status');
    const b = button('Keep Morocco Spots on this phone', 'line', async () => {
      b.disabled = true;
      try {
        const { files, size } = await (await fetch('offline.json')).json(), store = await caches.open('khfi');
        let done = 0, lost = 0;
        const next = async () => { for (let f; f = files.pop();) { try { if (!await store.match(f)) await store.add(f); } catch { lost++; } say.textContent = T('{n} of {all} files, {size} MB in all', { n: ++done, all: done + files.length, size }); } };
        await Promise.all([next(), next(), next(), next()]);
        say.textContent = T(lost ? 'Some files did not arrive. Press again to fetch the rest.' : 'Morocco Spots now works without internet.');
        b.disabled = !lost;
      } catch { say.textContent = T('This did not work. Check your connection and try again.'); b.disabled = false; }
    });
    box.append(el('h4', '', 'Without internet'), b, say);
    return box;
  }

  /* ---------- The Morocco passport ---------- */
  const SVG = 'http://www.w3.org/2000/svg';
  const count = () => Object.fromEntries(REGIONS.map(r => [r, me.stamps.filter(s => s.region === r).length]));
  const big = s => s[0].toUpperCase() + s.slice(1);
  const rank = n => big(T(n >= 30 ? 'Friend of Morocco' : n >= 15 ? 'Explorer' : n >= 5 ? 'Traveller' : 'Visitor'));
  const things = n => T(n === 1 ? '1 stamp' : '{n} stamps', { n });
  const lands = c => { const n = Object.values(c).filter(Boolean).length; return T(n === 1 ? '1 region' : '{n} regions', { n }); };
  /* ---------- Challenges: some count your stamps, the others you tick yourself ---------- */
  const of = kind => me.stamps.filter(s => s.kind === kind).length, been = (...r) => r.filter(x => me.stamps.some(s => s.region === x)).length;
  const QUESTS = [
    { id: 'first', name: 'First stamp', say: 'Visit a place and press “I was here”.', all: 1, n: () => me.stamps.length },
    { id: 'thanks', name: 'Say shukran', say: 'Say “shukran” (thank you) to five people today.' },
    { id: 'history', name: 'Walk through history', say: 'Get three stamps at historic places.', all: 3, n: () => of('history') },
    { id: 'tea', name: 'A mint tea together', say: 'Share a mint tea in a café with someone you met on your trip.' },
    { id: 'gems', name: 'Treasure hunter', say: 'Get stamps at three hidden gems.', all: 3, n: () => of('gem') },
    { id: 'maker', name: 'Meet a maker', say: 'Ask a craftsperson how they learned their work.' },
    { id: 'nature', name: 'Out in the open', say: 'Get three stamps in nature.', all: 3, n: () => of('nature') },
    { id: 'taste', name: 'Taste something new', say: 'Try a fruit, a pastry or a dish you have never eaten.' },
    { id: 'sea', name: 'From sea to sand', say: 'Get a stamp in Coast and one in Tafilalt.', all: 2, n: () => been('essaouira', 'merzouga') },
    { id: 'sunset', name: 'Golden hour', say: 'Watch the sun go down from a rooftop, a beach or a dune.' },
    { id: 'guide', name: 'Good guide', say: 'Tell Morocco Spots if three places are right or wrong.', all: 3, n: () => window.KhfiPeople.checks() },
    { id: 'clean', name: 'Leave it cleaner', say: 'Pick up some litter on a beach or a trail.' },
    { id: 'cross', name: 'Across Morocco', say: 'Get stamps in four regions.', all: 4, n: () => been(...REGIONS) },
  ];
  const won = q => q.all ? q.n() >= q.all : !!me.done[q.id];
  const week = () => { const open = QUESTS.filter(q => !won(q)); return open[Math.floor((today() + 3) / 7) % (open.length || 1)]; };
  function challenges() {
    const list = el('ul', 'quests'), w = week(), total = el('p');
    total.textContent = T('{n} of {all} done', { n: QUESTS.filter(won).length, all: QUESTS.length });
    for (const q of [...QUESTS].sort((a, b) => (b === w) - (a === w) || won(a) - won(b))) {
      const li = el('li', [won(q) && 'won', q === w && 'week'].filter(Boolean).join(' '));
      li.append(icon('star'));
      if (q === w) li.append(el('em', '', 'This week’s challenge'));
      li.append(el('b', '', q.name));
      if (q.all) li.append(el('span', '', `${Math.min(q.n(), q.all)}/${q.all}`));
      li.append(el('p', '', q.say));
      if (!q.all) {
        const b = button(won(q) ? 'Done' : 'I did it', '', () => {
          if (me.done[q.id]) delete me.done[q.id]; else me.done[q.id] = new Date().toLocaleDateString('en-CA');
          keep();
          const on = won(q);
          li.classList.toggle('won', on); b.textContent = T(on ? 'Done' : 'I did it'); b.setAttribute('aria-pressed', on);
          total.textContent = T('{n} of {all} done', { n: QUESTS.filter(won).length, all: QUESTS.length });
          if (on && !calm.matches) li.querySelector('svg').animate([{ rotate: '0deg', scale: 1 }, { rotate: '90deg', scale: 1.35 }, { rotate: '180deg', scale: 1 }], { duration: 600, easing: 'ease-out' });
        });
        b.setAttribute('aria-pressed', won(q));
        li.append(b);
      }
      list.append(li);
    }
    return [el('h4', '', 'Challenges'), total, list];
  }
  function passport() {
    const c = count(), n = me.stamps.length, M = window.KHFI_MAP, map = document.createElementNS(SVG, 'svg');
    map.setAttribute('viewBox', `-6 -6 1012 ${M.height + 12}`);
    map.setAttribute('class', 'atlas');
    map.setAttribute('role', 'img');
    map.setAttribute('aria-label', T('Your map of Morocco') + ': ' + REGIONS.map(r => `${region(r).name} ${Math.min(c[r], FULL)}/${FULL}`).join(', '));
    for (const r of REGIONS) {
      const g = document.createElementNS(SVG, 'path');
      g.setAttribute('d', M.regions[r]);
      g.style.fill = region(r).color;
      g.style.fillOpacity = c[r] ? .3 + .7 * Math.min(1, c[r] / FULL) : .07;
      map.append(g);
    }
    const bars = el('ul', 'bars');
    for (const r of REGIONS) { const li = el('li'), bar = el('i'); bar.style.setProperty('--part', Math.min(1, c[r] / FULL)); bar.style.setProperty('--c', region(r).color); li.append(el('b', '', region(r).name), bar, el('span', '', `${Math.min(c[r], FULL)}/${FULL}`)); bars.append(li); }
    const book = el('ul', 'book');
    me.stamps.forEach((s, i) => {
      const li = el('li'), b = button('', '', () => { P.shut(); C.go(s.region, s.name, s.at); }), mark = el('i');
      li.style.setProperty('--c', region(s.region).deep); li.style.setProperty('--turn', `${(i * 37 % 13) - 6}deg`);
      mark.append(icon('star'), icon(s.kind));
      b.append(mark, el('b', '', s.name), el('small', '', new Date(s.day + 'T12:00').toLocaleDateString(window.KhfiLang.locale, { day: 'numeric', month: 'short', year: 'numeric' })));
      li.append(b); book.append(li);
    });
    page('My Morocco passport', null, n ? el('p', 'type', '') : el('p', '', 'Been somewhere? Press “I was here” on its card and get a stamp. Five stamps fill a region with colour.'), map, bars,
      ...challenges(),
      n ? el('h4', '', 'Your stamps') : null, n ? book : null, n ? button('Share my passport', 'main', () => share('passport', passport)) : null);
    if (n) $('#plan .type').append(el('b', '', rank(n)), `. ${things(n)}, ${lands(c)}.`);
  }

  /* ---------- Support Morocco Spots ----------
     A page, and about once a week a small notification that leads to it. Money can only be given once KHFI_CONTACT.donate
     holds a link. Leave it empty until donations are allowed: see README. */
  const give = /^https:\/\//.test(window.KHFI_CONTACT.donate || '') ? window.KHFI_CONTACT.donate : '';
  function support(back) {
    const a = give && el('a', 'main', 'Donate');
    if (a) { a.href = give; a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    page('Support Morocco Spots', back, el('p', '', 'Morocco Spots is a personal project. It is free and it is not made to earn money.'),
      el('h4', '', 'Help today, without money'), el('p', '', 'Add a place you love, or tell us when something is wrong. Both make Morocco Spots better for the next traveller.'),
      button('Add an activity', 'main', () => $('#ideas-open').click()),
      el('h4', '', 'Donations'), el('p', '', give ? 'A donation helps Morocco Spots grow and makes your experience better. It is your choice, and everything stays free.' : 'Donations are not open yet. Later they could help Morocco Spots grow and make your experience better.'), a || null);
  }
  const note = $('#note'), WEEK = 7 * 864e5;
  let last = 0, hiding = 0;
  try { last = +localStorage.getItem('khfi-note') || 0; } catch { /* no storage here */ }
  const hide = () => { clearTimeout(hiding); note.classList.remove('on'); note.inert = true; };
  function remind() {
    const busy = !C.region() || document.hidden || /planning|seeking|reading|arriving/.test($('#city').className);
    if (busy) return setTimeout(remind, 5000); // never on top of something somebody is reading
    try { localStorage.setItem('khfi-note', Date.now()); } catch { /* once for each visit then */ }
    note.inert = false;
    note.classList.add('on');
    hiding = setTimeout(hide, 12000);
  }
  // A random moment, one to three minutes after opening Morocco Spots, and then a week of quiet.
  if (Date.now() - last > WEEK) setTimeout(remind, 6e4 + Math.random() * 12e4);
  $('#note-open').addEventListener('click', () => { hide(); P.sheet($('#plan-open'), 'Support Morocco Spots'); support(null); });
  $('#note-shut').addEventListener('click', hide);

  /* ---------- A picture to share, 1080 x 1920, drawn on the phone ---------- */
  async function picture(what) {
    await document.fonts?.ready;
    const W = 1080, H = 1920, canvas = document.createElement('canvas'), c = canvas.getContext('2d'), M = window.KHFI_MAP, INK = '#0D243E';
    canvas.width = W; canvas.height = H;
    c.fillStyle = '#F6E9DA'; c.fillRect(0, 0, W, H);
    const tile = (w, h, line) => { c.save(); c.clip(); c.strokeStyle = line; c.lineWidth = 1.4; const p = new Path2D('M20 6l4.1 4.1h5.8v5.8L34 20l-4.1 4.1v5.8h-5.8L20 34l-4.1-4.1h-5.8v-5.8L6 20l4.1-4.1v-5.8h5.8zM20 0v6M20 34v6M0 20h6M34 20h6M0 0l10.1 10.1M40 0L29.9 10.1M0 40l10.1-10.1M40 40L29.9 29.9'); for (let x = 0; x < w; x += 40) for (let y = 0; y < h; y += 40) { c.save(); c.translate(x, y); c.stroke(p); c.restore(); } c.restore(); };
    // The arch of the first screen, as a frame.
    const arch = new Path2D('M14 274V132C4 118 3 98 12 80C28 48 74 42 100 6C126 42 172 48 188 80C197 98 196 118 186 132V274Z');
    const frame = (x, y, sx, sy, fill) => { c.save(); c.translate(x, y); c.scale(sx, sy); c.fillStyle = fill; c.fill(arch); c.restore(); };
    frame(20, 30, 5.2, 6.7, '#007A94');
    c.save(); c.translate(20, 30); c.scale(5.2, 6.7); c.beginPath(); c.clip(arch); c.scale(1 / 5.2, 1 / 6.7); c.beginPath(); c.rect(0, 0, W, H); tile(W, H, 'rgb(251 246 238 / .45)'); c.restore();
    frame(72, 110, 4.68, 6.28, '#FBF6EE');
    c.textAlign = 'center'; c.direction = document.documentElement.dir || 'ltr'; c.fillStyle = INK;
    const write = (text, y, size, font = '"El Messiri"', color = INK, most = 760) => { c.fillStyle = color; do c.font = `600 ${size}px ${font},Georgia,serif`; while (c.measureText(text).width > most && --size > 18); c.fillText(text, W / 2, y); };
    write('Morocco Spots', 440, 92, '"Aref Ruqaa"');
    write(T(what === 'trip' ? 'My trip to Morocco' : 'My Morocco passport'), 545, 62, '"Aref Ruqaa"', '#A83728', 590);
    const days = P.days() || [], visited = count(), on = new Set(days.map(d => d.region));
    const s = 600 / 1000 * Math.min(1, 1000 / M.height * 1.05), x = (W - 1000 * s) / 2, y = 600;
    c.save(); c.translate(x, y); c.scale(s, s);
    for (const r of REGIONS) {
      const p = new Path2D(M.regions[r]);
      c.globalAlpha = what === 'trip' ? on.has(r) ? 1 : .1 : visited[r] ? .3 + .7 * Math.min(1, visited[r] / FULL) : .08;
      c.fillStyle = region(r).color; c.fill(p);
      c.globalAlpha = 1; c.lineWidth = 3; c.strokeStyle = '#FBF6EE'; c.stroke(p);
    }
    c.restore();
    const y0 = y + M.height * s + 80;
    let lines;
    if (what === 'trip') {
      write(T('{n} days', { n: days.length }), y0, 60);
      const stops = []; days.forEach((d, i) => { const last = stops.at(-1); if (last?.town === d.town) last.to = i + 1; else stops.push({ town: d.town, from: i + 1, to: i + 1 }); });
      lines = stops.map(s => `${s.from === s.to ? s.from : `${s.from}-${s.to}`}  ${T(s.town)}`);
    } else {
      write(rank(me.stamps.length), y0, 60);
      write(`${things(me.stamps.length)}, ${lands(visited)}`, y0 + 58, 38);
      lines = me.stamps.map(s => T(s.name));
    }
    const top = y0 + (what === 'trip' ? 66 : 124), room = Math.max(1, Math.floor((1770 - top) / 50));
    if (lines.length > room) lines = [...lines.slice(0, room - 1), T('and {n} more', { n: lines.length - room + 1 })];
    lines.forEach((l, i) => write(l, top + i * 50, 36, '"El Messiri"', INK, 720));
    return new Promise((ok, fail) => canvas.toBlob(b => b ? ok(b) : fail(new Error('no picture')), 'image/png'));
  }
  async function share(what, back) {
    const title = what === 'trip' ? 'Share my trip' : 'Share my passport';
    page(title, back, el('p', 'wait', 'Drawing your picture.'));
    const waiting = $('#plan .page');
    let blob; try { blob = await picture(what); } catch { return page(title, back, el('p', '', 'The picture could not be made on this phone.')); }
    if (!waiting.isConnected || !P.isOpen()) return;
    const file = new File([blob], `khfi-${what}.png`, { type: 'image/png' }), url = URL.createObjectURL(blob), img = new Image(), save = el('a', 'line', 'Save the picture'), say = el('p', 'fine', 'You can also press and hold the picture to keep it.');
    img.src = url; img.className = 'shot'; img.alt = T(what === 'trip' ? 'My trip to Morocco' : 'My Morocco passport');
    save.href = url; save.download = file.name;
    let can = false; try { can = !!navigator.canShare?.({ files: [file] }); } catch { /* cannot */ }
    page(title, () => { URL.revokeObjectURL(url); back(); }, can && button('Share', 'main', () => navigator.share({ files: [file], title: 'Morocco Spots' }).catch(e => { if (e.name !== 'AbortError') say.textContent = T('Sharing did not work here. Save the picture instead.'); })), save, img, say);
  }

  // The language changed while a region is open: write the region and My trip again.
  addEventListener('khfi-lang', () => { if (C.region()) { C.again(); trip(); $('#plan').setAttribute('aria-label', T('My trip')); } });
  for (const [id, label, go] of [['near', 'Near me now', () => near()], ['plan', 'My trip', trip], ['pass', 'My Morocco passport', passport]]) $(`#${id}-open`).addEventListener('click', e => { P.sheet(e.currentTarget, label); go(); });

  // Only on a site of its own: inside a preview there is nothing to keep.
  if (worker() && window.top === window && /^(https:|http:\/\/localhost)/.test(location.origin + '/')) worker().register('sw.js').catch(() => {});
  return { actions, report, strip, trip, share, isSaved };
})();
