"""Refreshes js/places/<region>.js: everything there is to do in each region, in every town.

Two sources are merged:
  data/highlights.json   the main sights and hidden gems, written by hand (activity, history, photo). Never overwritten.
  data/photos.json       photos found for other places by tools/find_photos.py.
  data/hidden.txt        names to leave out.
  Overture Maps          the newest monthly release: businesses, beaches, viewpoints, gardens and so on.

    pip install pyarrow requests shapely
    python3 tools/update_places.py            # --dry prints the lists without writing
"""
import difflib, io, json, math, os, pathlib, pickle, re, sys, threading, time, unicodedata
from concurrent.futures import ThreadPoolExecutor
import numpy as np, pyarrow as pa, pyarrow.parquet as pq, requests
from shapely import wkb, Point, prepare, STRtree
from shapely.geometry import shape

ROOT = pathlib.Path(__file__).resolve().parent.parent
BUCKET = 'https://overturemaps-us-west-2.s3.amazonaws.com/'
REGIONS = json.loads((ROOT / 'data/highlights.json').read_text())
HIDDEN = [l.strip().lower() for l in (ROOT / 'data/hidden.txt').read_text().splitlines() if l.strip() and l[0] != '#']
DRY = '--dry' in sys.argv

# ---------- Reading Overture: only the row groups that touch our cities ----------
local = threading.local()
def get(url, **k):
    if not hasattr(local, 's'): local.s = requests.Session()
    for i in range(5):
        try:
            r = local.s.get(url, timeout=40, **k)
            if r.status_code in (200, 206): return r
        except requests.RequestException: pass
        time.sleep(1 + i)
    raise IOError(url)

def listing(**params):
    out, token = '', None
    while True:
        text = get(BUCKET, params={'list-type': 2, **params, **({'continuation-token': token} if token else {})}).text
        out += text
        m = re.search(r'<NextContinuationToken>([^<]+)', text)
        if not m: return out
        token = m[1].replace('&amp;', '&')

class Remote(io.RawIOBase):
    def __init__(s, url, n): s.url, s.n, s.p = url, n, 0
    def readable(s): return True
    def seekable(s): return True
    def tell(s): return s.p
    def size(s): return s.n
    def seek(s, o, w=0): s.p = o if w == 0 else s.p + o if w == 1 else s.n + o; return s.p
    def read(s, k=-1):
        a = s.p; b = s.n if k < 0 else min(s.n, a + k); s.p = b
        return get(s.url, headers={'Range': f'bytes={a}-{b - 1}'}).content if a < b else b''

# ---------- Which region a place belongs to ----------
SEEDS = {k: v for k, v in json.loads((ROOT / 'data/regions.json').read_text()).items()}   # the same centres tools/build_map.py uses
LAND = shape(json.loads((ROOT / 'data/morocco.json').read_text())).buffer(.03)   # a little more than the coastline, for piers and beaches
SPAIN = (-5.385, 35.868, -5.27, 35.92), (-2.975, 35.265, -2.92, 35.32)   # Ceuta and Melilla
prepare(LAND)
BOX = {'north': (-17.2, 27.6, -.9, 35.96), 'south': (-17.2, 20.7, -8.6, 27.7)}
def region(x, y): return min(((x - a) ** 2 + (y - b) ** 2, k) for k, v in SEEDS.items() for a, b in v)[1]

