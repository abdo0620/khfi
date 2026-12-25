"""Draws js/towns/<n>.js: the streets of every town that has several things to do, from Overture Maps data.

    build_towns.py boxes          picks the towns from js/places/ and writes them to js/towns/index.js
    build_towns.py draw ROWS      draws them; ROWS holds saved Overture rows (streets, named, div, water, land, land_use .pkl;
                                  named: streets with a name, and railways)
"""
import json, math, pathlib, pickle, re, sys
from concurrent.futures import ProcessPoolExecutor
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'js/towns'
U = 280                                         # map units per km
HALF = 4.6                                      # km from the middle of a town map to its edge

def pick():
    pts = []
    for f in (ROOT / 'js/places').glob('*.js'):
        pts += [p['at'] for p in json.loads(re.search(r'= (\{"name.*\});', f.read_text())[1])['places']]
    boxes = []
    while pts:
        near = lambda c, h: [p for p in pts if abs(p[0] - c[0]) * 111.32 * math.cos(math.radians(c[1])) < h and abs(p[1] - c[1]) * 110.8 < h]
        best = max(pts, key=lambda p: len(near(p, HALF * .8)))
        g = near(best, HALF * .8)
        if len(g) < 3: break
        x = (min(p[0] for p in g) + max(p[0] for p in g)) / 2; y = (min(p[1] for p in g) + max(p[1] for p in g)) / 2
        dx, dy = HALF / (111.32 * math.cos(math.radians(y))), HALF / 110.8
        boxes.append([round(v, 4) for v in (x - dx, y - dy, x + dx, y + dy)])
        gone = near((x, y), HALF * .97); pts = [p for p in pts if p not in gone and p not in g]
    OUT.mkdir(exist_ok=True)
    (OUT / 'index.js').write_text('// Where there is a street map: west, south, east, north. Written by tools/build_towns.py.\nwindow.KHFI_TOWNS = ' + json.dumps(boxes, separators=(',', ':')) + ';\n')
    print(len(boxes), 'towns')

def boxes(): return json.loads(re.search(r'KHFI_TOWNS = (.*);', (OUT / 'index.js').read_text())[1])
if __name__ == '__main__' and sys.argv[1] == 'boxes': pick(); sys.exit()

from shapely import wkb, box, STRtree, MultiLineString, Polygon
from shapely.affinity import affine_transform
from shapely.ops import linemerge, unary_union
MAJOR = {'motorway', 'trunk', 'primary', 'secondary'}
MID = {'tertiary', 'unclassified'}
MINOR = {'residential', 'living_street', 'pedestrian', 'footway', 'steps', 'track', 'path', 'unknown'}

def d(geom, closed):
    out = []
    for g in getattr(geom, 'geoms', [geom]):
        if g.is_empty: continue
        for ring in ([g.exterior, *g.interiors] if g.geom_type == 'Polygon' else [g] if g.geom_type == 'LineString' else []):
            p = [(round(x), round(y)) for x, y in ring.coords]
            q = [p[0]] + [b for a, b in zip(p, p[1:]) if a != b]
            if len(q) < 2: continue
            out.append((f'M{q[0][0]} {q[0][1]}l' + ' '.join(f'{b[0]-a[0]} {b[1]-a[1]}' for a, b in zip(q, q[1:]))).replace(' -', '-') + ('z' if closed else ''))
    return ''.join(out)

def latin(names):
    common = dict((names or {}).get('common') or [])
    for n in (common.get('fr'), common.get('en'), (names or {}).get('primary')):
        n = re.sub(r'[^\x00-\u024f\u2018\u2019]+', ' ', n or '').strip(' .,-–|/()')
        if re.search('[A-Za-z]{3}', n) and len(n) < 34: return re.sub(r'\s+', ' ', n)

def words(clip, to):
    """Names on a town map: x, y, kind (6 quarter, 7 street), text, and for a street its slope in degrees and its length."""
    out, best = [], {}
    for i in trees['quarter'].query(clip):
        n, _, g = data['quarter'][i]
        if clip.contains(g): p = to(g); out.append([round(p.x), round(p.y), 6, n])
    rank = {'trunk': 3, 'motorway': 3, 'primary': 3, 'secondary': 2.5, 'tertiary': 2, 'pedestrian': 1.6}
    for i in trees['named'].query(clip):
        n, c, g = data['named'][i]
        g = to(g.intersection(clip))
        for l in getattr(g, 'geoms', [g]):
            if l.geom_type == 'LineString' and l.length > 8 * len(n): best.setdefault(n, []).append((rank.get(c, 1), l))
    for n, ls in best.items():
        top = max(ls, key=lambda t: t[1].length); l = top[1]; m = l.length / 2; h = min(m, 8.8 * len(n))
        a, b, p = l.interpolate(m - h), l.interpolate(m + h), l.interpolate(m)
        turn = math.degrees(math.atan2(b.y - a.y, b.x - a.x)); turn = turn - 180 if turn > 90 else turn + 180 if turn < -90 else turn
        if math.dist((a.x, a.y), (b.x, b.y)) > 1.7 * h: out.append([round(p.x), round(p.y), 7, n, round(turn), round(top[0] * 100 + sum(x[1].length for x in ls) / 50)])
    streets = sorted((o for o in out if o[2] == 7), key=lambda o: -o[5])[:260]
    return [o for o in out if o[2] == 6] + [o[:5] for o in streets]

