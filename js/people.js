// Ideas from visitors and locals. They go to the Morocco Spots team only; the team checks each one and puts it on the map or not.
// In the claude.ai preview this uses the page's own database. Its rules: people/<id> is read by that person and the team,
// approved/ and moderation/ are read by everybody and written by the team. A site of its own needs a server that offers
// the same, see connect(). Without one, ideas stay on the phone and can be sent as a message.
window.KhfiPeople = (() => {
  const C = window.KhfiCity, P = window.KhfiPlan, { el, km } = C, { t: T } = window.KhfiLang, $ = s => document.querySelector(s);
  const { page, button, placeRow } = P;
  const MOST = 10; // ideas per person
  const RIDES = { grand: 'Big taxi', petit: 'Small taxi', stop: 'City bus', coach: 'Bus to other cities', train: 'Train', tram: 'Tram', ferry: 'Ferry' };
  const KINDS = { nature: 'Nature & beaches', history: 'History', craft: 'Crafts & souks', food: 'Food & drink', water: 'Water sports', ride: 'Rides & treks', tour: 'Guided tours', museum: 'Museums', hammam: 'Hammams', fun: 'Family & sport' };
  const LANDS = ['tangier', 'chefchaouen', 'fes', 'marrakech', 'essaouira', 'merzouga', 'agadir', 'dakhla']; // known before app.js has run
  const REGIONS = () => window.KHFI_REGIONS, region = id => REGIONS().find(r => r.id === id);
  // What the team does before a place goes on the map. The team ticks the same steps in review().
  const STEPS = [
    ['We read it', 'A person in the Morocco Spots team reads every idea.'],
    ['We look for it', 'We compare it with maps and public information.'],
    ['We call the place', 'If it has a public phone number, we call and ask if everything is right.'],
    ['We check that it is safe and legal', 'No danger, no private homes, and a business must agree to be shown.'],
    ['We add it', 'It goes on the map with the date of the check. Sometimes we say no.'],
  ];
  const blank = () => ({ local: null, ideas: [], votes: {}, reported: {} });
  let mine = blank(), others = {}, approved = {}, refused = {}, hidden = {}, cloud = null, team = false;
  try { mine = { ...mine, ...JSON.parse(localStorage.getItem('khfi-people')) }; } catch { /* no storage here */ }

  /* ---------- What others wrote is never trusted: only known fields, of a known shape and length ---------- */
  const cut = (s, n) => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, n) : '';
  const map = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 2000).filter(([, v]) => ok(v)));
  function clean(d) {
    const ideas = (Array.isArray(d?.ideas) ? d.ideas : []).slice(0, MOST).map(i => ({ id: cut(i?.id, 40), region: i?.region, town: cut(i?.town, 60), kind: i?.kind, name: cut(i?.name, 60), text: cut(i?.text, 300), tel: PHONE.test(i?.tel) ? i.tel : '', checked: /^\d{4}-\d\d-\d\d$/.test(i?.checked) ? i.checked : '', day: cut(i?.day, 10), at: Array.isArray(i?.at) ? i.at.slice(0, 2).map(Number) : [], ...(i?.kind === 'taxi' && { to: cut(i.to, 60), price: Number.isInteger(i.price) && i.price > 0 && i.price < 2000 ? i.price : 0, way: Object.hasOwn(RIDES, i.way) ? i.way : i.small === true ? 'petit' : 'grand' }) }))
      .filter(i => i.id && i.name && (i.kind === 'taxi' ? i.way === 'petit' || i.to : i.text && Object.hasOwn(KINDS, i.kind)) && LANDS.includes(i.region) && i.at[0] > -17.5 && i.at[0] < -.9 && i.at[1] > 20.7 && i.at[1] < 36.1 && !private_(`${i.name} ${i.text} ${i.to || ''}`));
    return { local: d?.local === true, ideas, votes: map(d?.votes, v => v === 'yes' || v === 'no'), reported: map(d?.reported, v => v === true) };
  }
  const PHONE = /^\+?[\d ().-]{8,20}$/;
  const private_ = s => /https?:|www\.|\S@\S+\.\S|(?:\d[\s.-]?){8}/i.test(s); // links, addresses and phone numbers

  /* ---------- Keeping and sharing ---------- */
  let writing = Promise.resolve();
  function save() {
    try { localStorage.setItem('khfi-people', JSON.stringify(mine)); } catch { /* kept until the app closes */ }
    if (!cloud) return Promise.resolve(false);
    const doc = clean(mine);
    return writing = writing.then(() => cloud.save(doc)).then(() => true, () => false);
  }
  async function connect() {
    if (typeof window.claude?.use !== 'function') return;
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db) return;
    db.collection('approved').onSnapshot(s => { approved = {}; for (const d of s.docs) { const i = clean({ ideas: [d.data()] }).ideas[0]; if (i?.checked) approved[i.id] = i; } }, () => {});
    db.doc('moderation/refused').onSnapshot(s => { refused = map(s.exists && s.data().ids, v => v === true); }, () => {});
    const id = await user?.id();
    if (!id) return;
    team = await user.canEdit().catch(() => false);
    let first = true;
    const own = d => { // this visitor may have used Morocco Spots on another device: keep both
      const before = clean(d);
      mine = { ...mine, votes: { ...before.votes, ...mine.votes }, reported: { ...before.reported, ...mine.reported }, ideas: [...mine.ideas, ...before.ideas.filter(i => !mine.ideas.some(j => j.id === i.id))].slice(0, MOST) };
      cloud = { save: doc => db.doc('people/' + id).set(doc), approve: i => db.doc('approved/' + i.id).set(i), takeBack: i => db.doc('approved/' + i).delete(), refuse: ids => db.doc('moderation/refused').set({ ids }) };
      if (any()) save();
    };
    db.doc('people/' + id).onSnapshot(s => { if (!first || s.metadata?.fromCache) return; first = false; own(s.exists ? s.data() : null); }, () => { cloud = null; });
    if (team) db.collection('people').onSnapshot(s => { others = {}; for (const d of s.docs) if (d.id !== id) others[d.id] = clean(d.data()); }, () => {});
  }
  connect().catch(() => {});

  // Outside the preview: what the team added or hid since this version, from Morocco Spots's website. Only data, never code.
  // The last list is kept, so that it also works without internet.
  function live(d) {
    approved = {}; hidden = {};
    for (const p of (Array.isArray(d?.places) ? d.places : []).slice(0, 2000)) { const i = clean({ ideas: [p] }).ideas[0]; if (i?.checked) approved[i.id] = i; }
    for (const k of (Array.isArray(d?.hidden) ? d.hidden : []).slice(0, 2000)) if (typeof k === 'string') hidden[k] = true;
  }
  if (typeof window.claude?.use !== 'function' && window.KHFI_CONTACT?.live) {
    try { live(JSON.parse(localStorage.getItem('khfi-live'))); } catch { /* none yet */ }
    fetch(window.KHFI_CONTACT.live, { cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => r.ok ? r.json() : null).then(d => {
      if (!Array.isArray(d?.places)) return;
      live(d);
      try { localStorage.setItem('khfi-live', JSON.stringify(d)); } catch { /* again next time */ }
    }).catch(() => {});
  }

  const everyone = () => [mine, ...Object.values(others)]; // only the team receives the others
  const shown = () => Object.values(approved).filter(i => !mine.reported[i.id]).sort((a, b) => b.checked.localeCompare(a.checked));
  const waiting = () => everyone().flatMap(p => p.ideas.map(i => ({ ...i, local: p.local }))).filter(i => !approved[i.id] && !refused[i.id]).sort((a, b) => a.day.localeCompare(b.day));
  // Ideas the team has approved, as places for the map.
  const places = id => shown().filter(i => i.region === id && i.kind !== 'taxi').map(i => ({ name: i.name, kind: i.kind, activity: i.text, town: i.town, at: i.at, idea: true, checked: i.checked }));
  // Stations and routes the team has approved: they stand among the other stations.
  const seat = i => i.price ? T('About {n} dirhams a seat', { n: i.price }) : '', route = i => i.to ? `${i.name} → ${i.to}` : i.name;
  function rides(id) {
    const at = {}; // several routes from one station are one star on the map
    for (const i of shown()) if (i.region === id && i.kind === 'taxi') {
      const p = at[[i.name, i.way, ...i.at]] ??= { way: i.way, name: i.name, at: i.at, idea: true, says: [] };
      p.says.push([i.to && T('To {place}', { place: i.to }), seat(i), i.text].filter(Boolean).join('. '));
    }
    return Object.values(at).map(({ says, ...p }) => ({ ...p, note: says.filter(Boolean).join('. ') }));
  }
  const any = () => !!(mine.ideas.length || Object.keys(mine.votes).length || Object.keys(mine.reported).length);
  const checks = () => Object.keys(mine.votes).length;

  function vote(key, done) {
    const box = el('div', 'vote'), all = [['yes', 'It is right'], ['no', 'It is wrong']].map(([k, text]) => {
      const b = button(text, '', () => { if (mine.votes[key] === k) delete mine.votes[key]; else mine.votes[key] = k; paint(); save(); done?.(mine.votes[key]); });
      b.dataset.k = k;
      return b;
    });
    const paint = () => all.forEach(b => b.setAttribute('aria-pressed', mine.votes[key] === b.dataset.k));
    paint();
    box.append(...all);
    return box;
  }

  /* ---------- On the card of a place ---------- */
  function check(p, id) {
    const box = el('section', 'know'), say = el('p', 'fine');
    say.setAttribute('role', 'status');
    const paint = v => { say.textContent = v ? [T(cloud ? 'Thank you. The Morocco Spots team will look at it.' : 'Thank you. It is kept on this phone.'), v === 'no' && T('Press “Report a mistake” below to say what.')].filter(Boolean).join(' ') : ''; };
    box.append(el('h4', '', 'Do you know this place?'), vote(`${id}/${p.name}`, paint), say);
    return box;
  }

  /* ---------- The page ---------- */
  const here = () => C.region() || 'marrakech', date = d => new Date(d + 'T12:00').toLocaleDateString(window.KhfiLang.locale, { day: 'numeric', month: 'long', year: 'numeric' });
  function open() {
    const id = here(), all = shown().sort((a, b) => (b.region === id) - (a.region === id)), n = waiting().length;
    const known = (window.KHFI_PLACES?.[id]?.places || []).filter(p => p.top && !p.checked && !p.warn && !mine.votes[`${id}/${p.name}`]).slice(0, 3);
    page('Ideas from people', null, el('p', '', 'You make this app better. Add places, stations and routes. Our team checks everything before it goes on the map.'),
      button('Add an activity', 'main', form), button('Add a route', 'main', taxi), button('How we check a place', 'line', steps),
      team ? button(T('Review ideas ({n})', { n }), 'line', review) : null,
      ...(mine.ideas.length ? [el('h4', '', 'Your ideas'), cloud ? null : el('p', 'fine', 'This version works offline: your ideas stay on this phone until you send them.'), ...mine.ideas.map(own)] : []),
      ...(all.length ? [el('h4', '', 'New on the map'), ...all.map(added)] : []),
      known.length ? el('h4', '', T('Do you know these places in {region}?', { region: region(id).name })) : null,
      ...known.map(p => { const d = el('div', 'idea'); d.append(placeRow({ ...p, region: id }), vote(`${id}/${p.name}`)); return d; }));
  }
  // What every card of an idea has; more is added below the text.
  function card(i, ...more) {
    const box = el('article', 'idea'), small = el('div', 'small-print'), a = el('a', '', 'Google Maps'), text = el('p'), name = el('b'), where = el('small');
    const ride = i.kind === 'taxi';
    name.textContent = ride ? route(i) : i.name; text.textContent = ride ? [seat(i), i.text].filter(Boolean).join('. ') : i.text;
    where.textContent = [T(i.town), T(region(i.region).name)].filter(Boolean).join(', ');
    a.href = `https://www.google.com/maps/search/?api=1&query=${i.at[1]},${i.at[0]}`; a.target = '_blank'; a.rel = 'noopener noreferrer';
    small.append(a);
    box.append(el('span', 'kind', ride ? RIDES[i.way] : KINDS[i.kind]), name, where, text, ...more, small);
    box.links = small;
    return box;
  }
  function own(i) {
    const yes = approved[i.id], box = card(i, el('p', yes ? 'sure' : 'unsure', yes ? 'Checked. It is on the map.' : refused[i.id] ? 'The team did not add this one. Thank you all the same.' : cloud ? 'Waiting for the Morocco Spots team' : 'Not sent yet'));
    if (!cloud) box.links.append(button('Send it to Morocco Spots', '', () => send(i, box)));
    box.links.append(button('Delete', '', () => { mine.ideas = mine.ideas.filter(x => x.id !== i.id); save(); open(); }));
    return box;
  }
  function added(i) {
    const box = card(i, el('p', 'sure', T('Checked by the Morocco Spots team, {date}', { date: date(i.checked) })));
    box.links.append(button('Report', '', () => { mine.reported[i.id] = true; save(); open(); }));
    return box;
  }
  function steps() {
    const list = el('ol', 'steps');
    for (const [name, text] of STEPS) { const li = el('li'); li.append(el('b', '', name), el('span', '', text)); list.append(li); }
    page('How we check a place', open, list, el('h4', '', 'Coming later'), el('p', '', 'An AI agent will help us search and call. It will say that it is an AI, and a person in the team always decides.'), button('Add an activity', 'main', form), button('Rules for ideas', 'line', rules));
  }

  /* ---------- For the team only: the ideas that wait, and what visitors say is wrong ---------- */
  function review() {
    const list = waiting(), wrong = {}, reports = {};
    for (const p of everyone()) { for (const [k, v] of Object.entries(p.votes)) if (v === 'no') wrong[k] = (wrong[k] || 0) + 1; for (const k in p.reported) reports[k] = (reports[k] || 0) + 1; }
    const act = (say, go) => async () => { try { await go(); review(); } catch { say.textContent = T('This did not work. Check your connection and try again.'); } };
    const cards = list.map(i => {
      const todo = el('div', 'todo'), say = el('p', 'fine'), call = el('small');
      for (const [name] of STEPS.slice(0, 4)) { const l = el('label'), c = document.createElement('input'); c.type = 'checkbox'; l.append(c, el('span', '', name)); todo.append(l); }
      const yes = button('Put it on the map', '', act(say, () => { const day = new Date().toLocaleDateString('en-CA'), { local, tel, ...i2 } = i; approved[i.id] = { ...i2, checked: day }; return cloud.approve({ ...i2, checked: day }).catch(e => { delete approved[i.id]; throw e; }); }));
      const no = button('Refuse', '', act(say, () => cloud.refuse(refused = { ...refused, [i.id]: true })));
      yes.disabled = true;
      todo.addEventListener('change', () => { yes.disabled = [...todo.querySelectorAll('input')].some(c => !c.checked); });
      if (i.tel) { const a = el('a'); a.textContent = i.tel; a.href = 'tel:' + i.tel.replace(/[^+\d]/g, ''); call.append(T('Phone') + ': ', a); } else call.textContent = T('No phone number given');
      const box = el('div', 'vote'); box.append(yes, no);
      return card(i, el('small', '', T(i.local ? 'Sent by someone who lives in Morocco' : 'Sent by a visitor') + ', ' + date(i.day)), call, todo, box, say);
    });
    const told = Object.values(approved).map(i => { const n = reports[i.id] || 0, say = el('p', 'fine'), box = card(i, n ? el('p', 'note', T('Reported by {n}', { n })) : null, say); box.links.append(button('Take off the map', '', act(say, () => cloud.takeBack(i.id).then(() => { delete approved[i.id]; })))); return [n, box]; }).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    const bad = Object.entries(wrong).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([k, n]) => { const p = el('p'); p.textContent = `${k.split('/').slice(1).join('/')} (${T(region(k.split('/')[0])?.name || '')}): ${n}`; return p; });
    page('Review ideas', open, ...(cards.length ? cards : [el('p', 'empty', 'Nothing is waiting.')]), told.length ? el('h4', '', 'On the map') : null, ...told, bad.length ? el('h4', '', 'Places people say are wrong') : null, ...bad);
  }

  async function send(i, box) {
    const to = window.KHFI_CONTACT || {}, words = ['Morocco Spots idea', `${route(i)}, ${i.town} (${i.region}, ${i.kind})`, i.price && `${i.price} dirhams a seat`, `https://www.google.com/maps/search/?api=1&query=${i.at[1]},${i.at[0]}`, i.text, i.tel && 'Phone: ' + i.tel].filter(Boolean).join('\n');
    const say = box.querySelector('.fine') || box.appendChild(el('p', 'fine')); say.setAttribute('role', 'status');
    if (to.mail && !to.whatsapp) return void (location.href = `mailto:${to.mail}?subject=${encodeURIComponent('Morocco Spots idea')}&body=${encodeURIComponent(words)}`);
    if (to.whatsapp) return void window.open(`https://wa.me/${to.whatsapp}?text=${encodeURIComponent(words)}`, '_blank', 'noopener');
    if (navigator.share) try { return await navigator.share({ text: words }); } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(words); say.textContent = T('Copied. Paste it in a message.'); } catch { say.textContent = words; }
  }
  function rules() {
    const list = el('ul', 'plain');
    for (const r of ['Only real places you know yourself.', 'Be kind. Nothing hateful, sexual, dangerous or against the law.', 'No links, and no names, numbers or homes of private people.', 'Write in your own words. Do not copy from other websites.', 'You must be 16 or older to add ideas.']) list.append(el('li', '', r));
    page('Rules for ideas', open, list, law());
  }
  function law() {
    const p = el('p', 'fine');
    for (const [name, file] of [['Terms', 'terms.html'], ['Privacy', 'privacy.html']]) { const a = el('a', '', name); a.href = `${file}#${window.KhfiLang.lang}`; a.target = '_blank'; a.rel = 'noopener'; p.append(a, ' '); }
    return p;
  }
  const taxi = () => form(true);
  let first = 'grand'; // the kind of transport the form starts with
  async function form(ride) {
    ride = ride === true;
    const title = ride ? 'Add a route' : 'Add an activity';
    if (mine.ideas.length >= MOST) return page(title, open, el('p', '', 'You have ten ideas already. Delete one to add another.'));
    page(title, open, el('p', 'wait', 'Looking around.'));
    const waiting = $('#plan .page');
    await Promise.allSettled(REGIONS().map(r => C.script(`js/places/${r.id}.js`)));
    if (!waiting.isConnected || !P.isOpen()) return;
    const field = (label, input) => { const l = el('label', 'field'); l.append(el('span', '', label), input); return l; };
    const input = (tag, max) => Object.assign(document.createElement(tag), { maxLength: max });
    const select = pairs => { const s = document.createElement('select'); for (const [v, text] of pairs) s.append(new Option(T(text), v)); return s; };
    const name = input('input', 60), text = input('textarea', 300), tel = input('input', 20), agree = Object.assign(document.createElement('input'), { type: 'checkbox' }), consent = el('label', 'field tick'), kind = select(Object.entries(KINDS)), land = select(REGIONS().map(r => [r.id, r.name])), town = select([]), say = el('p', 'note'), role = el('div', 'vote');
    const goes = input('input', 60), price = input('input', 4), means = select(Object.entries(RIDES)); means.value = first;
    price.inputMode = 'numeric';
    text.rows = ride ? 2 : 4; tel.type = 'tel'; tel.autocomplete = 'off'; consent.append(agree, el('span', '', 'I follow the rules, the words are mine, and I agree that the Morocco Spots team keeps and checks what I send, and may show it in Morocco Spots.')); land.value = here(); say.hidden = true; say.setAttribute('role', 'alert');
    let spot = null, local = mine.local;
    const centres = () => window.KHFI_PLACES?.[land.value]?.towns || {}, at = t => { const c = centres()[t]; return Array.isArray(c) ? c : c?.at; };
    const towns = () => town.replaceChildren(...Object.keys(centres()).sort((a, b) => T(a).localeCompare(T(b))).map(t => new Option(T(t), t)));
    land.onchange = towns; towns();
    const open_ = C.place().town; if (open_ && open_ in centres()) town.value = open_;
    for (const [v, t] of [[false, 'I am visiting'], [true, 'I live in Morocco']]) { const b = button(t, '', () => { local = v; for (const x of role.children) x.setAttribute('aria-pressed', x === b); }); b.setAttribute('aria-pressed', local === v); role.append(b); }
    const tell = s => { say.hidden = !s; say.textContent = s ? T(s) : ''; if (s) say.scrollIntoView({ block: 'nearest' }); };
    const stand = button('I am there now', 'line', () => {
      if (!navigator.geolocation) return tell('Your location could not be found. The centre of the town is used instead.');
      stand.disabled = true;
      navigator.geolocation.getCurrentPosition(p => { spot = [+p.coords.longitude.toFixed(4), +p.coords.latitude.toFixed(4)]; stand.textContent = T('This exact spot will be used'); tell(''); }, () => { stand.disabled = false; tell('Your location could not be found. The centre of the town is used instead.'); }, { enableHighAccuracy: true, timeout: 12000 });
    });
    const add = button('Add it', 'main', async () => {
      const i = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, region: land.value, town: town.value, kind: ride ? 'taxi' : kind.value, name: cut(name.value, 60), text: cut(text.value, 300), tel: cut(tel.value, 20), day: new Date().toLocaleDateString('en-CA'), at: spot || at(town.value), ...(ride && { to: cut(goes.value, 60), price: +price.value.trim() || 0, way: means.value }) };
      if (ride && !i.name) return tell('Say where it leaves from.');
      if (ride && i.way !== 'petit' && !i.to) return tell('Say where it goes.');
      if (ride && !/^\d{0,4}$/.test(price.value.trim())) return tell('The price is a number, such as 25.');
      if (!ride && (!i.name || i.text.length < 10)) return tell('Give it a name, and say in a sentence what to do there.');
      if (private_(`${i.name} ${i.text} ${i.to || ''}`)) return tell('Please take out links and email addresses. A phone number goes in its own box.');
      if (i.tel && !PHONE.test(i.tel)) return tell('This phone number does not look right.');
      if (!agree.checked) return tell('Please tick the box to agree.');
      if (local === null) return tell('Are you visiting, or do you live in Morocco?');
      if (spot && at(i.town) && km(spot, at(i.town)) > 60) return tell('You are far from this town. Choose the town you are in.');
      if (!clean({ ideas: [i] }).ideas.length) return tell('This spot is not in Morocco. Choose a town.');
      mine.local = local; mine.ideas = [i, ...mine.ideas];
      add.disabled = true;
      const sent = await save();
      open();
      $('#plan .page').prepend(Object.assign(el('p', 'note', sent ? 'Thank you! The Morocco Spots team will check your idea, then add it to the map.' : 'Thank you! Your idea is kept on this phone. Press “Send it to Morocco Spots” so that our team can check it.'), { role: 'status' }));
    });
    const ask = ride ? [el('p', '', 'Local people know the buses and taxis best. Tell us one route, and every traveller after you can use it.'), field('What is it?', means), field('Where does it leave from?', name), field('Region', land), field('Town', town), stand, field('Where does it go?', goes), field('Price of one seat in dirhams, if you know it', price), field('Line number, times, or anything good to know', text)]
      : [field('What is it called?', name), field('What can people do there?', text), field('Kind', kind), field('Region', land), field('Town', town), stand, field('Public phone number of the place, if it has one', tel)];
    page(title, open, ...ask, role, consent, say, add, button('Rules for ideas', 'line', rules), law());
  }
  function forget() { mine = blank(); if (cloud) save(); }

  $('#ideas-open').addEventListener('click', e => { P.sheet(e.currentTarget, 'Ideas from people'); open(); });
  const add = (from, back = open) => { P.sheet(from, 'Ideas from people'); back === taxi ? taxi() : open(); };
  return { check, places, rides, addRoute: (from, way) => { first = Object.hasOwn(RIDES, way) ? way : 'grand'; add(from, taxi); }, gone: (id, p) => !!hidden[`${id}/${p.name}`], checks, any, forget };
})();