def rows(release, kind, cols):
    kept = os.environ.get('KHFI_CACHE')   # a folder of saved rows, to try changes without downloading again
    if kept: return pickle.load(open(f"{kept}/{dict(place='places', division='div', infrastructure='infra').get(kind.split('=')[-1], kind.split('=')[-1])}.pkl", 'rb'))
    files = re.findall(r'<Key>([^<]+\.parquet)</Key>.*?<Size>(\d+)</Size>', listing(prefix=f'{release}{kind}/'), re.S)
    def groups(f):
        url, n = BUCKET + f[0], int(f[1])
        md = pq.read_metadata(Remote(url, n))
        ix = {md.schema.column(i).path: i for i in range(md.num_columns)}
        for g in range(md.num_row_groups):
            s = {c: md.row_group(g).column(ix['bbox.' + c]).statistics for c in ('xmin', 'ymin', 'xmax', 'ymax')}
            if any(s['xmin'].min <= b[2] and s['xmax'].max >= b[0] and s['ymin'].min <= b[3] and s['ymax'].max >= b[1] for b in BOX.values()):
                yield url, n, g
    def read(j):
        url, n, g = j
        p = pq.ParquetFile(Remote(url, n), pre_buffer=False)
        t = p.read_row_group(g, columns=[c for c in cols if c in p.schema_arrow.names])
        bb = t['bbox'].combine_chunks()
        x0, y0, x1, y1 = (bb.field(c).to_numpy() for c in ('xmin', 'ymin', 'xmax', 'ymax'))
        keep = np.zeros(len(t), bool)
        for b in BOX.values(): keep |= (x0 <= b[2]) & (x1 >= b[0]) & (y0 <= b[3]) & (y1 >= b[1])
        return t.filter(pa.array(keep)).to_pylist()
    with ThreadPoolExecutor(16) as ex: jobs = [j for x in ex.map(lambda f: list(groups(f)), files) for j in x]
    with ThreadPoolExecutor(6) as ex: return [r for x in ex.map(read, jobs) for r in x]

# ---------- What counts as something to do ----------
W = re.compile
def low(s): return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()

TYPES = {  # a listing's own category is enough
    'history': 'palace lighthouse castle fort', 'museum': 'museum art_museum history_museum science_museum civilization_museum',
    'nature': 'national_park nature_reserve botanical_garden cave', 'water': 'surfing kiteboarding boat_tour scuba_diving_center diving sailing jet_ski jet_skis_rental',
    'ride': 'atv_rental_tour horseback_riding_service equestrian_facility hot_air_balloons_tour bike_rental hiking_trail sky_diving', 'craft': 'cooking_school',
    'fun': 'golf_course water_park zoo escape_room bowling_alley'}
TYPES = {t: k for k, v in TYPES.items() for t in v.split()}
ACTIVE = W('sport|tour|travel|rental|recreation|entertain')
NAMES = [  # or: its name matches, within a related category
    ('water', W(r'\b(kite\w*|surf(?!ace)\w*|windsurf\w*|wing ?foil|diving|plongee|jet ?ski|sailing|watersports?|boat trips?|catamaran)\b'), ACTIVE),
    ('ride', W(r'\b(quads?|buggy|camel\w*|chameaux?|dromadaires?|horses?|cheval|chevaux|cavaliers|equestre|balloon\w*|montgolfiere|bikes?|velos?|trek\w*|hiking|randonnees?|sandboard\w*|4x4|parapente|paragliding|skydiv\w*|rock climbing)\b'), ACTIVE),
    ('tour', W(r'\b(tours?|excursions?|guides?|guided|desert|sahara|adventures?|aventures?|discovery|circuits?)\b'), W(r'tour_operator|sightseeing|visitor_center|bus_tour')),
    ('hammam', W(r'\b(hammam\w*|bains? maures?)\b'), W('spa|wellness|beauty|bath|entertain|historic')),
    ('craft', W(r'\b(pottery|poterie|potier|ceramic\w*|ceramique|zellige|tanner\w*|weav\w*|tissage|cooking (class|school)\w*|cours de cuisine|cookery|ensemble artisanal|artisanat|cooperative.*argan\w*|argan\w*.*cooperative|thuya)\b'), W('arts|craft|education|shopping|agricult|school|tour|manufactur|specialty|lessons')),
    ('craft', W(r'^(souk|marche|market|foundouk|fondouk)\b'), W('shopping|market|historic|attraction')),
    ('museum', W(r'\b(musee|museum|museo|maison de la photographie)\b'), W('museum|cultur|historic|arts_and')),
    ('history', W(r'\b(kasbah|casbah|bab|medersa|madrasa|borj|bastion|skala|sqala|ramparts?|remparts|tombeaux|tombs?|palais|palace|ksar|synagogue|mausole\w*|phare|lighthouse|ruines?)\b'), W('historic_site|monument|jewish_place')),
    ('nature', W(r'\b(jardins?|gardens?|parc|park|cascades?|waterfalls?|foret|oasis|palmeraie|dunes?|erg|lac|lake|grottes?|caves?|valley|vallee|plage|beach|playa|cap|ile|island|viewpoint|mirador|jebel|jbel)\b'), W('^geographic|/park|garden|beach|nature|cave|lake')),
    ('fun', W(r'\b(aquaparc|water ?park|crocop\w*|zoo|karting|paintball|bowling|golf)\b'), W('sport|entertain|recreation|attraction'))]
