import en from '../public/clips/en.json';
import fr from '../public/clips/fr.json';
import es from '../public/clips/es.json';
import ar from '../public/clips/ar.json';
export const CLIPS = { en, fr, es, ar };

export const C = { parchment: '#F6E9DA', ivory: '#FBF6EE', navy: '#0D243E', teal: '#007A94', rust: '#A83728', amber: '#E07A22' };
// Every length is a whole number of beats: 18 frames each. `side` is where the phone stands on a wide screen.
// `from` is the first filmed frame shown, `speed` how fast the film runs, `bg` the colours behind it.
const DAY = [C.parchment, '#FBF3E8', '#F3D9BF'], tint = (deep, glow) => [deep, deep, glow];
export const SCENES = [
  { id: 'hook', len: 108, bg: DAY },
  { id: 'logo', len: 90, bg: DAY },
  { id: 'map', len: 90, clip: 'journey', from: 64, side: 1, bg: DAY, old: "Ten different websites", title: "All Morocco. *One map*." },
  { id: 'regions', len: 162, clip: 'journey', from: 154, side: -1, bg: tint('#8A4A12', '#E09A4C'), old: "Long travel blogs", title: "Tap *a city*", text: "See what is there." },
  { id: 'gems', len: 126, clip: 'journey', from: 316, side: 1, bg: tint('#10284A', '#2F77AE'), old: "The same famous places", title: "Find *secret places*", text: "76 gold stars." },
  { id: 'place', len: 108, clip: 'journey', from: 448, side: -1, bg: tint('#10284A', '#2F77AE'), old: "Going without knowing", title: "*See it* before you go", text: "Photos, video, how to get there." },
  { id: 'choose', len: 108, clip: 'choose', from: 0, side: 1, bg: DAY, old: "Hours of searching", title: "Find *things to do*", text: "Quad, surf, camels." },
  { id: 'move', len: 144, clip: 'move', from: 0, speed: 1.22, side: -1, bg: tint('#004B60', '#0E9DB6'), old: "Asking in the street", title: "Find *your ride*", text: "Taxi, bus, train, tram, boat." },
  { id: 'add', len: 108, clip: 'add', from: 0, speed: 1.45, side: 1, bg: tint('#8A4A12', '#E09A4C'), old: "Good places missing on maps", title: "*You* add them", text: "Our team checks." },
  { id: 'search', len: 126, clip: 'search', from: 0, speed: 1.25, side: -1, bg: DAY, old: "You need the exact name", title: "Just say *what you want*", text: "“Quiet beach”" },
  { id: 'plan', len: 180, clip: 'plan', from: 0, speed: 1.55, side: 1, bg: tint('#6E1C13', '#CB4F38'), old: "Days of planning", title: "Get *your trip plan*", text: "Seven quick questions." },
  { id: 'trio', len: 126, bg: DAY, title: 'Help *near you*' },
  { id: 'passport', len: 108, clip: 'passport', from: 0, side: -1, bg: tint('#004B60', '#0E9DB6'), old: "Just another list", title: "Collect *stamps*", text: "Your trip is a game." },
  { id: 'facts', len: 108, bg: DAY, title: 'Free. *No adverts*.' },
  { id: 'end', len: 144, bg: DAY },
];
let at = 0;
for (const s of SCENES) { s.at = at; at += s.len; }
export const TOTAL = at;
// The colours change with the scene, and with each region pressed inside the regions scene
export const COLOURS = SCENES.flatMap(s => s.id !== 'regions' ? [s] : [s, { at: s.at + 60, bg: tint('#6E1C13', '#CB4F38') }, { at: s.at + 114, bg: tint('#10284A', '#2F77AE') }]);
