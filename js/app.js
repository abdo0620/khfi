{
  // at: label position [longitude, latitude]. sea: label sits on the water beside a small region.
  // things: transparent PNGs from assets/things/ and where each stands in the scene, see Cutouts below.
  const REGIONS = [
    { id: 'tangier',     name: 'North',     color: '#007A94', deep: '#004B60', glow: '#0E9DB6', at: [-6.35, 35.65], sea: 'end',   things: 'stork-fly .17 sky 125|gull-fly .12 air 78|lighthouse .85 back 250|olive .55 back 165|palm .13 back 165|fig-djellaba .66 mid 185|amphora .93 mid 120|fig-tea .20 mid 125|darbuka .42 mid 105|teapot .52 front 82|mint-tea .82 front 112' },
    { id: 'chefchaouen', name: 'Rif', color: '#3568B0', deep: '#1B3A80', glow: '#4C86DA', at: [-4.65, 34.8],               things: 'stork-fly .17 sky 125|cedar .12 back 170|olive .58 back 165|blue-door .87 back 205|arch-door .69 back 170|macaque .17 mid 140|cat .42 mid 115|jebala-hat .30 front 66|fig-jebala .61 mid 190|goat .87 edge 140' },
    { id: 'fes',         name: 'Saiss',         color: '#2F7559', deep: '#124733', glow: '#38946E', at: [-4.0, 33.6],                 things: 'stork-fly .17 sky 125|cedar .12 back 170|olive .60 back 170|fes-jar .88 back 165|stork .44 mid 150|macaque .70 mid 140|slippers .47 front 50|fig-shepherd .19 mid 190|star-plate .60 front 84|fes-plate .80 front 118' },
    { id: 'marrakech',   name: 'Atlas',   color: '#A83728', deep: '#6E1C13', glow: '#CB4F38', at: [-7.4, 31.75],               things: 'lantern .14 sky 165|stork-fly .13 air 80|palm .11 back 170|palms .86 back 225|fig-kaftan .57 mid 195|iron-lantern .40 mid 125|clay-tagine .87 mid 135|drums .43 front 82|oranges .62 front 54|fig-amazigh .17 mid 190|tagine .84 front 118' },
    { id: 'essaouira',   name: 'Coast',   color: '#24507A', deep: '#10284A', glow: '#2F77AE', at: [-10.05, 31.9], sea: 'end',   things: 'gull-fly .17 sky 125|stork-fly .12 air 78|argan2 .16 back 135|goat-tree .56 back 135|red-boat .85 back 215|horseman .55 mid 185|juice .20 mid 140|gull .42 front 82|oranges .19 front 52|blue-boat .78 front 118' },
    { id: 'merzouga',    name: 'Tafilalt',    color: '#E07A22', deep: '#8A3509', glow: '#EA8A2C', at: [-4.85, 31.3], dark: true,   things: 'stork-fly .17 sky 120|palm .12 back 160|palms .85 back 245|fig-drummer .43 mid 180|camel .74 mid 175|iron-lantern .93 front 96|fig-gnawa .15 mid 185|ammonite .37 front 64|dates .50 front 40|trilobite .60 front 74|fig-desert .78 front 108' },
    { id: 'agadir',      name: 'Souss',      color: '#D9A441', deep: '#74490A', glow: '#DBA035', at: [-8.8, 29.75],  dark: true,   things: 'gull-fly .17 sky 125|stork-fly .12 air 78|argan .15 back 145|palm .89 back 235|goat-tree .60 back 140|camel-rider .60 mid 185|surfboard .80 mid 165|white-surfboard .93 mid 175|fig-argan .14 front 135|tagine .32 front 86|oranges .56 front 58|goat .85 edge 145' },
    { id: 'dakhla',      name: 'Sahara',      color: '#B8604A', deep: '#612420', glow: '#CF6E4E', at: [-13.4, 24.8],                things: 'kite .16 sky 135|stork-fly .12 air 78|palm .12 back 145|palms .87 back 215|flamingo .52 back 135|camel .72 mid 170|fig-sahrawi .21 mid 190|oysters .48 front 58|teapot .24 front 74|blue-boat .80 front 108' },
  ];
  window.KHFI_REGIONS = REGIONS;
  const T = window.KhfiLang.t;
  for (const r of REGIONS) { r.en = r.name; r.name = T(r.en); }
  const PHOTO = id => `assets/images/${id}.jpg`;

  const $ = s => document.querySelector(s);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent?.append(n);
    return n;
  };
  const root = document.documentElement, screen = $('#map-screen'), stage = $('#stage');
  const map = $('#map'), M = window.KHFI_MAP;

  /* ---------- Map ---------- */
  const px = ([lon, lat]) => [(lon - M.x0) * M.k, (M.y0 - lat) * M.ky];

  const labels = [];
  for (const r of REGIONS) {
    const g = el('g', {
      class: `region${r.dark ? ' dark' : ''}${r.sea ? ' sea' : ''}`,
      tabindex: 0, role: 'button', 'aria-pressed': 'false', 'aria-label': r.name,
    }, map);
    g.style.setProperty('--c', r.color);
    for (const c of ['hit', 'base', 'own', 'tint', 'tiles', 'edge']) el('path', { d: M.regions[r.id], class: c }, g);
    const [tx, ty] = px(r.at);
    const t = el('text', { x: tx, y: ty, class: `label${r.dark ? ' dark' : ''}${r.sea ? ' sea' : ''}`, 'aria-hidden': 'true' });
    labels.push(t);
    if (r.sea) t.style.textAnchor = r.sea;
    t.textContent = r.name;
    r.el = g;
    r.label = t;

    for (const n of [g, t]) {
      n.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovered = r; show(); } });
      n.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hovered = null; show(); } });
      n.addEventListener('click', () => select(r));
    }
    g.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(r); }
    });
  }

  map.append(...labels); // above every region, so no name is covered by a neighbour

  /* ---------- Photos: clipped to the region, faded in once loaded. If one fails, the region keeps its colour and zellige. ---------- */
  const defs = el('defs', {}, map);
  function photo(r) {
    if (r.loaded) return;
    const img = new Image();
    img.src = PHOTO(r.id);
    r.loaded = img.decode().then(() => {
      const box = r.el.querySelector('.base').getBBox();
      el('path', { d: M.regions[r.id] }, el('clipPath', { id: `clip-${r.id}` }, defs));
      r.photo = el('g', { class: 'photo', 'clip-path': `url(#clip-${r.id})` });
      el('image', { href: img.src, x: box.x, y: box.y, width: box.width, height: box.height, preserveAspectRatio: 'xMidYMid slice' }, r.photo);
      r.el.querySelector('.edge').before(r.photo);
      return true;
    }, () => { r.loaded = null; return false; });
  }

  /* ---------- Cutouts ----------
     things: name, where it stands from left (0) to right (1), its row, its height on a phone. Rows from far to near:
     sky and air fly, back (trees and buildings), mid (people), front (small things), edge (busts cut off by the screen's edge). */
  for (const r of REGIONS) r.things = r.things.split('|').map(t => { const [name, at, row, tall] = t.split(' '); return { name, at: +at, row, tall: +tall }; });
  const DEPTH = { sky: 0, air: 0, back: 1, mid: 2, front: 4, edge: 3 };
  function cutouts(r) {
    r.pngs ??= r.things.map((t, spot) => {
      const img = new Image();
      img.className = 'thing ' + t.row;
      img.alt = '';
      img.decoding = 'sync'; // painted together with its movement, never a moment later
      img.side = t.at < .5 ? -1 : 1;
      img.spot = spot; img.row = t.row;
      img.style.zIndex = DEPTH[t.row];
      if (t.row !== 'sky' && t.row !== 'air' && t.row !== 'edge') { // a shadow where it touches the ground
        img.shade = Object.assign(document.createElement('i'), { className: 'shade' });
        img.shade.style.zIndex = DEPTH[t.row];
        $('#things').append(img.shade);
      }
      img.onerror = () => { img.shade?.remove(); img.remove(); r.pngs = r.pngs.filter(x => x !== img); };
      img.src = `assets/things/${t.name}.${t.name.startsWith('fig-') ? 'svg' : 'png'}`;
      $('#things').append(img);
      return img;
    });
    if (floor && !r.boxes) size(r);
    return r.pngs;
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let names = []; // where the region names are, in stage pixels
  let floor = null; // set by layout(): where each row stands and how the width is shared, in stage pixels
  // Width / height of every PNG, so a region can be arranged before its pictures arrive.
  const ASPECT = { 'fig-argan': 0.4, 'fig-djellaba': 0.461, 'fig-shepherd': 0.493, 'fig-kaftan': 0.461, 'fig-amazigh': 0.461, 'fig-jebala': 0.461, 'fig-gnawa': 0.493, 'fig-drummer': 0.493, 'fig-sahrawi': 0.559, 'fig-tea': 0.98, 'fig-desert': 0.98, 'amazigh': 0.729, 'ammonite': 1.259, 'amphora': 0.462, 'arch-door': 0.383, 'argan-oil': 0.302, 'argan': 1.237, 'argan2': 1.375, 'blue-boat': 1.538, 'blue-door': 0.671, 'camel-rider': 0.835, 'camel': 1.156, 'cat': 0.581, 'cedar': 0.654, 'clay-tagine': 0.85, 'darbuka': 0.475, 'dates': 1.281, 'desert-drummer': 1.326, 'drummer': 0.471, 'drums': 1.114, 'fes-jar': 0.671, 'fes-plate': 0.996, 'flamingo': 0.781, 'gnawa': 0.752, 'goat-tree': 1.727, 'goat': 1.028, 'guembri': 3.429, 'gull-fly': 0.577, 'gull': 1.209, 'horseman': 0.81, 'iron-lantern': 0.504, 'jebala-hat': 1.705, 'jebala-woman': 0.758, 'juice': 1.154, 'kaftan': 0.356, 'kite': 0.653, 'kitesurfer': 1.433, 'lantern': 0.463, 'lighthouse': 0.723, 'macaque': 0.658, 'mint-tea': 1.044, 'olive': 0.74, 'oranges': 1.503, 'oysters': 1.365, 'palm': 0.69, 'palms': 0.902, 'reader': 0.733, 'red-boat': 0.785, 'robe': 0.344, 'sahrawi': 0.567, 'shepherd': 0.715, 'slippers': 1.871, 'star-plate': 1.004, 'stork-fly': 0.875, 'stork': 0.652, 'surfboard': 0.306, 'tagine': 1.059, 'teapot': 1.413, 'trilobite': 0.606, 'tuareg': 1.429, 'white-surfboard': 0.233 };

  // Stands every object on its row. One that would reach a region's name gets smaller, from its feet up.
  function arrange(r) {
    const { W, H, u, rows, x: across, sky } = floor;
    r.boxes = r.things.map(t => {
      const fly = t.row === 'sky' || t.row === 'air', ratio = ASPECT[t.name];
      let b;
      for (let k = 1; k > .3; k -= .04) {
        const h = t.tall * u * k, w = h * ratio, m = 6 + h * .035, lift = fly ? 12 : 9;
        const spot = fly ? sky[t.row] : { x: across(t.at), y: rows[t.row] };
        const x = Math.max(m, Math.min(W - m - w, spot.x - w / 2)), y = fly ? Math.max(12, spot.y - h / 2) : spot.y - h;
        b = { x, y, w, h };
        if (names.every(n => x + w + m < n.x || x - m > n.x + n.w || y + h + (fly ? 12 : 3) < n.y || y - lift > n.y + n.h)) break;
      }
      return b;
    });
  }
  function size(r) {
    if (!r.pngs) return;
    arrange(r);
    for (const img of r.pngs) {
      const b = r.boxes[img.spot];
      Object.assign(img.style, { width: b.w + 'px', height: b.h + 'px', left: b.x + 'px', top: b.y + 'px' });
      if (img.shade) Object.assign(img.shade.style, { width: b.w * 1.06 + 'px', height: Math.max(8, b.w * .13) + 'px', left: b.x - b.w * .03 + 'px', top: b.y + b.h - Math.max(8, b.w * .13) * .6 + 'px' });
    }
  }
  // Every movement below is one the phone's graphics chip can do alone (transform, translate, rotate), on curves without a
  // stop in between, so it stays smooth while the page itself is busy.
  const away = d => `translateX(${d * stage.clientWidth * .8}px) rotate(${d * 22}deg) scale(.85)`;
  const SINE = 'cubic-bezier(.37,0,.63,1)'; // back and forth like a pendulum
  let paraded = 0;

  function flyIn(img, order) {
    if (img.classList.contains('on')) return;
    const d = img.side, n = img.spot, e = n % 2 ? -1 : 1, flies = img.row === 'sky' || img.row === 'air';
    img.classList.remove('going');
    img.classList.add('on');
    img.shade?.classList.add('on');
    img.moves?.forEach(a => a.cancel());
    img.moves = [];
    if (calm.matches) return;
    // One swing in, a little too far and back.
    img.moves.push(img.animate([{ transform: away(d) }, { transform: 'none' }], { duration: 900, delay: order * 45, fill: 'backwards', easing: 'cubic-bezier(.2,1.14,.36,1)' }));
    // And two slow swings that never stop. Their lengths differ, so no two objects move alike.
    const swing = (from, to, duration) => img.moves.push(img.animate([from, to], { duration, iterations: Infinity, direction: 'alternate', easing: SINE }));
    const long = 1900 + (n * 7 % 11) * 130, turn = flies ? 3.5 : 1.7;
    swing({ rotate: `${-e * turn}deg` }, { rotate: `${e * turn}deg` }, long);
    if (flies) swing({ translate: `${e * 6}px 7px` }, { translate: `${-e * 6}px -8px` }, long * 1.27);
    else swing({ translate: '0 0' }, { translate: '0 -5px' }, long * .73);
  }

  function flyOut(img) {
    if (!img.classList.contains('on')) return;
    img.classList.remove('on');
    img.shade?.classList.remove('on');
    const all = img.moves || [];
    if (calm.matches || !all.length) return;
    const from = getComputedStyle(img).transform;
    img.classList.add('going'); // the slow swings go on, so nothing jumps
    const out = img.animate([{ transform: from }, { transform: away(img.side) }], { duration: 380, fill: 'forwards', easing: 'cubic-bezier(.5,0,.85,.6)' });
    img.moves = [...all, out];
    out.finished.then(() => { img.classList.remove('going'); img.moves.forEach(a => a.cancel()); img.moves = []; }, () => {});
  }

  // All of a region's objects pop in together and stay until another region is chosen.
  async function parade(r) {
    const turn = ++paraded;
    for (const x of REGIONS) if (x !== r) x.pngs?.forEach(flyOut);
    if (!r) return;
    const pngs = cutouts(r);
    // Unpack the pictures before they move, not while they do. A slow phone waits a quarter of a second at most.
    await Promise.race([Promise.allSettled(pngs.map(i => i.decode())), new Promise(ok => setTimeout(ok, 250))]);
    if (turn === paraded) requestAnimationFrame(() => { if (turn === paraded) pngs.forEach(flyIn); });
  }

  /* ---------- Rosette: a 16-fold zellige star drawn from rings of star polygons ---------- */
  {
    const N = 16, p = (r, i, o = 0) => { const a = (i + o) / N * 2 * Math.PI; return `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`; };
    const star = (r, k, o = 0) => Array.from({ length: N }, (_, i) => `M${p(r, i, o)}L${p(r, i + k, o)}`).join('');
    const petals = (a, b, c, o = 0) => Array.from({ length: N }, (_, i) => `M${p(a, i, o)}L${p(b, i, o - .42)}L${p(c, i, o)}L${p(b, i, o + .42)}Z`).join('');
    const ring = r => `M0 ${-r}A${r} ${r} 0 1 1 0 ${r}A${r} ${r} 0 1 1 0 ${-r}`;
    const core = star(150, 6) + petals(150, 205, 300) + petals(205, 300, 385, .5) + petals(300, 385, 470) + ring(485) + ring(497);
    const rim = petals(200, 270, 370) + petals(270, 370, 480, .5) + ring(488);
    const [front, back] = document.querySelectorAll('.rosette');
    front.innerHTML = `<svg viewBox="-500 -500 1000 1000"><path d="${core}" stroke-width="2.4"/></svg>`;
    back.innerHTML = `<svg viewBox="-500 -500 1000 1000"><path d="${rim}" stroke-width="1.2"/></svg>`;
  }

  /* ---------- State ---------- */
  let hovered = null, selected = null, current = null;
  const ambient = $('.ambient'), themeColor = $('meta[name=theme-color]');

  function select(r) {
    const seen = current === r && performance.now() - since > LAND;
    selected = r;
    for (const x of REGIONS) x.el.setAttribute('aria-pressed', x === r);
    show();
    setTimeout(() => { if (selected === r) KhfiCity.load(r.id).then(() => KhfiCity.hills(r.id)).catch(() => {}); }, 1100); // after the objects have landed
    // Let the objects land first; if they already have, go straight in.
    clearTimeout(going);
    going = setTimeout(visit, seen ? 0 : Math.max(0, LAND - (performance.now() - since)), r);
  }

  /* ---------- Into the city and back ---------- */
  const LAND = 1900; // how long a region's objects get before its city opens
  let since = 0, going = 0;
  async function visit(r) {
    try { await KhfiCity.load(r.id); } catch { return; } // no street map: stay here, still selected
    await Promise.race([KhfiCity.hills(r.id), new Promise(ok => setTimeout(ok, 500))]);
    if (selected !== r || KhfiCity.isOpen()) return;
    hovered = null;
    show();
    const spot = r.label.getBoundingClientRect(), o = screen.getBoundingClientRect();
    screen.style.transformOrigin = `${spot.x + spot.width / 2 - o.x}px ${spot.y + spot.height / 2 - o.y}px`;
    KhfiCity.open(r.id, r.deep);
    try { history.pushState({ city: r.id }, ''); } catch { /* sandboxed: the arrow still works */ }
    since = performance.now();
    setTimeout(() => { if (KhfiCity.isOpen()) parade(null); }, 420); // they fade out with the map, then rest
    screen.inert = true;
    $('#back').focus({ preventScroll: true, focusVisible: false });
  }
  function leave() {
    if (!KhfiCity.isOpen()) return;
    const r = selected;
    KhfiCity.close();
    screen.inert = false;
    since = performance.now();
    parade(r);
    r?.el.focus({ preventScroll: true, focusVisible: false });
  }
  // The search may lead to a place in another region.
  KhfiCity.go = async (id, name, at) => {
    const r = REGIONS.find(r => r.id === id);
    if (selected !== r) {
      try { await KhfiCity.load(id); } catch { return; }
      if (!KhfiCity.isOpen()) return;
      selected = r;
      show();
      parade(null);
      KhfiCity.open(r.id, r.deep);
      try { history.replaceState({ city: r.id }, ''); } catch { /* sandboxed */ }
    }
    KhfiCity.reveal(name, at);
  };
  // One step back in the browser's history at a time, so fast presses never leave the app.
  let stepping = 0;
  function stepBack() {
    if (stepping) return;
    stepping = setTimeout(() => { stepping = 0; }, 600);
    history.back();
  }
  const back = () => { if (history.state?.city) stepBack(); else leave(); };
  $('#back').addEventListener('click', e => { e.stopPropagation(); back(); });
  addEventListener('popstate', () => {
    const own = stepping;
    clearTimeout(stepping); stepping = 0;
    if (KhfiCity.isOpen()) leave();
    else if (own) { if (open && !history.state?.map) history.pushState({ map: true }, ''); } // Start was pressed again meanwhile
    else if (history.state?.map) enter();
    else home();
  });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!KhfiCity.isOpen()) { if (open) goHome(); } else if (!KhfiCity.shut()) back(); });

  function show() {
    const r = hovered || selected;
    if (r === current) return;
    current = r;
    since = performance.now();
    for (const x of REGIONS) for (const n of [x.el, x.label]) n.classList.toggle('active', x === r);
    parade(r);
    document.body.classList.toggle('lit', !!r);
    map.classList.toggle('lit', !!r);
    stage.classList.toggle('lit', !!r);
    // One landscape fades straight into the next: the old one stays whole underneath until the new one covers it, so nothing flashes.
    const olds = [...ambient.querySelectorAll('i')];
    if (!r) {
      for (const x of REGIONS) x.photo?.classList.remove('on');
      themeColor.content = '#F6E9DA';
      for (const o of olds) o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm.matches ? 0 : 350, fill: 'forwards' }).finished.then(() => o.remove(), () => {});
      return;
    }
    const now = document.createElement('i');
    now.style.background = r.deep;
    now.innerHTML = window.KhfiScene(r.id, innerWidth, innerHeight);
    ambient.append(now);
    themeColor.content = r.deep;
    now.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm.matches ? 0 : 450, easing: 'ease-in-out' }).finished.then(() => olds.forEach(o => o.remove()), () => {});
    stage.style.setProperty('--accent', r.color);

    photo(r);
    r.loaded.then(ok => {
      if (current !== r) return;
      for (const x of REGIONS) x.photo?.classList.toggle('on', ok && x === r);
    });
  }

  /* ---------- Layout ---------- */
  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const tall = h > w * 1.12;
    const s = Math.min((w - 24) / 1000, (h - 24) / M.height * (tall ? .62 : 1), 1);
    const mw = 1000 * s, mh = M.height * s, x = (w - mw) / 2, y = (h - mh) * (tall ? .22 : .5); // on a phone the map leaves room for the scene below
    map.setAttribute('viewBox', `0 0 1000 ${M.height}`);
    Object.assign(map.style, { left: x + 'px', top: y + 'px', width: mw + 'px', height: mh + 'px' });
    map.style.setProperty('--label', Math.max(13.5, Math.min(18, 26 * s)) / s + 'px');

    // Phone: the scene fills the width below the map. Wide screens: it stands to the left and right of the map.
    const u = tall ? Math.min(w / 390, h / 750) : Math.min(h / 560, w / 1000), low = x + mw * .06, high = x + mw * .56;
    floor = { W: w, H: h, u,
      rows: tall ? { back: h - 172 * u, mid: h - 78 * u, front: h - 14, edge: h + 8 } : { back: h - 128 * u, mid: h - 56 * u, front: h - 12, edge: h + 8 },
      x: f => tall ? f * w : f < .31 ? 14 + (f - .05) / .24 * (low - 60) : high + (f - .31) / .69 * (w - high),
      sky: tall ? { sky: { x: w * .2, y: y + .1 * mh }, air: { x: w * .13, y: y + .53 * mh } } : { sky: { x: x * .45, y: h * .2 }, air: { x: x + mw + (w - x - mw) * .5, y: h * .16 } } };
    const o = stage.getBoundingClientRect(), q = w / o.width; // q undoes the entrance zoom
    names = REGIONS.map(r => r.label.getBoundingClientRect()).map(n => ({ x: (n.x - o.x) * q, y: (n.y - o.y) * q, w: n.width * q, h: n.height * q }));
    for (const r of REGIONS) { r.boxes = null; size(r); }
    if (current) $('.ambient i:last-of-type').innerHTML = window.KhfiScene(current.id, innerWidth, innerHeight);
  }
  const resize = new ResizeObserver(layout);
  resize.observe(stage);
  document.fonts?.ready.then(layout); // the names change width once their font is in
  layout();

  /* ---------- Splash ---------- */
  const splash = $('#splash');
  let open = false, resting = 0;
  // The start page and the map are one tall picture: the map lies above the landscape, and the view travels between them.
  const MOVE = 1100;
  function travel(on) {
    open = on;
    since = performance.now();
    clearTimeout(resting);
    root.classList.add('moving');
    root.classList.remove('rest');
    root.classList.toggle('ready', on);
    screen.inert = !on;
    splash.inert = on;
    resting = setTimeout(() => { root.classList.remove('moving'); root.classList.toggle('rest', on); }, calm.matches ? 250 : MOVE + 60); // nothing hidden keeps moving
  }
  function enter() {
    if (open) return;
    travel(true);
    try { if (!history.state?.map) history.pushState({ map: true }, ''); } catch { /* sandboxed: the arrow still works */ }
  }
  function home() {
    if (!open || KhfiCity.isOpen()) return;
    clearTimeout(going);
    selected = hovered = null;
    for (const x of REGIONS) x.el.setAttribute('aria-pressed', false);
    show();
    screen.style.transformOrigin = '';
    travel(false);
    $('#start').classList.remove('early');
    $('#start').focus({ preventScroll: true, focusVisible: false });
  }
  function goHome() {
    home(); // at once: the browser's own step back only follows
    if (history.state?.map) stepBack();
  }
  $('#home').addEventListener('click', e => { e.stopPropagation(); goHome(); });
  // Fetch the regions' pictures one region at a time, in quiet moments, so nothing waits for them later and no movement stutters.
  const quiet = () => new Promise(ok => (window.requestIdleCallback || (f => setTimeout(f, 60)))(() => ok(), { timeout: 1500 }));
  setTimeout(async () => {
    for (const r of REGIONS) {
      while (performance.now() - since < 1600) await new Promise(ok => setTimeout(ok, 300)); // a region or a city is just opening
      await quiet(); cutouts(r);
      await quiet(); photo(r); await r.loaded;
    }
  }, 2600);
  const words = () => {
    for (const a of document.querySelectorAll('[data-law]')) a.hash = window.KhfiLang.lang;
    $('#when').textContent = T(new Date() < new Date(window.KHFI_CONTACT.final) ? 'This is an offline version. The final version comes next week.' : 'This is an offline version. The final version is coming soon.');
  };
  words();
  addEventListener('khfi-lang', () => {
    words();
    for (const r of REGIONS) { r.name = T(r.en); r.label.textContent = r.name; r.el.setAttribute('aria-label', r.name); }
    dispatchEvent(new Event('resize')); // the names have new widths
  });
  // The scene behind the start page, and people in it. Left to right: name, place in percent, height on a phone.
  const view = $('.view'), draw = () => { view.innerHTML = window.KhfiScene('marrakech', splash.clientWidth, splash.clientHeight); };
  draw();
  addEventListener('resize', draw);
  $('.folk').append(...[['palm', 7, 168], ['palms', 88, 176], ['fig-amazigh', 20, 132], ['fig-djellaba', 39, 138], ['fig-kaftan', 57, 134], ['camel', 81, 116]].map(([name, at, tall], n) => {
    const img = new Image();
    img.alt = ''; img.className = n < 2 ? 'tree' : '';
    img.onerror = () => img.remove();
    img.src = `assets/things/${name}.${name.startsWith('fig-') ? 'svg' : 'png'}`;
    Object.assign(img.style, { left: at + '%', height: `calc(${tall}*var(--u))`, animationDelay: `${.9 + n * .1}s,${-n * .7}s` });
    return img;
  }));
  // The message waits in one line above the arch. It opens, and closes, only when somebody asks.
  const hello = $('.hello'), news = $('#news');
  const read = on => {
    hello.classList.toggle('gone', !on);
    hello.classList.toggle('shut', !on);
    hello.classList.toggle('again', on);
    news.setAttribute('aria-expanded', on);
    (on ? $('#hush') : news).focus({ focusVisible: false });
  };
  news.addEventListener('click', () => read(true));
  $('#hush').addEventListener('click', () => read(false));
  $('#start').addEventListener('click', enter);
  if (window.khfiEarly) enter(); // pressed while the app was still loading
}
