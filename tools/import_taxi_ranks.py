"""Writes data/taxi_ranks.txt from the OpenStreetMap export of the Humanitarian OpenStreetMap Team (ODbL).
import_taxi_ranks.py FOLDER   (holds hotosm_mar_points_of_interest_{points,polygons}.geojson, unzipped; run with python3 -I)
Kind: grand, petit, or rank when the map does not say which taxis wait there."""
import json, math, pathlib, pickle, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
from shapely import wkb
from update_places import rows, newest, latin
metres = lambda a, b: math.hypot((a[0] - b[0]) * 111320 * math.cos(math.radians(a[1])), (a[1] - b[1]) * 110800)
CITIES = """Tangier -5.8128 35.7767 8|Tetouan -5.3684 35.5785 5|Chefchaouen -5.2683 35.1688 3|Rabat -6.8409 34.0050 5|Salé -6.8000 34.0440 5|Temara -6.9130 33.9270 4|Skhirat -7.0370 33.8520 4|Kenitra -6.5760 34.2600 7
Casablanca -7.6000 33.5700 9|Mohammedia -7.3850 33.6900 5|Nouaceur -7.6100 33.3700 5|Berrechid -7.5850 33.2660 4|Settat -7.6190 32.9990 5|El Jadida -8.4988 33.2400 6|Safi -9.2300 32.2950 6|Khouribga -6.9088 32.8856 4|Oued Zem -6.5730 32.8620 4
Fes -5.0000 34.0450 7|Meknes -5.5550 33.8900 6|Azrou -5.2219 33.4361 3|Ifrane -5.1100 33.5270 3|Taza -4.0100 34.2200 5|Marrakech -7.9950 31.6300 8|Beni Mellal -6.3600 32.3350 5|Kasba Tadla -6.2690 32.6010 3|Essaouira -9.7650 31.5120 4
Agadir -9.5830 30.4150 6|Inezgane -9.5350 30.3600 4|Aït Melloul -9.5040 30.3400 3|Taroudant -8.8779 30.4707 3|Tiznit -9.7280 29.6950 4|Ouarzazate -6.9200 30.9250 4|Errachidia -4.4300 31.9310 4|Tinghir -5.5312 31.5213 3|Zagora -5.8380 30.3300 4
Nador -2.9292 35.1739 3|Zeghanghane -3.0046 35.1549 3|Beni Ensar -2.9330 35.2650 3|Al Hoceima -3.9313 35.2450 3|Berkane -2.3260 34.9260 4|Saidia -2.2246 35.0822 4|Oujda -1.9094 34.6872 6|Taourirt -2.8940 34.4110 3|Laayoune -13.1954 27.1545 6
Tan-Tan -11.1050 28.4320 3|Guelmim -10.0583 28.9880 4|Sidi Ifni -10.1716 29.3791 3|M’diq -5.3250 35.6830 3|Ouezzane -5.5810 34.7980 3|Ksar el-Kebir -5.8998 34.9991 6|Souk el Arbaa -6.0020 34.6870 3|Mechra Bel Ksiri -5.9560 34.5760 3
Boulemane -4.7301 33.3650 2|Azilal -6.5710 31.9593 3|Ouzoud -6.7190 32.0130 2|Setti Fatma -7.6780 31.2260 3|Imlil -7.9208 31.1380 1|Asni -7.9790 31.2500 2|Biougra -9.3700 30.2150 3|Taounate -4.6390 34.5400 3|Issaguen -4.5710 34.9170 3|Oualidia -9.0370 32.7330 4
Fnideq -5.3530 35.8450 3|Martil -5.2742 35.6174 3|Oued Laou -5.0920 35.4500 3|Sidi Bouzid -8.5450 33.2320 3|Sidi Kaouki -9.7980 31.3560 2|Kelaat M’Gouna -6.1290 31.2380 3|Tafraoute -8.9745 29.7210 3|Taliouine -7.9240 30.5320 3|Bouznika -7.1600 33.7890 4|Rissani -4.2670 31.2830 3|Marrakech -8.0100 31.6000 12"""
CITIES = [(c.rsplit(' ', 3)[0], *map(float, c.rsplit(' ', 3)[1:])) for c in CITIES.replace('\n', '|').split('|')]
towns, quarters = [], []
for r in rows(newest(), 'theme=divisions/type=division', ['subtype', 'class', 'names', 'geometry', 'country', 'bbox']):
    g, n = wkb.loads(r['geometry']).centroid, latin(r['names'])
    n = n and n.split(' (')[0]
    if not n or r.get('country') not in ('MA', 'EH'): continue
    if r['subtype'] == 'locality' and r.get('class') in ('city', 'town', 'village'): towns.append((n, g.x, g.y, {'city': 9000, 'town': 3500, 'village': 1200}[r['class']]))
    if r['subtype'] in ('neighborhood', 'macrohood') and len(n) < 24 and not re.search(r'arrondissement|lot\b|lotis|résid|\d', n, re.I): quarters.append((n, g.x, g.y))
def called(x, y):
    c = [(metres((x, y), t[1:3]) / 1000 / t[3], t[0]) for t in CITIES]
    if min(c)[0] < 1:
        q = min((metres((x, y), t[1:3]), t[0]) for t in quarters)
        return (q[1] + ', ' if q[0] < 900 and q[1] != min(c)[1] else '') + min(c)[1]
    return min((metres((x, y), t[1:3]) / t[3], t[0]) for t in towns)[1]
hand = [tuple(map(float, l.split('|')[2].split())) for l in (ROOT / 'data/transport.txt').read_text().splitlines() if l.startswith(('grand|', 'petit|'))]
found = []
for f in pathlib.Path(sys.argv[1]).rglob('*.geojson'):
    for x in json.load(open(f))['features']:
        p, c = x['properties'], x['geometry']['coordinates']
        while isinstance(c[0], list): c = c[0]
        name = ' '.join(str(p.get(k) or '') for k in ('name', 'name:en', 'name:fr', 'name:ar'))
        if p.get('amenity') != 'taxi' and not (p.get('amenity') == 'bus_station' and re.search('taxi|طاكسي|الأجرة', name, re.I)): continue
        x, y = c[:2]
        if y < 27.6 and x < -13.5 or y < 21.4 or (-2.965 < x < -2.92 and y > 35.27) or (y > 35.862 and -5.36 < x < -5.27): continue   # outside Morocco
        kind = 'petit' if re.search(r'petit|صغير', name, re.I) else 'grand' if re.search(r'grand|big|shared|colect|vers|\bto\b|\bà\b|destination|blanc|station taxi|كبير|اتجاه|لدوار', name, re.I) else 'rank'
        found.append((kind == 'rank', kind, round(x, 4), round(y, 4)))
keep = []
for _, kind, x, y in sorted(found):   # the same rank is often on the map twice
    if any(metres((x, y), h) < 120 for h in hand) and kind != 'petit': continue
    if any(metres((x, y), k[1:3]) < (60 if k[0] != kind and kind == 'petit' else 130) and (k[0] == kind or kind == 'rank') for k in keep): continue
    keep.append((kind, x, y, called(x, y)))
(ROOT / 'data/taxi_ranks.txt').write_text('# Taxi ranks from OpenStreetMap (ODbL), export of 7 May 2026. Written by tools/import_taxi_ranks.py.\n' + ''.join(f'{k}|{t}|{x} {y}\n' for k, x, y, t in sorted(keep, key=lambda k: (k[3], k[0], k[1:3]))))
print(len(keep), {k: sum(q[0] == k for q in keep) for k in ('grand', 'petit', 'rank')})
