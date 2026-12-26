import en from '../public/clips/en.json';
import fr from '../public/clips/fr.json';
import es from '../public/clips/es.json';
export const CLIPS = { en, fr, es };

export const C = { parchment: '#F6E9DA', ivory: '#FBF6EE', navy: '#0D243E', teal: '#007A94', rust: '#A83728', amber: '#E07A22' };
// Every length is a whole number of beats: 18 frames each. `side` is where the phone stands on a wide screen.
// `from` is the first filmed frame shown, `speed` how fast the film runs, `bg` the colours behind it.
const DAY = [C.parchment, '#FBF3E8', '#F3D9BF'], tint = (deep, glow) => [deep, deep, glow];
export const SCENES = [
  { id: 'hook', len: 108, bg: DAY },
  { id: 'logo', len: 90, bg: DAY },
  { id: 'map', len: 90, clip: 'journey', from: 64, side: 1, bg: DAY, title: 'All of Morocco on *one map*', text: 'Eight regions, from the North to the Sahara.' },
  { id: 'regions', len: 162, clip: 'journey', from: 154, side: -1, bg: tint('#8A4A12', '#E09A4C'), title: 'Choose a region, then *a city*', text: 'Each one has its own landscape, people and crafts.' },
  { id: 'gems', len: 126, clip: 'journey', from: 316, side: 1, bg: tint('#10284A', '#2F77AE'), title: '76 *hidden gems*, marked in gold', text: 'And more than 1,200 places and hotels to choose from.' },
  { id: 'place', len: 108, clip: 'journey', from: 448, side: -1, bg: tint('#10284A', '#2F77AE'), title: 'Know it *before you go*', text: 'What to do, a video, the history and the way there.' },
  { id: 'choose', len: 108, clip: 'choose', from: 0, side: 1, bg: DAY, title: 'Choose *what to do*', text: 'Quad, surf, camels, balloons, hammams and more.' },
  { id: 'move', len: 144, clip: 'move', from: 0, side: -1, bg: tint('#004B60', '#0E9DB6'), title: 'Find the taxi and *its route*', text: 'More than 300 taxi stations, with prices and buses too.' },
  { id: 'add', len: 108, clip: 'add', from: 0, side: 1, bg: tint('#8A4A12', '#E09A4C'), title: '*You* make it better', text: 'Add taxis, their routes and places. Our team checks them.' },
  { id: 'search', len: 126, clip: 'search', from: 0, speed: 1.25, side: -1, bg: DAY, title: 'Search in *your own words*', text: 'Try “quiet beach”, “buy a carpet” or “romantic sunset”.' },
  { id: 'plan', len: 180, clip: 'plan', from: 0, speed: 1.55, side: 1, bg: tint('#6E1C13', '#CB4F38'), title: 'Seven questions. A\u00a0plan for *every day*.', text: 'With a well-placed hotel for each night.' },
  { id: 'trio', len: 126, bg: DAY, title: 'Help, *wherever you are*' },
  { id: 'passport', len: 108, clip: 'passport', from: 0, side: -1, bg: tint('#004B60', '#0E9DB6'), title: 'Collect stamps. Take *challenges*.', text: 'Your Morocco passport fills with colour as you travel.' },
  { id: 'facts', len: 108, bg: DAY, title: 'Simple, private and *free*' },
  { id: 'end', len: 144, bg: DAY },
];
let at = 0;
for (const s of SCENES) { s.at = at; at += s.len; }
export const TOTAL = at;
// The colours change with the scene, and with each region pressed inside the regions scene
export const COLOURS = SCENES.flatMap(s => s.id !== 'regions' ? [s] : [s, { at: s.at + 60, bg: tint('#6E1C13', '#CB4F38') }, { at: s.at + 114, bg: tint('#10284A', '#2F77AE') }]);
