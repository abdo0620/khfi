"""Writes checklist.html: one file with the main places, to send to local helpers. It works on a phone, also without internet.
Their answers come back as a text; read them in with tools/apply_checks.py."""
import json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
FR = json.loads((ROOT / 'js/lang/fr.js').read_text().split('window.KHFI_TEXT = ')[1].rstrip().rstrip(';'))
out = []
for f in sorted((ROOT / 'js/places').glob('*.js')):
    d = json.loads(re.search(r'= (\{"name.*\});', f.read_text())[1])
    for p in d['places']:
        if not p.get('top') and 'hours' not in p: continue
        say = [x for x in (p.get('warn'), p['activity'], p.get('history')) if x]
        hours = [x for x in (p.get('hours', {}).get(k) for k in ('open', 'price')) if x]
        out.append({'key': f"{f.stem}/{p['name']}", 'r': f.stem, 'region': FR.get(d['name'], d['name']), 'name': p['name'], 'town': p.get('town'), 'at': p['at'], 'en': say, 'fr': [FR.get(x, x) for x in say], 'hen': ' '.join(hours), 'hfr': ' '.join(FR.get(x, x) for x in hours)})
s = (ROOT / 'tools/checklist.template.html').read_text().replace('/*PLACES*/[]', json.dumps(out, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))
(ROOT / 'checklist.html').write_text(s)
print(len(out), 'places', len(s) // 1024, 'KB')
