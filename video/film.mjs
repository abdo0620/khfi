// Films the real Morocco Spots app for the video. The page's clock is stepped by hand, one video frame at a time, so every movement is smooth.
// node film.mjs [en|fr|es|ar] [clip ...]   needs the app at http://localhost:8123 and writes public/clips/<language>/<clip>/0000.jpg and public/clips/<language>.json
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const FPS = 30, W = 390, H = 844;
const args = process.argv.slice(2), LANG = ['en', 'fr', 'es', 'ar'].includes(args[0]) ? args.shift() : 'en', BEACH = { en: 'quiet beach', fr: 'plage calme', es: 'playa tranquila', ar: 'شاطئ هادئ' }[LANG];
const TEA = { en: 'Mint tea above the sea at sunset.', fr: 'Un thé à la menthe face à la mer.', es: 'Té de menta frente al mar.', ar: 'شاي بالنعناع أمام البحر.' }[LANG];

const clock = () => {
  let now = 1000, id = 1; const due = new Map(); let frames = [];
  performance.now = () => now;
  window.setTimeout = (f, ms = 0, ...a) => { due.set(++id, { at: now + (+ms || 0), f, a }); return id; };
  window.clearTimeout = i => due.delete(i);
  window.setInterval = (f, ms, ...a) => { due.set(++id, { at: now + ms, f, a, every: ms }); return id; };
  window.clearInterval = window.clearTimeout;
  window.requestAnimationFrame = f => { frames.push([++id, f]); return id; };
  window.cancelAnimationFrame = i => { frames = frames.filter(x => x[0] !== i); };
  window.requestIdleCallback = f => window.setTimeout(() => f({ didTimeout: false, timeRemaining: () => 20 }), 30);
  const known = new WeakSet();
  window.STEP = dt => {
    now += dt;
    for (const [i, t] of [...due].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now && due.has(i)) { if (t.every) t.at += t.every; else due.delete(i); try { t.f(...t.a); } catch (e) { console.error(e); } }
    const go = frames; frames = []; for (const [, f] of go) f(now);
    for (const a of document.getAnimations()) {
      if (!known.has(a)) { known.add(a); if (a.playState === 'paused') continue; a.pause(); a.currentTime = 0; a.ours = true; }
      if (!a.ours || a.playState === 'finished') continue;
      if (a.effect?.target?.closest?.('.rest #splash')) continue;
      const end = a.effect.getComputedTiming().endTime, next = (+a.currentTime || 0) + dt;
      if (next >= end) a.finish(); else a.currentTime = next;
    }
  };
};

const stamps = [['marrakech', 'Jemaa el-Fna', 'history'], ['marrakech', 'Bahia Palace', 'history'], ['marrakech', 'Majorelle Garden', 'nature'], ['fes', 'Bou Inania Madrasa', 'history'], ['fes', 'Chouara Tannery', 'craft'], ['chefchaouen', 'Akchour', 'nature'], ['tangier', 'Hercules Caves', 'nature'], ['essaouira', 'Sidi Kaouki', 'gem'], ['merzouga', 'Erg Chebbi', 'nature'], ['agadir', 'Paradise Valley', 'nature']]
  .map(([region, name, kind], n) => ({ region, name, kind, at: [-7.98, 31.62], day: `2026-12-${String(10 + n)}` }));

