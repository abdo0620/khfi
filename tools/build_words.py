"""Writes js/words.js: what the search needs to understand words. Offline, once.   build_words.py VOCAB
VOCAB is the vocab folder of spaCy's en_core_web_md 3.8.0 (MIT; the vectors are CC0). Needs numpy and spacy.
data/words.json holds French, Spanish, Arabic and Darija words with their English meaning."""
import base64, json, pathlib, re, sys
import numpy as np
from spacy.vocab import Vocab
ROOT = pathlib.Path(__file__).resolve().parent.parent
N, DIM = 11000, 48
v = Vocab().from_disk(sys.argv[1])
rows = {}
for k, r in v.vectors.key2row.items():
    try: t = v.strings[k]
    except KeyError: continue
    if re.fullmatch('[a-z]{2,14}', t): rows.setdefault(r, []).append(t)
need = set(re.findall('[a-z]+', ' '.join(json.loads((ROOT / 'data/words.json').read_text()).values())))
for f in (ROOT / 'js/places').glob('*.js'): need |= set(re.findall('[a-z]{3,}', ' '.join(p['activity'] + ' ' + p.get('history', '') for p in json.loads(re.search(r'= (\{"name.*\});', f.read_text())[1])['places']).lower()))
index = {t: r for r, ts in rows.items() for t in ts}
words = [t for t in sorted(need) if t in index]
have = set(words)
for r in sorted(rows):   # rows are roughly in order of how common the words are
    if len(words) >= N: break
    t = min(rows[r], key=len)
    if t not in have: words.append(t); have.add(t)
at = {}
for i, t in enumerate(words): at.setdefault(index[t], i)
same = {}   # words that share another word's meaning in the source, such as kids and children
for r, i in at.items():
    for t in sorted(rows[r], key=len)[:5]:
        if t not in have: same.setdefault(i, []).append(t)
M = np.array([v.vectors.data[index[t]] for t in words], np.float32)
M /= np.linalg.norm(M, axis=1, keepdims=True) + 1e-9
M -= M.mean(0)
_, _, P = np.linalg.svd(M[:8000], full_matrices=False)
M = M @ P[:DIM].T
M /= np.linalg.norm(M, axis=1, keepdims=True) + 1e-9
out = {'words': ' '.join(words), 'same': ' '.join(f'{i}:' + ','.join(t) for i, t in same.items()), 'dim': DIM, 'vectors': base64.b64encode((M * 127 / np.abs(M).max()).round().astype(np.int8).tobytes()).decode(), 'others': json.loads((ROOT / 'data/words.json').read_text())}
(ROOT / 'js/words.js').write_text('// What words mean, for the search. Written by tools/build_words.py.\nwindow.KHFI_WORDS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
ix = {t: i for i, t in enumerate(words)}
for q in ('beach', 'monkey', 'quiet', 'waterfall', 'relax'):
    s = M @ M[ix[q]]; print(q, [words[i] for i in np.argsort(-s)[1:9]])
print(len(words), (ROOT / 'js/words.js').stat().st_size // 1024, 'KB')