def load(rows):
    global data, trees
    data = {}
    for t in ('streets', 'water', 'land', 'land_use'):
        data[t] = [(r['subtype'], r['class'], wkb.loads(r['geometry'])) for r in pickle.load(open(f'{rows}/{t}.pkl', 'rb'))
                   if t in ('streets', 'water') or r['class'] in ('forest', 'wood', 'beach', 'sand', 'dune', 'park', 'garden', 'orchard', 'golf_course', 'cemetery', 'nature_reserve')]
    data['rail'], data['named'] = [], []
    for r in pickle.load(open(f'{rows}/named.pkl', 'rb')):
        g = wkb.loads(r['geometry'])
        if r['subtype'] == 'rail': data['rail'].append((r['subtype'], r['class'], g))
        elif n := latin(r['names']): data['named'].append((n, r['class'], g))
    data['quarter'] = [(n, r['subtype'], wkb.loads(r['geometry'])) for r in pickle.load(open(f'{rows}/div.pkl', 'rb')) if r['country'] in ('MA', 'EH') and r['class'] not in ('city', 'town') and (n := latin(r['names']))]
    trees = {t: STRtree([g for *_, g in v]) for t, v in data.items()}

def draw(job):
    n, (x0, y0, x1, y1) = job
    kx, ky = 111.32 * math.cos(math.radians((y0 + y1) / 2)) * U, 110.8 * U
    clip = box(x0, y0, x1, y1); W, H = (x1 - x0) * kx, (y1 - y0) * ky
    to = lambda g: affine_transform(g, [kx, 0, 0, -ky, -x0 * kx, y1 * ky])
    get = lambda t, f: [to(c) for i in trees[t].query(clip) for a, b, g in [data[t][i]] if f(a, b) and not (c := g.intersection(clip)).is_empty]
    poly = lambda gs: unary_union([g.buffer(0) for g in gs if 'Polygon' in g.geom_type])
    def road(classes, tol, least):
        lines = [l for g in get('streets', lambda a, b: b in classes) for l in getattr(g, 'geoms', [g]) if l.geom_type == 'LineString' and l.length]
        m = linemerge(lines) if lines else MultiLineString()
        return MultiLineString([l for l in getattr(m, 'geoms', [m]) if l.length > least]).simplify(tol)
    sea = poly(get('water', lambda a, b: a == 'ocean')).simplify(1.5).buffer(0)
    lake = poly([g for g in get('water', lambda a, b: a not in ('ocean', 'stream', 'human_made', 'physical') and b != 'swimming_pool') if g.area > 300]).simplify(1.5).buffer(0)
    green = poly([g for g in get('land_use', lambda a, b: a != 'protected') + get('land', lambda a, b: b in ('forest', 'wood')) if g.area > 900]).simplify(3).buffer(0).difference(sea)
    sand = poly([g for g in get('land', lambda a, b: b in ('beach', 'sand', 'dune')) if g.area > 200]).simplify(3).buffer(0).difference(sea)
    out = {'x0': x0, 'y1': y1, 'kx': round(kx, 2), 'ky': round(ky, 2), 'w': round(W), 'h': round(H),
           'sea': d(sea, 1), 'coast': d(sea.boundary.difference(box(0, 0, W, H).boundary.buffer(2)), 0) if not sea.is_empty else '',
           'lake': d(lake, 1), 'green': d(green, 1), 'sand': d(sand, 1), 'rail': d(MultiLineString([l for g in get('rail', lambda a, b: b not in ('subway',)) for l in getattr(g, 'geoms', [g]) if l.geom_type == 'LineString' and l.length > 9]).simplify(1.2), 0), 'names': words(clip, to), 'minor': d(road(MINOR, 1.1, 5), 0), 'mid': d(road(MID, 1.1, 5), 0), 'major': d(road(MAJOR, 1, 5), 0)}
    f = OUT / f'{n}.js'
    f.write_text(f'(window.KHFI_STREETS ||= {{}})[{n}] = {json.dumps(out, separators=(",", ":"), ensure_ascii=False)};\n')
    return f.stat().st_size

if __name__ == '__main__':
    load(sys.argv[2])
    with ProcessPoolExecutor(3) as ex: sizes = list(ex.map(draw, enumerate(boxes()), chunksize=4))
    print(len(sizes), 'town maps', sum(sizes) // 1024, 'KB, largest', max(sizes) // 1024, 'KB')
