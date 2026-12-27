// Screen 3: the map of a whole region, with everything there is to do in every town.
// The region map (js/regions/) is always there; street maps of the towns (js/towns/) load when you come close.
// Every place gets the same star; js/places/<region>.js (written by tools/update_places.py) decides which places exist.
window.KhfiCity = (() => {
  const $ = s => document.querySelector(s), { t: T, number } = window.KhfiLang;
  window.KhfiLang.apply();
  const city = $('#city'), ground = $('#ground'), canvas = $('#streets'), pins = $('#pins'), kinds = $('#kinds'), card = $('#card');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const IVORY = a => `rgb(251 246 238 / ${a})`;
  const KNOWN = { tangier: 'Tangier, Rabat, Casablanca', chefchaouen: 'Chefchaouen, Al Hoceima', fes: 'Fes, Meknes, Ifrane', marrakech: 'Marrakech, Ouarzazate, Imlil', essaouira: 'Essaouira, Oualidia, Safi', merzouga: 'Merzouga, Todra, Zagora', agadir: 'Agadir, Taghazout, Tafraoute', dakhla: 'Dakhla, Laayoune, Tarfaya' };
  const KINDS = { best: 'Must see', gem: 'Hidden gems', history: 'History', museum: 'Museums', craft: 'Crafts & souks', food: 'Food & drink', nature: 'Nature & beaches', water: 'Water sports', ride: 'Rides & treks', tour: 'Guided tours', hammam: 'Hammams', stay: 'Hotels', fun: 'Family & sport' };
  // What the visitor can choose, each with a picture from assets/pics. A place may fit more than one.
  const text = p => p.say ??= `${p.name} ${p.activity || ''}`.toLowerCase(), says = (rx, kinds) => p => (!kinds || kinds.includes(p.kind)) && rx.test(text(p));
  const OUT = ['ride', 'water', 'tour', 'fun', 'gem'], is = k => p => p.kind === k;
  const CHOICES = {
    best: ['Must see', 'star-plate', p => p.best], gem: ['Hidden gems', 'lantern', is('gem')],
    quad: ['Quad & buggy', 'quad', says(/\bquads?\b|buggy|buggies/, OUT)], camel: ['Camel rides', 'camel', says(/camel|dromad/, ['ride', 'tour'])], horse: ['Horse riding', 'horseman', says(/horse|cheval|[ée]questre/, OUT)],
    surf: ['Surfing', 'surfboard', p => says(/\bsurf/, OUT)(p) && !/kite|wind ?surf/.test(text(p))], kite: ['Kite & windsurf', 'kite', says(/kite|wind ?surf|wing foil/, OUT)], dive: ['Diving', 'mask', says(/diving|plong[ée]e|snorkel/, ['water'])],
    boat: ['Boats & jet ski', 'blue-boat', p => p.kind === 'water' && !/surf|kite|diving|plong[ée]e/.test(text(p)) || says(/boat|jet ?ski/, ['tour', 'fun'])(p)],
    balloon: ['Balloon & flying', 'balloon', says(/balloon|montgolf|paraglid|parapente|skydiv/, OUT)], hike: ['Hiking & climbing', 'boots', says(/hik|trek|climb|randonn/, ['ride', 'tour', 'nature', 'gem'])], bike: ['Bikes', 'bike', says(/\bbikes?\b|v[ée]lo/, ['ride', 'tour'])],
    jeep: ['4x4 trips', 'jeep', says(/4x4|sandboard/, OUT)], tour: ['Bus & guided tours', 'tour-bus', is('tour')], cook: ['Cooking classes', 'pan', says(/cook|cuisine/, ['craft', 'food', 'tour'])], food: ['Food & drink', 'clay-tagine', is('food')],
    craft: ['Crafts & souks', 'slippers', p => p.kind === 'craft' && !/cooking class/.test(text(p))], history: ['History', 'arch-door', is('history')], museum: ['Museums', 'amphora', is('museum')], beach: ['Beaches', 'parasol', says(/beach|plage|playa/, ['nature', 'gem'])],
    nature: ['Nature', 'cedar', p => p.kind === 'nature' && !/beach|plage|playa/.test(text(p))], hammam: ['Hammams', 'bucket', is('hammam')], golf: ['Golf', 'golf', says(/golf/, ['fun'])], fun: ['Family fun', 'slide', p => p.kind === 'fun' && !/golf/.test(text(p))],
    stay: ['Hotels', 'bed', is('stay')], move: ['Transport', 'grand-white', is('move')] };
  const GAP = 40;     // stars closer than this many pixels share one star with a number
  const SPILL = .25;  // how far the drawn streets reach past the screen, so a drag shows no empty edge
  const sizes = new Map(); // how big each name is on the screen
  let here = null;    // where the visitor stands, once they have asked for it
  let now = null;     // { m, places, towns, view, drawn, home, only, open }

  /* ---------- Loading ---------- */
  const files = {};
  const script = src => files[src] ??= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => { s.remove(); delete files[src]; fail(new Error(`Could not load ${src}`)); };
    document.head.append(s);
  });
  const load = id => Promise.all([script(`js/regions/${id}.js`), script(`js/places/${id}.js`), script('js/towns/index.js'), script(`js/hotels/${id}.js`).catch(() => {}), script('js/advice.js').catch(() => {}), script('js/transport.js').catch(() => {})]);

  /* ---------- Streets: ivory lines over the region's colour, darker water, zellige in the parks ---------- */
  function draw() {
    const { m, deep, view } = now, dpr = Math.min(devicePixelRatio || 1, 2), W = city.clientWidth, H = city.clientHeight;
    const mx = W * SPILL, my = H * SPILL, w = Math.round((W + 2 * mx) * dpr), h = Math.round((H + 2 * my) * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    Object.assign(canvas.style, { left: -mx + 'px', top: -my + 'px', width: W + 2 * mx + 'px', height: H + 2 * my + 'px', transform: '' });
    const c = canvas.getContext('2d'), { s } = view, x = view.x + mx, y = view.y + my;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    c.lineJoin = c.lineCap = 'round';
    const tile = c.createPattern(m.tile ??= zellige(dpr), 'repeat');
    // One map of streets or of the region; k is its scale compared with the region's.
    const layer = (m, k, x, y) => {
      const z = s * k, path = m.paths ??= Object.fromEntries(['land', 'sea', 'coast', 'lake', 'green', 'sand', 'river', 'rail', 'minor', 'mid', 'major'].map(n => [n, m[n] && new Path2D(m[n])]));
      c.setTransform(dpr * z, 0, 0, dpr * z, dpr * x, dpr * y);
      const fill = (n, style) => { if (path[n]) { c.fillStyle = style; c.fill(path[n], 'evenodd'); } };
      const line = (n, width, a) => { if (path[n]) { c.lineWidth = width / z; c.strokeStyle = IVORY(a); c.stroke(path[n]); } };
      tile.setTransform(new DOMMatrix().scale(1 / z / dpr));
      return { path, fill, line };
    };
        const rail = (line, w, k = 1) => { c.setLineDash([5 / s / k, 4 / s / k]); line('rail', w, .8); c.setLineDash([]); };
    const closer = Math.max(1, Math.sqrt(s / now.home.s)), towns = now.towns.filter(t => t.map && t.near);
    const { path, fill, line } = layer(m, 1, x, y);
        fill('land', IVORY(.13));
    fill('sand', IVORY(.1));
    fill('green', IVORY(.07));
    if (closer < 5) fill('green', tile);
    // Where a street map is showing, it takes the place of the region's rough roads.
    if (towns.length) {
      c.save();
      const hole = new Path2D();
      hole.rect(-x / s, -y / s, w / dpr / s, h / dpr / s);
      for (const t of towns) hole.rect(t.x, t.y, t.w, t.h);
      c.clip(hole, 'evenodd');
    }
    c.globalAlpha = .82; fill('lake', deep); c.globalAlpha = 1;
    line('lake', 1, .6);
    line('river', .7 * Math.min(2.4, closer), .3);
    rail(line, 1);
    if (closer > 1.4) line('minor', 1.2, .34);
    line('mid', Math.min(1.8, .6 * closer), .42);
    line('major', Math.min(2.6, 1 * closer), .6);
    if (path.coast) line('coast', 2, .9);
    if (towns.length) c.restore();
    for (const t of towns) {
      c.save();
      const { fill, line } = layer(t.map, t.k, x + t.x * s, y + t.y * s), near = Math.min(2.2, Math.max(1, Math.sqrt(s * m.ky / 110.8 / 90)));
      c.beginPath(); c.rect(0, 0, t.map.w, t.map.h); c.clip();
      if (t.map.sea) { c.fillStyle = deep; c.fill(new Path2D(t.map.sea), 'evenodd'); }
      fill('sand', IVORY(.12));
      fill('green', IVORY(.1));
      fill('green', tile);
      c.globalAlpha = .82; fill('lake', deep); c.globalAlpha = 1;
      line('lake', 1.2, .7);
      rail(line, 1.4, t.k);
      line('minor', .8 * near, .3);
      line('mid', 1.3 * near, .5);
      line('major', 2.4 * near, .75);
      line('coast', 2.5, .95);
      c.restore();
    }
    label(c, dpr, mx, my, W, H, towns);
    now.drawn = { ...view };
  }

  // Names written on the map itself: towns, mountains, water, quarters and streets. Stars and their names go first.
  const FONT = { 0: '700 17px', 1: '600 14px', 2: '500 12px', 3: '500 11.5px', 4: 'italic 500 12.5px', 5: 'italic 500 11.5px', 6: '600 13px', 7: '500 11.5px' };
  const FROM = [0, 6, 28, 10, 7, 16, 0, 0]; // pixels per km from which each kind of name is worth showing
  function label(c, dpr, mx, my, W, H, towns) {
    const { m, view: v } = now, zoom = v.s * m.ky / 110.8, taken = [...(now.taken || [])], x0 = -mx, x1 = W + mx, y0 = -my, y1 = H + my;
    const free = b => taken.every(t => b[2] < t[0] || b[0] > t[2] || b[3] < t[1] || b[1] > t[3]);
    c.setTransform(dpr, 0, 0, dpr, dpr * mx, dpr * my);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = now.deep;
    const write = (x, y, kind, text, turn = 0) => {
      if (x < x0 || x > x1 || y < y0 || y > y1) return;
      c.font = `${FONT[kind]} "El Messiri",system-ui,sans-serif`;
      const w = c.measureText(text).width, a = turn * Math.PI / 180, bw = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * 13) / 2 + 4, bh = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * 13) / 2 + 3;
      const dy = kind === 3 ? 11 : 0, box = [x - bw, y + dy - bh - (kind === 3 ? 12 : 0), x + bw, y + dy + bh];
      if (!free(box)) return;
      taken.push(box);
      c.save();
      c.translate(x, y + dy); c.rotate(a);
      c.globalAlpha = kind < 2 ? .95 : .8;
      c.strokeText(text, 0, 1);
      c.fillStyle = IVORY(1);
      c.fillText(text, 0, 1);
      if (kind === 3) c.fill(new Path2D('M-4 -8L0 -15L4 -8z'));
      c.restore();
    };
    const said = new Set(now.shown.filter(p => p.side).map(p => p.text)); // already written beside a star
    for (const l of now.roads || []) said.add(l.back ? l.town : l.to);
    for (const [x, y, kind, text] of m.names) if (zoom > FROM[kind] && !said.has(text)) write(x * v.s + v.x, y * v.s + v.y, kind, text);
    if (zoom > 70) for (const t of towns) for (const [x, y, kind, text, turn] of t.map.names || []) {
      if (zoom < (kind === 6 ? 90 : 190)) continue;
      write((t.x + x * t.k) * v.s + v.x, (t.y + y * t.k) * v.s + v.y, kind, text, turn);
    }
  }

  // Street maps are only worth loading once streets can be told apart.
  function approach() {
    const { view: v } = now, W = city.clientWidth, H = city.clientHeight, me = now;
    for (const t of now.towns) {
      const near = v.s * now.m.ky / 110.8 > 20; // more than 20 pixels per km
      t.near = near && t.x * v.s + v.x < W * 1.25 && (t.x + t.w) * v.s + v.x > -W * .25 && t.y * v.s + v.y < H * 1.25 && (t.y + t.h) * v.s + v.y > -H * .25;
      if (!t.near || t.map || t.asked) continue;
      t.asked = true;
      script(`js/towns/${t.n}.js`).then(() => {
        t.map = window.KHFI_STREETS[t.n];
        t.k = now?.m.ky ? me.m.ky / t.map.ky : 1;
        if (now === me) { arrange(); draw(); }
      }, () => { t.asked = false; });
    }
  }

  function zellige(dpr) {
    const t = document.createElement('canvas'), n = 22 * dpr;
    t.width = t.height = n;
    const c = t.getContext('2d');
    c.scale(n / 40, n / 40);
    c.strokeStyle = IVORY(.42); c.lineWidth = 1.6;
    c.stroke(new Path2D('M20 6l4.1 4.1h5.8v5.8L34 20l-4.1 4.1v5.8h-5.8L20 34l-4.1-4.1h-5.8v-5.8L6 20l4.1-4.1v-5.8h5.8zM20 0v6M20 34v6M0 20h6M34 20h6M0 0l10.1 10.1M40 0L29.9 10.1M0 40l10.1-10.1M40 40L29.9 29.9'));
    return t;
  }

  /* ---------- The view: where the map sits on the screen, in pixels ---------- */
  const beside = () => matchMedia('(min-width: 800px), (orientation: landscape)').matches; // the card opens at the side, not from below
  const arabic = () => document.documentElement.dir === 'rtl'; // then the card opens on the left
  const room = () => { // the part of the screen that is free for places
    const W = city.clientWidth, H = city.clientHeight;
    const r = { l: 0, t: $('#city-hint').getBoundingClientRect().bottom, r: W, b: $('#tools').getBoundingClientRect().top };
    if (now.open) { if (beside()) { if (arabic()) r.l = card.offsetWidth + 16; else r.r = W - card.offsetWidth - 16; } else r.b = H - card.offsetHeight; }
    return r;
  };
  function clamp(v) {
    const { m } = now, W = city.clientWidth, H = city.clientHeight;
    const s = Math.min(Math.max(v.s, now.least), now.closest), M = 90; // the region may be dragged until only M pixels of it are left
    const keep = (p, size, max, slack, start = 0) => Math.min(max - M - slack, Math.max(M + start - size, p)), side = now.open && beside() ? card.offsetWidth : 0;
    return { s, x: keep(v.x, m.w * s, W, arabic() ? 0 : side, arabic() ? side : 0), y: keep(v.y, m.h * s, H, now.open && !beside() ? card.offsetHeight : 0, now.top) };
  }
  function fit(places, r, closest = Infinity) {
    const xs = places.map(p => p.x), ys = places.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const padX = Math.min(64, (r.r - r.l) * .16), tight = r.b - r.t < 260, padT = tight ? 14 : 34, padB = tight ? 24 : 50;
    const s = Math.min((r.r - r.l - 2 * padX) / Math.max(x1 - x0, 1), (r.b - r.t - padT - padB) / Math.max(y1 - y0, 1), closest);
    return { s, x: (r.l + r.r) / 2 - (x0 + x1) / 2 * s, y: (r.t + padT + r.b - padB) / 2 - (y0 + y1) / 2 * s };
  }

  // The row of photos steps aside when the map is looked at closely, or when one kind is chosen.
  function strip() {
    const hide = now.only !== 'best' || now.home && now.view.s > now.home.s * 1.3;
    if (city.classList.contains('near') === hide) return;
    city.classList.toggle('near', hide);
    now.low = $('#tools').getBoundingClientRect().top;
  }
  const fits = p => (!now.town || p.inn) && (now.only ? CHOICES[now.only][2](p) && (now.only !== 'move' || !now.way || window.KhfiMove.fits(p, now.way)) : p.kind !== 'stay' && p.kind !== 'move'); // hotels and transport show when asked for
  const some = () => now.only === 'move' ? now.moves : now.places;

  /* ---------- Lines: the usual way of a taxi, bus, train, tram or boat ---------- */
  const lines = $('#lines'), SVG = 'http://www.w3.org/2000/svg', CARS = { grand: 'grand-white', stop: 'bus', coach: 'coach', train: 'train', tram: 'tram', ferry: 'ferry' };
  const svg = (tag, at, ...inside) => { const e = document.createElementNS(SVG, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...inside); return e; };
  // The part of the way that lies on this region's map, seen from the station p. A cut end says where the line goes on.
  function road(l, p) {
    const v = l.road.split(' '), { m } = now, all = [], inside = q => q.x >= 0 && q.y >= 0 && q.x <= m.w && q.y <= m.h;
    for (let i = 0, x = 0, y = 0; i < v.length; i += 2) all.push({ x: ((x += +v[i]) / 1e4 - m.x0) * m.kx, y: (m.y1 - (y += +v[i + 1]) / 1e4) * m.ky });
    if (l.back) all.reverse();
    p ||= all.find(inside) || all[0];
    let i = 0;
    if (l.pass || !inside(all[0])) all.forEach((q, n) => { if (Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(all[i].x - p.x, all[i].y - p.y)) i = n; });
    const edge = (a, b) => { let lo = 0, hi = 1; const at = k => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }); for (let n = 0; n < 12; n++) { const k = (lo + hi) / 2; if (inside(at(k))) lo = k; else hi = k; } return { ...at(lo), cut: true }; };
    const walk = step => { const out = []; for (let n = i + step; n >= 0 && n < all.length; n += step) { if (inside(all[n])) out.push(all[n]); else { out.push(edge(all[n - step], all[n])); break; } } return out; };
    return inside(all[i]) ? [...walk(-1).reverse(), all[i], ...walk(1)] : all;
  }
  const line = p => 'M' + p.map(q => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L');
  // Without a chosen station: every line of the kind the map shows.
  function some_() {
    const { open, only, way } = now, key = [now.id, now.town, only, way, !!open].join();
    if (now.kept?.key === key) return now.kept.list;
    const seen = new Map();
    if (only === 'move' && way && !open) for (const p of now.moves) if (fits(p)) for (const l of window.KhfiMove.all(p)) if ((l.way === way || way === 'plane' && p.way === 'plane') && !seen.has(l.n < 0 ? -1 - l.n : l.n)) seen.set(l.n < 0 ? -1 - l.n : l.n, { ...l, p });
    now.kept = { key, list: [...seen.values()] };
    return now.kept.list;
  }
  function trace() {
    const { view: v, roads, spot } = now, all = roads || some_();
    const key = now.id + now.town + !!roads + (roads ? spot?.name : '') + all.map(l => l.n) + window.KhfiLang.lang, g = lines.firstChild;
    if (lines.key !== key) {
      lines.key = key;
      lines.classList.toggle('alone', !!roads);
      const drawn = all.map(l => [l, road(l, l.p || spot)]);
      g.replaceChildren(...drawn.flatMap(([l, p]) => [svg('path', { d: line(p), class: 'under' }), svg('path', { d: line(p), class: 'over ' + l.way, pathLength: 1 })]), ...(roads ? drawn : []).flatMap(([l, p]) => {
        const name = (e, o, text) => { const g = svg('g', { class: 'end' }, svg('path', { d: 'M0-9L2.6-2.6L9 0L2.6 2.6L0 9L-2.6 2.6L-9 0L-2.6-2.6Z' }), svg('text', { y: e.y < o.y ? -15 : 27 }, T(text) + (e.cut ? ' →' : ''))); g.at = e; return g; };
        const a = p[0], b = p.at(-1), out = [name(b, a, l.back ? l.town : l.to)];
        if (l.pass && Math.hypot(a.x - spot.x, a.y - spot.y) * v.s > 8) out.push(name(a, b, l.other));
        if (calm.matches || roads.length > 4) return out;
        const car = svg('g', { class: 'car' }, svg('image', { href: `assets/pics/${CARS[l.way]}.png`, x: -19, y: -26, width: 38, height: 30 }));
        return [...out, svg('g', {}, svg('animateMotion', { path: line(p), dur: Math.min(14, 5 + l.far / 12) + 's', repeatCount: 'indefinite' }), car)];
      }));
    }
    if (!all.length) return;
    g.setAttribute('transform', `translate(${v.x} ${v.y}) scale(${v.s})`);
    g.style.setProperty('--px', 1 / v.s);
    for (const e of g.querySelectorAll('.end')) e.setAttribute('transform', `translate(${e.at.x} ${e.at.y}) scale(${1 / v.s})`);
    for (const e of g.querySelectorAll('.car')) e.setAttribute('transform', `scale(${1 / v.s})`);
  }

  let redraw = 0, flight = 0, arrival = 0;
  function look(v, settled) {
    now.view = clamp(v);
    trace();
    strip();
    const a = now.view, d = now.drawn;
    approach();
    clearTimeout(redraw);
    if (settled || !d) { arrange(); draw(); return; }
    {
      const mx = city.clientWidth * SPILL, my = city.clientHeight * SPILL, k = a.s / d.s;
      canvas.style.transform = `translate(${a.x + mx - (d.x + mx) * k}px,${a.y + my - (d.y + my) * k}px) scale(${k})`;
      redraw = setTimeout(() => { if (now) { arrange(); draw(); } }, 140);
    }
    arrange();
  }
  function fly(to) {
    cancelAnimationFrame(flight);
    to = clamp(to);
    if (calm.matches) return look(to, true);
    const from = { ...now.view }, W = city.clientWidth / 2, H = city.clientHeight / 2, t0 = performance.now();
    const mid = v => [(W - v.x) / v.s, (H - v.y) / v.s], [ax, ay] = mid(from), [bx, by] = mid(to);
    const run = t => {
      if (!now) return;
      const k = Math.min(1, (t - t0) / 520), e = 1 - (1 - k) ** 3, s = from.s * (to.s / from.s) ** e;
      const f = Math.abs(1 / to.s - 1 / from.s) < 1e-9 ? e : (1 / s - 1 / from.s) / (1 / to.s - 1 / from.s); // keeps the target on a straight path
      look({ s, x: W - (ax + (bx - ax) * f) * s, y: H - (ay + (by - ay) * f) * s }, k === 1);
      if (k < 1) flight = requestAnimationFrame(run);
    };
    flight = requestAnimationFrame(run);
  }

  /* ---------- Stars: same for every place; crowded ones share a star with a number ---------- */
  function make(p) {
    const button = p.button = el('button', 'pin'), star = el('i');
    p.number = el('b'); p.label = el('span', '', p.name);
    button.type = 'button';
    button.style.setProperty('--wait', 300 + Math.min(pins.childElementCount, 24) * 25 + 'ms');
    star.append(icon('star'), icon(p.kind === 'move' ? { train: 'train', tram: 'train', plane: 'plane', ferry: 'water', stop: 'bus', coach: 'bus' }[p.way] || 'move' : p.kind), p.number);
    star.firstChild.classList.add('star8');
    button.append(star, p.label);
    button.addEventListener('click', () => press(p));
    button.classList.toggle('sel', p === now.open);
    button.classList.toggle('gem', p.kind === 'gem');
    pins.append(button);
    p.count = 1; p.text = p.name; p.on = true; p.side = '';
  }
  // Which town most of these places are in, for the name below a shared star.
  const around = group => {
    const n = {};
    let best = null;
    for (const p of group) if (p.town && (n[p.town] = (n[p.town] || 0) + 1) > (n[best] || 0)) best = p.town;
    return best;
  };
  function arrange() {
    const { view: v, only, open } = now, W = city.clientWidth, H = city.clientHeight, leads = [], cells = new Map();
    const pool = now.roads ? [open] : some().filter(p => fits(p) || p === open); // a taxi line is shown alone
    if (open && pool.includes(open)) { pool.splice(pool.indexOf(open), 1); pool.unshift(open); } // the open place always shows as itself
    for (const p of pool) {
      p.sx = p.x * v.s + v.x; p.sy = p.y * v.s + v.y; p.group = [p];
      const cx = Math.floor(p.sx / GAP), cy = Math.floor(p.sy / GAP);
      let lead = null;
      for (let i = -1; i < 2 && !lead; i++) for (let j = -1; j < 2 && !lead; j++)
        lead = cells.get(`${cx + i},${cy + j}`)?.find(q => Math.abs(q.sx - p.sx) < GAP && Math.abs(q.sy - p.sy) < GAP && q !== open);
      if (lead) lead.group.push(p);
      else {
        leads.push(p);
        const key = `${cx},${cy}`;
        cells.has(key) ? cells.get(key).push(p) : cells.set(key, [p]);
      }
    }
    const shown = leads.filter(p => p.sx > -40 && p.sx < W + 40 && p.sy > -40 && p.sy < H + 40), live = new Set(shown);
    for (const p of now.shown) if (!live.has(p)) { p.on = false; p.button.hidden = true; }
    now.shown = shown;
    for (const p of shown) {
      if (!p.button) make(p);
      if (!p.on) { p.on = true; p.button.hidden = false; }
      p.button.style.transform = `translate(${p.sx}px,${p.sy}px)`;
      const n = p.group.length, text = n > 1 ? around(p.group) || p.name : p.name;
      if (p.count !== n) {
        p.count = n;
        p.button.classList.toggle('many', n > 1);
        p.number.textContent = n > 1 ? n : '';
      }
      const gold = n > 1 && p.group.some(q => q.kind === 'gem');
      if (p.gold !== gold) { p.gold = gold; p.button.classList.toggle('gold', gold); } // a hidden gem is somewhere in this group
      if (p.text !== text) { p.text = text; p.label.textContent = T(text); }
      const say = n > 1 ? T(only === 'stay' ? '{n} hotels around {place}' : only === 'move' ? '{n} stops around {place}' : '{n} things to do around {place}', { n, place: T(text) }) : `${T(p.name)}, ${T(p.kind === 'move' ? window.KhfiMove.WAYS[p.way].name : KINDS[p.kind])}`;
      if (p.aria !== say) { p.aria = say; p.button.setAttribute('aria-label', say); }
    }
    // Names go below their star, first come first served, wherever they cover nothing. Sizes are measured once per name.
    const fresh = shown.filter(p => !sizes.has(p.text));
    for (const [text, w, h] of fresh.map(p => [p.text, p.label.offsetWidth, p.label.offsetHeight])) if (w) sizes.set(text, [w, h]);
    const taken = shown.map(p => [p.sx - 14, p.sy - 16, p.sx + 14, p.sy + 16]), free = b => taken.every(t => b[2] < t[0] || b[0] > t[2] || b[3] < t[1] || b[1] > t[3]);
    const named = new Set(), weight = p => (p === open) * 1e6 + p.group.length + !!p.top * .5;
    for (const p of [...shown].sort((a, b) => weight(b) - weight(a))) {
      const many = p.group.length > 1, [wide, tall] = sizes.get(p.text) || [120, 34], w = wide / 2 + 3, x = p.sx, y = p.sy;
      let side = '';
      if (!many || !named.has(p.text)) { // a town's name appears once, on its biggest star
        const spots = { below: [x - w, y + 18, x + w, y + 18 + tall], above: [x - w, y - 18 - tall, x + w, y - 18], right: [x + 19, y - tall / 2, x + 22 + wide, y + tall / 2], left: [x - 22 - wide, y - tall / 2, x - 19, y + tall / 2] };
        for (const k in spots) {
          const b = spots[k];
          if (b[0] > 2 && b[2] < W - 2 && b[1] > now.top && b[3] < now.low && free(b)) { side = k; taken.push(b); if (many) named.add(p.text); break; }
        }
      }
      if (p.side !== side) { p.side = side; if (side) p.button.dataset.side = side; p.button.classList.toggle('said', !!side); }
    }
    now.taken = taken;
    if (here) {
      if (here.dot.parentNode !== pins) pins.append(here.dot);
      here.dot.style.transform = `translate(${(here.at[0] - now.m.x0) * now.m.kx * v.s + v.x}px,${(now.m.y1 - here.at[1]) * now.m.ky * v.s + v.y}px)`;
    }
  }

  function press(p) {
    if (p.group.length === 1) return p.kind === 'move' ? stop(p) : show(p);
    const r = room(), to = fit(p.group, r, now.closest), spread = q => Math.max(...['x', 'y'].map(a => Math.max(...q.map(o => o[a])) - Math.min(...q.map(o => o[a]))));
    if (spread(p.group) * now.closest < GAP || now.view.s > now.closest * .98) return list(p.group); // cannot be told apart on the map
    to.s = Math.min(now.closest, Math.max(to.s, now.view.s * 1.6));
    const cx = p.group.reduce((t, o) => t + o.x, 0) / p.group.length, cy = p.group.reduce((t, o) => t + o.y, 0) / p.group.length;
    if (to.s > fit(p.group, r).s) { to.x = (r.l + r.r) / 2 - cx * to.s; to.y = (r.t + r.b) / 2 - cy * to.s; }
    fly(to);
  }

  /* ---------- The card ---------- */
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = T(text); return e; };
  const icon = k => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="-12 -12 24 24" aria-hidden="true"><use href="#k-${k}"/></svg>`; return t.content.firstChild; };
  const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.32 * Math.cos(a[1] * Math.PI / 180), (a[1] - b[1]) * 110.8);

  const long = d => d < 1 ? `${Math.max(50, Math.round(d * 20) * 50)} ${T('m')}` : `${number(d, d < 10 ? 1 : 0)} ${T('km')}`;
  const walk = d => Math.max(5, Math.round(d * 1.35 / 4.5 * 12) * 5); // minutes: streets are about a third longer than a straight line

  function way(p) {
    const t = now.places && (now.centres[p.town] || null);
    if (!t) return T('Far from any town. Go with a local guide.');
    const c = Array.isArray(t) ? { name: T('the centre of {town}', { town: T(p.town) }), at: t } : { name: T(t.name), at: t.at }, d = km(p.at, c.at);
    if (d < .12) return T('Right beside {place}.', { place: c.name });
    const angle = Math.atan2((p.at[0] - c.at[0]) * Math.cos(c.at[1] * Math.PI / 180), p.at[1] - c.at[1]) * 180 / Math.PI;
    const side = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(angle / 45 + 8) % 8];
    const how = p.way ? T(p.way) : d < 2.5 ? T('About {n} minutes on foot.', { n: walk(d) }) : T('Best by taxi or car.');
    return T('{far} {side} of {place}, in a straight line.', { far: long(d), side: T(side), place: c.name + (c.name.includes(T(p.town)) ? '' : `, ${T(p.town)}`) }) + ' ' + how;
  }

  function lift(title, body, p) {
    now.open = p; now.asked = true;
    card.replaceChildren(...body);
    const x = el('button', 'shut');
    x.type = 'button';
    x.setAttribute('aria-label', 'Close');
    x.innerHTML = '<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-6-6L6 6M6-6L-6 6"/></svg>';
    x.addEventListener('click', shut);
    card.prepend(x);
    card.setAttribute('aria-label', title);
    card.scrollTop = 0;
    card.inert = false;
    city.classList.add('reading');
    for (const q of [...now.places, ...now.moves]) q.button?.classList.toggle('sel', q === p);
    card.focus({ preventScroll: true });
  }

  // Where a hotel stands: how far the main sights are, and how much there is to do on foot.
  function position(h, places) {
    const sights = places.filter(p => p.top && p.kind !== 'stay').map(p => [km(p.at, h.at), p]).sort((a, b) => a[0] - b[0]).slice(0, 2);
    const near = places.filter(p => p.kind !== 'stay' && km(p.at, h.at) < 1).length;
    return [sights.length && T('{list}, in a straight line.', { list: sights.map(([d, p]) => T('{far} from {place}', { far: long(d), place: T(p.name) })).join(', ') }), near && T(near > 1 ? '{n} things to do within 1 km.' : '1 thing to do within 1 km.', { n: near })].filter(Boolean).join(' ');
  }
  // Today's prices and guest scores are only on the booking sites.
  const prices = h => {
    const q = encodeURIComponent([h.name, h.town, 'Morocco'].filter(Boolean).join(' '));
    return [['Prices and reviews', `https://www.google.com/travel/search?q=${q}`], ['Booking.com', `https://www.booking.com/searchresults.html?ss=${q}`]];
  };
  const credit = h => {
    const s = el('small', '', 'From '), a = el('a', '', 'Wikivoyage');
    a.href = `https://en.wikivoyage.org/wiki/${encodeURIComponent(h.page)}`; a.target = '_blank'; a.rel = 'noopener noreferrer';
    s.append(a, T(', CC BY-SA 4.0. Shortened.'));
    return s;
  };

  const month = d => new Date(d.slice(0, 7) + '-15T12:00').toLocaleDateString(window.KhfiLang.locale, { month: 'long', year: 'numeric' });
  // Extra photos stay at Wikimedia Commons and are written as 'a/a9/Name.jpg', or 'thumb/a/a9/Name.jpg' when a smaller size exists there.
  const WEB = 'wikimedia.org/wikipedia/commons/', far = s => /^(thumb\/)?[0-9a-f]\/[0-9a-f]{2}\//.test(s), title = s => s.split('/').pop();
  const address = (s, size) => !far(s) ? `assets/places/${s}.jpg` : s.startsWith('thumb/') ? `https://thumb.${WEB}${s}/${size}px-${title(s)}${/\.(jpe?g|png|webp)$/i.test(s) ? '' : '.jpg'}` : `https://upload.${WEB}${s}`;
  // All the photos of a place in one strip to swipe. Each keeps its author's name; the next one loads just before it is needed.
  function gallery(p, face, text) {
    let all = [...(p.photo ? [[p.photo, p.by]] : []), ...(p.more || [])], at = 0;
    const reel = el('div', 'reel'), dots = el('div', 'dots'), count = el('div', 'count'), by = el('small', 'by'), arrows = [];
    const write = () => {
      const [src, who] = all[at] || [];
      by.textContent = who ? T('Photo: {by}', { by: who }) : '';
      if (who && far(src)) { const a = el('a', '', 'Wikimedia Commons'); a.href = `https://commons.wikimedia.org/wiki/File:${title(src)}`; a.target = '_blank'; a.rel = 'noopener noreferrer'; by.append(', ', a); }
      count.textContent = all.length > 1 ? `${at + 1} / ${all.length}` : '';
      dots.replaceChildren(...(all.length > 1 && all.length < 9 ? all.map((_, i) => el('i', i === at ? 'on' : '')) : []));
      reel.setAttribute('aria-label', T('Photo {n} of {m}', { n: at + 1, m: all.length }));
      arrows.forEach((b, i) => { b.hidden = i ? at >= all.length - 1 : !at; });
    };
    const load = () => [...reel.children].forEach((img, i) => { if (Math.abs(i - at) < 2 && !img.src) img.src = address(img.dataset.slug, 960); });
    for (const one of all) {
      const img = new Image();
      img.dataset.slug = one[0];
      img.alt = p.name;
      img.decoding = 'async';
      img.referrerPolicy = 'no-referrer';
      img.onload = () => img.classList.add('in');
      img.onerror = () => { img.remove(); all = all.filter(q => q !== one); at = Math.min(at, Math.max(0, all.length - 1)); write(); load(); if (!all.length) { by.remove(); reel.remove(); count.remove(); } }; // the pattern and icon stay
      reel.append(img);
    }
    const go = d => reel.scrollTo({ left: (at + d) * reel.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    reel.addEventListener('scroll', () => {
      const i = Math.round(reel.scrollLeft / (reel.clientWidth || 1));
      if (i !== at && all[i]) { at = i; write(); load(); }
    }, { passive: true });
    face.append(reel, dots, count);
    if (all.length > 1) {
      reel.tabIndex = 0;
      reel.setAttribute('role', 'group');
      for (const [d, name, path] of [[-1, 'Previous photo', 'M4-8L-4 0 4 8'], [1, 'Next photo', 'M-4-8L4 0-4 8']]) {
        const b = el('button', d < 0 ? 'turn back' : 'turn');
        b.type = 'button';
        b.setAttribute('aria-label', T(name));
        b.innerHTML = `<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
        b.addEventListener('click', () => go(d));
        arrows.push(b); face.append(b);
      }
    }
    write(); load();
    text.credit = by;
  }
  // For little-known places: one video we checked, opened on YouTube.
  function film([id, title, author]) {
    const a = el('a', 'film'), words = el('span');
    a.href = `https://www.youtube.com/watch?v=${id}`; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.innerHTML = '<svg viewBox="-20 -20 40 40" aria-hidden="true"><path d="M0-19l5.6 5.6h7.8v7.8L19 0l-5.6 5.6v7.8H5.6L0 19l-5.6-5.6h-7.8V5.6L-19 0l5.6-5.6v-7.8h7.8z"/><path class="play" d="M-4.5-7.5L8 0-4.5 7.5z"/></svg>';
    const name = el('span', 'name'); name.textContent = title; name.dir = 'auto';
    const from = el('small'); from.textContent = T('By {author}. Opens YouTube.', { author });
    words.append(el('b', '', 'Watch a video'), name, from);
    a.append(words);
    return a;
  }
  // Their own pages first. For the other networks: a search for the place, clearly said to be one.
  function social(p) {
    const box = el('div', 'social'), q = encodeURIComponent(`${p.name}${p.town && !p.name.includes(p.town) ? ' ' + p.town : ''} Maroc`);
    const NETS = [['Facebook', p.page, `https://www.facebook.com/search/top?q=${q}`], ['Instagram', p.insta, `https://www.instagram.com/explore/search/keyword/?q=${q}`], ['TikTok', p.tiktok, `https://www.tiktok.com/search?q=${q}`], ['YouTube', p.tube, `https://www.youtube.com/results?search_query=${q}`]];
    for (const [name, own, look] of NETS.sort((a, b) => !!b[1] - !!a[1])) {
      const a = el('a', own ? 'own' : '');
      a.href = own || look; a.target = '_blank'; a.rel = 'noopener noreferrer';
      a.append(el('b', '', name), el('small', '', own ? 'Their page' : 'Search posts'));
      box.append(a);
    }
    return box;
  }
  function show(p, near = 0) {
    const body = [], face = el('div', 'face'), text = el('div', 'text');
    face.append(icon(p.kind));
    if (p.photo || p.more) gallery(p, face, text);
    const stay = p.kind === 'stay';
    const part = (title, ...what) => { const s = el('section'); s.append(el('h4', '', title), ...what.map(w => typeof w === 'string' ? el('p', '', w) : w)); text.append(s); };
    if (p.kind === 'gem') face.classList.add('gem');
    text.append(el('span', 'kind', p.kind === 'gem' ? 'Hidden gem' : stay ? T(p.type[0].toUpperCase() + p.type.slice(1)) : KINDS[p.kind]), el('h3', '', p.name));
    text.append(window.KhfiMe.actions(p, now.id));
    if (!stay) text.append(p.idea ? el('p', 'sure', T('Checked by the Morocco Spots team, {date}', { date: month(p.checked) })) : p.checked ? el('p', 'sure', T('Checked by a local, {date}', { date: month(p.checked) })) : el('p', 'unsure', 'Not checked by a local yet'));
    if (!stay && !p.idea) text.append(window.KhfiPeople.check(p, now.id));
    if (p.warn) { part('Warning', p.warn); text.lastChild.classList.add('warn'); }
    if (!stay) part('What to do', p.activity);
    if (p.video) text.append(film(p.video));
    if (p.hours) {
      const { open, price, from, date } = p.hours, s = el('small', '', T('Seen in {date}. Ask before you go.', { date: month(date) }) + ' '), a = el('a', '', 'Source');
      if (from) { a.href = from; a.target = '_blank'; a.rel = 'noopener noreferrer'; s.append(a); }
      part('Opening hours and price', ...[open, price].filter(Boolean), s);
    }
    if (p.note) part('What travellers say', p.note, credit(p));
    if (stay) part('Position', position(p, now.places));
    if (p.history) part('History', p.history);
    if (p.town) part('Where', p.town);
    if (p.company) part('Company', p.company);
    else if (p.offers) {
      const near = now.places.filter(q => q.company && q.kind === p.offers && km(q.at, p.at) < 40).sort((a, b) => km(a.at, p.at) - km(b.at, p.at)).slice(0, 4);
      if (near.length) part('Companies nearby', rows(near));
    }
    part('How to get there', way(p));
    const solo = window.KHFI_ADVICE?.kinds[p.kind];
    if (solo) part('Going on your own', solo);
    const reach = el('ul', 'reach'), line = (label, text, href) => {
      const li = el('li'), a = el('a', '', text);
      a.href = href;
      if (href.startsWith('http')) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      li.append(el('span', '', label), a);
      reach.append(li);
    };
    if (p.tel) line('Phone', p.tel, 'tel:' + p.tel.replace(/[^+\d]/g, ''));
    if (p.tel2) line('Phone 2', p.tel2, 'tel:' + p.tel2.replace(/[^+\d]/g, ''));
    if (p.mail) line('Email', p.mail, 'mailto:' + p.mail);
    if (p.web) line('Website', new URL(p.web).hostname.replace(/^www\./, ''), p.web);
    if (reach.childElementCount) part('Contact', reach);
    part('Social media', social(p));
    const links = el('nav');
    const link = (label, href) => { const a = el('a', '', label); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.append(a); };
    const spot = p.company || stay ? encodeURIComponent([p.name, p.town, 'Morocco'].filter(Boolean).join(', ')) : `${p.at[1]},${p.at[0]}`;
    link('Google Maps', `https://www.google.com/maps/search/?api=1&query=${spot}`);
    if (stay) for (const [label, href] of prices(p)) link(label, href);
    link('Directions', `https://www.google.com/maps/dir/?api=1&destination=${p.at[1]},${p.at[0]}`);
    // Travellers' own videos and pictures of the place, one tap away.
    const look = encodeURIComponent(`${p.name}${p.town && !p.name.includes(p.town) ? ' ' + p.town : ''} Morocco`);
    link('More photos on Google', `https://www.google.com/search?udm=2&q=${look}`);
    if (p.seen && !(p.video && /youtube/.test(p.seen))) link(/youtube/.test(p.seen) ? 'Seen on YouTube' : 'Read about it', p.seen);
    text.append(links, window.KhfiMe.report(p, now.id, now.updated));
    if (text.credit) text.append(text.credit);
    if (!p.top && !p.idea) text.append(el('small', '', T('From open map data, {date}. Check details before you go.', { date: now.updated })));
    body.push(face, text);
    lift(p.name, body, p);
    // Bring the star into the part of the map the card leaves free.
    const r = room(), s = Math.max(now.view.s, now.home.s * (p.top ? 1.6 : 1), near);
    fly({ s, x: (r.l + r.r) / 2 - p.x * s, y: (r.t + r.b) / 2 - p.y * s });
  }

  // A place to take a taxi, a bus or a train.
  function stop(p, chosen = null) {
    const M = window.KhfiMove, all = M.all(p), taxi = p.way === 'grand' || p.way === 'rank', goes = all.filter(l => !l.back && !l.pass), comes = all.filter(l => l.back), pass = all.filter(l => l.pass);
    const w = window.KhfiMove.WAYS[p.way], face = el('div', 'face ride'), text = el('div', 'text'), part = (title, ...what) => { const s = el('section'); s.append(el('h4', '', title), ...what.map(w => el('p', '', w))); text.append(s); };
    face.append(picture(window.KhfiMove.face(p)));
    text.append(el('span', 'kind', w.name), el('h3', '', p.name));
    if (p.note) part('Good to know', p.note);
    if (p.way === 'rank') part('Which taxis?', 'The open map does not say if big or small taxis wait here. Look at the cars: small ones stay in the city.');
    const picks = new Map(), ways = l => {
      now.spot = p;
      now.roads = l ? [l] : goes.length ? goes : comes.length ? comes : pass;
      for (const [o, b] of picks) b.setAttribute('aria-pressed', o === l);
      const at = now.roads.flatMap(l => road(l, p)), r = room();
      if (l) card.scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
      fly(fit([p, ...at], { ...r, t: r.t + 8, b: r.b - 16 }, 60 * 110.8 / now.m.ky));
    };
    for (const [title, list] of [[taxi ? 'Where these taxis go' : 'Where you can go', goes], [taxi ? 'Taxis also come here from' : goes.length ? 'And also' : 'Where you can go', comes], ['Lines that stop here', pass]]) if (list.length) {
      const s = el('section', 'goes'); s.append(el('h4', '', title));
      for (const l of list) {
        const b = el('button', 'row'), t = el('span');
        b.type = 'button'; b.setAttribute('aria-pressed', false);
        t.append(el('b', '', M.called(l)), el('small', '', M.about(l)));
        b.append(picture(CARS[l.way]), t);
        b.addEventListener('click', () => ways(b.getAttribute('aria-pressed') === 'true' ? null : l));
        picks.set(l, b); s.append(b);
      }
      text.append(s);
    }
    if (all.length) text.append(el('p', 'fine', taxi ? 'The line on the map is the usual road. A driver may take another. It is not a live position.' : 'The line on the map is the usual way, not a live position. Check the times before you go.'));
    else if (taxi && !p.idea) part('Where these taxis go', 'We do not know it yet. Say the name of your town to a driver, and they will show you the right car.');
    else if (['stop', 'coach'].includes(p.way) && !p.idea) part('Where you can go', 'We do not know the lines of this stop yet. Ask the people who wait here.');
    if (p.idea) text.append(el('p', 'sure', 'Added by a traveller or a local, and checked by our team.'));
    if (p.way !== 'plane') { const more = el('button', 'line', all.length ? 'Add another route' : 'Do you know? Add the route'); more.type = 'button'; more.addEventListener('click', () => { shut(); window.KhfiPeople.addRoute($('#ideas-open'), p.way); }); text.append(more); }
    part('How to pay', w.pay[0], ...(w.price ? [w.price] : []));
    const more = el('button', 'line', 'How it works'), links = el('nav');
    more.type = 'button';
    more.addEventListener('click', () => { shut(); window.KhfiPlan.sheet($('#kinds [data-kind=move]'), 'Getting around'); window.KhfiMove.way(p.way === 'rank' ? 'grand' : p.way); });
    for (const [label, href] of [['Google Maps', `https://www.google.com/maps/search/?api=1&query=${p.at[1]},${p.at[0]}`], ['Directions', `https://www.google.com/maps/dir/?api=1&destination=${p.at[1]},${p.at[0]}`]]) { const a = el('a', '', label); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.append(a); }
    text.append(more, links, el('small', '', 'From open map data, December 2026. Stops can move, so ask someone nearby.'));
    now.roads = null;
    lift(T(p.name), [face, text], p);
    if (all.length) return ways(chosen ? all.find(l => l.n === chosen.n) : all.length === 1 ? all[0] : null);
    const r = room(), s = Math.max(now.view.s, 60 * 110.8 / now.m.ky);
    fly({ s, x: (r.l + r.r) / 2 - p.x * s, y: (r.t + r.b) / 2 - p.y * s });
  }
  const picture = n => { const i = new Image(); i.alt = ''; i.decoding = 'async'; i.src = `assets/pics/${n}.png`; return i; };

  function rows(places, pic) {
    const ul = el('ul');
    for (const p of places) {
      const li = el('li'), b = el('button');
      b.type = 'button';
      b.append(p.kind === 'move' ? picture(window.KhfiMove.face(p)) : shot(p) ? small(p) : pic ? picture(pic) : icon(p.kind));
      const t = el('span'), sub = p.kind === 'move' ? p.note : [now.town ? '' : p.town && T(p.town), T(p.kind === 'stay' ? p.type[0].toUpperCase() + p.type.slice(1) : p.activity || '')].filter(Boolean).join('. ');
      t.append(el('b', '', p.name), el('small', '', sub));
      b.append(t);
      b.addEventListener('click', () => { if (p.kind === 'move') return stop(p); if (!fits(p)) filter(null); show(p); });
      li.append(b);
      ul.append(li);
    }
    return ul;
  }
  function list(group) {
    const text = el('div', 'text');
    const title = T(group[0].kind === 'stay' ? '{n} hotels here' : group[0].kind === 'move' ? '{n} stops here' : '{n} things to do here', { n: group.length });
    text.append(el('h3', '', title), rows(group));
    lift(title, [text], null);
  }
  // Everything of one kind in this city, below the map: its picture, then the choices.
  function choices(k) {
    const [name, pic] = CHOICES[k], found = now.places.filter(fits).sort((a, b) => !!shot(b) - !!shot(a) || !!b.top - !!a.top || !!b.tel - !!a.tel), text = el('div', 'text'), head = el('div', 'chosen'), words = el('div');
    words.append(el('h3', '', name), el('p', '', T(found.length === 1 ? '1 choice in {place}' : '{n} choices in {place}', { n: found.length, place: $('#city-name').textContent })));
    head.append(picture(pic), words);
    text.append(head, rows(found.slice(0, 60), pic));
    if (found.length > 60) text.append(el('small', '', T('The first {n} are listed here. All of them are on the map.', { n: 60 })));
    lift(T(name), [text], null);
    fly(fit(found, room(), now.closest * .3));
  }
  // All the choices as big pictures.
  function catalogue() {
    now.rest?.();
    const grid = el('div', 'pics'), P = window.KhfiPlan;
    for (const b of kinds.children) if (b.dataset.kind !== 'menu' && b.dataset.kind !== 'all') {
      const k = b.dataset.kind, c = P.button('', 'pic-choice', () => { if (k === 'move') return window.KhfiMove.menu(); P.shut(); choose(k); });
      c.dataset.pick = k;
      c.append(picture(CHOICES[k][1]), el('b', '', CHOICES[k][0]));
      if (b.count) c.append(el('small', '', String(b.count)));
      grid.append(c);
    }
    P.sheet(kinds.firstChild, 'What do you want to do?');
    P.page('What do you want to do?', null, el('p', '', $('#city-name').textContent), grid, P.button('Show everything on the map', 'line', () => { P.shut(); filter(null); }));
  }
  function choose(k) {
    filter(k);
    const b = kinds.querySelector(`[data-kind=${k || 'all'}]`);
    b?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
    if (k && k !== 'best') choices(k);
  }
  function shut() {
    if (window.KhfiPlan?.shut()) return true;
    if (seeking()) { seek(false); return true; }
    if (!now?.asked) return false;
    const p = now.open, far = now.roads;
    now.open = null; now.asked = false; now.roads = null;
    city.classList.remove('reading');
    card.inert = true;
    p?.button?.classList.remove('sel');
    look(now.view, true);
    const ranks = far ? some().filter(fits) : [];
    if (ranks.length) fly(fit(ranks, room(), now.closest * .3)); // from the long road back to the ranks
    if (p?.on && p.button) p.button.focus({ preventScroll: true, focusVisible: false });
    return true;
  }

  function filter(k, way = null) {
    now.rest?.();
    now.only = k; now.way = way;
    for (const b of kinds.children) b.setAttribute('aria-pressed', b.dataset.kind === (k || 'all'));
    if (now.asked) shut();
    if (k === 'best') return fly(now.home);
    strip();
    const found = k ? some().filter(fits) : [];
    fly(found.length ? fit(found, room(), now.closest * .3) : k === 'move' ? now.home : fit(now.corners, room()));
  }

  /* ---------- Drag, pinch, wheel ---------- */
  const fingers = new Map();
  let grip = null, dragged = false;
  const hold = () => {
    const f = [...fingers.values()], x = f.reduce((t, p) => t + p[0], 0) / f.length, y = f.reduce((t, p) => t + p[1], 0) / f.length;
    grip = f.length ? { x, y, gap: f.length > 1 ? Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]) : 0, view: { ...now.view } } : null;
  };
  const zoom = (k, x, y, v = now.view) => {
    const s = Math.min(Math.max(v.s * k, now.least), now.closest), q = s / v.s;
    return { s, x: x - (x - v.x) * q, y: y - (y - v.y) * q };
  };
  ground.parentNode.addEventListener('pointerdown', e => {
    if (!now || !e.target.closest('#ground, #pins') || e.button) return;
    cancelAnimationFrame(flight);
    if (!fingers.size) dragged = false;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    hold();
  });
  addEventListener('pointermove', e => {
    if (!now || !fingers.has(e.pointerId)) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    const before = grip, f = [...fingers.values()], x = f.reduce((t, p) => t + p[0], 0) / f.length, y = f.reduce((t, p) => t + p[1], 0) / f.length;
    if (!dragged && f.length < 2 && Math.hypot(x - before.x, y - before.y) < 6) return;
    dragged = true;
    const k = before.gap ? Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]) / before.gap : 1, v = zoom(k, before.x, before.y, before.view);
    look({ s: v.s, x: v.x + x - before.x, y: v.y + y - before.y });
  });
  for (const type of ['pointerup', 'pointercancel']) addEventListener(type, e => { if (fingers.delete(e.pointerId) && now) hold(); });
  city.addEventListener('click', e => { if (dragged) { dragged = false; if (e.target.closest('#ground, #pins')) { e.stopPropagation(); e.preventDefault(); } } }, true);
  ground.addEventListener('click', () => now?.asked && shut());
  ground.addEventListener('dblclick', e => now && fly(zoom(2.2, e.clientX, e.clientY)));
  city.addEventListener('wheel', e => {
    if (!now || e.target.closest('#card, #tools, #search, #plan')) return;
    e.preventDefault();
    cancelAnimationFrame(flight);
    look(zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0022)), e.clientX, e.clientY));
  }, { passive: false });
  city.addEventListener('keydown', e => {
    if (!now || e.target.closest('#card, #search, #plan')) return;
    const W = city.clientWidth, H = city.clientHeight, v = now.view, step = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key];
    if (e.key === '+' || e.key === '=') fly(zoom(1.7, W / 2, H / 2));
    else if (e.key === '-') fly(zoom(1 / 1.7, W / 2, H / 2));
    else if (step) { e.preventDefault(); look({ s: v.s, x: v.x + step[0], y: v.y + step[1] }); }
  });

  /* ---------- Open, close ---------- */
  function layout() {
    if (!now || !city.clientWidth) return;
    sizes.clear();
    const was = now.open;
    now.open = null;
    city.classList.toggle('near', now.only !== 'best');
    const r = room();
    now.top = r.t; now.low = r.b;
    // Close enough to tell neighbours apart: 1.5 pixels per metre.
    now.closest = 1500 * 110.8 / now.m.ky;
    const m = now.m, whole = [{ x: m.w * .03, y: m.h * .02 }, { x: m.w * .97, y: m.h * .98 }], home = fit(whole, r), start = now.town ? fit(now.corners = now.places.filter(p => p.best), r, 55 * 110.8 / m.ky) : home;
    if (!now.town) now.corners = whole;
    now.least = home.s * .85;
    now.home = clamp(start);
    now.open = was;
    look(now.home, true);
    if (was) { const q = room(), s = now.view.s; look({ s, x: (q.l + q.r) / 2 - was.x * s, y: (q.t + q.b) / 2 - was.y * s }, true); }
  }

  const shot = p => p.photo || p.more;
  // A small copy of a place's photo; the big one if there is no copy yet, and its mark if there is neither.
  function small(p) {
    const i = new Image();
    i.alt = ''; i.loading = 'lazy'; i.decoding = 'async';
    if (!p.photo) { // only photos kept at Wikimedia Commons
      i.referrerPolicy = 'no-referrer'; i.onerror = () => i.replaceWith(icon(p.kind)); i.src = address(p.more[0][0], 330);
      return i;
    }
    i.onerror = () => { i.onerror = () => i.replaceWith(icon(p.kind)); i.src = `assets/places/${p.photo}.jpg`; };
    i.src = `assets/small/${p.photo}.webp`;
    return i;
  }

  // town: one city of the region, or nothing for all of it.
  function open(id, deep, town = null) {
    const m = window.KHFI_STREETS[id], d = window.KHFI_PLACES[id];
    city.style.setProperty('--deep', deep);
    const place = window.KHFI_CITIES[id].find(c => c.town === town);
    $('#city-name').textContent = T(place ? place.name : d.name);
    $('#city-hint').textContent = place ? T(d.name) : KNOWN[id].split(', ').map(s => T(s)).join(window.KhfiLang.comma);
    fingers.clear();
    now = { id, m, deep, town: place ? town : null, city: place, scope: place ? 'city' : 'region', centres: d.towns, shown: [], updated: d.updated, only: 'best', open: null, asked: false, drawn: null };
    now.places = [...d.places.filter(p => !window.KhfiPeople.gone(id, p)), ...window.KhfiPeople.places(id), ...(window.KHFI_HOTELS?.[id] || []).map(h => ({ ...h, kind: 'stay' }))].map(p => ({ ...p, x: (p.at[0] - m.x0) * m.kx, y: (m.y1 - p.at[1]) * m.ky }));
    now.moves = [...(window.KHFI_TRANSPORT?.[id] || []).map(([way, name, x, y, note]) => ({ way, name, at: [x, y], note })), ...window.KhfiPeople.rides(id)].map(p => ({ ...p, kind: 'move', x: (p.at[0] - m.x0) * m.kx, y: (m.y1 - p.at[1]) * m.ky }));
    now.places.sort((a, b) => !!b.top - !!a.top);
    // The fifteen to start with: the best known with a photo, and a few hidden gems.
    if (now.town) for (const p of [...now.places, ...now.moves]) p.inn = window.KhfiCityOf(id, p) === town;
    const inside = now.places.filter(p => !now.town || p.inn);
    const top = inside.filter(p => p.top && !p.warn).sort((a, b) => !!shot(b) - !!shot(a)), gems = top.filter(p => p.kind === 'gem');
    const best = [...top.filter(p => p.kind !== 'gem').slice(0, 15 - Math.min(5, gems.length)), ...gems].slice(0, 15);
    if (now.town && best.length < 8) best.push(...inside.filter(p => p.kind !== 'stay' && !p.warn && !best.includes(p)).sort((a, b) => !!shot(b) - !!shot(a)).slice(0, 8 - best.length)); // a small town shows what it has
    if (!best.length) best.push(...inside.filter(p => p.kind !== 'stay')); // even a place with a warning is better than an empty town
    for (const p of best) p.best = true;
    now.towns = window.KHFI_TOWNS.map(([a, b, c, e], n) => ({ n, x: (a - m.x0) * m.kx, y: (m.y1 - e) * m.ky, w: (c - a) * m.kx, h: (e - b) * m.ky, map: window.KHFI_STREETS[n] })).filter(t => t.x < m.w && t.x + t.w > 0 && t.y < m.h && t.y + t.h > 0);
    for (const t of now.towns) if (t.map) t.k = m.ky / t.map.ky;
    pins.replaceChildren();
    window.KhfiMe.strip(id, best, now.town);
    const me = now, tiles = keys => keys.flatMap(k => {
      const n = k === 'menu' || k === 'move' ? 1 : inside.filter(p => k ? CHOICES[k][2](p) : p.kind !== 'stay').length;
      if (!n) return [];
      const b = el('button');
      b.type = 'button';
      b.dataset.kind = k || 'all';
      b.append(k && k !== 'menu' ? picture(CHOICES[k][1]) : icon(k ? 'menu' : 'star'), el('span', '', k === 'menu' ? 'Choose' : k ? CHOICES[k][0] : 'See all'));
      if (k !== 'menu' && k !== 'move') { b.count = n; b.append(el('b', '', String(n))); }
      if (k !== 'menu') b.setAttribute('aria-pressed', k === 'best');
      b.addEventListener('click', () => { if (k === 'menu') return catalogue(); if (k === 'move') return window.KhfiMove.start(b); choose(now.only === k ? 'best' : k); });
      return [b];
    });
    // Only what fits on the screen at once; the other choices come when the map has stopped moving.
    const all = ['menu', 'best', 'move', 'gem', ...Object.keys(CHOICES).filter(k => !['best', 'move', 'gem', 'stay'].includes(k)), 'stay', null];
    now.rest = () => { me.rest = null; if (now === me) kinds.append(...tiles(all.slice(5))); };
    kinds.replaceChildren(...tiles(all.slice(0, 5)));
    setTimeout(() => me.rest?.(), 750);
    kinds.scrollLeft = 0;
    city.classList.remove('reading');
    card.inert = true;
    layout();
    city.inert = false;
    document.body.classList.add('away');
    city.classList.add('arriving'); // the stars pop in once, not again each time the map moves
    clearTimeout(arrival);
    arrival = setTimeout(() => city.classList.remove('arriving'), 1500);
  }

  function close() {
    window.KhfiPlan?.shut();
    if (seeking()) seek(false);
    document.body.classList.remove('away');
    city.classList.remove('reading');
    city.inert = true;
    clearTimeout(redraw);
    cancelAnimationFrame(flight);
    now = null;
  }

  // Go straight to one place, for the search.
  function reveal(name, at) {
    const p = now && [...now.places, ...now.moves].find(q => q.name === name && q.at[0] === at[0] && q.at[1] === at[1]);
    if (!p) return;
    if (now.town && !p.inn) { open(now.id, now.deep); return reveal(name, at); } // outside this city: show the whole region
    if (p.kind === 'move') { filter('move', p.way); return stop(p); }
    if (!fits(p)) filter(p.kind === 'stay' ? 'stay' : null);
    show(p, 45 * 110.8 / now.m.ky); // 45 pixels per km: the town and what is around it
  }

  // One line, chosen in the list of places.
  function follow(p, line) {
    if (!now || p.region !== now.id) return;
    const q = now.moves.find(q => q.name === p.name && q.at[0] === p.at[0] && q.at[1] === p.at[1]);
    if (now.town && !q.inn) { open(now.id, now.deep); return follow(p, line); }
    filter('move', p.way === 'rank' ? 'grand' : p.way);
    stop(q, line);
  }

  /* ---------- Search ---------- */
  const search = $('#search'), ask = $('#ask'), found = $('#found');
  const IDEAS = ['A quiet beach to swim', 'Hidden waterfalls', 'Fun for kids', 'Buy a carpet', 'Hiking in the mountains', 'Romantic sunset'];
  let typing = 0;
  // Search first where the visitor is looking: the city, its region, or all of Morocco.
  const scopes = $('#scopes');
  function scoping() {
    const all = [now.city && ['city', T(now.city.name)], ['region', T(window.KHFI_PLACES[now.id].name)], ['all', T('All of Morocco')]].filter(Boolean);
    scopes.replaceChildren(...all.map(([k, name]) => {
      const b = el('button'); b.type = 'button'; b.textContent = name; b.dataset.scope = k;
      b.setAttribute('aria-pressed', k === now.scope);
      b.addEventListener('click', () => { now.scope = k; scoping(); answer(); });
      return b;
    }));
    ask.placeholder = T('Search in {place}', { place: all.find(([k]) => k === now.scope)[1] });
  }
  const within = scope => scope === 'all' ? null : ({ p, region }) => region === now.id && (scope === 'region' || window.KhfiCityOf(region, p) === now.town);
  const seeking = () => city.classList.contains('seeking');
  function seek(on) {
    if (on === seeking()) return;
    if (on && now.asked) shut(); // first, or it would close the search instead
    city.classList.toggle('seeking', on);
    search.inert = !on;
    for (const e of [pins, $('#tools'), $('#back'), $('#find')]) e.inert = on;
    if (on) { now.scope = now.town ? 'city' : 'region'; scoping(); ask.focus(); answer(); window.KhfiSearch.load(script).then(answer, answer); }
    else { ask.blur(); if (now) $('#find').focus({ preventScroll: true, focusVisible: false }); }
  }
  async function answer() {
    const text = ask.value.trim();
    if (!text) {
      const ideas = el('div', 'ideas');
      for (const t of IDEAS) { const b = el('button', '', t); b.type = 'button'; b.addEventListener('click', () => { ask.value = T(t); answer(); }); ideas.append(b); }
      return found.replaceChildren(ideas);
    }
    try { await window.KhfiSearch.load(script); } catch { return found.replaceChildren(el('p', '', 'The search could not load. Check your connection and try again.')); }
    if (ask.value.trim() !== text) return;
    if (!now) return;
    const words = IDEAS.find(i => T(i) === text) || text; // the ideas are searched in the language of the lists
    let hits = window.KhfiSearch.find(words, 40, within(now.scope)), say = hits.where ? T('Around {place}', { place: T(hits.where) }) : '';
    // Nothing here: look a little further, and say so.
    if (!hits.length && now.scope !== 'all') {
      const wide = now.scope === 'city' ? ['region', 'all'] : ['all'], chip = scopes.querySelector('[aria-pressed=true]').textContent;
      for (const s of wide) if (!hits.length) hits = window.KhfiSearch.find(words, 40, within(s));
      if (hits.length) say = T('Nothing found in {place}. Here is the nearest we know.', { place: chip });
      if (hits.length) { const c = now.city?.at || now.places[0].at; hits.sort((a, b) => km(a.p.at, c) - km(b.p.at, c)); hits.length = Math.min(hits.length, 12); }
    }
    // Asked for a taxi or a bus: the guide to getting around comes first.
    const going = /\b(taxi|bus|autobus|coach|train|tren|tram|tramway|transport|indrive|uber|careem|ferry|airport|a[ée]roport|aeropuerto|gare|station)|طاكسي|تاكسي|حافل|قطار|ترام|مطار|محط|أجرة|سفين|نقل/i.test(text) ? el('button', 'getting-around') : null;
    if (going) { going.type = 'button'; going.append(picture('grand-white'), el('b', '', 'Getting around: taxis, buses and trains')); going.addEventListener('click', () => { seek(false); window.KhfiMove.start($('#find')); }); }
    if (!hits.length) return found.replaceChildren(...(going ? [going] : []), el('p', '', 'Nothing found. Try other words, such as "beach", "museum" or a town.'));
    const ul = el('ul');
    for (const { p, region } of hits) {
      const li = el('li'), b = el('button', p.kind === 'gem' ? 'gem' : ''), t = el('span');
      b.type = 'button';
      t.append(el('b', '', p.name), el('small', '', [p.town && T(p.town), T(p.activity)].filter(Boolean).join('. ')));
      if (shot(p)) { b.append(small(p)); }
      else b.append(icon(p.kind));
      b.append(t);
      b.addEventListener('click', () => { seek(false); window.KhfiCity.go(region, p.name, p.at); });
      li.append(b);
      ul.append(li);
    }
    found.replaceChildren(...(going ? [going] : []), ...(say ? [el('p', 'where', say)] : []), ul);
    found.scrollTop = 0;
  }
  $('#find').addEventListener('click', () => seek(true));
  search.querySelector('.shut').addEventListener('click', () => seek(false));
  search.querySelector('form').addEventListener('submit', e => { e.preventDefault(); ask.blur(); answer(); });
  ask.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(answer, 160); });

  new ResizeObserver(layout).observe(city);
  document.fonts?.ready.then(layout);
  // Shows the visitor's own place on the map.
  function stand(at) {
    here?.dot.remove();
    const dot = el('div', 'here');
    dot.setAttribute('role', 'img');
    dot.setAttribute('aria-label', T('You are here'));
    here = { at, dot };
    if (now) arrange();
  }
  const middle = () => { const c = now.city?.at || [now.m.x0 + now.m.w / 2 / now.m.kx, now.m.y1 - now.m.h / 2 / now.m.ky]; return c; };
  return { place: () => ({ id: now.id, town: now.city?.name || null, at: middle() }), only: filter, region: () => now?.id, KNOWN, long, walk, stand, load, script, el, icon, small, km, position, prices, credit, open, again: () => now && open(now.id, now.deep, now.town), close, shut, reveal, follow, isOpen: () => !!now };
})();
