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
      n.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !step) { hovered = r; show(); } });
      n.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !step) { hovered = null; show(); } });
      n.addEventListener('click', () => select(r));
    }
    g.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(r); }
    });
  }

  map.append(...labels); // above every region, so no name is covered by a neighbour

  /* ---------- Cities: each has its own colour, photo, landscape and objects, like a region ---------- */
  const turnHue = (hex, by) => { // the same colour a little further round the colour wheel
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), top = Math.max(r, g, b), d = top - Math.min(r, g, b), l = top - d / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    const h = (d ? top === r ? (g - b) / d + 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4 : 0) * 60 + by, a = s * Math.min(l, 1 - l);
    return '#' + [0, 8, 4].map(n => { const k = (n + (h + 360) / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
  };
  const TALL = {};
  for (const r of REGIONS) for (const t of r.things.split('|')) { const [name, , , tall] = t.split(' '); TALL[name] ??= tall; }
  const SPOTS = { sky: [.17, .12], back: [.13, .87, .55], mid: [.63, .19, .42, .86], front: [.32, .73, .52] };
  for (const r of REGIONS) r.cities = window.KHFI_CITIES[r.id].map((c, n) => {
    const like = REGIONS.find(x => x.id === (c.scene || r.id)), hue = [0, 16, -14, 26, -24, 8, -8][n], [fly, ...rows] = c.things.split('/').map(x => x.split(' '));
    const put = (names, row) => names.map((name, i) => `${name} ${(row !== 'front' && n % 2 ? 1 - SPOTS[row][i] : SPOTS[row][i]).toFixed(2)} ${row} ${TALL[name] || 110}`);
    return { id: `${r.id}-${n}`, en: c.name, name: T(c.name), town: c.town, at: c.at, region: r, seed: n, hue, scene: like.id, color: turnHue(like.color, hue), deep: turnHue(like.deep, hue),
      src: c.photo && `assets/places/${c.photo}.jpg`, things: [`${fly[0]} .17 sky 120`, `${fly[1]} .12 air 78`, ...put(rows[0], 'back'), ...put(rows[1], 'mid'), ...put(rows[2], 'front')].join('|') };
  });
  const ALL = [...REGIONS, ...REGIONS.flatMap(r => r.cities)];

  /* ---------- Cutouts ----------
     things: name, where it stands from left (0) to right (1), its row, its height on a phone. Rows from far to near:
     sky and air fly, back (trees and buildings), mid (people), front (small things), edge (busts cut off by the screen's edge). */
  for (const r of ALL) r.things = r.things.split('|').map(t => { const [name, at, row, tall] = t.split(' '); return { name, at: +at, row, tall: +tall }; });
  const DEPTH = { sky: 0, air: 0, back: 1, mid: 2, front: 4, edge: 3 };
  function cutouts(r) {
    const have = new Map((r.pngs || []).map(i => [i.spot, i])); // a city's objects leave the page one by one, so some may be missing
    if (have.size && have.size === r.things.filter(t => !t.gone).length) return r.pngs;
    r.pngs = r.things.flatMap((t, spot) => {
      if (t.gone) return []; // its file did not load
      if (have.has(spot)) return have.get(spot);
      const img = new Image();
      img.className = 'thing ' + t.row;
      img.alt = '';
      img.decoding = 'sync'; // painted together with its movement, never a moment later
      img.side = t.at < .5 ? -1 : 1;
      if (r.region) img.rest = () => { if (current === r || img.classList.contains('on')) return; img.shade?.remove(); img.remove(); r.pngs = r.pngs?.filter(x => x !== img); if (!r.pngs?.length) r.pngs = null; }; // a city's objects leave the page again
      img.spot = spot; img.row = t.row;
      img.style.zIndex = DEPTH[t.row];
      if (t.row !== 'sky' && t.row !== 'air' && t.row !== 'edge') { // a shadow where it touches the ground
        img.shade = Object.assign(document.createElement('i'), { className: 'shade' });
        img.shade.style.zIndex = DEPTH[t.row];
        $('#things').append(img.shade);
      }
      img.onerror = () => { img.shade?.remove(); img.remove(); t.gone = true; r.pngs = r.pngs?.filter(x => x !== img); };
      img.src = `assets/things/${t.name}.${t.name.startsWith('fig-') ? 'svg' : 'png'}`;
      $('#things').append(img);
      return img;
    });
    if (floor) size(r); // always: a new object without a size would show as big as its file
    return r.pngs;
  }

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let names = []; // where the region names are, in stage pixels
  let floor = null; // set by layout(): where each row stands and how the width is shared, in stage pixels
  // Width / height of every PNG, so a region can be arranged before its pictures arrive.
  const ASPECT = { 'fig-argan': 0.4, 'fig-djellaba': 0.461, 'fig-shepherd': 0.493, 'fig-kaftan': 0.461, 'fig-amazigh': 0.461, 'fig-jebala': 0.461, 'fig-gnawa': 0.493, 'fig-drummer': 0.493, 'fig-sahrawi': 0.559, 'fig-tea': 0.98, 'fig-desert': 0.98, 'amazigh': 0.729, 'ammonite': 1.259, 'amphora': 0.462, 'arch-door': 0.383, 'argan-oil': 0.302, 'argan': 1.237, 'argan2': 1.375, 'blue-boat': 1.538, 'blue-door': 0.671, 'camel-rider': 0.835, 'camel': 1.156, 'cat': 0.581, 'cedar': 0.654, 'clay-tagine': 0.85, 'darbuka': 0.475, 'dates': 1.281, 'desert-drummer': 1.326, 'drummer': 0.471, 'drums': 1.114, 'fes-jar': 0.671, 'fes-plate': 0.996, 'flamingo': 0.781, 'gnawa': 0.752, 'goat-tree': 1.727, 'goat': 1.028, 'guembri': 3.429, 'gull-fly': 0.577, 'gull': 1.209, 'horseman': 0.81, 'iron-lantern': 0.504, 'jebala-hat': 1.705, 'jebala-woman': 0.758, 'juice': 1.154, 'kaftan': 0.356, 'kite': 0.653, 'kitesurfer': 1.433, 'lantern': 0.463, 'lighthouse': 0.723, 'macaque': 0.658, 'mint-tea': 1.044, 'olive': 0.74, 'oranges': 1.503, 'oysters': 1.365, 'palm': 0.69, 'palms': 0.902, 'reader': 0.733, 'red-boat': 0.785, 'robe': 0.344, 'sahrawi': 0.567, 'shepherd': 0.715, 'slippers': 1.871, 'star-plate': 1.004, 'stork-fly': 0.875, 'stork': 0.652, 'surfboard': 0.306, 'tagine': 1.059, 'teapot': 1.413, 'trilobite': 0.606, 'tuareg': 1.429, 'white-surfboard': 0.233 };

  // Stands every object on its row. One that would reach a region's name gets smaller, from its feet up.
  function arrange(r) {
    const { W, H, u, rows, x: across, sky } = floor, clear = [...(r.region ? [] : names), ...plan(r.region || r).taken];
    r.boxes = r.things.map(t => {
      const fly = t.row === 'sky' || t.row === 'air', ratio = ASPECT[t.name];
      let b;
      for (let k = 1; k > .3; k -= .04) {
        const h = t.tall * u * k, w = h * ratio, m = 6 + h * .035, lift = fly ? 12 : 9;
        const spot = fly ? sky[t.row] : { x: across(t.at), y: rows[t.row] };
        const x = Math.max(m, Math.min(W - m - w, spot.x - w / 2)), y = fly ? Math.max(12, spot.y - h / 2) : spot.y - h;
        b = { x, y, w, h };
        if (clear.every(n => x + w + m < n.x || x - m > n.x + n.w || y + h + (fly ? 12 : 3) < n.y || y - lift > n.y + n.h)) break;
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

  // from: where the same object stands now, if it is already on the screen; then it only walks to its new place.
  function flyIn(img, order, from) {
    if (img.classList.contains('on')) return;
    const d = img.side, n = img.spot, e = n % 2 ? -1 : 1, flies = img.row === 'sky' || img.row === 'air';
    img.classList.remove('going');
    img.classList.add('on');
    img.shade?.classList.add('on');
    img.moves?.forEach(a => a.cancel());
    img.moves = [];
    if (calm.matches) return;
    // One swing in, a little too far and back.
    const wait = from ? 0 : 140 + order * 40;
    img.moves.push(from ? img.animate([{ transform: from }, { transform: 'none' }], { duration: 850, easing: 'cubic-bezier(.5,0,.2,1)' })
      : img.animate([{ transform: away(d), opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 950, delay: wait, fill: 'backwards', easing: 'cubic-bezier(.22,1,.36,1)' }));
    img.shade?.animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: 950, delay: wait, fill: 'backwards' }); // the shadow comes when the object stands on it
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
    const out = img.animate([{ transform: from, opacity: 1 }, { opacity: 1, offset: .5 }, { transform: away(img.side), opacity: 0 }], { duration: 520, fill: 'forwards', easing: 'cubic-bezier(.55,0,.8,.5)' });
    img.moves = [...all, out];
    out.finished.then(() => { img.classList.remove('going'); img.moves.forEach(a => a.cancel()); img.moves = []; img.rest?.(); }, () => {});
  }

  // All of a region's objects pop in together and stay until another region is chosen.
  async function parade(r) {
    const turn = ++paraded, stay = new Map(), now = () => ALL.flatMap(x => x === r ? [] : (x.pngs || []).filter(i => i.classList.contains('on')).map(i => [x, i]));
    const take = r && new Set(r.things.map(t => t.name));
    for (const [x, i] of now()) if (!take?.has(x.things[i.spot].name)) flyOut(i);
    if (!r) return;
    const pngs = cutouts(r);
    // Unpack the pictures before they move, not while they do. A slow phone waits a quarter of a second at most.
    await Promise.race([Promise.allSettled(pngs.map(i => i.decode())), new Promise(ok => setTimeout(ok, 250))]);
    requestAnimationFrame(() => {
      if (turn !== paraded) return;
      // An object that both places have does not leave and come back: it goes from its old place to the new one.
      for (const [x, i] of now()) {
        const name = x.things[i.spot].name, a = x.boxes?.[i.spot];
        if (!take.has(name) || !a || stay.has(name) || calm.matches) { flyOut(i); continue; }
        stay.set(name, a);
        i.moves?.forEach(m => m.cancel()); i.moves = [];
        i.classList.remove('on', 'going'); i.shade?.classList.remove('on');
        i.rest?.();
      }
      pngs.forEach((i, n) => {
        const a = stay.get(r.things[i.spot].name), b = r.boxes?.[i.spot], k = a && b && a.h / b.h, up = i.row === 'sky' || i.row === 'air' ? .5 : 1;
        flyIn(i, n, k && `translate(${a.x + a.w / 2 - b.x - b.w / 2}px,${a.y + a.h * up - b.y - b.h * up}px) scale(${k})`);
      });
    });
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
  let step = null, city = null; // the region whose cities are on the screen, and the city chosen there
  const ambient = $('.ambient'), themeColor = $('meta[name=theme-color]');

  function select(r) {
    const seen = current === r && performance.now() - since > ZOOM;
    selected = r;
    for (const x of REGIONS) x.el.setAttribute('aria-pressed', x === r);
    show();
    setTimeout(() => { if (selected === r) KhfiCity.load(r.id).catch(() => {}); }, 1100); // after the objects have landed
    // Let the objects land first; if they already have, go straight in.
    clearTimeout(going);
    going = setTimeout(near, seen ? 0 : Math.max(0, ZOOM - (performance.now() - since)), r);
  }

  /* ---------- The cities of a region: its shape grows out of the map ---------- */
  const land = $('#land'), spots = $('#cities'), whole = $('#whole'), heading = $('h1');
  const ZOOM = 1500; // how long a region's objects get before its cities show
  const pen = document.createElement('canvas').getContext('2d');
  const said = () => { heading.textContent = T(step ? 'Choose a city' : 'Select your destination'); $('#home').setAttribute('aria-label', T(step ? 'Back to the map of Morocco' : 'Back to the start page')); if (step) whole.textContent = T('All of the {place}', { place: step.name }); };
  // Where the region's shape and its cities stand on this screen, and which spots the objects must leave free.
  function plan(r) {
    if (r.plan) return r.plan;
    const { W, H, tall, box: b0 } = floor, b = r.box ??= r.el.querySelector('.base').getBBox();
    const side = tall ? 30 : 60, top = tall ? 64 : 70, room = tall ? { x: side, y: top, w: W - 2 * side, h: H * .5 - top } : { x: W * .26, y: top, w: W * .48, h: H - top - 40 };
    const z = Math.min(room.w / b.width, room.h / b.height), x = room.x + (room.w - b.width * z) / 2, y = room.y + (room.h - b.height * z) / 2;
    pen.font = '600 16px "El Messiri",system-ui,sans-serif';
    for (const c of r.cities) { const [cx, cy] = px(c.at); c.x = x + (cx - b.x) * z; c.y = y + (cy - b.y) * z; }
    // Neighbours too close for a finger move apart a little.
    for (let turn = 0; turn < 60; turn++) for (const c of r.cities) for (const o of r.cities) {
      const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1, push = (54 - d) / 2;
      if (o === c || push <= 0) continue;
      c.x -= dx / d * push; c.y -= dy / d * push; o.x += dx / d * push; o.y += dy / d * push;
      for (const q of [c, o]) { q.x = Math.max(24, Math.min(W - 24, q.x)); q.y = Math.max(top + 10, q.y); }
    }
    const taken = r.cities.map(c => ({ x: c.x - 19, y: c.y - 19, w: 38, h: 38 }));
    const free = q => q.x > 4 && q.x + q.w < W - 4 && q.y > top - 6 && taken.every(t => q.x + q.w < t.x || q.x > t.x + t.w || q.y + q.h < t.y || q.y > t.y + t.h);
    for (const c of r.cities) {
      const w = pen.measureText(c.name).width + 8, q = { below: { x: c.x - w / 2, y: c.y + 20 }, right: { x: c.x + 20, y: c.y - 11 }, left: { x: c.x - 20 - w, y: c.y - 11 }, above: { x: c.x - w / 2, y: c.y - 42 } };
      const covers = k => { const a = q[k]; return taken.reduce((s, t) => s + Math.max(0, Math.min(a.x + w, t.x + t.w) - Math.max(a.x, t.x)) * Math.max(0, Math.min(a.y + 22, t.y + t.h) - Math.max(a.y, t.y)), 0) + (a.x < 4 || a.x + w > W - 4 || a.y < top - 6 ? 9999 : 0); };
      c.side = Object.keys(q).find(k => free(Object.assign(q[k], { w, h: 22 }))) || Object.keys(q).sort((m, n) => covers(m) - covers(n))[0];
      taken.push(q[c.side]);
    }
    return r.plan = { x, y, z, w: b.width * z, h: b.height * z, taken, small: `translate(${b0.x + b.x * b0.s - x}px,${b0.y + b.y * b0.s - y}px) scale(${b0.s / z})`, large: `translate(${x - b0.x - b.x * z}px,${y - b0.y - b.y * z}px) scale(${z / b0.s})` };
  }
  function place(r) {
    const p = plan(r), b = r.box;
    land.setAttribute('viewBox', `${b.x} ${b.y} ${b.width} ${b.height}`);
    Object.assign(land.style, { left: p.x + 'px', top: p.y + 'px', width: p.w + 'px', height: p.h + 'px' });
    for (const c of r.cities) if (c.pin) { c.pin.style.left = c.x + 'px'; c.pin.style.top = c.y + 'px'; c.pin.dataset.side = c.side; }
  }
  function build(r) {
    land.replaceChildren();
    const d = M.regions[r.id];
    for (const c of ['base', 'own']) el('path', { d, class: c }, land);
    for (const c of ['tiles', 'edge']) el('path', { d, class: c }, land);
    spots.replaceChildren(...r.cities.map((c, n) => {
      const b = c.pin = document.createElement('button'), name = document.createElement('span');
      b.type = 'button';
      b.style.setProperty('--wait', 420 + n * 60 + 'ms');
      b.innerHTML = '<svg viewBox="-13 -13 26 26" aria-hidden="true"><use href="#k-star"/><circle r="3.4"/></svg>';
      name.textContent = c.name;
      b.append(name);
      b.setAttribute('aria-pressed', c === city);
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovered = c; show(); } });
      b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hovered = null; show(); } });
      b.addEventListener('click', () => choose(c));
      return b;
    }));
    place(r);
  }
  const grow = (node, frames, opacity) => {
    if (calm.matches) return;
    node.getAnimations().forEach(a => a.cancel());
    const o = { duration: 760, easing: 'cubic-bezier(.45,.05,.2,1)', fill: 'backwards' };
    node.animate(frames.map(transform => ({ transform })), o);
    node.animate(opacity, { ...o, easing: 'linear' });
  };
  function near(r, quick) {
    if (selected !== r || step || KhfiCity.isOpen()) return;
    hovered = null;
    step = r; city = null;
    build(r);
    show();
    stage.classList.add('near');
    whole.hidden = false;
    said();
    if (!quick) {
      const p = plan(r);
      grow(land, [p.small, 'none'], [{ opacity: 0 }, { opacity: 1, offset: .3 }, { opacity: 1 }]);
      grow(map, ['none', p.large], [{ opacity: 1, visibility: 'visible' }, { opacity: 0, offset: .38 }, { opacity: 0, visibility: 'visible' }]);
    }
    since = performance.now();
    try { if (history.state?.region !== r.id) history.pushState({ map: true, region: r.id }, ''); } catch { /* sandboxed: the arrow still works */ }
    spots.firstElementChild.focus({ preventScroll: true, focusVisible: false });
  }
  function far() {
    if (!step || KhfiCity.isOpen()) return;
    clearTimeout(going);
    const r = step, p = plan(r);
    step = city = hovered = null;
    stage.classList.remove('near');
    whole.hidden = true;
    said();
    grow(land, ['none', p.small], [{ opacity: 1, visibility: 'visible' }, { opacity: 1, offset: .6 }, { opacity: 0, visibility: 'visible' }]);
    grow(map, [p.large, 'none'], [{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 1 }]);
    show();
    r.el.focus({ preventScroll: true, focusVisible: false });
  }
  function choose(c) { // c: a city, or null for the whole region
    const seen = c ? current === c && performance.now() - since > LAND : true;
    city = c;
    for (const x of step.cities) x.pin.setAttribute('aria-pressed', x === c);
    show();
    clearTimeout(going);
    going = setTimeout(visit, seen ? 0 : Math.max(0, LAND - (performance.now() - since)), step, c);
  }
  whole.addEventListener('click', () => { hovered = null; choose(null); });

  /* ---------- Into the city and back ---------- */
  const LAND = 1900; // how long a city's objects get before its map opens
  let since = 0, going = 0;
  async function visit(r, c = null) {
    try { await KhfiCity.load(r.id); } catch { return; } // no street map: stay here, still selected
    if (selected !== r || step !== r || city !== c || KhfiCity.isOpen()) return;
    hovered = null;
    show();
    const spot = (c ? c.pin : land).getBoundingClientRect(), o = screen.getBoundingClientRect();
    screen.style.transformOrigin = `${spot.x + spot.width / 2 - o.x}px ${spot.y + spot.height / 2 - o.y}px`;
    KhfiCity.open(r.id, (c || r).deep, c?.town);
    try { history.pushState({ city: r.id }, ''); } catch { /* sandboxed: the arrow still works */ }
    since = performance.now();
    setTimeout(() => { if (KhfiCity.isOpen()) parade(null); }, 420); // they fade out with the map, then rest
    screen.inert = true;
    $('#back').focus({ preventScroll: true, focusVisible: false });
  }
  function leave() {
    if (!KhfiCity.isOpen()) return;
    const r = city || selected;
    KhfiCity.close();
    screen.inert = false;
    since = performance.now();
    parade(r);
    (city?.pin || spots.firstElementChild)?.focus({ preventScroll: true, focusVisible: false });
  }
  // The search may lead to a place in another region.
  KhfiCity.go = async (id, name, at) => {
    const r = REGIONS.find(r => r.id === id);
    if (selected !== r) {
      try { await KhfiCity.load(id); } catch { return; }
      if (!KhfiCity.isOpen()) return;
      selected = step = r; city = null;
      build(r);
      show();
        said();
      for (const x of REGIONS) x.el.setAttribute('aria-pressed', x === r);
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
    else if (step) { if (!history.state?.region) far(); }
    else if (history.state?.region && selected) near(selected);
    else if (own) { if (open && !history.state?.map) history.pushState({ map: true }, ''); } // Start was pressed again meanwhile
    else if (history.state?.map) enter();
    else home();
  });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!KhfiCity.isOpen()) { if (open) up(); } else if (!KhfiCity.shut()) back(); });

