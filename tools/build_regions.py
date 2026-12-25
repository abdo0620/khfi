"""Draws js/regions/<region>.js: one map per region, with every road that matters, from Overture Maps data.

ROWS is a folder of saved Overture rows (seg, rail, water, land, land_use and div .pkl) and DEM a folder of terrain
tiles (<x>_<y>.png, zoom 9, terrarium).   build_regions.py ROWS DEM
Run tools/update_places.py afterwards: it uses the coast drawn here.
"""
import json, math, pathlib, pickle, re, sys
from concurrent.futures import ProcessPoolExecutor
import shapely
import numpy as np
from PIL import Image, ImageFilter
from shapely import wkb, box, STRtree, MultiLineString, Point, MultiPoint
from shapely.affinity import affine_transform
from shapely.geometry import shape
from shapely.ops import linemerge, unary_union, voronoi_diagram
ROOT = pathlib.Path(__file__).resolve().parent.parent
ROWS, DEM = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
U = 20                                          # map units per km
SEEDS = json.loads((ROOT / 'data/regions.json').read_text())
outline = shape(json.loads((ROOT / 'data/morocco.json').read_text())).buffer(0)   # the country, with a rough coast

def d(geom, closed):
    """Integer SVG path, relative steps."""
    out = []
    for g in getattr(geom, 'geoms', [geom]):
        if g.is_empty: continue
        for ring in ([g.exterior, *g.interiors] if g.geom_type == 'Polygon' else [g] if g.geom_type == 'LineString' else []):
            p = [(round(x), round(y)) for x, y in ring.coords]
            q = [p[0]] + [b for a, b in zip(p, p[1:]) if a != b]
            if len(q) < 2: continue
            out.append((f'M{q[0][0]} {q[0][1]}l' + ' '.join(f'{b[0]-a[0]} {b[1]-a[1]}' for a, b in zip(q, q[1:]))).replace(' -', '-') + ('z' if closed else ''))
    return ''.join(out)

rows = {t: [(r['subtype'], r['class'], wkb.loads(r['geometry'])) for r in pickle.load(open(ROWS / f'{t}.pkl', 'rb'))
            if t in ('seg', 'rail') or t == 'water' and r['class'] == 'river' or r['class'] in ('reservoir', 'lake', 'lagoon', 'ocean', 'national_park', 'nature_reserve', 'forest', 'wood', 'sand', 'desert')] for t in ('seg', 'rail', 'water', 'land', 'land_use')}
trees = {t: STRtree([g for *_, g in v]) for t, v in rows.items()}
shapely.prepare(outline)
def latin(names):
    common = dict((names or {}).get('common') or [])
    for n in (common.get('en'), common.get('fr'), (names or {}).get('primary')):
        n = re.sub(r'[^\x00-\u024f\u2018\u2019]+', ' ', n or '').strip(' .,-–|/()')
        if re.search('[A-Za-z]{3}', n) and len(n) < 27: return re.sub(r'\s+', ' ', n)

# Names on the map: x, y, kind (0 city, 1 town, 2 village, 3 peak, 4 water, 5 river), text. Most important first.
names = []
for r in pickle.load(open(ROWS / 'div.pkl', 'rb')):
    if r['subtype'] == 'locality' and r['country'] in ('MA', 'EH') and r['class'] in ('city', 'town', 'village') and (n := latin(r['names'])):
        g = wkb.loads(r['geometry']); names.append((g.x, g.y, {'city': 0, 'town': 1, 'village': 2}[r['class']], n, r['population'] or 0))
for t, want in ('land', {'peak': 3}), ('water', {'lake': 4, 'reservoir': 4, 'lagoon': 4, 'bay': 4, 'cape': 4, 'river': 5}):
    for r in pickle.load(open(ROWS / f'{t}.pkl', 'rb')):
        if r['class'] in want and (n := latin(r['names'])):
            g = wkb.loads(r['geometry'])
            if r['class'] == 'peak' and not r.get('wikidata') or r['class'] in ('lake', 'reservoir') and g.area < 2e-5 or r['class'] == 'river' and g.length < .08: continue
            c = g.interpolate(.5, normalized=True) if g.geom_type == 'LineString' else g.representative_point()
            names.append((c.x, c.y, want[r['class']], n, g.area * 1e6 + g.length))

