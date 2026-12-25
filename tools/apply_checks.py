"""Reads the answers of local helpers.   apply_checks.py answers.txt [more.txt ...]
Places marked correct get the "Checked by a local" badge. Closed places go to data/closed.txt, corrections are printed for you to
write into data/highlights.json or data/hours.json by hand. Then run tools/update_places.py to rebuild the lists."""
import json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
checked = json.loads((ROOT / 'data/checked.json').read_text())
closed = set((ROOT / 'data/closed.txt').read_text().splitlines()) if (ROOT / 'data/closed.txt').exists() else set()
names = {f"{f.stem}/{p['name']}" for f in (ROOT / 'js/places').glob('*.js') for p in json.loads(re.search(r'= (\{"name.*\});', f.read_text())[1])['places']}
good = 0
for path in sys.argv[1:]:
    text = pathlib.Path(path).read_text()
    for m in re.finditer(r'Hidden Morocco-CHECK\s*', text):
        d = json.JSONDecoder().raw_decode(text[m.end():])[0]
        if not re.fullmatch(r'\d{4}-\d\d-\d\d', d.get('day', '')): sys.exit(f'{path}: no valid date')
        for key, a in d['a'].items():
            if key not in names: print('unknown place, skipped:', key); continue
            if a.get('v') == 'ok': checked[key] = max(d['day'], checked.get(key, '')); closed.discard(key); good += 1
            elif a.get('v') == 'closed': closed.add(key); checked.pop(key, None); print('CLOSED   ', key)
            elif a.get('v') == 'fix': checked.pop(key, None)
            extra = {k: a[k].strip() for k in ('hours', 'price', 'note') if (a.get(k) or '').strip()}
            if extra or a.get('v') == 'fix': print('TO WRITE ', key, extra, 'from', d.get('who') or 'a helper', d['day'])
(ROOT / 'data/checked.json').write_text(json.dumps(checked, ensure_ascii=False, indent=1))
(ROOT / 'data/closed.txt').write_text('\n'.join(sorted(closed)) + ('\n' if closed else ''))
print(good, 'places confirmed,', len(closed), 'closed. Now run tools/update_places.py.')
