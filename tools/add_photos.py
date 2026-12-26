"""Adds extra photos to places: data/more_photos.json, {"region/Place": [[file at Wikimedia Commons, "Author, licence"], …]}.
Reads a JSON list of {"key": "region/Place", "title": …, "w": width, "url": original address, "by": …, "lic": …} on standard input.
The files stay at Wikimedia Commons; only free licences are taken. Then run tools/update_places.py."""
import json, pathlib, re, sys
F = pathlib.Path(__file__).resolve().parent.parent / 'data/more_photos.json'
FREE = re.compile(r'^(CC BY(-SA)? \d\.\d|CC0|Public domain|CC BY(-SA)? \d\.\d [a-z]{2})$', re.I)
have, n = json.loads(F.read_text()), 0
for p in json.load(sys.stdin):
    if not FREE.match(p['lic']) or not p['by']: continue
    path = re.sub(r'^https://upload\.wikimedia\.org/wikipedia/commons/', '', p['url'].split('?')[0])
    if not re.match(r'[0-9a-f]/[0-9a-f]{2}/', path): continue
    path = ('thumb/' if p['w'] > 960 else '') + path
    if any(path == q[0] for q in have.setdefault(p['key'], [])): continue
    by = re.split(r' \.\. | https?://|, [A-Z][a-z]+ from|(?<=\w) from ', p['by'].replace('This Photo was taken by ', ''))[0].split('. Feel')[0].strip()
    have[p['key']].append([path, f"{by[:60]}, {p['lic']}"]); n += 1
F.write_text(json.dumps({k: v for k, v in sorted(have.items()) if v}, ensure_ascii=False, indent=0) + '\n')
print(n, 'added;', sum(map(len, have.values())), 'extra photos for', len(have), 'places')
