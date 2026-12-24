# -*- coding: utf-8 -*-
"""Кадри 3D-товару для сайту з рендерів viewer.html на еталонному манекені «Паломіно».
# Куратор C-792 (25.12.2026): вынесено зі scratchpad ref3d/save.py + crop.py, перевірено на kviten — jpg збігаються з сайтом.

    python -X utf8 3d/tools/frames.py <slug> [--raw DIR] [--out DIR] [--pair FILE]

Вхід: 1600×2000 png п'яти ракурсів (back, front, q34, side, left), знятих Playwright з
`3d/viewer.html?m=models/<slug>.glb&rot=-90&v=<ракурс>&still=1&clean=1` після `body.dataset.ready==='1'`
(+1,5 с), viewport 800×1000, deviceScaleFactor 2. Шукає `ref3d-raw-<slug>-<v>.png` у --raw,
інакше бере вже збережені `3d/views/<slug>/3d-<v>.png`.
Вихід: `3d/views/<slug>/3d-<v>.png`, кадри сайту `web/public/products/<slug>/3d-<v>.jpg` (960×1200, q85,
crop 200,150,1400,1650 — як у «Паломіно»; left на сайт не йде) і порівняння з еталоном (--pair):
верхній ряд «Паломіно», нижній — новий товар. Масштабувати по ширині куртки НЕ треба: манекен і камера —
константи (REF у viewer.html і Viewer3D.tsx), різний масштаб давав різний манекен.
Друкує рамку куртки (bbox) кожного кадру поруч з еталоном — розбіжність верху/ширини видно числом.
"""
import os, sys
from PIL import Image, ImageChops

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
REF = 'kvitkovyi-kin'            # еталон «Паломіно»
VIEWS = ['back', 'front', 'q34', 'side', 'left']
CROP = (200, 150, 1400, 1650)


def arg(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def bbox(im):
    """Рамка всього, що відрізняється від кутового пікселя фону більш ніж на 12."""
    bg = Image.new('RGB', im.size, im.getpixel((2, 2)))
    diff = ImageChops.difference(im, bg).convert('L').point(lambda x: 255 if x > 12 else 0)
    return diff.getbbox()


def main():
    if len(sys.argv) < 2 or sys.argv[1].startswith('--'):
        sys.exit(__doc__)
    slug = sys.argv[1]
    raw = arg('--raw')
    views_dir = os.path.join(ROOT, '3d', 'views', slug)
    out = arg('--out', os.path.join(ROOT, 'web', 'public', 'products'))
    pair = arg('--pair')
    os.makedirs(views_dir, exist_ok=True)
    os.makedirs(os.path.join(out, slug), exist_ok=True)
    for v in VIEWS:
        src = os.path.join(raw, f'ref3d-raw-{slug}-{v}.png') if raw else None
        if not src or not os.path.exists(src):
            src = os.path.join(views_dir, f'3d-{v}.png')
        if not os.path.exists(src):
            print(v, 'немає вхідного кадру', src); continue
        im = Image.open(src).convert('RGB')
        if im.size != (1600, 2000):
            print(v, 'УВАГА: розмір', im.size, '≠ 1600×2000 — кадр не співпаде з еталоном')
        dst_png = os.path.join(views_dir, f'3d-{v}.png')
        if os.path.abspath(src) != os.path.abspath(dst_png):
            im.save(dst_png)
        if v != 'left':
            im.crop(CROP).resize((960, 1200), Image.LANCZOS).save(
                os.path.join(out, slug, f'3d-{v}.jpg'), quality=85, optimize=True)
        ref_png = os.path.join(ROOT, '3d', 'views', REF, f'3d-{v}.png')
        ref_box = bbox(Image.open(ref_png).convert('RGB')) if os.path.exists(ref_png) else None
        print(f'{v:5} рамка {bbox(im)}  еталон {ref_box}')
    if pair:
        vs = VIEWS[:4]
        c = Image.new('RGB', (480 * 4, 600 * 2), 'white')
        for i, v in enumerate(vs):
            for row, (s, base) in enumerate([(REF, os.path.join(ROOT, 'web', 'public', 'products')), (slug, out)]):
                p = os.path.join(base, s, f'3d-{v}.jpg')
                if os.path.exists(p):
                    c.paste(Image.open(p).convert('RGB').resize((480, 600), Image.LANCZOS), (480 * i, 600 * row))
        c.save(pair); print('порівняння:', pair)


if __name__ == '__main__':
    main()