const enter = async c => { await c.skip(2.6); await c.tap('#start'); await c.skip(1.6); };
const region = n => ['.region .hit', null, n];
const city = async (c, n) => { await enter(c); await c.tap(...region(n)); await c.skip(3); await c.tap('#whole'); await c.skip(2); };
const CLIPS = {
  // Start page, map, three regions, a city, its hidden gems and one place
  journey: async c => {
    await c.skip(.05); await c.roll(3.1); await c.tap('#start'); await c.roll(2);
    c.mark('region'); await c.tap(...region(7)); await c.roll(1.2);
    await c.tap(...region(4)); await c.roll(2.5); c.mark('cities');
    await c.tap('#cities button', null, 1); await c.roll(1.5); await c.tap('#whole'); await c.roll(.3); c.mark('city'); await c.roll(2.4);
    c.mark('gems'); await c.tap('#kinds [data-kind=gem]'); await c.roll(2);
    c.mark('place'); await c.tap('#card li button', LANG === 'ar' ? 'Oualidia lagoon' : 'Oualidia'); await c.roll(1.6); await c.scroll('#card', 430, 1.5); await c.roll(1.3);
  },
  choose: async c => { await city(c, 3); await c.roll(.6); await c.tap('#kinds [data-kind=menu]'); await c.roll(1.3); await c.tap('[data-pick=quad]'); await c.roll(2.2); },
  move: async c => {
    await enter(c); await c.tap(...region(0)); await c.skip(3); await c.tap('#cities button', 'Tangier'); await c.skip(4);
    await c.tap('#kinds [data-kind=move]'); await c.skip(.4); await c.roll(1.1); await c.run(() => window.KhfiPlan.shut()); await c.skip(.3);
    for (const [way, to] of [['grand', 'Asilah'], ['train', 'Casablanca'], ['coach', 'Chefchaouen'], ['ferry', 'Tarifa, Spain']]) { // one route of each kind, one after the other
      await c.run(([way, to]) => { const M = window.KhfiMove; for (const p of M.every()) if (Math.hypot(p.at[0] + 5.81, p.at[1] - 35.77) < .09) for (const l of M.all(p)) if (l.way === way && (l.back ? l.town : l.to) === to || l.way === way && l.pass && l.town === to) return void window.KhfiCity.follow(p, l); throw Error('no line to ' + to); }, [way, to]);
      c.mark(way); await c.skip(.12); await c.roll(1.05);
    }
    await c.roll(.6);
  },
  add: async c => {
    await enter(c); await c.tap(...region(0)); await c.skip(3); await c.tap('#cities button', 'Tangier'); await c.skip(4);
    await c.tap('#ideas-open'); await c.skip(.3); await c.roll(.7); await c.tap('#plan button', 'Add an activity'); await c.skip(.3); await c.roll(.4);
    await c.type('#plan .field:nth-of-type(1) input', 'Café Hafa', .06); await c.scroll('#plan', 330, .8);
    await c.type('#plan textarea', TEA, 1.2 / TEA.length); await c.roll(1.1);
  },
  search: async c => { await city(c, 4); await c.roll(.5); await c.tap('#find'); await c.roll(.8); await c.type('#ask', BEACH, .77 / BEACH.length); await c.roll(.9); await c.scroll('#search', 330, 1.4); await c.roll(.6); },
  plan: async c => {
    await city(c, 3); await c.tap('#plan-open'); await c.skip(1); await c.roll(.5); await c.tap('#plan button', 'Plan my trip'); await c.roll(.7);
    await c.tap('#plan .options button', 'A couple'); await c.roll(.6);
    await c.tap('#plan .options button', null, 0); await c.roll(.3); await c.tap('#plan .options button', null, 2); await c.roll(.35); await c.tap('#plan .main', 'Continue'); await c.roll(.5);
    await c.tap('#plan .main', 'Continue'); await c.roll(.45);
    await c.tap('#plan .options button', '5 days'); await c.roll(.45); await c.tap('#plan .options button', null, 3); await c.roll(.45);
    await c.tap('#plan .options button', null, 1); await c.roll(.45); await c.tap('#plan .options button', 'Balanced'); await c.roll(1.1);
    c.mark('made'); await c.scroll('#plan', 900, 2.6); await c.roll(.8);
  },
  passport: async c => { await city(c, 3); await c.tap('#pass-open'); await c.skip(.3); await c.roll(1.4); await c.scroll('#plan', 700, 2); await c.roll(.8); },
  near: async c => { await city(c, 3); await c.roll(.3); await c.tap('#near-open'); await c.roll(.8); await c.tap('#plan button', 'Marrakech'); await c.roll(1); await c.scroll('#plan', 420, 1.5); await c.roll(.5); },
  advice: async c => { await city(c, 3); await c.tap('#tabs button', 'Advice'); await c.skip(.3); await c.roll(.7); await c.scroll('#plan', 560, 1.8); await c.roll(.6); },
  ideas: async c => { await city(c, 3); await c.tap('#ideas-open'); await c.skip(.3); await c.roll(.8); await c.scroll('#plan', 420, 1.6); await c.roll(.6); },
};

