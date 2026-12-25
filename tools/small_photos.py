"""Makes the small copies the cards and lists use (assets/small), so a phone never unpacks a big photo to show a small one.
Run it after adding a photo to assets/places, then tools/build_offline.py. Needs Pillow."""
import pathlib
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent / 'assets'
(ROOT / 'small').mkdir(exist_ok=True)
for f in sorted((ROOT / 'places').glob('*.jpg')):
    im = Image.open(f).convert('RGB')
    k = max(380 / im.width, 340 / im.height)
    if k < 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(ROOT / 'small' / (f.stem + '.webp'), quality=80, method=6)
