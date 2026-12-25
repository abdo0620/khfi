// node render.mjs wide|tall [frames for stills, e.g. 40,150]   without numbers: the whole video into out/
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition, openBrowser } from '@remotion/renderer';
import path from 'path'; import fs from 'fs';
const here = path.dirname(new URL(import.meta.url).pathname), [id = 'wide', list] = process.argv.slice(2);
const browserExecutable = process.env.CHROME || null, chromeMode = 'headless-shell', out = process.env.OUT || path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.join(here, 'src/index.jsx'), publicDir: path.join(here, 'public') });
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromeMode });
if (list) {
  const puppeteerInstance = await openBrowser('chrome', { browserExecutable, chromeMode });
  await Promise.all(list.split(',').map(f => renderStill({ composition, serveUrl, frame: +f, output: path.join(out, `${id}-${f}.jpg`), imageFormat: 'jpeg', scale: .5, puppeteerInstance })));
  await puppeteerInstance.close({ silent: true });
} else {
  let said = 0;
  await renderMedia({ composition, serveUrl, codec: 'h264', crf: 20, audioBitrate: '192k', x264Preset: 'medium', pixelFormat: 'yuv420p', colorSpace: 'bt709', outputLocation: path.join(out, `khfi-${id}.mp4`), browserExecutable, chromeMode, concurrency: +(process.env.JOBS || 4), onProgress: ({ progress }) => { if (progress - said > .1) { said = progress; console.log(id, Math.round(progress * 100) + '%'); } } });
}
fs.rmSync(serveUrl, { recursive: true, force: true });
console.log(id, 'done');
