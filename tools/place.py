"""Adds a place to added.json, or hides one. Run by .github/workflows/place.yml, which fills in the variables below."""
import datetime, json, os, pathlib, re, sys, uuid
FILE = pathlib.Path(__file__).resolve().parent.parent / 'added.json'
REGIONS = dict(North='tangier', Rif='chefchaouen', Saiss='fes', Atlas='marrakech', Coast='essaouira', Tafilalt='merzouga', Souss='agadir', Sahara='dakhla')
get = lambda k: re.sub(r'\s+', ' ', os.environ.get(k, '')).strip()
data = json.loads(FILE.read_text())
region, name, do = REGIONS[get('REGION')], get('NAME'), get('DO')
key = f'{region}/{name}'
if not name or len(name) > 60: sys.exit('The name must have 1 to 60 letters.')
if do == 'add':
    text, spot = get('TEXT'), re.fullmatch(r'\(?(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\)?', get('SPOT'))
    if get('CHECKED') != 'true': sys.exit('Tick the box: the place must be checked first.')
    WAYS = {'big taxi': 'grand', 'small taxi': 'petit', 'city bus': 'stop', 'bus to other cities': 'coach', 'train': 'train', 'tram': 'tram', 'ferry': 'ferry'}
    way, to, price = WAYS.get(get('KIND')), get('TO')[:60], get('PRICE')
    if way and way != 'petit' and not to: sys.exit('Say where it goes.')
    if price and not re.fullmatch(r'[1-9]\d{0,2}', price): sys.exit('The price must be a number, such as 25.')
    if len(text) > 300 or not text and not way: sys.exit('Say what to do there, in 1 to 300 letters.')
    if re.search(r'https?:|www\.|\S@\S+\.\S|(?:\d[\s.-]?){8}', ' '.join((name, text, to)), re.I): sys.exit('Take out links, email addresses and phone numbers.')
    if not spot: sys.exit('The spot must look like 31.6258, -7.9891')
    y, x = map(float, spot.groups())
    if not (20.7 < y < 36.1 and -17.5 < x < -.9): sys.exit('This spot is not in Morocco. Is the order right? First 31.6, then -7.9.')
    data['places'] = [p for p in data['places'] if (p['region'], p['name'], p.get('to', '')) != (region, name, to if way else '')]
    today = datetime.date.today().isoformat()
    data['places'].append(dict(id=uuid.uuid4().hex, region=region, town=get('TOWN')[:60], kind='taxi' if way else get('KIND'), name=name, text=text, at=[round(x, 5), round(y, 5)], day=today, checked=today, **(dict(to=to, price=int(price or 0), way=way) if way else {})))
    data['hidden'] = [k for k in data['hidden'] if k != key]
elif do == 'hide':
    added = [p for p in data['places'] if (p['region'], p['name']) == (region, name)]
    shipped = f'"name":{json.dumps(name, ensure_ascii=False)}' in re.sub(r'"name": "', '"name":"', (FILE.parent / f'js/places/{region}.js').read_text())
    if not added and not shipped: sys.exit(f'There is no place called "{name}" in {get("REGION")}.')
    data['places'] = [p for p in data['places'] if p not in added]
    if shipped: data['hidden'] = sorted({*data['hidden'], key})
else:
    data['hidden'] = [k for k in data['hidden'] if k != key]
FILE.write_text(json.dumps(data, ensure_ascii=False, indent=1) + '\n')
print(do, key)
