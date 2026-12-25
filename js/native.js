// Only inside the Android app, where window.KhfiApp comes from MainActivity.java. Everywhere else this file does nothing.
// The Android web view cannot share, copy or download by itself, so the app does it.
(() => {
  const app = window.KhfiApp;
  if (!app) return;
  const base64 = file => new Promise((ok, fail) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = fail; r.readAsDataURL(file); });
  const own = (o, k, value) => Object.defineProperty(o, k, { value, configurable: true });
  own(navigator, 'canShare', d => !!(d?.text || d?.files?.every(f => f.type === 'image/png')));
  own(navigator, 'share', async d => { if (d.files?.length) app.sharePicture(await base64(d.files[0]), d.files[0].name); else app.shareText(d.text); });
  own(navigator, 'clipboard', { writeText: async t => app.copy(t) });
  addEventListener('click', async e => {
    const a = e.target.closest?.('a[download]');
    if (!a) return;
    e.preventDefault();
    app.savePicture(await base64(await (await fetch(a.href)).blob()), a.download);
  }, true);

  // The strips behind the clock and the navigation buttons take the colour of the page.
  const city = document.querySelector('#city'), theme = document.querySelector('meta[name=theme-color]');
  const paint = () => app.bars(city.classList.contains('planning') || city.classList.contains('seeking') ? '#FBF6EE' : theme.content);
  const watch = new MutationObserver(paint);
  watch.observe(theme, { attributes: true }); watch.observe(city, { attributes: true, attributeFilter: ['class'] });
  addEventListener('DOMContentLoaded', paint);

  // The back button of the phone: close what is open, then the region, then the map. False: the start page shows, so the app may close.
  window.KhfiBack = () => {
    if (!document.documentElement.classList.contains('ready')) return false;
    if (!document.body.classList.contains('away')) { document.querySelector('#home').click(); return true; }
    if (city.classList.contains('planning') || city.classList.contains('seeking')) (document.querySelector(city.classList.contains('planning') ? '#plan .shut' : '#search .shut')).click();
    else if (city.classList.contains('reading')) window.KhfiCity.shut();
    else document.querySelector('#back').click();
    return true;
  };
})();
