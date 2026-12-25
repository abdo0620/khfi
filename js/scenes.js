// The landscape behind the map: one drawn scene per region, made of flat geometric shapes in the region's own colours.
// KhfiScene(id, width, height) returns an SVG as text. GROUND is where the earth begins, as a share of the height.
window.KhfiScene = (() => {
  const GROUND = .7;
  // sky from top to horizon, then far hills, near hills, buildings, earth from back to front
  const LOOK = {
    tangier:     { sky: ['#003D50', '#0A7F97', '#F3C48B'], far: '#2E8296', near: '#1C6478', wall: '#F4E6D2', shade: '#CDB79C', roof: '#007A94', earth: ['#D9A06A', '#A05F38'], sea: ['#1C93A8', '#0B6076'], sun: '#FFE3B0' },
    chefchaouen: { sky: ['#14296A', '#3F78CE', '#F2CBB2'], far: '#5C7FBF', near: '#345A9E', wall: '#8FC0F0', shade: '#5E95D6', roof: '#2A5FB4', earth: ['#A9CBEE', '#4A78B8'], sun: '#FFF0D6' },
    fes:         { sky: ['#0C3B2B', '#2F8763', '#F4D79A'], far: '#4F9472', near: '#2C6E50', wall: '#E8C894', shade: '#C39C64', roof: '#1E7A57', earth: ['#C9A765', '#7A6431'], sun: '#FFF0C4' },
    marrakech:   { sky: ['#5C150F', '#C04A33', '#F8C083'], far: '#9C5A5E', near: '#7E3530', wall: '#C8593C', shade: '#9E3F2A', roof: '#2F7559', earth: ['#D07A4C', '#8E3D25'], sun: '#FFE0A8', snow: '#FBEDE0' },
    essaouira:   { sky: ['#0E2646', '#2C73A8', '#F0D0A6'], far: '#4B82A8', near: '#326488', wall: '#DDBE92', shade: '#B08C5E', roof: '#24507A', earth: ['#E6C893', '#B18750'], sea: ['#2E86B4', '#154C78'], sun: '#FFF0CF' },
    merzouga:    { sky: ['#7A2C08', '#DE7422', '#FFD79A'], far: '#D98544', near: '#C4682A', wall: '#B9713C', shade: '#8E4F24', roof: '#8E4F24', earth: ['#E08B3E', '#9E4714'], sun: '#FFF0C0' },
    agadir:      { sky: ['#5E3B08', '#C48B22', '#FBE3A6'], far: '#A98A45', near: '#86692C', wall: '#FBF0DA', shade: '#DCC79C', roof: '#B5762A', earth: ['#EFCB7E', '#B58432'], sea: ['#2B9AA8', '#137080'], sun: '#FFF5D2' },
    dakhla:      { sky: ['#541D1A', '#C05F43', '#FAD2A2'], far: '#D79A6E', near: '#C67F55', wall: '#FBF0DA', shade: '#E0BC94', roof: '#B8604A', earth: ['#EBBE88', '#A9623F'], sea: ['#2FA3A8', '#14727E'], sun: '#FFEFC8' },
  };
  const f = n => n.toFixed(1), box = (x, y, w, h, c) => `<path fill="${c}" d="M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z"/>`;
  const chance = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // key, seed and turn: a city's own version of a region's landscape, with other hills and another colour of sky.
  return (id, W, H, key = id, seed = 0, turn = c => c) => {
    const L = LOOK[id], g = H * GROUND, u = Math.min(H / 800, 1.4), r = chance(id.length * 7 + id.charCodeAt(0) + seed * 101);
    // Mountains: each peak has a lit side and a side in shadow, and snow where the region has it.
    const peaks = (base, tall, wide, color, snow) => {
      let out = '';
      const n = Math.ceil(W / (wide * u)) + 2;
      for (let i = 0; i < n; i++) {
        const x = (i - .5 + r() * .5) * wide * u, h = tall * u * (.55 + r() * .45), w = wide * u * (.75 + r() * .35), k = (r() - .5) * w * .3;
        out += `<path fill="${color}" d="M${f(x - w)} ${f(base)}L${f(x - w * .52)} ${f(base - h * .36)}L${f(x - w * .4)} ${f(base - h * .62)}L${f(x - w * .24)} ${f(base - h * .68)}L${f(x)} ${f(base - h)}L${f(x + w * .17)} ${f(base - h * .74)}L${f(x + w * .33)} ${f(base - h * .7)}L${f(x + w * .55)} ${f(base - h * .3)}L${f(x + w)} ${f(base)}z"/><path fill="#0D1B2E" fill-opacity=".16" d="M${f(x)} ${f(base - h)}L${f(x + w * .17)} ${f(base - h * .74)}L${f(x + w * .33)} ${f(base - h * .7)}L${f(x + w * .55)} ${f(base - h * .3)}L${f(x + w)} ${f(base)}H${f(x + k)}L${f(x + w * .1)} ${f(base - h * .5)}L${f(x - w * .05)} ${f(base - h * .72)}z"/>`;
        if (snow) out += `<path fill="${snow}" d="M${f(x)} ${f(base - h)}l${f(w * .17)} ${f(h * .26)}l${f(-w * .08)} ${f(h * .06)}l${f(-w * .06)} ${f(-h * .08)}l${f(-w * .07)} ${f(h * .14)}l${f(-w * .07)} ${f(-h * .1)}l${f(-w * .12)} ${f(h * .03)}z"/>`;
      }
      return out;
    };
    const hills = (base, tall, wide, color) => {
      let d = `M0 ${f(H)}V${f(base)}`;
      for (let x = 0; x < W;) { const w = wide * u * (.7 + r() * .6), h = tall * u * (.4 + r() * .6); d += `Q${f(x + w / 2)} ${f(base - 2 * h)} ${f(x + w)} ${f(base)}`; x += w; }
      return `<path fill="${color}" d="${d}V${f(H)}z"/>`;
    };
    // A dune: a long crest, bright towards the sun and dark behind.
    const dune = (x, base, w, h, light, dark) => `<path fill="${light}" d="M${f(x - w)} ${f(base)}Q${f(x - w * .35)} ${f(base - h * .25)} ${f(x)} ${f(base - h)}Q${f(x + w * .4)} ${f(base - h * .3)} ${f(x + w)} ${f(base)}z"/><path fill="${dark}" d="M${f(x)} ${f(base - h)}Q${f(x + w * .4)} ${f(base - h * .3)} ${f(x + w)} ${f(base)}H${f(x - w * .15)}Q${f(x + w * .16)} ${f(base - h * .42)} ${f(x)} ${f(base - h)}z"/>`;
    const sea = (top, bottom) => {
      let d = '';
      for (let y = top + 7 * u, i = 0; y < bottom; y += (7 + i++ * 2.6) * u) for (let x = r() * 90 * u; x < W; x += (60 + r() * 130) * u) d += `M${f(x)} ${f(y)}q${f(7 * u)} ${f(-3 * u)} ${f(14 * u)} 0t${f(14 * u)} 0`;
      return `<path fill="url(#s-sea)" d="M0 ${f(top)}H${f(W)}V${f(bottom)}H0z"/><path fill="none" stroke="#FBF6EE" stroke-opacity=".45" stroke-width="${f(1.3 * u)}" d="${d}"/>`;
    };
    const arch = (x, y, w, h, c) => `<path fill="${c}" d="M${f(x)} ${f(y)}v${f(-h * .6)}q${f(-w * .06)} ${f(-h * .22)} ${f(w / 2)} ${f(-h * .4)}q${f(w * .56)} ${f(h * .18)} ${f(w / 2)} ${f(h * .4)}v${f(h * .6)}z"/>`;
    const minaret = (x, base, h, color, shade) => {
      const w = h * .2;
      return box(x, base - h, w, h, color) + box(x + w * .68, base - h, w * .32, h, shade) + box(x - w * .08, base - h - w * .16, w * 1.16, w * .2, color) + box(x + w * .28, base - h - w * .8, w * .44, w * .7, color)
        + `<path fill="${L.roof}" d="M${f(x + w * .2)} ${f(base - h - w * .8)}h${f(w * .6)}l${f(-w * .3)} ${f(-w * .5)}z"/>` + box(x, base - h * .84, w, h * .05, L.roof) + arch(x + w * .22, base - h * .6, w * .3, h * .13, shade) + arch(x + w * .22, base - h * .32, w * .3, h * .13, shade);
    };
    // Flat-roofed houses piled up a slope; rise says how high the town climbs.
    const town = (x0, x1, base, rise, doors) => {
      let out = '';
      for (let row = 3; row >= 0; row--) {
        const lift = rise * u * row / 3, a = x0 + (x1 - x0) * row * .1, b = x1 - (x1 - x0) * row * .1;
        for (let x = a; x < b;) {
          const w = (24 + r() * 26) * u, h = (26 + r() * 26) * u, y = base - lift - h;
          out += box(x, y, w, h + lift, L.wall) + box(x + w * .74, y, w * .26, h + lift, L.shade) + box(x - u, y - 2 * u, w + 2 * u, 3 * u, L.shade);
          if (r() > .35) out += arch(x + w * .2, y + h * .62, w * .2, h * .36, doors || L.roof);
          if (r() > .6) out += arch(x + w * .5, y + h * .62, w * .16, h * .3, L.shade);
          x += w * .94;
        }
      }
      return out;
    };
    const wall = (x0, x1, base, h, gate) => {
      const t = 9 * u, H = h * u;
      let d = `M${f(x0)} ${f(base)}V${f(base - H)}`;
      for (let x = x0; x < x1; x += 2 * t) d += `h${f(t)}v${f(-t)}h${f(t)}v${f(t)}`;
      const end = x0 + Math.ceil((x1 - x0) / (2 * t)) * 2 * t;
      d += `V${f(base)}z`;
      let out = `<path fill="${L.wall}" d="${d}"/>` + box(x0, base - H * .28, end - x0, H * .28, L.shade);
      for (let x = x0 + 50 * u; x < x1; x += 150 * u) out += box(x, base - H * 1.3, 34 * u, H * 1.3, L.wall) + box(x + 24 * u, base - H * 1.3, 10 * u, H * 1.3, L.shade) + box(x - 3 * u, base - H * 1.3 - 5 * u, 40 * u, 6 * u, L.wall);
      if (gate) out += arch(gate, base, 44 * u, H * .82, L.shade) + arch(gate + 7 * u, base, 30 * u, H * .66, '#3A1710');
      return out;
    };
    const earth = (top, wave = 16) => `<path fill="url(#s-earth)" d="M0 ${f(top + wave * u * .6)}Q${f(W * .25)} ${f(top - wave * u)} ${f(W * .55)} ${f(top + wave * u * .3)}T${f(W)} ${f(top)}V${f(H)}H0z"/>`;
    const birds = (x, y) => `<path fill="none" stroke="#FBF6EE" stroke-opacity=".7" stroke-width="${f(1.6 * u)}" stroke-linecap="round" d="M${f(x)} ${f(y)}q${f(6 * u)} ${f(-7 * u)} ${f(11 * u)} 0q${f(6 * u)} ${f(-7 * u)} ${f(11 * u)} 0M${f(x + 34 * u)} ${f(y - 15 * u)}q${f(5 * u)} ${f(-6 * u)} ${f(9 * u)} 0q${f(5 * u)} ${f(-6 * u)} ${f(9 * u)} 0"/>`;
    const sun = (x, y, s) => [2.5, 1.8, 1.35].map(k => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * k * u)}" fill="${L.sun}" fill-opacity=".13"/>`).join('') + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * u)}" fill="${L.sun}"/>`;

    const S = {
      tangier: () => sun(W * .14, g - 118 * u, 34) + hills(g - 62 * u, 22, 260, L.far) + sea(g - 62 * u, g + 30 * u) + hills(g + 8 * u, 0, 400, 'none') + `<path fill="${L.near}" d="M${f(W * .4)} ${f(g + 20 * u)}Q${f(W * .7)} ${f(g - 130 * u)} ${f(W)} ${f(g - 120 * u)}V${f(g + 30 * u)}z"/>` + town(W * .56, W * 1.02, g + 14 * u, 78) + minaret(W * .76, g - 60 * u, 95 * u, L.wall, L.shade) + earth(g),
      chefchaouen: () => sun(W * .16, g - 190 * u, 28) + peaks(g + 10 * u, 270, 190, L.far) + peaks(g + 10 * u, 160, 150, L.near) + town(-10, W * 1.02, g + 16 * u, 74, '#1E4C9C') + minaret(W * .7, g - 40 * u, 100 * u, '#D98E62', '#B26A42') + earth(g),
      fes: () => sun(W * .84, g - 170 * u, 30) + hills(g - 30 * u, 60, 330, L.far) + hills(g, 42, 250, L.near) + town(-10, W * 1.02, g + 16 * u, 56) + minaret(W * .3, g - 14 * u, 135 * u, L.wall, L.shade) + minaret(W * .8, g - 14 * u, 110 * u, L.wall, L.shade) + earth(g),
      marrakech: () => sun(W * .18, g - 215 * u, 30) + peaks(g + 10 * u, 250, 210, L.far, L.snow) + hills(g + 10 * u, 26, 240, L.near) + minaret(W * .56, g + 6 * u, 215 * u, '#D8734F', L.shade) + wall(-10, W + 10, g + 18 * u, 58, W * .3) + earth(g + 4 * u),
      essaouira: () => sun(W * .16, g - 130 * u, 32) + `<path fill="${L.far}" d="M${f(W * .02)} ${f(g - 70 * u)}q${f(60 * u)} ${f(-34 * u)} ${f(150 * u)} 0z"/>` + sea(g - 70 * u, g + 30 * u) + town(W * .52, W * 1.02, g - 20 * u, 40, '#24507A') + wall(W * .46, W + 10, g + 18 * u, 56) + earth(g),
      merzouga: () => sun(W * .2, g - 150 * u, 38) + dune(W * .2, g + 20 * u, 330 * u, 105 * u, L.far, L.near) + dune(W * .82, g + 20 * u, 380 * u, 205 * u, '#E8954A', '#B85A20') + dune(W * .46, g + 24 * u, 300 * u, 90 * u, '#F0A557', '#C9702E') + (W > 800 ? dune(W * .05, g + 26 * u, 330 * u, 120 * u, '#EDA052', '#C06426') : '') + earth(g + 6 * u, 26),
      agadir: () => sun(W * .16, g - 150 * u, 34) + sea(g - 60 * u, g + 34 * u) + `<path fill="${L.far}" d="M${f(W * .34)} ${f(g - 50 * u)}Q${f(W * .66)} ${f(g - 210 * u)} ${f(W)} ${f(g - 150 * u)}V${f(g - 50 * u)}z"/>` + hills(g - 56 * u, 0, 9999, 'none') + wall(W * .7, W * .9, g - 150 * u, 20) + town(W * .46, W * 1.02, g - 18 * u, 40, '#2B9AA8') + earth(g, 24),
      dakhla: () => sun(W * .82, g - 140 * u, 38) + dune(W * .16, g - 50 * u, 260 * u, 46 * u, L.far, L.near) + dune(W * .7, g - 50 * u, 300 * u, 84 * u, '#F3DDBC', '#D9A97E') + sea(g - 52 * u, g + 36 * u) + earth(g, 24),
    };
    return `<svg viewBox="0 0 ${f(W)} ${f(H)}" preserveAspectRatio="xMidYMax slice"><defs>
      <linearGradient id="${key}-sky" x2="0" y2="1"><stop stop-color="${turn(L.sky[0])}"/><stop offset=".62" stop-color="${turn(L.sky[1])}"/><stop offset="1" stop-color="${L.sky[2]}"/></linearGradient>
      <linearGradient id="${key}-earth" x2="0" y2="1"><stop stop-color="${L.earth[0]}"/><stop offset="1" stop-color="${L.earth[1]}"/></linearGradient>
      ${L.sea ? `<linearGradient id="${key}-sea" x2="0" y2="1"><stop stop-color="${L.sea[0]}"/><stop offset="1" stop-color="${L.sea[1]}"/></linearGradient>` : ''}</defs>
      <path fill="url(#${key}-sky)" d="M0 0H${f(W)}V${f(g + 30 * u)}H0z"/>${birds(W * .36, g - 150 * u)}${S[id]().replaceAll('#s-', `#${key}-`)}
      <path fill="url(#zellige-light)" opacity=".5" d="M0 ${f(H * .86)}H${f(W)}V${f(H)}H0z"/></svg>`;
  };
})();
