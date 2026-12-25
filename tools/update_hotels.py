"""Writes js/hotels/<region>.js: places to sleep, from the same monthly Overture Maps release as update_places.py.
data/hotel_notes.json holds what travellers wrote on Wikivoyage (CC BY-SA 4.0), from tools/read_wikivoyage.py.
No prices or guest scores are stored: open map data has none, and they change daily."""
import collections, json, re, sys
from pathlib import Path
from shapely import Point, STRtree, wkb
import update_places as U
low, metres = U.low, U.metres
TYPE = [('camp', r'\b(camp|camps|campement|bivouac|bivouaque|nomad\w*|tented)\b'), ('kasbah', r'\b(kasbah|casbah|ksar)\b'), ('riad', r'\b(riad|ryad|riyad|dar|palais)\b'), ('hostel', r'\b(hostel|backpackers?|auberge de jeunesse)\b'), ('guest house', r'\b(gite|guest ?house|maison d.hote\w*|auberge|chambres? d.hote\w*|homestay)\b'), ('hotel', r'\bhotel\b')]
OF = {'hotel': 'hotel', 'resort': 'resort', 'beach_resort': 'resort', 'hostel': 'hostel', 'campground': 'camp', 'bed_and_breakfast': 'guest house', 'guest_house': 'guest house', 'inn': 'guest house', 'lodge': 'guest house', 'country_house': 'guest house', 'motel': 'hotel'}
BAD = re.compile(r'\b(appart?\w*|apartment\w*|residence\w*|rooms? (with|in)|studio|location|immobil\w*|agence|restaurant|cafe|consult\w*|travel|tours?|syndic|parking|villa .*(rent|louer)|chambre double|triple|twin|suite with|airbnb|a louer|for rent|school|ecole|spa)\b')
def build(release):
    towns = {}
    for k in U.REGIONS:
        for n, t in json.loads(re.search(r'= (\{"name.*\});', (U.ROOT / f'js/places/{k}.js').read_text())[1])['towns'].items(): towns[n] = t if isinstance(t, list) else t['at']
    sea = [wkb.loads(r['geometry']) for r in U.rows(release, 'theme=base/type=water', ['subtype', 'class', 'names', 'bbox', 'geometry', 'wikidata']) if r['class'] == 'ocean']
    shore = STRtree(sea)
    notes, out = json.loads((U.ROOT / 'data/hotel_notes.json').read_text()), {k: [] for k in U.REGIONS}
    items = []
    for r in U.rows(release, 'theme=places/type=place', ['names', 'taxonomy', 'bbox', 'geometry', 'confidence', 'websites', 'phones', 'emails', 'socials', 'operating_status', 'addresses']):
        t = r.get('taxonomy') or {}
        if 'lodging' not in (t.get('hierarchy') or []) or (r['confidence'] or 0) < .75 or (r['addresses'] or [{}])[0].get('country') not in ('MA', 'EH', None): continue
        if r.get('operating_status') not in (None, 'open') or not (r['websites'] or r['phones']): continue
        name = U.latin(r['names']); name = name and re.sub(r'(\s*[,-]\s*(Agadir|Marrakech|Fes|Fez|Tanger|Maroc|Morocco))+$', '', U.tidy(name), flags=re.I).replace(',', ', ').replace('  ', ' ')
        if not name or len(name) < 4 or len(name) > 48: continue
        n = low(name)
        kind = next((k for k, rx in TYPE if re.search(rx, n)), None) or OF.get(t['primary'])
        if not kind or BAD.search(re.sub(r'\b(hotel|riad|dar)\b.*\b(spa|restaurant)\b', '', n)): continue
        g = wkb.loads(r['geometry'])
        h = {'name': name, 'type': kind, 'at': [round(g.x, 5), round(g.y, 5)], 'score': r['confidence'] + .3 * bool(r['websites']) + .2 * bool(r['emails']) + .2 * bool(r['phones'])}
        if r['phones']: h['tel'] = r['phones'][0]
        mail = next((m for m in r['emails'] or [] if re.fullmatch(r'[\w.+-]+@[\w-]+(\.[\w-]+)+', m)), None)
        if mail: h['mail'] = mail
        if (w := U.web(r)) and not re.search(r'(facebook|instagram|booking|airbnb|tripadvisor|google|agoda|expedia|hotels)\.', w): h['web'] = w
        items.append(h)
    for v in notes:   # what travellers wrote goes to the hotel with that name nearby; the others are added if their position is known
        w = U.words(v['name']) - {'hotel', 'riad', 'dar', 'hostel'}
        best = [h for h in items if w and metres(h['at'], v['at'] or v['near']) < (400 if v['at'] else 12000) and w <= U.words(h['name']) and U.words(h['name']) - {'hotel', 'riad', 'dar', 'hostel', 'spa', 'marrakech'} <= w | {'hotel'}]
        h = max(best, key=lambda h: h['score'], default=None)
        if not h:
            if not v['at'] or not (v.get('tel') or v.get('web')) : continue
            h = {'name': v['name'], 'type': next((k for k, rx in TYPE if re.search(rx, low(v['name']))), 'hotel'), 'at': v['at'], 'score': 1.2, **{a: v[a] for a in ('tel', 'mail', 'web') if v.get(a)}}
            items.append(h)
        h.update(note=v['note'], page=v['page'], score=h['score'] + .5)
    grid = {}
    for h in sorted(items, key=lambda h: -h['score']):
        x, y = h['at']
        if y < 27.6 and (y < 21.6 or Point(x, y).distance(sea[shore.nearest(Point(x, y))]) * 105 > 60): continue   # minefields inland, as in update_places.py
        if not U.LAND.contains(Point(x, y)) or any(a < x < c and b < y < d for a, b, c, d in U.SPAIN): continue
        if any(re.search(rf'\b({rx})\b', low(h['name'])) and metres(h['at'], (a, b)) > 60000 for a, b, rx in U.CITY.values()): continue
        cell = round(x * 100), round(y * 100)
        mine = {w for w in U.words(h['name']) if w not in ('hotel', 'riad', 'dar', 'spa', 'kasbah', 'camp')}
        if any(metres(h['at'], q['at']) < 700 and (h.get('tel') and h['tel'] == q.get('tel') or mine and mine == q['w'] or low(h['name']) == low(q['name'])) for i in (-1, 0, 1) for j in (-1, 0, 1) for q in grid.get((cell[0] + i, cell[1] + j), [])): continue
        near = min(towns, key=lambda n: metres(h['at'], towns[n]) * (1 if n not in U.CITY else .3))
        if metres(h['at'], towns[near]) < 40000: h['town'] = near
        grid.setdefault(cell, []).append({**h, 'w': mine})
        out[U.region(x, y)].append({a: b for a, b in h.items() if a != 'score'})
    return out

if __name__ == '__main__':
    out = build(U.newest())
    old = {k: ((f.read_text().count('"type"')) if (f := U.ROOT / f'js/hotels/{k}.js').exists() else 0) for k in out}
    for k, v in out.items():
        print(k, len(v), collections.Counter(h['type'] for h in v).most_common(), 'notes', sum('note' in h for h in v))
        if len(v) < old[k] * .6: sys.exit(f'{k} lost too many hotels; nothing written.')
    (U.ROOT / 'js/hotels').mkdir(exist_ok=True)
    for k, v in out.items(): (U.ROOT / f'js/hotels/{k}.js').write_text(f'(window.KHFI_HOTELS ||= {{}}).{k} = {json.dumps(v, ensure_ascii=False, separators=(",", ":"))};\n')