// Behind a region or a city: no picture, only its own colours. Moorish arches one inside the other, and soft ground for the objects.
  let backs = 0;
  function view1(r) {
    const W = innerWidth, H = innerHeight, tall = H > W * 1.12, u = tall ? Math.min(W / 390, H / 750) : Math.min(H / 560, W / 1000), g = H - (tall ? 205 : 160) * u, x = W / 2, n = ++backs, f = v => v.toFixed(1);
    const arch = w => `M${f(x - w)} ${f(H)}V${f(g - w * .55)}C${f(x - w)} ${f(g - w * 1.15)} ${f(x - w * .42)} ${f(g - w * 1.4)} ${f(x)} ${f(g - w * 1.75)}C${f(x + w * .42)} ${f(g - w * 1.4)} ${f(x + w)} ${f(g - w * 1.15)} ${f(x + w)} ${f(g - w * .55)}V${f(H)}Z`;
    const big = tall ? Math.max(W * .8, H * .5) : W * .5, step = big * .17;
    const wave = (y, d, side) => `M0 ${f(y + d * side)}C${f(W * .3)} ${f(y - d)} ${f(W * .62)} ${f(y + d * 1.3)} ${f(W)} ${f(y - d * side)}V${f(H)}H0Z`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="sky${n}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${r.deep}"/><stop offset="1" stop-color="${r.color}"/></linearGradient><linearGradient id="soil${n}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#F2D6AE"/><stop offset="1" stop-color="#D99A5E"/></linearGradient></defs><path fill="url(#sky${n})" d="M0 0H${W}V${H}H0Z"/>`
      + Array.from({ length: 5 }, (_, i) => `<path fill="#FBF6EE" opacity="${.045 + i * .012}" d="${arch(big - i * step)}"/>`).join('')
      + `<path fill="${r.deep}" opacity=".45" d="${wave(g - 16 * u, 16 * u, 1)}"/><path fill="url(#soil${n})" d="${wave(g + 14 * u, 11 * u, -1)}"/></svg>`;
  }
  function show() {
    const r = hovered || city || selected;
    if (r === current) return;
    current = r;
    since = performance.now();
    for (const x of REGIONS) for (const n of [x.el, x.label]) n.classList.toggle('active', x === (r?.region || r));
    parade(r);
    document.body.classList.toggle('lit', !!r);
    map.classList.toggle('lit', !!r);
    stage.classList.toggle('lit', !!r);
    // One landscape fades straight into the next: the old one stays whole underneath until the new one covers it, so nothing flashes.
    const olds = [...ambient.querySelectorAll('i')];
    if (!r) {
      themeColor.content = '#F6E9DA';
      for (const o of olds) o.animate([{ opacity: 1 }, { opacity: 0 }], { duration: calm.matches ? 0 : 350, fill: 'forwards' }).finished.then(() => o.remove(), () => {});
      return;
    }
    const now = document.createElement('i');
    now.style.background = r.deep;
    now.innerHTML = view1(r);
    ambient.append(now);
    themeColor.content = r.deep;
    now.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm.matches ? 0 : 700, easing: 'ease-in-out' }).finished.then(() => olds.forEach(o => o.remove()), () => {});
    stage.style.setProperty('--accent', r.color);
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
    floor = { W: w, H: h, u, tall, box: { x, y, s },
      rows: tall ? { back: h - 172 * u, mid: h - 78 * u, front: h - 14, edge: h + 8 } : { back: h - 128 * u, mid: h - 56 * u, front: h - 12, edge: h + 8 },
      x: f => tall ? f * w : f < .31 ? 14 + (f - .05) / .24 * (low - 60) : high + (f - .31) / .69 * (w - high),
      sky: tall ? { sky: { x: w * .2, y: y + .1 * mh }, air: { x: w * .13, y: y + .53 * mh } } : { sky: { x: x * .45, y: h * .2 }, air: { x: x + mw + (w - x - mw) * .5, y: h * .16 } } };
    const o = stage.getBoundingClientRect(), q = w / o.width; // q undoes the entrance zoom
    names = REGIONS.map(r => r.label.getBoundingClientRect()).map(n => ({ x: (n.x - o.x) * q, y: (n.y - o.y) * q, w: n.width * q, h: n.height * q }));
    for (const r of REGIONS) r.plan = null;
    for (const r of ALL) { r.boxes = null; size(r); }
    if (step) place(step);
    if (current) $('.ambient i:last-of-type').innerHTML = view1(current);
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
    if (step) { stage.classList.remove('near'); whole.hidden = true; step = null; said(); }
    city = selected = hovered = null;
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
  // One level up: from the cities to the map of Morocco, from there to the start page.
  const up = () => { if (!step) goHome(); else { const own = history.state?.region; far(); if (own) stepBack(); } };
  $('#home').addEventListener('click', e => { e.stopPropagation(); up(); });
  said();
  // Fetch the regions' pictures one region at a time, in quiet moments, so nothing waits for them later and no movement stutters.
  const quiet = () => new Promise(ok => (window.requestIdleCallback || (f => setTimeout(f, 60)))(() => ok(), { timeout: 1500 }));
  setTimeout(async () => {
    for (const r of REGIONS) {
      while (performance.now() - since < 1600) await new Promise(ok => setTimeout(ok, 300)); // a region or a city is just opening
      await quiet(); cutouts(r);
    }
  }, 2600);
  const words = () => {
    for (const a of document.querySelectorAll('[data-law]')) a.hash = window.KhfiLang.lang;
  };
  words();
  addEventListener('khfi-lang', () => {
    words();
    said();
    for (const r of REGIONS) for (const c of r.cities) { c.name = T(c.en); if (c.pin) c.pin.lastChild.textContent = c.name; }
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
