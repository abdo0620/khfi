import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, interpolateColors, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/fonts';
import { WORDS } from './words.js';
import { C, CLIPS, COLOURS, SCENES, TOTAL } from './scenes.js';

loadFont({ family: 'Aref Ruqaa', url: staticFile('fonts/aref-ruqaa-latin-700-normal.woff2'), weight: '700', unicodeRange: 'U+0-5FF,U+1E00-22FF' });
loadFont({ family: 'El Messiri', url: staticFile('fonts/el-messiri-latin-600-normal.woff2'), weight: '600', unicodeRange: 'U+0-5FF,U+1E00-22FF' });
const ARABIC = 'U+60C-6FF,U+750-77F,U+FB50-FDFF,U+FE70-FEFC';
loadFont({ family: 'Aref Ruqaa', url: staticFile('fonts/aref-ruqaa-arabic-700-normal.woff2'), weight: '700', unicodeRange: ARABIC });
loadFont({ family: 'El Messiri', url: staticFile('fonts/el-messiri-arabic-600-normal.woff2'), weight: '600', unicodeRange: ARABIC });
const SERIF = '"Aref Ruqaa",Georgia,serif', SANS = '"El Messiri",system-ui,sans-serif';
const hold = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const glide = Easing.bezier(.62, .02, .2, 1), out = Easing.bezier(.2, .8, .2, 1);
const ramp = (f, a, b, x = 0, y = 1, easing = glide) => interpolate(f, [a, b], [x, y], { ...hold, easing });
const S = Object.fromEntries(SCENES.map(s => [s.id, s]));
const STAR = 'M0-10L2.9-7.1 7.1-7.1 7.1-2.9 10 0 7.1 2.9 7.1 7.1 2.9 7.1 0 10-2.9 7.1-7.1 7.1-7.1 2.9-10 0-7.1-2.9-7.1-7.1-2.9-7.1Z';
const ARCH = 'M14 274V132C4 118 3 98 12 80C28 48 74 42 100 6C126 42 172 48 188 80C197 98 196 118 186 132V274Z';
export const Lang = React.createContext('en');
const useT = () => { const lang = React.useContext(Lang); return s => WORDS[lang]?.[s] ?? s; };
const useLook = () => { const { width, height } = useVideoConfig(); return { W: width, H: height, tall: height > width }; };

