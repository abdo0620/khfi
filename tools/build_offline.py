"""Writes offline.json: every file the app may need, for the "Keep Hidden Morocco on this phone" button. Run it after adding files."""
import json, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
files = [f for d in ('css', 'js', 'assets') for f in sorted((ROOT / d).rglob('*')) if f.is_file() and f.suffix != '.txt'] + [ROOT / f for f in ('index.html', 'privacy.html', 'terms.html', 'manifest.webmanifest', 'CREDITS.md')]
size = round(sum(f.stat().st_size for f in files) / 1e6)
(ROOT / 'offline.json').write_text(json.dumps({'size': size, 'files': [f.relative_to(ROOT).as_posix() for f in files]}, separators=(',', ':')))
print(len(files), 'files', size, 'MB')
