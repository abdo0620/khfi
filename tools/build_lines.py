"""Writes data/lines.json: every line of data/taxi_lines.txt, data/lines.txt and data/tram_lines.txt with its usual way.
Taxis and buses follow the quickest main roads of the open map, trains the rails, boats a plain line over the sea, trams go from stop to stop.
It is not a recording of real trips. Each line: [kind, longitude, latitude, its town, goes to, place, km, dirhams, year, minutes, name, stops, way in steps of 0.0001 degrees]."""
import collections, heapq, itertools, json, math, os, pathlib, pickle, sys
from shapely import wkb
from shapely.geometry import LineString
from update_places import rows, newest
ROOT = pathlib.Path(__file__).resolve().parent.parent
SPEED = dict(motorway=82, trunk=75, primary=68, secondary=60, tertiary=48)   # shared taxis often avoid the toll motorway
km = lambda a, b: math.hypot((a[0] - b[0]) * 111.32 * math.cos(math.radians(a[1])), (a[1] - b[1]) * 110.8)
way, cells = collections.defaultdict(list), collections.defaultdict(list)
rail, halts = collections.defaultdict(list), collections.defaultdict(list)
kept = os.environ.get('KHFI_CACHE')   # there the rails are a file of their own
for r in itertools.chain(rows(newest(), 'theme=transportation/type=segment', ['subtype', 'class', 'geometry', 'bbox']), pickle.load(open(f'{kept}/rail.pkl', 'rb')) if kept else ()):
    if r['subtype'] == 'rail' and r['class'] in ('standard_gauge', 'unknown'):
        g = wkb.loads(r['geometry'])
        if g.geom_type != 'LineString' or not (-10 < g.bounds[0] and g.bounds[2] < -1.7 and 31 < g.bounds[1] < 36): continue
        c = [(round(x, 5), round(y, 5)) for x, y in g.coords]
        for a, b in zip(c, c[1:]):
            if a != b: d = km(a, b); rail[a].append((d / 82, d, b)); rail[b].append((d / 82, d, a))
        continue
    if r['subtype'] != 'road' or r['class'] not in SPEED: continue
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'LineString' or g.bounds[1] > 36 or g.bounds[0] < -17.2: continue
    c = [(round(x, 5), round(y, 5)) for x, y in g.coords]
    for a, b in zip(c, c[1:]):
        if a == b: continue
        d = km(a, b); t = d / SPEED[r['class']]
        way[a].append((t, d, b)); way[b].append((t, d, a))
for net, box in ((way, cells), (rail, halts)):
    for n in net: box[round(n[0], 2), round(n[1], 2)].append(n)
for n in [n for n in rail if len(rail[n]) == 1]:   # tiny gaps between two pieces of track
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            for m in halts.get((round(n[0] + i / 100, 2), round(n[1] + j / 100, 2)), ()):
                if m != n and km(n, m) < .05: rail[n].append((km(n, m) / 82, 0, m)); rail[m].append((km(n, m) / 82, 0, n))
def near(p, box):
    c = [n for i in range(-3, 4) for j in range(-3, 4) for n in box.get((round(p[0] + i / 100, 2), round(p[1] + j / 100, 2)), ())]
    return min(c, key=lambda n: km(n, p))
def road(a, b, net=way, box=cells):
    s, e = near(a, box), near(b, box)
    best, back, heap, done = {s: 0}, {}, [(km(s, e) / 82, 0, s)], set()
    while heap:
        _, t, n = heapq.heappop(heap)
        if n == e: break
        if n in done: continue
        done.add(n)
        for dt, _, m in net[n]:
            if t + dt < best.get(m, 1e9): best[m] = t + dt; back[m] = n; heapq.heappush(heap, (t + dt + km(m, e) / 82, t + dt, m))
    else: return None
    path = [e]
    while path[-1] != s: path.append(back[path[-1]])
    return [a, *path[::-1], b], km(a, s), km(b, e)
RANKS = [tuple(map(float, l.split('|')[2].split())) for f in ('transport', 'taxi_ranks') for l in (ROOT / f'data/{f}.txt').read_text().splitlines() if l.startswith(('grand|', 'rank|'))]
def rank(p):   # the rank as the map knows it; the same one may be drawn twice in the open map
    r = min(RANKS, key=lambda r: km(r, p))
    if km(r, p) > .13: print('no rank at', p)
    return r
SPOT = {}
for l in (ROOT / 'data/transport.txt').read_text().splitlines():
    if l and l[0] != '#': _, name, at, _ = l.split('|'); SPOT[name] = tuple(map(float, at.split()))
spot = lambda t: SPOT[t] if t in SPOT else tuple(map(float, t.split()))
SEA = {('Tanger Ville port', 'Tarifa, Spain'): [(-5.795, 35.815)], ('Nador port', 'Almeria, Spain'): [(-2.89, 35.31)], ('Nador port', 'Motril, Spain'): [(-2.89, 35.31), (-2.88, 35.5)]}
out = []
def add(kind, a, town, to, b, price, year, minutes, name, stops, path, off=(0, 0)):
    long = sum(map(km, path, path[1:]))
    fine = LineString(path).simplify(0 if kind == 'tram' else .00008 if long < 15 else .0003 if long < 60 else .0008 if long < 150 else .002)
    pts = [(round(x * 1e4), round(y * 1e4)) for x, y in fine.coords]
    step = [*pts[0]] + [v for p, q in zip(pts, pts[1:]) if p != q for v in (q[0] - p[0], q[1] - p[1])]
    if max(off) > .6 or long > 1.9 * km(a, b): print(f'look: {kind} {town} > {to}: {long:.0f} km, straight {km(a, b):.0f}, ends {off[0]:.1f} {off[1]:.1f}')
    out.append([kind, *a, town, to, *b, round(long, 1 if long < 10 else None), int(price or 0), int(year or 0), int(minutes or 0), name, stops, ' '.join(map(str, step))])
lists = lambda f: [l.split('|') for l in (ROOT / f'data/{f}.txt').read_text().splitlines() if l and l[0] != '#']
for a, town, to, b, price, year, _ in lists('taxi_lines'):
    a, b = rank(spot(a)), spot(b)
    r = road(a, b)
    if r: add('grand', a, town, to, b, price, year, 0, '', '', r[0], r[1:])
    else: print('no road', town, to)
for kind, a, town, to, b, price, year, minutes, name, stops, _ in lists('lines'):
    start, end = spot(a), spot(b)
    if kind == 'ferry': r = [start, *SEA.get((a, to), []), end], 0, 0
    elif kind == 'train':
        points, path, off = [start, *map(spot, filter(None, stops.split(';'))), end], [], 0
        for p, q in zip(points, points[1:]):
            r = road(p, q, rail, halts)
            if not r: print('no rails', p, q); break
            path += r[0][1:-1]; off = max(off, *r[1:])
        if not r: continue
        r = path, off, 0
    else: r = road(start, end)
    if not r: print('no road', kind, town, to); continue
    add(kind, start, town, to, end, price, year, minutes, name, stops, r[0], r[1:])
for name, town, a, b, stops in lists('tram_lines'):
    path = [tuple(map(float, s.split('@')[1].split())) for s in stops.split(';')]
    add('tram', path[0], town, b, path[-1], 0, 0, 0, name, a, path)
(ROOT / 'data/lines.json').write_text('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in out) + '\n]\n')
print(len(out), dict(collections.Counter(o[0] for o in out)))
