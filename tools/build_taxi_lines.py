"""Writes data/taxi_lines.json: every line of data/taxi_lines.txt with the usual road between its two ends.
The road is the quickest way over the open map's main roads. It is not a recording of real taxis."""
import collections, heapq, json, math, pathlib, sys
from shapely import wkb
from shapely.geometry import LineString
from update_places import rows, newest
ROOT = pathlib.Path(__file__).resolve().parent.parent
SPEED = dict(motorway=82, trunk=75, primary=68, secondary=60, tertiary=48)   # shared taxis often avoid the toll motorway
km = lambda a, b: math.hypot((a[0] - b[0]) * 111.32 * math.cos(math.radians(a[1])), (a[1] - b[1]) * 110.8)
way, cells = collections.defaultdict(list), collections.defaultdict(list)
for r in rows(newest(), 'theme=transportation/type=segment', ['subtype', 'class', 'geometry', 'bbox']):
    if r['subtype'] != 'road' or r['class'] not in SPEED: continue
    g = wkb.loads(r['geometry'])
    if g.geom_type != 'LineString' or g.bounds[1] > 36 or g.bounds[0] < -13.6: continue
    c = [(round(x, 5), round(y, 5)) for x, y in g.coords]
    for a, b in zip(c, c[1:]):
        if a == b: continue
        d = km(a, b); t = d / SPEED[r['class']]
        way[a].append((t, d, b)); way[b].append((t, d, a))
for n in way: cells[round(n[0], 2), round(n[1], 2)].append(n)
def near(p):
    c = [n for i in range(-3, 4) for j in range(-3, 4) for n in cells.get((round(p[0] + i / 100, 2), round(p[1] + j / 100, 2)), ())]
    return min(c, key=lambda n: km(n, p))
def road(a, b):
    s, e = near(a), near(b)
    best, back, heap, done = {s: 0}, {}, [(km(s, e) / 82, 0, s)], set()
    while heap:
        _, t, n = heapq.heappop(heap)
        if n == e: break
        if n in done: continue
        done.add(n)
        for dt, _, m in way[n]:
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
out = []
for l in (ROOT / 'data/taxi_lines.txt').read_text().splitlines():
    if not l or l[0] == '#': continue
    a, town, to, b, price, year, _ = l.split('|')
    a, b = tuple(map(float, a.split())), tuple(map(float, b.split()))
    a = rank(a)
    r = road(a, b)
    if not r: print('no road', town, to); continue
    path, off1, off2 = r
    long = sum(map(km, path, path[1:]))
    fine = LineString(path).simplify(.00008 if long < 15 else .0003 if long < 60 else .0008)
    pts = [(round(x * 1e4), round(y * 1e4)) for x, y in fine.coords]
    step = [*pts[0]] + [v for p, q in zip(pts, pts[1:]) if p != q for v in (q[0] - p[0], q[1] - p[1])]
    if off1 > .6 or off2 > .6 or long > 1.9 * km(a, b): print(f'look: {town} > {to}: {long:.0f} km, straight {km(a, b):.0f}, ends {off1:.1f} {off2:.1f}')
    out.append([*a, town, to, *b, round(long, 1 if long < 10 else None), int(price or 0), int(year or 0), ' '.join(map(str, step))])
(ROOT / 'data/taxi_lines.json').write_text('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False, separators=(',', ':')) for o in out) + '\n]\n')
print(len(out), 'lines')
