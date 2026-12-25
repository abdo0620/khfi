// Languages. Texts are written in English in the code and looked up here; js/lang/fr.js and es.js hold the translations.
// A text without a translation simply stays in English.
window.KhfiLang = (() => {
  const NAMES = { en: 'English', fr: 'Français', es: 'Español' };
  let chosen = NAMES[location.hash.slice(1)] ? location.hash.slice(1) : null;
  try { chosen ||= localStorage.getItem('khfi-lang'); } catch { /* no storage here */ }
  const lang = NAMES[chosen] ? chosen : (navigator.languages || [navigator.language || 'en']).map(l => l.slice(0, 2)).find(l => NAMES[l]) || 'en';
  document.documentElement.lang = lang;
  if (lang !== 'en') document.write(`<script src="js/lang/${lang}.js"><\/script>`);
  // t('{n} days', { n: 3 })
  const t = (text, values) => {
    let s = window.KHFI_TEXT?.[text] ?? text;
    if (values) s = s.replace(/\{(\w+)\}/g, (all, k) => values[k] ?? all);
    return s;
  };
  const number = (n, digits = 0) => n.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  function apply() {
    for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
    for (const e of document.querySelectorAll('[aria-label]')) e.setAttribute('aria-label', t(e.getAttribute('aria-label')));
    for (const e of document.querySelectorAll('[placeholder]')) e.placeholder = t(e.placeholder);
  }
  function choose(l) {
    let kept = false;
    try { localStorage.setItem('khfi-lang', l); kept = localStorage.getItem('khfi-lang') === l; } catch { /* use the address instead */ }
    history.replaceState(history.state, '', kept ? location.pathname + location.search : '#' + l);
    location.reload();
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
  return { NAMES, pick, lang, t, number, apply, choose };
})();
