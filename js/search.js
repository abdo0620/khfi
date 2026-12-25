// Search by meaning over every place in Morocco: "quiet beach to swim", "plage cachée", "something for kids near Fes".
// Everything runs on the phone; nothing typed here is sent anywhere.
window.KhfiSearch = (() => {
  const REGIONS = ['tangier', 'chefchaouen', 'fes', 'marrakech', 'essaouira', 'merzouga', 'agadir', 'dakhla'];
  const KIND = { gem: 'hidden secret quiet remote', history: 'history historic monument', museum: 'museum art exhibition indoors', craft: 'craft market shopping handmade', food: 'food eating drink', nature: 'nature outdoors', water: 'water sports sea', ride: 'ride adventure tour', tour: 'guide tour trip', hammam: 'spa bath massage relax', fun: 'fun family children games sport' };
  const STOP = new Set('a an the of in on at to for with and or is are be do can i we you me my our it this that some any want where what which how go going visit see find place places thing things something somewhere near nearby around close best good nice great top most morocco maroc marruecos le la les un une des du de d l et ou a au aux en dans sur pour avec pres autour je veux voir faire quoi que el los las una y o con para por cerca donde quiero ver hacer lugar lugares lieu lieux endroit endroits sitio sitios في من على الى إلى و مع قرب المغرب بغيت فين شي f fi dyal b bghit fin'.split(' '));
  const HERE = /\b(near|nearby|around|close to|pres de|autour|cerca)\b|قرب|حدا/;
  const ARABIC = { طنجه: 'tangier', تطوان: 'tetouan', اصيله: 'asilah', الرباط: 'rabat', 'الدار البيضاء': 'casablanca', كازا: 'casablanca', شفشاون: 'chefchaouen', الشاون: 'chefchaouen', الحسيمه: 'al hoceima', الناظور: 'nador', فاس: 'fes', مكناس: 'meknes', تازه: 'taza', وجده: 'oujda', افران: 'ifrane', ازرو: 'azrou', مراكش: 'marrakech', ورزازات: 'ouarzazate', الصويره: 'essaouira', اسفي: 'safi', الجديده: 'el jadida', مرزوكه: 'merzouga', زاكوره: 'zagora', تنغير: 'tinghir', الرشيديه: 'errachidia', اكادير: 'agadir', تغازوت: 'taghazout', تارودانت: 'taroudant', تزنيت: 'tiznit', تافراوت: 'tafraout', الداخله: 'dakhla', العيون: 'laayoune', طرفايه: 'tarfaya', casa: 'casablanca', fez: 'fes', tanger: 'tangier', marrakesh: 'marrakech' };
  let ready = null, W, docs, towns, seen, mean;

  const plain = t => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f\u064b-\u065f]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/[’']/g, ' ');
  const split = t => plain(t).match(/[a-z0-9]+|[\u0600-\u06ff]+/g) || [];
  const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.32 * Math.cos(a[1] * Math.PI / 180), (a[1] - b[1]) * 110.8);

  function learn() {
    const d = window.KHFI_WORDS, raw = atob(d.vectors), V = new Int8Array(raw.length);
    for (let i = 0; i < raw.length; i++) V[i] = raw.charCodeAt(i);
    W = { V, dim: d.dim, at: new Map(d.words.split(' ').map((w, i) => [w, i])), other: new Map() };
    for (const s of d.same.split(' ')) { const [i, ws] = s.split(':'); for (const w of ws.split(',')) if (!W.at.has(w)) W.at.set(w, +i); }
    for (const [keys, english] of Object.entries(d.others)) for (const k of keys.split(' ')) {
      const w = plain(k), e = english.split(' ');
      W.other.set(w, [...(W.other.get(w) || []), ...e]);
    }
  }
  // The English words behind a word in any of the languages.
  const means = t => W.other.get(t) || W.other.get(t.replace(/^(ال|al|l)(?=.{3})/, '')) || (W.at.has(t) ? [t] : t.endsWith('s') && W.at.has(t.slice(0, -1)) ? [t.slice(0, -1)] : []);
  const id = w => W.at.get(w.endsWith('s') && w.length > 4 && W.at.has(w.slice(0, -1)) ? w.slice(0, -1) : w) ?? w; // kids and children, film and films: one meaning
  const weight = w => 1 / (.004 + (seen.get(w) || 0) / docs.length);
  function vector(words) {
    const v = new Float32Array(W.dim);
    for (const w of words) {
      const i = w;
      if (typeof i !== 'number') continue;
      const k = weight(w);
      for (let j = 0; j < W.dim; j++) v[j] += W.V[i * W.dim + j] * k;
    }
    return v;
  }
  const unit = v => { let n = 0; for (const x of v) n += x * x; n = Math.sqrt(n) || 1; return v.map(x => x / n); };
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

  // One slip of the finger is forgiven in a short word, two in a long one.
  function close(a, b) {
    const most = a.length > 7 ? 2 : a.length > 3 ? 1 : 0;
    if (a === b) return true;
    if (!most || Math.abs(a.length - b.length) > most) return false;
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
      row = next;
    }
    return row[b.length] <= most;
  }

  // load: loads a script once. Fetches the words and every region's places.
  const load = script => ready ??= Promise.all(['js/words.js', ...REGIONS.map(r => `js/places/${r}.js`)].map(script)).then(() => {
    learn();
    docs = []; towns = new Map(); seen = new Map();
    for (const r of REGIONS) {
      const d = window.KHFI_PLACES[r];
      for (const [name, t] of Object.entries(d.towns)) towns.set(plain(name), { name, said: name, at: Array.isArray(t) ? t : t.at });
      for (const p of d.places) {
        const names = split(p.name), body = split(`${p.activity} ${p.history || ''}`).filter(w => !STOP.has(w));
        const english = [...new Set([...names.filter(w => !STOP.has(w)).flatMap(w => W.other.get(w) || (W.at.has(w) && w.length > 3 ? [w] : [])), ...body.flatMap(means), ...KIND[p.kind].split(' ')].map(id))];
        for (const w of english) seen.set(w, (seen.get(w) || 0) + 1);
        docs.push({ p, region: r, names, english: new Set(english), told: /^(fun|food|hammam)$/.test(p.kind) ? new Set([...body.flatMap(means), ...KIND[p.kind].split(' ')].map(id)) : null });
      }
    }
    // Take out what all places have in common, so that differences count.
    mean = new Float32Array(W.dim);
    for (const d of docs) { d.v = unit(vector(d.english)); for (let i = 0; i < W.dim; i++) mean[i] += d.v[i] / docs.length; }
    for (const d of docs) d.v = unit(d.v.map((x, i) => x - mean[i]));
  }, e => { ready = null; throw e; });

  // inside: only places it accepts, unless the question itself names a town.
  function find(text, most = 40, inside = null) {
    let words = split(text), where = null;
    // A town in the question narrows the search to its surroundings; the longest name that fits wins.
    for (let n = Math.min(4, words.length); n && !where; n--) for (let i = 0; i + n <= words.length && !where; i++) {
      const t = words.slice(i, i + n).join(' ');
      if (t.length < 3 || n === 1 && (STOP.has(t) || W.other.has(t) || W.at.has(t) && !towns.has(t) && !ARABIC[t])) continue;
      where = towns.get(ARABIC[t] || t) || (t.length > 5 ? [...towns].find(([k]) => close(t, k))?.[1] : null) || null;
      if (where) words.splice(i, n);
    }
    const ask = words.filter(w => !STOP.has(w)), told = ask.flatMap(means), secret = told.some(w => w === 'hidden' || w === 'secret'), kept = told.filter(w => !/^(hidden|secret|remote|unknown)$/.test(w)), only = secret && !kept.length, english = [...new Set((only ? told : kept).map(id))];
    if (!ask.length && !where) return [];
    const q = unit(vector(english)), far = HERE.test(plain(text)) ? 80 : 35;
    const out = [];
    for (const d of docs) {
      let s = 0, name = 0, word = 0;
      for (const w of ask) if (d.names.some(n => n === w || w.length > 3 && (n.startsWith(w) || close(w, n)))) name += d.told && means(w).length && !means(w).some(e => d.told.has(id(e))) ? .3 : 1; // "Beach" in the name of a golf club does not make it a beach
      for (const w of english) if (d.english.has(w)) word += Math.min(1, weight(w) / 40) * (!d.told || d.told.has(w) ? 1 : .3);
      if (ask.length) {
        const sense = english.length ? dot(q, d.v) : 0;
        s = sense + 1.1 * name / ask.length + (english.length ? 1.1 * word / Math.sqrt(english.length) : 0);
        if (name === ask.length) s += .8 + .7 * Math.min(1, ask.length / d.names.length); // the whole name was typed
        if (sense < .34 && !name && !word) continue;
      }
      if (where) {
        const away = km(d.p.at, where.at);
        if (away > far) continue;
        s += .5 * (1 - away / far);
      }
      if (secret && d.p.kind === 'gem') s += only || word || name ? 1.5 : .4;
      s += d.p.top ? .22 : 0;
      s += d.p.photo ? .05 : 0;
      out.push({ p: d.p, region: d.region, s });
    }
    out.sort((a, b) => b.s - a.s);
    const least = out.length ? Math.min(out[0].s * .42, .62) : 0;
    const hits = out.filter(o => o.s >= least && (!inside || where || inside(o))).slice(0, most); // as good as the best in all of Morocco, so a town without a beach says so
    hits.where = where?.said;
    return hits;
  }
  return { load, find };
})();
