// node store.mjs   makes the pictures for the Google Play page, in four languages, into ../store/<language>/
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import path from 'path'; import fs from 'fs';
const here = path.dirname(new URL(import.meta.url).pathname), browserExecutable = process.env.CHROME || null, chromeMode = 'headless-shell';
const serveUrl = await bundle({ entryPoint: path.join(here, 'src/index.jsx'), publicDir: path.join(here, 'public') });
const puppeteerInstance = await openBrowser('chrome', { browserExecutable, chromeMode });
const make = async (id, inputProps, file) => renderStill({ composition: await selectComposition({ serveUrl, id, inputProps, puppeteerInstance }), serveUrl, inputProps, output: path.join(here, '../store', file), imageFormat: 'jpeg', jpegQuality: 92, puppeteerInstance });
for (const lang of process.argv[2] ? [process.argv[2]] : ['en', 'fr', 'es', 'ar']) {
  fs.mkdirSync(path.join(here, '../store', lang), { recursive: true });
  await Promise.all([make('feature', { lang }, `${lang}/feature.jpg`), ...Array.from({ length: 8 }, (_, n) => make('shot', { lang, n }, `${lang}/phone-${n + 1}.jpg`))]);
  console.log(lang, 'done');
}
await puppeteerInstance.close({ silent: true });
fs.rmSync(serveUrl, { recursive: true, force: true });
