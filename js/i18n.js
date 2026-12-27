// Languages. Texts are written in English in the code and looked up here; js/lang/ holds the translations.
// A text without a translation simply stays in English.
window.KhfiLang = (() => {
  const NAMES = { en: 'English', fr: 'Français', es: 'Español', ar: 'العربية' };
  let chosen = NAMES[location.hash.slice(1)] ? location.hash.slice(1) : null;
  try { chosen ||= localStorage.getItem('khfi-lang'); } catch { /* no storage here */ }
  let lang = NAMES[chosen] ? chosen : (navigator.languages || [navigator.language || 'en']).map(l => l.slice(0, 2)).find(l => NAMES[l]) || 'en';
  const face = l => { document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; }; // Arabic reads from right to left
  face(lang);
  if (lang !== 'en') document.write(`<script src="js/lang/${lang}.js"><\/script>`);
  // t('{n} days', { n: 3 })
  const t = (text, values) => {
    let s = window.KHFI_TEXT?.[text] ?? text;
    if (s === text && window.KHFI_TEXT) { // hundreds of stations, a few rules
      if (/^(Big taxis|Small taxis|Taxi rank|Bus station|CTM|Supratours), /.test(text)) s = text.split(', ').map(part => window.KHFI_TEXT[part] ?? part).join(lang === 'ar' ? '، ' : ', ');
      else if (/ station$/.test(text)) s = (window.KHFI_TEXT['{place} station'] ?? '{place} station').replace('{place}', t(text.slice(0, -8)));
    }
    if (values) s = s.replace(/\{(\w+)\}/g, (all, k) => lang === 'ar' ? String(values[k] ?? all).replaceAll(', ', '، ') : values[k] ?? all);
    return s;
  };
  const locale = () => lang === 'ar' ? 'ar-MA-u-nu-latn' : lang; // Morocco writes 1, 2, 3
  const number = (n, digits = 0) => n.toLocaleString(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits });
  // The page's own words, put back into any language as often as needed: the English is kept beside them.
  function apply() {
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
    for (const [name, key] of [['aria-label', 'label'], ['placeholder', 'hint']]) for (const e of document.querySelectorAll(`[${name}]`)) {
      if (!first && !e.dataset[key]) continue; // written later by the code, already in the right language
      e.setAttribute(name, t(e.dataset[key] ||= e.getAttribute(name)));
    }
    first = false;
  }
  // Changes the language on the spot, without loading the page again. The rest of the app listens for "khfi-lang".
  let first = true;
  const texts = { [lang]: null };
  async function choose(l) {
    if (lang !== 'en') texts[lang] ||= window.KHFI_TEXT;
    if (l !== 'en' && !texts[l]) {
      const ok = await new Promise(done => { const s = document.createElement('script'); s.src = `js/lang/${l}.js`; s.onload = () => done(true); s.onerror = () => { s.remove(); done(false); }; document.head.append(s); });
      if (!ok) return; // no connection: everything stays as it is
      texts[l] = window.KHFI_TEXT;
    }
    window.KHFI_TEXT = l === 'en' ? undefined : texts[l];
    lang = l;
    face(l);
    try { localStorage.setItem('khfi-lang', l); } catch { /* chosen for this visit only */ }
    apply();
    for (const b of document.querySelectorAll('.tongues [lang]')) b.setAttribute('aria-pressed', b.lang === l);
    dispatchEvent(new Event('khfi-lang'));
  }
  // The choice of language, on the start page and in My trip.
  function pick(box) {
    for (const [k, name] of Object.entries(NAMES)) {
      const b = document.createElement('button');
      b.type = 'button'; b.lang = k; b.textContent = name;
      b.setAttribute('aria-pressed', k === lang);
      b.addEventListener('click', () => k !== lang && choose(k));
      box.append(b);
    }
    return box;
  }
  const start = document.querySelector('.tongues');
  if (start) pick(start);
  return { NAMES, pick, get lang() { return lang; }, get locale() { return locale(); }, get comma() { return lang === 'ar' ? '، ' : ', '; }, t, number, apply, choose };
})();
