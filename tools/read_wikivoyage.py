"""Writes data/hotel_notes.json from saved Wikivoyage pages (CC BY-SA 4.0).   read_wikivoyage.py FOLDER
Fetch the pages slowly, one at a time: https://en.wikivoyage.org/wiki/<Town>."""
import html, json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
SKIP = 'Africa Arabic Berber French Melilla Spain Spanish Morocco'.split()
text = lambda s: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<style.*?</style>|<[^>]+>', '', s, flags=re.S))).strip()
towns = {}
for f in (ROOT / 'js/places').glob('*.js'):
    for n, t in json.loads(re.search(r'= (\{"name.*\});', f.read_text())[1])['towns'].items(): towns[n.lower()] = t if isinstance(t, list) else t['at']
towns.update({'fez': towns['fes'], 'taroudannt': towns['taroudant'], "m'hamid": [-5.7203, 29.8259], 'tafraoute': [-8.9747, 29.7215], 'errachidia': [-4.4266, 31.9314], 'todra gorge': [-5.5897, 31.5875], 'ait benhaddou': [-7.1318, 31.0472]})
out = []
for f in sorted(pathlib.Path(sys.argv[1]).glob('*.html')):
    if f.stem.split('_')[0] in SKIP: continue
    h = f.read_text()
    parts = re.split(r'(<h[234][^>]*id="[^"]+"[^>]*>)', h)
    sleep = None
    for i in range(1, len(parts), 2):
        depth, name = int(parts[i][2]), re.search('id="([^"]+)"', parts[i])[1]
        if name.split('_')[0] == 'Sleep': sleep = depth
        elif sleep and depth <= sleep: sleep = None
        if not sleep: continue
        for v in re.findall(r'<bdi class="vcard".*?</bdi>\s*</bdi>|<bdi class="vcard".*?(?=<bdi class="vcard"|</li>)', parts[i + 1], re.S):
            g = lambda c: (m := re.search(rf'<(\w+)[^>]*class="[^"]*{c}(?=[\s"])[^"]*"[^>]*>(.*?)</\1>', v, re.S)) and text(m[2])
            n, note = g('listing-name'), g('listing-content')
            if not n or len(n) < 4 or re.search(r'pressing|laundry|restaurant|school', n, re.I) or not note or len(note) < 25 or re.search(r'\bclosed\b|dead link', note, re.I): continue
            note = re.sub(r'([a-z][.!])(?=[A-Z])', r'\1 ', re.sub(r'\[[^\]]*\]', '', note))
            if len(note) > 260: note = (re.match(r'.{60,260}[.!](?=\s)', note) or [note[:0]])[0]
            if not note: continue
            la, lo = g('latitude'), g('longitude')
            mail, web = re.search(r'mailto:([^"]+)', v), re.search(r'class="[^"]*listing-url[^"]*".*?href="(https?://[^"]+)"|<a rel="mw:ExtLink nofollow" href="(https?://[^"]+)"', v, re.S)
            key = f.stem.replace('_', ' ').lower()
            if not la and key not in towns: continue
            tel = g('listing-phone')
            out.append({k: x for k, x in dict(name=n, note=note, page=f.stem, at=[float(lo), float(la)] if la else None, near=towns.get(key), tel=tel and re.split('[,;]', tel)[0], mail=mail and mail[1], web=web and html.unescape(web[1] or web[2])).items() if x or k == 'at'})
(ROOT / 'data/hotel_notes.json').write_text(json.dumps(out, ensure_ascii=False, indent=0))
print(len(out), 'notes')
