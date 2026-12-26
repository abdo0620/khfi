"""Writes js/transport.js: where to take taxis, buses, trains, planes and ferries.
data/transport.txt is written by hand; data/taxi_ranks.txt and data/taxi_lines.json have tools of their own; the city bus stops come from OpenStreetMap through Overture Maps, the nearest ones to each centre.
Give KHFI_CACHE (a folder of saved rows) to run without downloading."""
import json, math, pathlib, re
from shapely import wkb
from update_places import rows, newest, region, latin
ROOT = pathlib.Path(__file__).resolve().parent.parent
MOST, REACH = 80, 6000   # bus stops per city, and how far from its centre
cities = [tuple(map(float, c.split())) for c in re.findall(r'^\s+[^|\n]+\|(-?[\d. -]+)\|', (ROOT / 'js/cities.js').read_text(), re.M)]
metres = lambda a, b: math.hypot((a[0] - b[0]) * 111320 * math.cos(math.radians(a[1])), (a[1] - b[1]) * 110800)
points = {}
for line in (ROOT / 'data/transport.txt').read_text().splitlines():
    if not line or line[0] == '#': continue
    kind, name, at, note = line.split('|')
    x, y = map(float, at.split())
    points.setdefault(region(x, y), []).append([kind, name, x, y, *([note] if note else [])])
NAMES = dict(grand='Big taxis', petit='Small taxis', rank='Taxi rank')
for line in (ROOT / 'data/taxi_ranks.txt').read_text().splitlines():
    if not line or line[0] == '#': continue
    kind, place, at = line.split('|')
    x, y = map(float, at.split())
    points.setdefault(region(x, y), []).append([kind, f'{NAMES[kind]}, {place}', x, y])
hand = sum(map(len, points.values()))
found = {c: [] for c in cities}
for r in rows(newest(), 'theme=base/type=infrastructure', ['subtype', 'class', 'names', 'bbox', 'geometry', 'wikidata']):
    if r['class'] != 'bus_stop': continue
    name = latin(r['names'])
    if not name or len(name) > 40 or re.search('taxi|supra|ctm', name, re.I): continue
    g = wkb.loads(r['geometry']).centroid
    c = min(cities, key=lambda c: metres(c, (g.x, g.y)))
    if metres(c, (g.x, g.y)) < REACH: found[c].append((metres(c, (g.x, g.y)), name, g.x, g.y))
for c, stops in found.items():
    keep = []
    for d, name, x, y in sorted(stops):   # the two sides of a street are one stop
        if len(keep) < MOST and not any(metres((x, y), k[2:4]) < (400 if name.lower() == k[1].lower() else 60) for k in keep): keep.append(['stop', name, round(x, 4), round(y, 4)])
    if keep: points.setdefault(region(*c), []).extend(keep)
if sum(map(len, points.values())) - hand < 400: raise SystemExit('Too few bus stops; nothing written. Check the new release first.')
(ROOT / 'js/transport.js').write_text('// Written by tools/update_transport.py: [kind, name, longitude, latitude, note].\nwindow.KHFI_TRANSPORT = ' + json.dumps(points, ensure_ascii=False, separators=(',', ':')) + ';\n// Shared taxi lines, from data/taxi_lines.json: [rank, its town, goes to, place, km, dirhams a seat, year, road in steps of 0.0001 degrees].\nwindow.KHFI_TAXI_LINES = ' + json.dumps(json.loads((ROOT / 'data/taxi_lines.json').read_text()), ensure_ascii=False, separators=(',', ':')) + ';\n')
print({k: len(v) for k, v in points.items()}, hand, 'by hand')
