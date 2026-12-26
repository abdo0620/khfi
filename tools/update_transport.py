"""Writes js/transport.js: where to take taxis, buses, trains, planes and ferries.
data/transport.txt is written by hand; data/taxi_ranks.txt and data/lines.json have tools of their own; the city bus stops come from OpenStreetMap through Overture Maps, the nearest ones to each centre.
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
seen = set()
for line in (ROOT / 'data/tram_lines.txt').read_text().splitlines():
    if not line or line[0] == '#': continue
    for stop in line.split('|')[4].split(';'):
        name, at = stop.split('@'); x, y = map(float, at.split())
        if any(metres((x, y), t) < 60 for t in seen): continue
        seen.add((x, y)); points.setdefault(region(x, y), []).append(['tram', name, x, y])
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
DATA = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
(ROOT / 'js/transport.js').write_text('// Written by tools/update_transport.py: [kind, name, longitude, latitude, note].\nwindow.KHFI_TRANSPORT = ' + DATA(points) + ';\n// Lines, from data/lines.json: [kind, longitude, latitude, its town, goes to, place, km, dirhams, year, minutes, name, stops, way in steps of 0.0001 degrees].\nwindow.KHFI_LINES = ' + DATA(json.loads((ROOT / 'data/lines.json').read_text())) + ';\n')
print({k: len(v) for k, v in points.items()}, hand, 'by hand')