/* ---------- Behind everything ---------- */
const Background = () => {
  const f = useCurrentFrame(), { W, H } = useLook();
  // Three colours drift slowly and change with the scene, with a faint zellige lattice over them
  const mix = n => {
    const keys = [], cols = [];
    COLOURS.forEach((s, i) => { if (!i) { keys.push(-1); cols.push(s.bg[n]); } else { keys.push(s.at - 12, s.at + 14); cols.push(COLOURS[i - 1].bg[n], s.bg[n]); } });
    return interpolateColors(f, keys, cols);
  };
  const a = f / 170, blob = (x, y, r, color, o) => <div style={{ position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', opacity: o, background: `radial-gradient(circle, ${color} 0%, transparent 68%)` }} />;
  const big = Math.max(W, H);
  return <AbsoluteFill style={{ background: mix(0) }}>
    {blob(W * (.22 + .07 * Math.sin(a)), H * (.86 + .05 * Math.cos(a * 1.3)), big * .52, mix(2), .75)}
    {blob(W * (.84 + .06 * Math.cos(a * .9)), H * (.14 + .06 * Math.sin(a * 1.1)), big * .44, mix(2), .5)}
    {blob(W * (.55 + .1 * Math.sin(a * .7)), H * .5, big * .4, mix(1), .8)}
    <svg width="100%" height="100%" style={{ position: 'absolute', opacity: .1 }}>
      <defs><pattern id="tiles" width="96" height="96" patternUnits="userSpaceOnUse" patternTransform={`translate(${-f * .35} ${f * .2})`}><g transform="translate(48 48) scale(4.8)" fill="none" stroke={C.amber} strokeWidth=".32"><path d={STAR} /><path d={STAR} transform="scale(.5)" /></g></pattern></defs>
      <rect width="100%" height="100%" fill="url(#tiles)" />
    </svg>
  </AbsoluteFill>;
};

/* ---------- Words: each one rises into its own line; *these* get a saffron line under them ---------- */
const Words = ({ text, start, end, size, color, mark = C.amber, align = 'left' }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = useT();
  let strong = false;
  const words = t(text).split(' ').map(w => { const on = strong || w.startsWith('*'); strong = on && !/\*[.,]?$/.test(w.slice(1)); return { w: w.replaceAll('*', ''), on }; });
  const groups = []; for (const w of words) { const g = groups.at(-1); if (g && g.on === w.on) g.list.push(w.w); else groups.push({ on: w.on, list: [w.w] }); }
  let n = 0;
  const line = ramp(f, start + 4 + words.length * 2.5, start + 26 + words.length * 2.5, 0, 1);
  return <div dir={React.useContext(Lang) === 'ar' ? 'rtl' : 'ltr'} style={{ font: `700 ${size}px/1.14 ${SERIF}`, color, textAlign: align, textWrap: 'balance', opacity: ramp(f, end - 10, end, 1, 0, Easing.linear), transform: `translateY(${ramp(f, end - 12, end, 0, -34, Easing.in(Easing.cubic))}px)` }}>
    {groups.map((g, i) => {
      const inner = g.list.map((w, j) => {
        const p = spring({ frame: f - start - n++ * 2.5, fps, config: { damping: 200, mass: .7 } });
        return <React.Fragment key={j}><span style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', padding: '0 .06em .32em', margin: '0 -.06em -.32em' }}><span style={{ display: 'inline-block', transform: `translateY(${(1 - p) * 135}%)` }}>{w}</span></span>{j < g.list.length - 1 ? ' ' : ''}</React.Fragment>;
      });
      return <React.Fragment key={i}>{i ? ' ' : ''}{g.on ? <span style={{ backgroundImage: `linear-gradient(${mark},${mark})`, backgroundRepeat: 'no-repeat', backgroundPosition: '0 94%', backgroundSize: `${line * 100}% ${Math.round(size * .07)}px` }}>{inner}</span> : inner}</React.Fragment>;
    })}
  </div>;
};
const Text = ({ children, start, end, size, color, align = 'left' }) => {
  const f = useCurrentFrame(), t = useT(), p = ramp(f, start, start + 22, 0, 1, out);
  return <div style={{ font: `600 ${size}px/1.4 ${SANS}`, color, textAlign: align, textWrap: 'balance', opacity: p * ramp(f, end - 12, end - 2, 1, 0, Easing.linear), transform: `translateY(${(1 - p) * 26}px)` }}>{t(children)}</div>;
};

/* ---------- The phone ---------- */
const Shell = ({ h, children, style }) => {
  const k = h / 844, w = 390 * k, edge = 13 * k;
  return <div style={{ position: 'absolute', width: w + 2 * edge, height: h + 2 * edge, left: -w / 2 - edge, top: -h / 2 - edge, borderRadius: 58 * k, background: 'linear-gradient(145deg,#2A4468,#0A1B30 40%,#0A1B30 65%,#33507A)', boxShadow: `0 ${50 * k}px ${110 * k}px rgb(20 10 5/.38), 0 ${10 * k}px ${26 * k}px rgb(20 10 5/.26), inset 0 0 0 ${1.5 * k}px rgb(251 246 238/.24)`, ...style }}>
    <div style={{ position: 'absolute', left: edge, top: edge, width: w, height: h, borderRadius: 46 * k, overflow: 'hidden', background: C.parchment }}>{children}</div>
  </div>;
};
const Shot = ({ clip, frame, up = 0 }) => {
  const lang = React.useContext(Lang), info = CLIPS[lang][clip], n = Math.max(0, Math.min(info.frames - 1, Math.round(frame)));
  return <AbsoluteFill style={{ transform: `translateY(${up}%)` }}>
    <Img src={staticFile(`clips/${lang}/${clip}/${String(n).padStart(4, '0')}.jpg`)} style={{ width: '100%', height: '100%' }} />
    {info.taps.map(([at, x, y], i) => { // where the finger touched
      const t = frame - at + 7; if (t < 0 || t > 24 || !at) return null;
      const size = interpolate(t, [0, 7, 24], [90, 46, 130], hold), o = interpolate(t, [0, 5, 9, 24], [0, .8, .75, 0], hold);
      return <div key={i} style={{ position: 'absolute', left: `${x / 3.9}%`, top: `${y / 8.44}%`, width: size, height: size, margin: -size / 2, borderRadius: '50%', opacity: o, background: 'rgb(224 122 34/.5)', border: `3px solid ${C.ivory}`, boxShadow: '0 2px 12px rgb(13 36 62/.4)' }} />;
    })}
  </AbsoluteFill>;
};

// Where the phone stands in every scene; it glides from one place to the next
const poses = ({ W, H, tall }) => {
  const base = tall ? { x: W / 2, y: H * .625, s: 1, ry: 0, rz: 0 } : { x: W / 2, y: H / 2, s: 1, ry: 0, rz: 0 };
  const gone = { ...base, y: H * 1.75 };
  const list = [[0, { ...base, ...(tall ? {} : { x: W * .73 }) }], [S.logo.at - 4, gone]];
  for (const s of SCENES) {
    if (s.clip) list.push([s.at + ({ map: -6, passport: 9 }[s.id] || 0), { ...base, x: tall ? W / 2 : W / 2 + s.side * W * .235, ry: -s.side * (tall ? 5 : 9), rz: s.side * (tall ? .6 : 1.2) }]);
    else if (s.id !== 'hook' && s.id !== 'logo') list.push([s.at - 6, gone]);
  }
  return list;
};
const Phone = () => {
  const f = useCurrentFrame(), look = useLook(), { H, tall } = look, list = poses(look);
  let p = list[0][1];
  for (const [at, to] of list.slice(1)) { const t = ramp(f, at, at + 28); p = Object.fromEntries(Object.keys(to).map(k => [k, p[k] + (to[k] - p[k]) * t])); }
  if (p.y > H * 1.7) return null;
  const h = tall ? H * .655 : H * .86, shown = SCENES.filter(s => s.clip && f >= s.at - 8);
  const s = shown.at(-1), before = shown.at(-2);
  const play = s => s.from + Math.max(0, f - s.at) * (s.speed || 1);
  const rise = f < S.logo.at + 30 ? ramp(f, 0, 26, H * .9, 0, out) : 0;
  return <AbsoluteFill style={{ perspective: 2200 }}>
    <div style={{ position: 'absolute', left: p.x, top: p.y + rise + Math.sin(f / 26) * 7, transform: `rotateY(${p.ry + Math.sin(f / 48) * 1.6}deg) rotateZ(${p.rz}deg) scale(${p.s})` }}>
      <Shell h={h}>
        {!s ? <Feed h={h} /> : <>
          {before && f < s.at + 18 && before.clip !== s.clip ? <Shot clip={before.clip} frame={play(before)} up={ramp(f, s.at - 8, s.at + 18, 0, -30)} /> : null}
          <Shot clip={s.clip} frame={play(s)} up={before && before.clip !== s.clip ? ramp(f, s.at - 8, s.at + 18, 100, 0) : 0} />
        </>}
      </Shell>
    </div>
  </AbsoluteFill>;
};
// An endless feed of empty cards: no real site, just the feeling
const Feed = ({ h }) => {
  const f = useCurrentFrame(), k = h / 844, y = 5200 * ramp(f, 8, 104, 0, 1, Easing.bezier(.45, 0, .5, 1)), tones = ['#E3D2BF', '#DCC6B0', '#E8D9C8', '#D6C3B4', '#E1CDB4'];
  return <AbsoluteFill style={{ background: C.ivory }}><div style={{ transform: `scale(${k}) translateY(${-y}px)`, transformOrigin: '0 0', width: 390, padding: '46px 16px' }}>
    {Array.from({ length: 19 }, (_, i) => <div key={i} style={{ height: 306, marginBottom: 18, padding: 14, borderRadius: 20, background: '#fff', boxShadow: '0 2px 10px rgb(13 36 62/.1)' }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><i style={{ width: 34, height: 34, borderRadius: 17, background: tones[(i + 2) % 5] }} /><i style={{ width: 120 + i * 23 % 70, height: 11, borderRadius: 6, background: '#E6DCD0' }} /></div>
      <div style={{ height: 186, margin: '12px 0', borderRadius: 14, background: `linear-gradient(150deg,${tones[i % 5]},${tones[(i + 3) % 5]})` }} />
      <div style={{ width: '86%', height: 11, borderRadius: 6, background: '#E6DCD0' }} /><div style={{ width: `${40 + i * 17 % 35}%`, height: 11, marginTop: 9, borderRadius: 6, background: '#EEE6DC' }} />
    </div>)}
  </div></AbsoluteFill>;
};

/* ---------- The arch ---------- */
const Arch = ({ start, width }) => {
  const f = useCurrentFrame() - start, line = ramp(f, 0, 30), fill = ramp(f, 14, 32, 0, 1, Easing.linear);
  return <svg viewBox="0 0 200 280" width={width} style={{ overflow: 'visible', filter: 'drop-shadow(0 18px 30px rgb(13 36 62/.2))' }}>
    <defs><pattern id="band" width="16" height="16" patternUnits="userSpaceOnUse"><path d={STAR} transform="translate(8 8) scale(.72)" fill="none" stroke={C.ivory} strokeWidth=".8" opacity=".75" /></pattern></defs>
    <path d={ARCH} fill={C.teal} fillOpacity={fill} stroke={C.navy} strokeWidth="2" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - line} /><path d={ARCH} fill="url(#band)" opacity={fill} />
    <path d={ARCH} fill={C.ivory} opacity={fill} transform="translate(100 150) scale(.8) translate(-100 -150)" />
    <g transform={`translate(100 102) rotate(${ramp(f, 12, 46, -90, 0)}) scale(${ramp(f, 12, 44, 0, 2.8)})`}><path d={STAR} fill="none" stroke={C.rust} strokeWidth=".55" /><circle r="2.1" fill={C.amber} /></g>
    <text x="100" y={156 + ramp(f, 22, 44, 14, 0, out)} opacity={ramp(f, 22, 40, 0, 1, Easing.linear)} textAnchor="middle" fill={C.navy} style={{ font: `700 28px ${SERIF}`, letterSpacing: .5 }}>Morocco</text>
    <text x="100" y={193 + ramp(f, 22, 44, 14, 0, out)} opacity={ramp(f, 22, 40, 0, 1, Easing.linear)} textAnchor="middle" fill={C.navy} style={{ font: `700 42px ${SERIF}`, letterSpacing: .5 }}>Spots</text>
    <path d="M66 206h26M108 206h26M100 200l6 6-6 6-6-6z" fill="none" stroke={C.navy} opacity={ramp(f, 30, 46, 0, 1, Easing.linear)} />
  </svg>;
};
const Logo = () => {
  const f = useCurrentFrame(), { tall } = useLook(), { at, len } = S.logo, end = at + len;
  if (f < at || f > end + 24) return null;
  const go = ramp(f, end - 14, end + 14, 0, 1, Easing.in(Easing.cubic));
  return <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', gap: 44, padding: 70, transform: `translateY(${-go * 110}%)` }}>
    <Arch start={at + 6} width={tall ? 380 : 270} />
    <Words text="Discover the *secret side* of Morocco" start={at + 34} end={end + 60} size={tall ? 92 : 82} color={C.navy} align="center" />
  </AbsoluteFill>;
};

// What people do today: it appears, then a line goes through it and the better way follows
const Old = ({ text, start, end, size, color, line }) => {
  const f = useCurrentFrame(), t = useT(), p = ramp(f, start, start + 12, 0, 1, out), cut = ramp(f, start + 20, start + 32, 0, 1, Easing.inOut(Easing.cubic));
  return <div style={{ opacity: p * (1 - .12 * cut) * ramp(f, end - 12, end - 2, 1, 0, Easing.linear), transform: `translateY(${(1 - p) * 24}px)` }}>
    <span style={{ position: 'relative', display: 'inline-block', font: `600 ${size}px/1.25 ${SANS}`, color, whiteSpace: 'nowrap' }}>{t(text)}
      <i style={{ position: 'absolute', left: -8, right: -8, top: '50%', height: Math.round(size * .075), borderRadius: 9, background: line, transform: `scaleX(${cut}) rotate(-1deg)`, transformOrigin: '0 50%' }} /></span>
  </div>;
};

/* ---------- Titles beside the phone ---------- */
const Titles = () => {
  const f = useCurrentFrame(), { W, tall } = useLook();
  return SCENES.filter(s => s.clip && f >= s.at && f <= s.at + s.len).map(s => {
    const dark = s.bg[0] !== C.parchment, color = dark ? C.ivory : C.navy, end = s.at + s.len, box = tall ? { left: 70, right: 70, top: 120, height: 400, alignItems: 'center' } : { top: 0, bottom: 0, width: W * .43, [s.side > 0 ? 'left' : 'right']: W * .065 };
    return <div key={s.id} style={{ position: 'absolute', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: tall ? 22 : 30, ...box }}>
      {s.old ? <Old text={s.old} start={s.at + 8} end={end} size={tall ? 60 : 60} color={color} line={dark ? '#F2A03D' : C.rust} /> : null}
      <Words text={s.title} start={s.at + 32} end={end} size={tall ? 108 : 122} color={color} mark={dark ? '#F2A03D' : C.amber} align={tall ? 'center' : 'left'} />
      {s.text ? <Text start={s.at + 46} end={end} size={tall ? 46 : 46} color={color} align={tall ? 'center' : 'left'}>{s.text}</Text> : null}
    </div>;
  });
};

const Hook = () => {
  const f = useCurrentFrame(), { W, tall } = useLook(), end = S.hook.len;
  if (f > end) return null;
  return <div style={{ position: 'absolute', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 24, ...(tall ? { left: 70, right: 70, top: 120, height: 400 } : { left: W * .065, top: 0, bottom: 0, width: W * .5 }) }}>
    <Words text="Tired of scrolling *social media*" start={10} end={end} size={tall ? 92 : 108} color={C.navy} align={tall ? 'center' : 'left'} />
    <Words text="for a beautiful, *secret* place to visit?" start={40} end={end} size={tall ? 66 : 76} color={C.rust} align={tall ? 'center' : 'left'} />
  </div>;
};

/* ---------- Three phones ---------- */
const Trio = () => {
  const f = useCurrentFrame(), { W, H, tall } = useLook(), { fps } = useVideoConfig(), { at, len, title } = S.trio, end = at + len, t = useT();
  if (f < at || f > end + 26) return null;
  const names = [['near', 'Near me', 'On foot'], ['advice', 'Travel advice', 'Stay safe'], ['ideas', 'Ideas', 'Add yours']];
  const h = tall ? 790 : 640, away = ramp(f, end - 12, end + 18, 0, 1, Easing.in(Easing.cubic));
  return <AbsoluteFill>
    <div style={{ position: 'absolute', left: 60, right: 60, top: tall ? 170 : 62 }}><Words text={title} start={at + 8} end={end} size={tall ? 92 : 84} color={C.navy} align="center" /></div>
    {names.map(([clip, name, text], i) => {
      const p = spring({ frame: f - at - 10 - i * 7, fps, config: { damping: 24, mass: .9 } });
      const x = tall ? [W * .27, W * .73, W * .5][i] : W * (.2 + .3 * i), y = tall ? [H * .43, H * .43, H * .79][i] : H * .53;
      const k = tall ? .82 : 1, start = at + 24 + i * 8;
      return <div key={clip} style={{ position: 'absolute', left: x, top: y + (1 - p) * H * .8 + away * H * 1.1 + Math.sin(f / 26 + i * 2) * 6, transform: `rotate(${(tall ? [-2, 2, 0][i] : (i - 1) * 1.6) * p}deg)`, zIndex: i === 2 && tall ? 2 : 1 }}>
        <div style={{ transform: `scale(${k})` }}><Shell h={h}><Shot clip={clip} frame={Math.max(1, f - at - 14)} /></Shell></div>
        <div style={{ position: 'absolute', left: -230, width: 460, top: h * k / 2 - (tall ? 100 : 4), textAlign: 'center' }}>
          <div style={{ display: 'inline-block', padding: '16px 28px 14px', borderRadius: 26, background: C.navy, color: C.ivory, boxShadow: '0 12px 30px rgb(13 36 62/.35)', opacity: ramp(f, start, start + 10, 0, 1, Easing.linear), transform: `translateY(${ramp(f, start, start + 20, 40, 0, out)}px)` }}>
            <div style={{ font: `700 36px/1.2 ${SERIF}` }}>{t(name)}</div><div style={{ font: `600 23px/1.3 ${SANS}` }}>{t(text)}</div>
          </div>
        </div>
      </div>;
    })}
  </AbsoluteFill>;
};

/* ---------- Six facts. The wide film is also the one on the Google Play page, where "free" and "coming soon" do not belong ---------- */
const FACTS = [
  ['Works without internet', 'It is all on your phone.', 'M-6-10H6V10H-6ZM-2 7H2M-3-4L3 2M3-4L-3 2', C.teal],
  ['No account', 'Your places stay with you.', 'M0-10L8-6V0C8 5 4 8 0 10-4 8-8 5-8 0V-6ZM-3.500 0L-1 2.500 4-3', C.navy],
  ['Four languages', 'English, Français, Español, العربية.', 'M-9 8.500V-6.500H9V5H-4.500ZM-5-2.500H5M-5 1H2', C.rust],
  ['Checked by people', 'Every new place.', 'M-9 1L-3 7 9-6', C.amber],
  ['Free', 'Not made for money.', 'M0 9C-14 0-8-9 0-3 8-9 14 0 0 9Z', C.rust],
  ['Coming later', 'An AI helper.', STAR, C.teal],
];
const Facts = () => {
  const f = useCurrentFrame(), { tall } = useLook(), { fps } = useVideoConfig(), { at, len, title } = S.facts, end = at + len, t = useT();
  if (f < at || f > end) return null;
  return <AbsoluteFill style={{ padding: tall ? '0 64px' : '0 130px', justifyContent: 'center', gap: tall ? 60 : 50 }}>
    <Words text={tall ? title : '*No adverts*'} start={at + 8} end={end} size={92} color={C.navy} align="center" />
    <div style={{ display: 'grid', gridTemplateColumns: tall ? '1fr 1fr' : '1fr 1fr 1fr', gap: 28 }}>
      {(tall ? FACTS : FACTS.map(x => x[0] === 'Free' ? ['A personal project', 'Made to share Morocco.', x[2], x[3]] : x)).map(([name, text, d, color], i) => {
        const p = spring({ frame: f - at - 18 - i * 5, fps, config: { damping: 22, mass: .8 } }), q = ramp(f, end - 16 + i, end - 4 + i, 0, 1, Easing.in(Easing.cubic));
        return <div key={name} style={{ padding: tall ? '34px 30px 32px' : '34px 36px', minHeight: tall ? 330 : 268, borderRadius: 34, background: C.ivory, boxShadow: '0 2px 4px rgb(13 36 62/.08), 0 20px 46px rgb(13 36 62/.13)', color: C.navy, opacity: Math.min(1, p * 1.6) * (1 - q), transform: `translateY(${(1 - p) * 130 - q * 60}px) scale(${.92 + .08 * p})` }}>
          <svg viewBox="-16 -16 32 32" width="84" style={{ marginBottom: 16 }}><path d={STAR} transform="scale(1.55)" fill={color} /><path d={d} transform="scale(.72)" fill="none" stroke={C.ivory} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - ramp(f, at + 32 + i * 5, at + 56 + i * 5)} /></svg>
          <div style={{ font: `700 ${tall ? 40 : 42}px/1.15 ${SERIF}` }}>{t(name)}</div>
          <div style={{ font: `600 ${tall ? 28 : 27}px/1.35 ${SANS}`, marginTop: 8 }}>{t(text)}</div>
        </div>;
      })}
    </div>
  </AbsoluteFill>;
};

/* ---------- The end: the landscape of the start page rises, with its people ---------- */
const FOLK = [['palm.png', .07, 1.28], ['palms.png', .92, 1.36], ['fig-amazigh.svg', .2, 1], ['fig-djellaba.svg', .39, 1.04], ['fig-kaftan.svg', .58, 1.01], ['camel.png', .79, .9]];
const End = () => {
  const f = useCurrentFrame(), { W, H, tall } = useLook(), { fps } = useVideoConfig(), { at } = S.end;
  if (f < at - 10) return null;
  const up = ramp(f, at - 10, at + 30), size = tall ? 270 : 215;
  return <AbsoluteFill>
    <AbsoluteFill style={{ transform: `translateY(${(1 - up) * 70}%)`, WebkitMaskImage: `linear-gradient(transparent ${tall ? 56 : 48}%,#000 ${tall ? 70 : 72}%)` }}><Img src={staticFile(`scene-${tall ? 'tall' : 'wide'}.svg`)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></AbsoluteFill>
    {FOLK.map(([name, x, k], i) => { const p = spring({ frame: f - at - 16 - i * 4, fps, config: { damping: 17, mass: .8 } }), w = tall ? W : 1240; return <Img key={name} src={staticFile('things/' + name)} style={{ position: 'absolute', height: size * k, left: (W - w) / 2 + w * x, bottom: tall ? 190 : 60, transformOrigin: '50% 100%', transform: `translateX(-50%) translateY(${(1 - p) * 420}px) rotate(${Math.sin(f / 24 + i * 1.7) * 1.2}deg)`, opacity: Math.min(1, p * 2) }} />; })}
    <div style={{ position: 'absolute', left: 60, right: 60, top: tall ? 190 : 50, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: tall ? 34 : 14 }}>
      <Arch start={at + 14} width={tall ? 340 : 196} />
      <Words text="Discover the *secret side* of Morocco" start={at + 44} end={TOTAL + 90} size={tall ? 86 : 68} color={C.navy} align="center" />
      <Text start={at + 72} end={TOTAL + 90} size={tall ? 44 : 34} color={C.navy} align="center">{tall ? 'Coming soon to Google Play' : 'In English, French, Spanish and Arabic'}</Text>
    </div>
    <div style={{ position: 'absolute', left: 50, right: 50, bottom: tall ? 60 : 16 }}><Text start={at + 72} end={TOTAL + 90} size={tall ? 22 : 18} color={C.ivory} align="center">Photo authors: github.com/abdo0620/khfi, file CREDITS.md. Map data: OpenStreetMap contributors, Overture Maps Foundation.</Text></div>
  </AbsoluteFill>;
};

export const Film = ({ lang = 'en' }) => {
  const f = useCurrentFrame();
  return <Lang.Provider value={lang}><AbsoluteFill style={{ background: C.parchment }}>
    <Background /><Titles /><Hook /><Logo /><Trio /><Facts /><End /><Phone />
    <Audio src={staticFile('music.wav')} volume={.9} />
    <AbsoluteFill style={{ background: C.parchment, opacity: ramp(f, 0, 8, 1, 0, Easing.linear) }} />
  </AbsoluteFill></Lang.Provider>;
};

/* ---------- Pictures for the Google Play page ---------- */
export const SHOTS = [ // clip, filmed frame (negative: counted from the end), title, colours, objects at the left and right
  ['journey', 212, 'Discover the *secret side* of Morocco', '#10284A', '#2F77AE', ['palm', 430], ['camel', 330]],
  ['journey', 302, 'Choose a region, then *a city*', '#8A4A12', '#E09A4C', ['fig-djellaba', 420], ['palms', 430]],
  ['journey', 438, '76 *hidden gems*, marked in gold', '#6E1C13', '#CB4F38', ['lantern', 420], ['clay-tagine', 270]],
  ['choose', 50, 'Choose *what to do*', '#8A4A12', '#E09A4C', ['fig-djellaba', 420], ['oranges', 170]],
  ['move', 24, 'Taxis, buses, trains: *made simple*', '#004B60', '#0E9DB6', ['fig-kaftan', 420], ['palms', 430]],
  ['journey', 475, 'Know it *before you go*', '#10284A', '#2F77AE', ['blue-boat', 210], ['gull', 230]],
  ['plan', -1, 'A *trip plan* for every day', '#8A4A12', '#E09A4C', ['fig-amazigh', 420], ['teapot', 260]],
  ['search', -60, 'Search in *your own words*', '#004B60', '#0E9DB6', ['surfboard', 440], ['flamingo', 330]],
];
const Thing = ({ name, h, x, y, turn = 0, flip }) => <Img src={staticFile(`things/${name}.${name.startsWith('fig-') ? 'svg' : 'png'}`)} style={{ position: 'absolute', left: x, bottom: y, height: h, transform: `translateX(-50%) rotate(${turn}deg)${flip ? ' scaleX(-1)' : ''}`, filter: 'drop-shadow(0 14px 18px rgb(20 10 5/.35))' }} />;
export const StoreShot = ({ lang = 'en', n = 0 }) => {
  const { W, H } = useLook(), [clip, at, title, deep, glow, left, right] = SHOTS[n], frames = CLIPS[lang][clip].frames;
  return <Lang.Provider value={lang}><AbsoluteFill style={{ background: `radial-gradient(circle at 20% 95%,${glow},transparent 62%),radial-gradient(circle at 88% 8%,${glow},transparent 46%),${deep}` }}>
    <svg width="100%" height="100%" style={{ position: 'absolute', opacity: .13 }}><defs><pattern id="t" width="120" height="120" patternUnits="userSpaceOnUse"><path d={STAR} transform="translate(60 60) scale(6)" fill="none" stroke={C.ivory} strokeWidth=".3" /></pattern></defs><rect width="100%" height="100%" fill="url(#t)" /></svg>
    <div style={{ position: 'absolute', left: 60, right: 60, top: 40, height: 290, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Words text={title} start={-90} end={999} size={92} color={C.ivory} mark="#F2A03D" align="center" /></div>
    <div style={{ position: 'absolute', left: W / 2, top: 360 + 750 }}><Shell h={1500}><Shot clip={clip} frame={at < 0 ? frames + at : at} /></Shell></div>
    <Thing name={left[0]} h={left[1]} x={112} y={34} /><Thing name={right[0]} h={right[1]} x={W - 118} y={34} />
  </AbsoluteFill></Lang.Provider>;
};
export const Feature = ({ lang = 'en' }) => <Lang.Provider value={lang}><AbsoluteFill style={{ background: C.parchment }}>
  <AbsoluteFill style={{ WebkitMaskImage: 'linear-gradient(transparent 26%,#000 62%)' }}><Img src={staticFile('scene-wide.svg')} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 100%' }} /></AbsoluteFill>
  <Thing name="palm" h={250} x={70} y={22} /><Thing name="fig-amazigh" h={176} x={168} y={20} /><Thing name="fig-djellaba" h={182} x={262} y={16} />
  <Thing name="fig-kaftan" h={178} x={770} y={16} /><Thing name="camel" h={168} x={886} y={18} /><Thing name="palms" h={262} x={972} y={24} />
  <div style={{ position: 'absolute', left: 60, right: 60, top: 18, display: 'flex', flexDirection: 'column', alignItems: 'center' }}><div style={{ order: 2, marginTop: 8 }}><Arch start={-90} width={196} /></div><Words text="Discover the *secret side* of Morocco" start={-90} end={999} size={50} color={C.navy} align="center" /></div>
</AbsoluteFill></Lang.Provider>;