NOT = W(r'\b(hotel\w*|riad|ryad|appart\w*|apartment\w*|residence\w*|restaurant|resto|cafe|snack|immobili\w*|location|rent ?a ?car|cars?|transferts?|airport|aeroport|ecole|lycee|college|universit\w*|pharma\w*|clinique|dent\w*|coiff\w*|salon|parking|taxi|visa|omra|hajj|umrah|parfum\w*|marketing|syndicat|auberge|hostel|guest ?house|maison d.hotes?|camping|camps?|bivouac|villa|dar|lodge|suites?|luxury|luggage|gym|fitness|billard|billiard\w*|lounge|bar|football|mall|boutique|shop|store|magasin|bazar|bazaar|office|consulate|agence urbaine|ministere|delegation|meuble\w*|tissus?|textile|decoration|carrel\w*|marbre|construction|sarl|ltd|bank|banque|poste|gare|house|moto|privee?|private|body to body|swimming pool|telecommunications|tourist information|concept|guesthouse|jihadia|public|city|castles|kse_\w*|rouly|beach club|enseignant|villas|onep|bibliotheque|kommun|municipality|royale|c\d{4,}|p\.u|dwar|chef|petrom|palais royal|istiraha|pepiniere|hopita\w*|[a-z]+\d{4,}|be live|prefectorale|ranch de vacances|algerie|cinema|magazin|assurance)\b')
NEEDS = {'museum': .5, 'tour': .8}   # confidence that the place exists; .6 otherwise
CITY = {'Tangier': (-5.81, 35.78, 'tanger|tangier|tangiers'), 'Chefchaouen': (-5.26, 35.17, 'chefchaouen'), 'Fes': (-4.98, 34.06, 'fes|fez'), 'Marrakech': (-7.99, 31.63, 'marrakech|marrakesh|marrakesch'),
        'Essaouira': (-9.77, 31.51, 'essaouira'), 'Merzouga': (-4.01, 31.1, 'merzouga'), 'Agadir': (-9.6, 30.42, 'agadir'), 'Dakhla': (-15.93, 23.7, 'dakhla'), 'Casablanca': (-7.6, 33.58, 'casablanca|casa'), 'Safi': (-9.23, 32.3, 'safi'), 'Rabat': (-6.84, 34.01, 'rabat'),
        'Ouarzazate': (-6.9, 30.92, 'ouarzazate'), 'Meknes': (-5.55, 33.89, 'meknes'), 'Tetouan': (-5.37, 35.57, 'tetouan')}
BASE = {  # named features of the land itself
    'theme=base/type=land': {'beach': 'nature', 'cave_entrance': 'nature', 'peak': 'nature', 'dune': 'nature'},
    'theme=base/type=land_use': {'golf_course': 'fun', 'theme_park': 'fun', 'zoo': 'fun', 'water_park': 'fun', 'nature_reserve': 'nature', 'national_park': 'nature', 'garden': 'nature', 'park': 'nature'},
    'theme=base/type=infrastructure': {'viewpoint': 'nature'},
    'theme=base/type=water': {'waterfall': 'nature', 'lagoon': 'nature', 'hot_spring': 'nature', 'lake': 'nature'}}