const want = args.length ? args : Object.keys(CLIPS), done = {};
const browser = await chromium.launch();
await Promise.all(want.map(async name => {
  const dir = new URL(`public/clips/${LANG}/${name}/`, import.meta.url).pathname;
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: LANG, serviceWorkers: 'block', permissions: ['geolocation'], geolocation: { longitude: -7.9889, latitude: 31.6258 } });
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  page.on('pageerror', e => console.log(name, 'ERR', e.message));
  await page.route('https://**', r => r.abort());
  await page.addInitScript(clock);
  await page.addInitScript(s => { try { localStorage.setItem('khfi-me', JSON.stringify({ saved: [], stamps: s })); } catch { /* fine */ } }, name === 'passport' ? stamps : []);
  await page.goto('http://localhost:8123/');
  await page.addStyleTag({ content: '.promise{visibility:hidden}' }); // the opening of the video already says it
  await page.waitForLoadState('networkidle');
  let n = 0; const taps = [], marks = {};
  const real = ms => new Promise(ok => setTimeout(ok, ms)), step = () => page.evaluate(dt => window.STEP(dt), 1000 / FPS);
  const shoot = async () => { const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 }); fs.writeFileSync(`${dir}${String(n++).padStart(4, '0')}.jpg`, Buffer.from(data, 'base64')); };
  const spot = (sel, text, i) => page.evaluate(([sel, text, i]) => {
    if (text) text = window.KhfiLang.t(text);
    const seen = e => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; };
    const e = [...document.querySelectorAll(sel)].filter(e => !text || e.textContent.trim().startsWith(text)).filter(e => text || i != null || seen(e))[i || 0];
    if (!e) return null;
    e.closest('#kinds,#best')?.scrollTo?.({ left: Math.max(0, e.offsetLeft - 90) });
    const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2];
  }, [sel, text, i]);
  const c = {
    skip: async s => { for (let k = 0; k < s * FPS; k++) { await step(); if (k % 6 === 0) await real(12); } await real(250); },
    roll: async s => { for (let k = 0; k < s * FPS; k++) { await step(); await shoot(); } },
    tap: async (sel, text = null, i = null) => { const p = await spot(sel, text, i); if (!p) throw new Error(`${name}: nothing at ${sel} ${text}`); taps.push([n, ...p.map(Math.round)]); await page.touchscreen.tap(...p); await real(120); },
    type: async (sel, words, each) => { await page.focus(sel); for (const l of words) { await page.keyboard.type(l); await c.roll(each); } },
    scroll: async (sel, by, s) => {
      const N = Math.round(s * FPS), ease = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
      const from = await page.evaluate(sel => { const all = [document.querySelector(sel), ...document.querySelectorAll(sel + ' *')]; const e = all.find(e => e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)) || all[0]; window.ROLL = e; return e.scrollTop; }, sel);
      for (let k = 1; k <= N; k++) { await page.evaluate(y => { window.ROLL.scrollTop = y; }, from + by * ease(k / N)); await step(); await shoot(); }
    },
    show: (sel, text) => page.evaluate(([sel, text]) => { const w = window.KhfiLang.t(text); [...document.querySelectorAll(sel)].find(e => e.textContent.trim().startsWith(w))?.scrollIntoView({ block: 'center' }); }, [sel, text]),
    mark: k => { marks[k] = n; },
    run: (f, x) => page.evaluate(f, x),
  };
  try { await CLIPS[name](c); } catch (e) { console.log(name, 'STOPPED', e.message.slice(0, 200)); }
  done[name] = { frames: n, taps, marks };
  console.log(LANG, name, n, 'frames', JSON.stringify(marks));
  await context.close();
}));
await browser.close();
const list = new URL(`public/clips/${LANG}.json`, import.meta.url), old = fs.existsSync(list) ? JSON.parse(fs.readFileSync(list)) : {};
fs.writeFileSync(list, JSON.stringify({ ...old, ...done }));
