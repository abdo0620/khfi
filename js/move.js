// Getting around: how each kind of transport works, how to pay, and where to take it. The places are in js/transport.js.
// Written by hand and checked in December 2026 (sources at the end). Prices are only examples: look at them again every few months.
window.KhfiMove = (() => {
  const C = window.KhfiCity, P = window.KhfiPlan, { el, km, long } = C, { t: T, number } = window.KhfiLang;
  // The colour of the small taxis, where we are sure of it.
  const COLOUR = { Casablanca: 'red', Rabat: 'blue', Agadir: 'orange', Taghazout: 'orange', Essaouira: 'blue', Chefchaouen: 'blue', Marrakech: 'beige', Tangier: 'turquoise', Meknes: 'blue', Fes: 'red', Asilah: 'red' };
  const SAID = { red: 'Here they are red.', blue: 'Here they are blue.', orange: 'Here they are orange.', beige: 'Here they are beige or yellow.', turquoise: 'Here they are light blue.' };
  const RIDE = ['Marrakech', 'Casablanca', 'Rabat', 'Tangier', 'Fes', 'Agadir'];
  const WAYS = {
    petit: { name: 'Small taxi', also: 'Petit taxi', pic: 'taxi-plain', lead: 'For trips inside one city. It takes three passengers at most.',
      how: ['Stop one in the street with your hand.', 'It may already carry someone going the same way. That is normal.', 'It may not leave the city. For another town, take a big taxi.'],
      pay: ['Ask for the meter when you get in: “compteur, afak”.', 'If the driver refuses, agree the price first, or take the next one.', 'Pay in cash at the end. Keep coins and small notes.', 'At night, from about 8 pm to 6 am, the price goes up by half. That is legal.'],
      price: 'A ride costs at least about 7 dirhams by day and 10 at night. Many city trips cost 10 to 25.' },
    grand: { name: 'Big taxi', also: 'Grand taxi', pic: 'grand-white', pic2: 'grand-cream', lead: 'The big white or cream taxis. They drive between towns and from airports.',
      how: ['Go to the rank and say the name of your town.', 'It has six seats and leaves when they are full. There is no timetable.', 'In a hurry? Pay for the empty seats too, and it leaves at once.', 'Go in the morning. In the evening few taxis fill up.'],
      pay: ['Each seat has a fixed price. Ask another passenger what it costs.', 'Pay in cash, with small notes.', 'If you want the whole car, agree the price before you get in.', 'At airports, read the board with the fixed prices first.'],
      price: 'For one seat: Fes to Meknes about 25 to 30 dirhams, Marrakech to Essaouira about 75 to 100.', none: 'We do not know a rank here yet. Big taxis often wait beside the main bus station. Ask for “grand taxi”.' },
    rank: { name: 'Taxi rank', pic: 'grand-white', lead: '', how: [], pay: ['Ask the driver first: “How much for one seat?” In a small taxi, ask for the meter.'], hidden: true },
    stop: { name: 'City bus', pic: 'bus', lead: 'Cheap, but often late and full.',
      how: ['Do not trust the times on the signs. Ask people at the stop which bus goes your way.', 'Leave much earlier than you need to.', 'Keep your bag in front of you.'],
      pay: ['Pay in cash when you get on. Have coins ready.', 'Keep your ticket until you get off.'],
      price: 'About 4 to 8 dirhams. Airport buses cost more.', none: 'We know no bus stops here yet. Ask at your hotel.' },
    coach: { name: 'Bus to other cities', pic: 'coach', lead: 'CTM and Supratours are the most reliable companies.',
      how: ['Buy your ticket a day early, at the company’s own window.', 'CTM and Supratours often have their own station. Check which one is on your ticket.', 'Other companies are cheaper, but they stop often and leave when they are full.', 'If someone outside says your bus is full, ask at the window yourself.'],
      pay: ['Cash is the surest. Foreign cards often fail on the websites.', 'CTM charges a little for bags and gives you a receipt.'],
      links: [['CTM', 'https://www.ctm.ma'], ['Supratours', 'https://www.supratours.ma']] },
    train: { name: 'Train', pic: 'train', lead: 'Comfortable between the big cities of the north and Marrakech.',
      how: ['Trains are often late. Do not plan a flight or a bus right after one.', 'The fast train, Al Boraq, runs between Tangier and Casablanca.', 'Look at the board: the platform can change at the last minute.'],
      pay: ['Buy your ticket at the station, or on the ONCF website.'], price: 'Casablanca to Marrakech: about 146 dirhams in second class, about 2 hours 40.', links: [['ONCF', 'https://www.oncf.ma']] },
    tram: { name: 'Tram', pic: 'tram', only: ['Casablanca', 'Rabat'], lead: 'The easiest way to cross Casablanca, and Rabat and Salé.', how: ['It has its own track, so it is rarely stuck in traffic.', 'It is very full in the morning and the late afternoon. Watch your pockets.'],
      pay: ['Buy your ticket at the stop before you get on, and check it in.'], price: 'About 6 to 8 dirhams a trip.' },
    app: { name: 'inDrive', also: 'App for rides', pic: 'phone', lead: 'An app where you offer a price and a driver accepts it.',
      warn: 'Know this first: Moroccan law does not clearly allow rides in private cars. The driver can be fined, and some taxi drivers object. An official taxi is the safe choice, above all at airports and stations.',
      how: ['It works in Marrakech, Casablanca, Rabat, Tangier, Fes and Agadir.', 'Before you get in, check the number plate, the car and the face of the driver.', 'Sit in the back and send your trip to a friend.'], pay: ['You mostly pay the driver in cash at the end.', 'Pay only the price you agreed in the app.'] },
    plane: { name: 'Airport', pic: 'plane', lead: 'Big taxis wait outside every busy airport.', how: ['The fixed prices are on a board. Read it before you talk to a driver.', 'Ask at the information desk if there is an airport bus. It is much cheaper.'], pay: ['Take some cash from a machine in the airport. Taxis do not take cards.'], price: 'By big taxi: about 70 to 100 dirhams to the city in Marrakech, 300 to 400 in Casablanca.' },
    ferry: { name: 'Ferry', pic: 'ferry', lead: 'Boats to Spain.', how: ['Check the name of the port on your ticket. Tanger Ville is in the city, Tanger Med is about 45 km away.', 'Come early: there is a passport check, and wind can stop the boats.'], pay: ['Buy from the company or its window in the port, not from people outside.'] },
  };
  const NEAR = 45; // km around a city
  const pic = n => { const i = new Image(); i.src = `assets/pics/${n}.png`; i.alt = ''; i.decoding = 'async'; return i; };
  const face = (k, town) => k === 'petit' && COLOUR[town] ? `taxi-${COLOUR[town]}` : WAYS[k].pic;
  const every = () => Object.entries(window.KHFI_TRANSPORT || {}).flatMap(([region, l]) => [...l.map(([way, name, x, y, note]) => ({ kind: 'move', way, name, at: [x, y], note, region })), ...window.KhfiPeople.rides(region).map(p => ({ ...p, kind: 'move', region }))]);
  // The shared taxi lines: which rank goes to which town, and by which road.
  const LINES = () => LINES.all ??= (window.KHFI_TAXI_LINES || []).map(([x, y, town, to, tx, ty, far, price, year, road], n) => ({ n, at: [x, y], town, to, end: [tx, ty], far, price, year, road }));
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const from = p => LINES().filter(l => same(l.at, p.at));
  // Lines that end at this rank; the taxis go back the same way.
  const back = p => ['grand', 'rank'].includes(p.way) ? LINES().filter(l => km(l.end, p.at) < 1.2 && !from(p).some(o => o.to === l.town)).filter((l, i, all) => all.findIndex(o => o.town === l.town) === i) : [];
  const about = l => [T('About {n} km by road', { n: number(Math.max(1, Math.round(l.far))) }), l.price && T(l.year ? 'about {n} dirhams a seat in {year}' : 'about {n} dirhams a seat', { n: l.price, year: l.year })].filter(Boolean).join(', ') + '.';
  const fits = (p, k) => p.way === k || p.way === 'rank' && (k === 'grand' || k === 'petit');
  // The places of one kind: those of the city or region, and the nearest one elsewhere.
  function spots(k) {
    const { id, town, at } = C.place(), all = every().filter(p => fits(p, k)).sort((a, b) => (a.way === 'rank') - (b.way === 'rank')), far = p => km(p.at, at);
    if (!town) return { here: all.filter(p => p.region === id), at };
    all.sort((a, b) => far(a) - far(b) + ((a.way === 'rank') - (b.way === 'rank')) * 3); // first the ranks we are sure of
    const here = all.filter(p => far(p) < NEAR);
    return { here, next: here.length ? null : all[0], at };
  }
  function row(p, at, town) {
    const b = P.button('', 'row', () => { P.shut(); p.region === C.region() ? C.reveal(p.name, p.at) : C.go(p.region, p.name, p.at); }), t = el('span');
    t.append(el('b', '', p.name), el('small', '', [town && km(p.at, at) > .3 && T('{far} from the centre', { far: long(km(p.at, at)) }), p.note && T(p.note)].filter(Boolean).join('. ')));
    b.append(pic(face(p.way, C.place().town)), t);
    return b;
  }
  const points = l => P.points(l);
  function way(k, back = menu) {
    const w = WAYS[k], { town } = C.place(), { here, next, at } = spots(k), parts = [];
    const top = el('div', 'ride'); top.append(pic(face(k, town)), ...(w.pic2 ? [pic(w.pic2)] : []));
    parts.push(top);
    if (w.also) parts.push(el('p', 'also', w.also));
    parts.push(el('p', '', w.lead));
    if (w.warn) parts.push(el('p', 'note', w.warn));
    if (k === 'grand') {
      const goes = LINES().filter(l => town ? km(l.at, at) < 15 : here.some(p => same(p.at, l.at))).filter((l, i, all) => all.findIndex(o => o.to === l.to && o.town === l.town) === i).sort((a, b) => a.far - b.far);
      if (goes.length) {
        const list = goes.map(l => {
          const p = every().find(p => same(p.at, l.at)), b = P.button('', 'row', () => { P.shut(); C.follow(p, l); }), t = el('span');
          t.append(el('b', '', town ? l.to : `${T(l.town)} → ${T(l.to)}`), el('small', '', about(l)));
          b.append(pic(face(k, town)), t);
          return b;
        });
        const rest = list.slice(14);
        parts.push(el('h4', '', 'Where do you want to go?'), el('p', '', 'Choose a town. The map shows the rank and the usual road.'), ...list.slice(0, 14));
        if (rest.length) { const more = P.button('Show all of them', 'line', () => { more.replaceWith(...rest); rest[0].focus({ preventScroll: true }); }); parts.push(more); }
      }
    }
    if (k === 'grand' || k === 'petit') parts.push(el('p', 'note', 'People like you make this list better. Do you know a station or a route that is missing?'), P.button('Add a taxi route', 'line', () => window.KhfiPeople.addTaxi(document.querySelector('#ideas-open'))));
    parts.push(el('h4', '', 'How it works'), points(k === 'petit' ? [SAID[COLOUR[town]] || 'Every city has its own colour.', ...w.how] : w.how), el('h4', '', 'How to pay'), points(w.pay));
    if (w.price) parts.push(el('p', 'cost', w.price));
    if (!['tram', 'app'].includes(k) && !(k === 'petit' && !here.length)) {
      parts.push(el('h4', '', 'Where to take it'));
      const list = here.slice(0, 8);
      if (list.length) parts.push(...list.map(p => row(p, at, town)));
      else if (next && !w.none) parts.push(el('p', '', 'None in this city. This is the nearest:'), row(next, at, town));
      else parts.push(el('p', '', w.none || 'None here that we know of.'));
      if (k === 'grand' && !list.length) { const c = spots('coach'); parts.push(...(c.here.length ? c.here.slice(0, 3) : c.next ? [c.next] : []).map(p => row(p, at, town))); }
      if (k === 'grand' && here.length) parts.push(el('p', 'fine', 'There may be other ranks. Your hotel knows which one goes to your town.'));
      if (here.length) parts.push(P.button('See them on the map', 'main', () => { P.shut(); C.only('move', k); }));
    }
    if (w.links) { const p = el('p', 'fine', 'Tickets and times:'); for (const [n, u] of w.links) { const a = el('a', '', n); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; p.append(' ', a); } parts.push(p); }
    parts.push(el('p', 'fine', 'Prices are examples from 2024 to 2026. They change.'));
    P.page(w.name, back, ...parts);
  }
  const suits = k => {
    const { town } = C.place(), w = WAYS[k];
    if (w.only) return !town || w.only.includes(town);
    if (k === 'app') return !town || RIDE.includes(town);
    if (k === 'ferry') return spots(k).here.length > 0;
    return true;
  };
  // Every way to travel, as big pictures.
  function menu() {
    const { town } = C.place(), grid = el('div', 'pics');
    for (const k of Object.keys(WAYS)) if (!WAYS[k].hidden && suits(k)) {
      const b = P.button('', 'pic-choice', () => way(k));
      b.dataset.way = k;
      b.append(pic(face(k, town)), el('b', '', WAYS[k].name));
      grid.append(b);
    }
    const late = el('div', 'late'), words = el('div');
    words.append(el('b', '', 'Times are often not kept'), el('p', '', 'Many buses, trains and taxis leave late, or only when they are full. Keep two free hours before a flight or a ferry.'));
    late.append(pic('ticket-late'), words);
    P.page('Getting around', null, late, grid, P.button('See all of them on the map', 'line', () => { P.shut(); C.only('move'); }), el('p', 'fine', 'Checked in December 2026 with Wikivoyage, OpenStreetMap and the companies’ websites.'));
  }
  const start = from => { P.sheet(from, 'Getting around'); menu(); };
  return { start, menu, way, WAYS, face: p => face(p.way, C.place().town), every, fits, lines: LINES, from, back, about };
})();