NATURE = re.compile(r'plage|beach|playa|praia|strand|coast|\bcote|\bbay|\bbaie|cascad|waterfall|\blac\b|lake|aguelmam|dayet|\bdaya|lagon|lagun|lagoon|merja|sebkha|gorge|canyon|vall[ey]|\boued|\bain\b|source|spring|grott|cave|\bcap\b|cape|\berg\b|dune|oasis|palmerai|foret|forest|cedr|parc|park|jardin|garden|arsat|agdal|reserve|\bcol d|\btizi|paradise|\brock|roche|island|\bile\b|isla|crique|cala|desert|crater|volcan|viewpoint|belveder|panoram|pic d|summit|mont |mount|barrage')
PLAIN = W(r'^(the |la |le |les |a |un |une )?(petite?s? |grande?s? |belle )?(view ?points?|points? de vue|panorama|mirador|belvederes?|vue panoramique|beautiful view|nice view|vue|view|plage|beach|playa|cave|caves|grottes?|cascades?|waterfalls?|parc|park|jardin|garden|jardin public|lac|lake|dunes?|peak|jebel|jbel|foret|oasis|camels?|quads?|souk|marche|market|hammam|museum|musee|kasbah|palmeraie)$')
def kind_of(r):
    name = (r['names'] or {}).get('primary'); path = (r['taxonomy'] or {}).get('hierarchy') or []
    if not name or not path or len(name) > 60 or not re.search('[A-Za-z]{3}', name): return
    if 'closed' in (r.get('operating_status') or ''): return
    n, where = low(name), '/'.join(path)
    if NOT.search(n): return
    kind = next((k for k, rx, px in NAMES if rx.search(n) and px.search(where)), None)
    if not kind and path[0] != 'geographic_entities' and (r['confidence'] or 0) > .75 and path[-1] in TYPES and (path[-1] not in ('museum', 'cave', 'palace') or re.search('mus|cave|grott|pal', n)): kind = TYPES[path[-1]]
    reach = r['websites'] or r['phones'] or r['socials']
    sure = .5 if kind in ('water', 'ride') and r['phones'] and next((1 for k, rx, _ in NAMES[:2] if rx.search(n)), 0) else NEEDS.get(kind, .6)   # its name says what it does, and it can be called
    if not kind or (r['confidence'] or 0) < sure: return
    if kind in ('water', 'ride', 'hammam') and not reach: return
    if kind == 'tour' and not (r['websites'] and r['phones']): return
    return kind

DO = [  # one plain line per listing, from what its name and category say; nothing is invented about the business
    ('kite', 'Kitesurfing: lessons or gear hire'), ('wind ?surf|wing', 'Windsurfing and wing foiling'), ('surf', 'Surfing: lessons or board hire'), ('parapente|paraglid', 'Paragliding flights'), ('skydiv|sky_diving', 'Skydiving'), ('rock climb', 'Rock climbing'), ('diving|plong|scuba', 'Scuba diving'),
    ('jet ?ski', 'Jet ski rides'), ('sail|boat|catamaran', 'Boat trips'), ('quad|buggy|atv', 'Quad and buggy rides'), ('camel|chameau|dromadaire', 'Camel rides'),
    ('horse|cheva|cavalier|equestr', 'Horse riding'), ('balloon|montgolf|by air', 'Hot air balloon flights'), ('bike|velo|rides', 'Bike hire and rides'), ('trek|hik|randonn', 'Hiking and trekking'), ('4x4', 'Trips by 4x4'),
    ('cook|cuisine', 'Moroccan cooking classes'), ('pott|poter|potier|ceram|zellige', 'Pottery and ceramics'), ('argan', 'Argan oil makers'), ('tissage|weav', 'Weaving'), ('^souk|^marche|^market', 'Browse the market'),
    ('synagogue', 'See a historic synagogue'), ('phare|lighthouse', 'See the lighthouse'), ('^bab |^porte', 'See an old city gate'), ('viewpoint|mirador', 'Enjoy the view'),
    ('golf', 'Play golf'), ('bowling', 'Go bowling'), ('escape', 'Play an escape room'), ('zoo|croco', 'See the animals'), ('water ?park|aqua', 'Water slides and pools'),
    ('plage|beach|playa', 'Time on the beach'), ('jebel|jbel|ighil|adrar', 'A mountain to walk or admire'), ('cascade|waterfall', 'See the waterfall'), ('cave|grotte', 'See the cave'), ('jardin|garden|parc|park', 'A walk in the park')]