Z = 9
def relief(k, x0, y0, x1, y1, area):
    """Hills lit from the north-west: white where the light falls, black in the shade, clear on flat ground."""
    X = lambda lon: (lon + 180) / 360 * 2 ** Z * 256
    Y = lambda lat: (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * 2 ** Z * 256
    a, b, c, e = int(X(x0) // 256), int(Y(y1) // 256), int(X(x1) // 256), int(Y(y0) // 256)
    big = np.zeros(((e - b + 1) * 256, (c - a + 1) * 256), np.float32)
    for i in range(a, c + 1):
        for j in range(b, e + 1):
            f = DEM / f'{i}_{j}.png'
            if f.exists():
                t = np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
                big[(j - b) * 256:(j - b + 1) * 256, (i - a) * 256:(i - a + 1) * 256] = t[..., 0] * 256 + t[..., 1] + t[..., 2] / 256 - 32768
    km = 111.32 * math.cos(math.radians((y0 + y1) / 2))
    w = min(1500, int((x1 - x0) * km / .28)); h = round(w * (y1 - y0) * 110.8 / ((x1 - x0) * km))
    lon = x0 + (np.arange(w) + .5) / w * (x1 - x0); lat = y1 - (np.arange(h) + .5) / h * (y1 - y0)
    n = max(1, round(big.shape[1] * (X(x1) - X(x0)) / big.shape[1] / w))
    if n > 1: big = np.asarray(Image.fromarray(big).filter(ImageFilter.BoxBlur(n / 2)) if False else np.apply_along_axis(lambda v: np.convolve(v, np.ones(n) / n, 'same'), 1, np.apply_along_axis(lambda v: np.convolve(v, np.ones(n) / n, 'same'), 0, big)))
    z = big[np.clip((Y(lat) - b * 256).astype(int), 0, big.shape[0] - 1)][:, np.clip((X(lon) - a * 256).astype(int), 0, big.shape[1] - 1)]
    step = (x1 - x0) * km * 1000 / w
    gy, gx = np.gradient(np.maximum(z, 0), step)
    f = 3.2; light = (f * gx + f * gy + 1.0) / np.sqrt(1 + (f * gx) ** 2 + (f * gy) ** 2)   # light from the north-west, 1 on flat ground
    v = np.clip(light - 1, -1, .8)
    alpha = np.where(v < 0, -v * 175, v * 120).clip(0, 170)
    img = np.zeros((h, w, 4), np.uint8); img[..., :3] = np.where(v[..., None] < 0, 0, 255); img[..., 3] = (alpha // 6 * 6).astype(np.uint8)
    from PIL import ImageDraw
    m = Image.new('L', (w, h)); dr = ImageDraw.Draw(m)
    for g in getattr(area, 'geoms', [area]): dr.polygon([((x - x0) / (x1 - x0) * w, (y1 - y) / (y1 - y0) * h) for x, y in g.exterior.coords], fill=255)
    img[..., 3] = np.minimum(img[..., 3], np.asarray(m))
    (ROOT / 'assets/relief').mkdir(exist_ok=True)
    Image.fromarray(img, 'RGBA').save(ROOT / f'assets/relief/{k}.webp', quality=62, alpha_quality=60, method=4)

cells = voronoi_diagram(MultiPoint([p for v in SEEDS.values() for p in v]), envelope=box(-20, 15, 5, 40)).geoms
def draw(k):
    seeds = SEEDS[k]
    zone = unary_union([c for c in cells if any(c.contains(Point(p)) for p in seeds)])
    # The real coast: the outline grown a little towards the sea, then cut by the ocean.
    rough = outline.intersection(zone)
    near = box(*rough.buffer(.08).bounds)
    ocean = [shapely.clip_by_rect(g, *near.bounds) for i in trees['water'].query(near) for p, q, g in [rows['water'][i]] if q == 'ocean']
    ocean = unary_union([g.simplify(.0003).buffer(0) for g in ocean if not g.is_empty])   # simplified first: buffering the raw coast takes minutes
    grown = unary_union([rough, rough.buffer(.06, quad_segs=2).intersection(zone).difference(outline)])
    area = grown.difference(ocean).intersection(unary_union([outline, ocean.simplify(.003).buffer(.05, quad_segs=2)])) if not ocean.is_empty else rough
    parts = [g for g in getattr(area, 'geoms', [area]) if g.area > .0003]
    area = unary_union(parts)
    a, b, c, e = area.bounds; pad = .05
    x0, y0, x1, y1 = a - pad, b - pad, c + pad, e + pad
    kx, ky = 111.32 * math.cos(math.radians((y0 + y1) / 2)) * U, 110.8 * U
    to = lambda g: affine_transform(g, [kx, 0, 0, -ky, -x0 * kx, y1 * ky])
    get = lambda t, f: [to(g.intersection(area)) for i in trees[t].query(area, predicate='intersects') for p, q, g in [rows[t][i]] if f(p, q)]
    poly = lambda gs, least: unary_union([g.buffer(0) for g in gs if 'Polygon' in g.geom_type and g.area > least])
    def road(classes, tol, least, t='seg'):
        lines = [l for g in get(t, lambda p, q: q in classes) for l in getattr(g, 'geoms', [g]) if l.geom_type == 'LineString' and l.length]
        m = linemerge(lines) if lines else MultiLineString()
        return MultiLineString([l for l in getattr(m, 'geoms', [m]) if l.length > least]).simplify(tol)
    ground = to(area).simplify(1.2)
    shoreline = ground.boundary.intersection(to(ocean).buffer(3, quad_segs=2))
    layers = {'land': d(ground, 1), 'coast': d(linemerge([l for l in getattr(shoreline, 'geoms', [shoreline]) if l.geom_type == 'LineString' and l.length]), 0),
              'lake': d(poly(get('water', lambda p, q: q in ('reservoir', 'lake', 'lagoon')), 60).simplify(1), 1),
              'green': d(poly(get('land', lambda p, q: q in ('forest', 'wood')) + get('land_use', lambda p, q: q in ('national_park', 'nature_reserve')), 2500).simplify(5), 1),
              'sand': d(poly(get('land', lambda p, q: q in ('sand', 'desert')), 2500).simplify(5), 1),
              'river': d(road({'river'}, 2, 60, 'water'), 0), 'rail': d(road({'standard_gauge', 'narrow_gauge', 'unknown'}, 1.5, 40, 'rail'), 0),
              'minor': d(road({'tertiary'}, 1.2, 20), 0), 'mid': d(road({'secondary'}, 1, 12), 0), 'major': d(road({'motorway', 'trunk', 'primary'}, 1, 6), 0)}
    out = {'x0': round(x0, 6), 'y1': round(y1, 6), 'kx': round(kx, 3), 'ky': round(ky, 3), 'w': round((x1 - x0) * kx), 'h': round((y1 - y0) * ky), **layers}
    shapely.prepare(area)
    mine = sorted((n for n in names if area.contains(Point(n[:2]))), key=lambda n: (n[2] if n[2] < 2 else 2.5 if n[2] == 2 else 2, -n[4]))
    out['names'] = [[round((n[0] - x0) * kx), round((y1 - n[1]) * ky), n[2], n[3]] for n in mine]
    relief(k, x0, y0, x1, y1, area)
    f = ROOT / f'js/regions/{k}.js'; f.parent.mkdir(exist_ok=True)
    f.write_text(f'(window.KHFI_STREETS ||= {{}}).{k} = {json.dumps(out, separators=(",", ":"), ensure_ascii=False)};\n')
    return ' '.join(map(str, (k, out['w'], out['h'], f.stat().st_size // 1024, 'KB', {a: len(b) // 1024 for a, b in layers.items()})))

if __name__ == '__main__':
    with ProcessPoolExecutor(3) as ex:
        for line in ex.map(draw, SEEDS): print(line, flush=True)
