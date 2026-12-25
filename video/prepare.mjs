// Copies what the video borrows from the app: fonts, objects, and the drawn landscape of the start page.
import fs from 'fs'; import vm from 'vm';
const app = new URL('../', import.meta.url), out = new URL('public/', import.meta.url);
fs.cpSync(new URL('assets/things/', app), new URL('things/', out), { recursive: true });
fs.cpSync(new URL('assets/fonts/', app), new URL('fonts/', out), { recursive: true });
const window = {}; vm.runInNewContext(fs.readFileSync(new URL('js/scenes.js', app), 'utf8'), { window, document: {}, console });
for (const [n, w, h] of [['wide', 1920, 1080], ['tall', 1080, 1920]]) {
  let s = window.KhfiScene('marrakech', w, h);
  if (!s.includes('xmlns=')) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  fs.writeFileSync(new URL(`scene-${n}.svg`, out), s); console.log(n, s.length, s.slice(0, 160), [...new Set(s.match(/url\(#[^)]+\)|href="[^"]+"/g))]);
}