FALL = {'history': 'Visit a historic place', 'museum': 'Visit the museum', 'nature': 'Time outdoors', 'water': 'Water sports', 'ride': 'Rides and outdoor trips',
        'tour': 'Guided tours and day trips', 'hammam': 'Hammam and massage', 'craft': 'Crafts and workshops', 'fun': 'Family fun'}
def does(name, kind, typ=''):
    if kind == 'museum': return FALL[kind]
    if typ == 'viewpoint': return 'Enjoy the view'
    if typ == 'peak': return 'A mountain to walk or admire'
    text = low(name) + ' ' + typ
    return FALL['tour'] if kind == 'tour' else next((d for rx, d in DO if re.search(rx, text)), FALL[kind])

BARE = W(r'\b(near|viewpoint|view|vue|panoram\w*|saisonnier|intermittent|pedagogique|small|poste|tournage)\b|^(sand )?dunes?$|^canyon$|^park lake$|^aeria')
def thin(p):
    """Nothing to call, read or see, and no strong sign that it is worth a visit: better left out than shown."""
    if any(p.get(k) for k in ('tel', 'mail', 'web', 'photo')): return False
    if p['score'] != 2: return p['score'] < .9          # a visitor's pin: about one in five is wrong below this
    if p['known']: return False
    return p['form'] in ('park', 'garden', 'viewpoint') or bool(BARE.search(low(p['name'])))

def metres(a, b): return math.hypot((a[0] - b[0]) * 111320 * math.cos(math.radians(a[1])), (a[1] - b[1]) * 110800)
FILLER = W(r'\b(the|le|la|les|l|el|al|de|du|des|d|of|in|and|et|a|en|morocco|maroc|marocco|marruecos|officiel|' + '|'.join(v[2] for v in CITY.values()) + r')\b')
def words(s): return set(re.findall('[a-z0-9]{3,}', FILLER.sub(' ', low(s))))
def twin(a, b):
    """The same place listed twice: near each other, with mostly the same words."""
    near = metres(a['at'], b['at'])
    if near > 4000: return low(a['name']) == low(b['name']) and 'company' in a and near < 60000
    x, y = words(a['name']), words(b['name'])
    if difflib.SequenceMatcher(None, low(a['name']), low(b['name'])).ratio() > .85 or a.get('tel') and a.get('tel') == b.get('tel') and a['kind'] == b['kind']: return True
    if not x or not y: return a['kind'] == b['kind'] and metres(a['at'], b['at']) < 1500
    share = len(x & y) / min(len(x), len(y))
    return share == 1 and a['kind'] == b['kind'] and near < (4000 if len(x & y) > 1 else 2500) or share >= .5 and near < 400

def tidy(s):
    s = re.split(r'\s[|–-]\s|\s*[|(]', s.strip())[0] if len(s) > 26 else s
    s = re.sub(r'[^\x00-\u024f\u2018\u2019]+', '', s).strip(' .,-–|')
    s = re.sub(r'\s+', ' ', s.title() if s.isupper() and len(s) > 8 else s)
    return s[:1].upper() + s[1:]
def web(r):
    u = next(iter(r['websites'] or []), None)
    return u if u and re.match(r'https?://[\w.-]+\.\w', u) and len(u) < 120 else None

def latin(names):
    """An English, French or other Latin-letter name, if there is one."""
    common = dict((names or {}).get('common') or [])
    for n in (common.get('en'), common.get('fr'), common.get('es'), (names or {}).get('primary')):
        n = re.sub(r'[^\x00-\u024f\u2018\u2019]+', ' ', n or '').strip(' .,-–|/()')
        if re.search('[A-Za-z]{3}', n): return re.sub(r'\s+', ' ', n)

def build(release):
    print('Overture', release)
    found, towns = {k: [] for k in REGIONS}, {}
    for r in rows(release, 'theme=divisions/type=division', ['names', 'subtype', 'class', 'population', 'country', 'bbox', 'geometry']):
        name = r['subtype'] == 'locality' and r['country'] in ('MA', 'EH') and latin(r['names'])
        if not name or len(name) > 26: continue
        g = wkb.loads(r['geometry'])
        size = {'city': 16, 'town': 7, 'village': 2.5}.get(r['class'], 0)
        if (r['population'] or 0) > 30000: size = max(size, 12)
        elif not r['class'] and (r['population'] or 0) > 5000: size = 5
        if size > 5 and any(metres((g.x, g.y), t['at']) < 6000 for reg in REGIONS.values() for t in reg['towns'].values()): continue   # the hand-written centre stands for it
        if size: towns.setdefault((round(g.x * 4), round(g.y * 4)), []).append((name, g.x, g.y, size))
    for reg in REGIONS.values():
        for name, t in reg['towns'].items(): towns.setdefault((round(t['at'][0] * 4), round(t['at'][1] * 4)), []).append((name, *t['at'], 16))
    def town(x, y):
        near = [t for i in range(-2, 3) for j in range(-2, 3) for t in towns.get((round(x * 4) + i, round(y * 4) + j), [])]
        return min(near, key=lambda t: metres((x, y), t[1:3]) / t[3], default=None)
    def add(at, item):
        if LAND.contains(Point(at)) and not any(a < at[0] < c and b < at[1] < d for a, b, c, d in SPAIN): found[region(*at)].append({**item, 'at': [round(at[0], 5), round(at[1], 5)]})

    sea, lakes, falls = [], [], []
    for kind, classes in BASE.items():
        for r in rows(release, kind, ['subtype', 'class', 'names', 'bbox', 'geometry', 'wikidata']):
            if r['class'] == 'ocean' and 'water' in kind: sea.append(wkb.loads(r['geometry'])); continue
            if r['class'] in ('lake', 'reservoir', 'lagoon', 'pond', 'water', 'basin') and r['subtype'] not in ('human_made',): lakes.append(wkb.loads(r['geometry']))
            if r['class'] == 'waterfall': falls.append(wkb.loads(r['geometry']))
            if r['class'] not in classes or r['class'] == 'peak' and not r.get('wikidata'): continue   # only mountains of some note
            name = latin(r['names'])
            if not name or len(name) > 50 or NOT.search(low(name)): continue
            if r['class'] == 'viewpoint' and not re.search(r'view|vue|panoram|mirador|belved|gorge|canyon|cascade|waterfall|kasbah|valle|oasis|\blac\b|lake|erg|dune|col |tizi|cap |cape', low(name)): continue
            if classes[r['class']] == 'nature' and r['class'] not in ('peak', 'waterfall', 'national_park') and not NATURE.search(low(name)): continue
            form = wkb.loads(r['geometry'])
            if r['class'] in ('park', 'garden') and form.area * 1e10 < 1.5e4: continue  # small neighbourhood gardens (about 1.5 hectares)
            g = form.representative_point()
            kind2 = 'history' if re.search(r'^(bab|porte|borj)\b', low(name)) else classes[r['class']]
            add((g.x, g.y), {'name': tidy(name), 'kind': kind2, 'activity': does(name, kind2, r['class']), 'score': 2, 'known': bool(r.get('wikidata')), 'form': r['class']})
    def mined(x, y):
        """Inland Western Sahara, towards the Berm: minefields. Nothing there is suggested to visitors."""
        return y < 27.6 and (y < 21.6 or Point(x, y).distance(sea[trees['sea'].nearest(Point(x, y))]) * 105 > 60)
    trees = {'sea': STRtree(sea), 'lake': STRtree(lakes), 'fall': STRtree(falls)}
    shapes = {'sea': sea, 'lake': lakes, 'fall': falls}
    def off(what, x, y):
        """Kilometres to the nearest sea, lake or waterfall on the map."""
        p = Point(x, y)
        return shapes[what][trees[what].nearest(p)].distance(p) * 105
    def misplaced(n, kind, x, y):
        """Visitors often drop the pin for a beach, lake or waterfall in the wrong spot."""
        if re.search(r'plage|beach|playa|praia|\bbaie?\b|\bbay\b', n) and kind == 'nature': return off('sea', x, y) > .25
        if kind == 'water' and re.search(r'surf|kite|diving|plongee|scuba|jet', n): return off('sea', x, y) > 2
        if kind == 'water': return min(off('sea', x, y), off('lake', x, y)) > 2
        if kind == 'nature' and re.search(r'\blac\b|\blake\b|aguelmam|barrage|lagon|lagun|lagoon', n): return min(off('lake', x, y), off('sea', x, y)) > .6
        if kind == 'nature' and re.search(r'cascad|waterfall|chute', n): return off('fall', x, y) > 1.5
        return False
    for r in rows(release, 'theme=places/type=place', ['names', 'taxonomy', 'bbox', 'geometry', 'confidence', 'websites', 'phones', 'emails', 'socials', 'operating_status', 'addresses']):
        if (r['addresses'] or [{}])[0].get('country') not in ('MA', 'EH', None): continue
        kind = kind_of(r)
        name = kind and tidy(r['names']['primary'])
        if not name or len(name) < 4: continue
        n, tail = low(name), r['taxonomy']['hierarchy'][-1]
        if kind == 'nature' and (r['confidence'] < .7 or re.search(r'\b(jebel|jbel|djebel|ighil|adrar|tizi)\b', n) or tail == 'mountain') and not re.search('cascade|waterfall|gorge|valle', n): continue   # mountains come from the map itself
        if kind == 'nature' and not NATURE.search(n): continue   # visitors pin all sorts of things as nature
        g = wkb.loads(r['geometry'])
        if misplaced(n, kind, g.x, g.y): continue
        item = {'name': name, 'kind': kind, 'activity': does(name, kind, tail.replace('atv_rental_tour', 'quad')), 'score': r['confidence'] + .3 * bool(r['websites']) + .2 * bool(r['phones']) + .2 * bool(r['emails'])}
        if kind in ('water', 'ride', 'tour', 'hammam', 'craft', 'fun') and not re.match('(souk|marche|market)', n): item['company'] = name
        if r['phones']: item['tel'] = r['phones'][0]
        if len(set(r['phones'] or [])) > 1: item['tel2'] = next(t for t in r['phones'] if t != r['phones'][0])
        mail = next((m for m in r['emails'] or [] if re.fullmatch(r'[\w.+-]+@[\w-]+(\.[\w-]+)+', m)), None)
        if mail: item['mail'] = mail
        if web(r): item['web'] = web(r)
        for key, site in ('page', 'facebook'), ('insta', 'instagram'):
            u = next((u for u in (r['socials'] or []) + (r['websites'] or []) if re.match(rf'https?://([\w-]+\.)?{site}\.com/\w', u)), None)
            if u: item[key] = u.replace('http://', 'https://')
        if 'web' in item and re.search(r'(facebook|instagram)\.com', item['web']): del item['web']
        add((g.x, g.y), item)

    photos = json.loads(f.read_text()) if (f := ROOT / 'data/photos.json').exists() else {}
    hours, checked, more, videos = (json.loads((ROOT / f'data/{f}.json').read_text()) for f in ('hours', 'checked', 'more_photos', 'videos'))
    closed = set((ROOT / 'data/closed.txt').read_text().splitlines())   # marked closed by local helpers
    top = [h for reg in REGIONS.values() for h in reg['highlights']]
    mine = {k: [h for h in top if region(*h['at']) == k] for k in REGIONS}   # by position, whatever list it was written in
    same = [(re.compile(h['same'].rstrip('!')), h['same'].endswith('!'), h) for h in top if h.get('same')]   # "!": a name so well known that any other pin for it is wrong
    for k, reg in REGIONS.items():
        keep, grid = [], {}
        for p in sorted(found[k], key=lambda p: -p['score']):
            if mined(*p['at']): continue
            n, at = low(p['name']), p['at']
            if any(low(h) in n for h in HIDDEN): continue
            if any(rx.search(n) and (metres(at, h['at']) < 4000 or alone) for rx, alone, h in same if 'company' not in p or metres(at, h['at']) < 300 and not re.search('tour|trip|camp|surf|quad|school', n)): continue
            if any(re.search(rf'\b({rx})\b', n) and metres(at, (x, y)) > 60000 for x, y, rx in CITY.values()): continue   # named after a city far away
            if re.search('national', n) and re.search('par[ck]', n):
                if any(words(p['name']) == words(q['name']) or len(words(p['name']) & words(q['name'])) > 1 for q in keep if 'national' in low(q['name'])): continue
            cell = round(at[0] * 20), round(at[1] * 20)
            if any(twin(p, q) for i in (-1, 0, 1) for j in (-1, 0, 1) for q in grid.get((cell[0] + i, cell[1] + j), [])): continue
            t = town(*at)
            if re.match(r'bab\b', n) and not (t and t[3] > 5 and metres(at, t[1:3]) < 4500): continue   # in the hills, Bab is a mountain pass, not a gate
            if t: p['town'] = t[0]
            if PLAIN.search(n) or n in ('the lake',):
                if not t: continue
                p['name'] = f"{p['name']} near {t[0]}"
            ph = photos.get(f"{k}/{p['name']}")
            if ph: p['photo'], p['by'] = ph
            if thin(p) or any(low(q['name']) == low(p['name']) and metres(at, q['at']) < 25000 for q in keep): continue
            keep.append({a: b for a, b in p.items() if a not in ('score', 'known', 'form')})
            grid.setdefault(cell, []).append(p)
        keep.sort(key=lambda p: (p['kind'], p['name']))
        first = []
        for h in mine[k]:
            t = town(*h['at'])
            first.append({**{a: b for a, b in h.items() if a != 'same'}, 'top': 1, **({'town': t[0]} if t else {})})
        for p in first + keep:   # opening hours and prices (with source and month), and what local helpers have checked
            key = f"{k}/{p['name']}"
            if key in hours: p['hours'] = hours[key]
            if key in checked: p['checked'] = checked[key]
            if key in more and p.get('photo'): p['more'] = more[key]   # extra photos to swipe
            if key in videos: p['video'] = videos[key]   # a video about a little-known place
        first, keep = ([p for p in l if f"{k}/{p['name']}" not in closed] for l in (first, keep))
        used = {p.get('town') for p in first + keep}
        centres = {n: [round(x, 5), round(y, 5)] for v in towns.values() for n, x, y, _ in v if n in used and region(x, y) == k}
        yield k, {'name': reg['name'], 'updated': release.split('/')[1][:10], 'towns': {**centres, **reg['towns']}, 'places': first + keep}

def newest(): return 'release/2026-12-16.0/' if os.environ.get('KHFI_CACHE') else sorted(re.findall(r'<Prefix>(release/\d{4}-\d\d-\d\d\.\d+/)</Prefix>', listing(prefix='release/', delimiter='/')))[-1]

if __name__ == '__main__':
    out = dict(build(newest()))
    (ROOT / 'js/places').mkdir(exist_ok=True)
    counts = {k: ((ROOT / f'js/places/{k}.js').read_text().count('"kind"') if (ROOT / f'js/places/{k}.js').exists() else 0) for k in out}
    for k, d in out.items():
        n = len(d['places'])
        print(f'{k}: {n} things to do in {len({p.get("town") for p in d["places"]})} towns (was {counts[k]})')
        if n < counts[k] * (.6 if not DRY else 0): sys.exit(f'{k} lost too many places; nothing written. Check the new release first.')
    if DRY: sys.exit()
    for k, d in out.items():
        (ROOT / f'js/places/{k}.js').write_text(f'(window.KHFI_PLACES ||= {{}}).{k} = {json.dumps(d, ensure_ascii=False, separators=(",", ":"))};\n')
