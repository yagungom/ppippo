#!/usr/bin/env python3
"""GPT 원본 그림(art/src) → 게임이 쓰는 webp(assets).
시트는 흰 배경을 부드럽게 지우고, 칸마다 발 가운데가 칸 가운데에 오도록 다시 놓음 (자세가 바뀔 때 몸이 옆으로 튀지 않게).
필요: pip install pillow numpy scipy    실행: python3 tools/prep-art.py
"""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
SRC, OUT = ROOT / 'art/src', ROOT / 'assets'
CELL = 512
# 그림 안쪽에 갇힌 배경(바큇살 사이, 사다리 밑)도 뚫을 곳: 시트 → (x, y) 안쪽 점
HOLES = {'trucks': [(700, 152), (790, 145), (310, 800), (820, 850), (295, 868),
                    (157, 899), (402, 901), (132, 902), (256, 904), (121, 917), (355, 917), (414, 917), (122, 948),
                    (355, 948), (412, 949), (137, 960), (178, 953), (370, 961), (398, 961), (165, 961)]}


def cut(path):
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(float)
    lo, hi = rgb.min(2), rgb.max(2)
    white, _ = ndi.label((lo > 238) & (hi - lo < 14))
    ids = set(np.concatenate([white[0], white[-1], white[:, 0], white[:, -1]])) - {0}
    for x, y in HOLES.get(path.stem, []):
        near = white[y - 6:y + 7, x - 6:x + 7]
        near = near[near > 0]
        if near.size:
            ids.add(np.bincount(near).argmax())
    bg = np.isin(white, list(ids))
    band = ndi.binary_dilation(bg, iterations=3) & ~bg      # 테두리 선과 흰 배경이 섞인 곳
    alpha = np.where(bg, 0.0, 1.0)
    alpha[band] = np.clip((248 - lo[band]) / 190, 0, 1)
    a = np.maximum(alpha, 0.02)[..., None]
    col = np.clip((rgb - (1 - a) * 254) / a, 0, 255)
    return np.dstack([np.where(band[..., None], col, rgb), alpha * 255]).round().astype(np.uint8)


def sheet(path):
    im = cut(path)
    h, w = im.shape[:2]
    lab, n = ndi.label(im[..., 3] > 40)
    size = np.bincount(lab.ravel(), minlength=n + 1)
    owner = np.full(n + 1, -1)
    for i, c in enumerate(ndi.center_of_mass(lab > 0, lab, range(1, n + 1)), 1):
        if size[i] >= 60:
            owner[i] = int(c[0] // (h / 2)) * 3 + int(c[1] // (w / 3))
    grown = ndi.grey_dilation(lab, size=(5, 5))             # 반투명 가장자리까지 같은 칸으로
    cell_of = np.where(lab > 0, owner[lab], owner[grown])
    out = np.zeros((CELL * 2, CELL * 3, 4), np.uint8)
    people = path.stem in ('guard', 'rabbit', 'bear', 'cat', 'dog')
    for k in range(6):
        m = cell_of == k
        if not m.any():
            continue
        ys, xs = np.where(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        pic = np.where(m[y0:y1, x0:x1, None], im[y0:y1, x0:x1], 0)
        mid = (x1 - x0) / 2
        if people and not (path.stem != 'guard' and k in (1, 2, 5)):
            foot = np.where(pic[-26:, :, 3] > 128)[1]
            mid = (foot.min() + foot.max()) / 2
        elif people and k in (1, 2):                        # 한 발 든 자세: 선 자세와 같은 자리
            mid = stand + (k * w / 3) - x0
        if people and k == 0:
            stand = x0 + mid
        ox = int(round(CELL / 2 - mid))
        ox = max(0, min(CELL - pic.shape[1], ox))
        oy = CELL - 8 - pic.shape[0]
        assert oy >= 0 and pic.shape[1] <= CELL, (path.stem, k, pic.shape)
        r, c = divmod(k, 3)
        out[r * CELL + oy:r * CELL + oy + pic.shape[0], c * CELL + ox:c * CELL + ox + pic.shape[1]] = pic
    return Image.fromarray(out, 'RGBA')


def front(clean, row, stars):
    """건물만 남긴 그림과 빈 하늘 그림으로 나눔 → 해와 구름이 지붕 뒤로 지나감"""
    h, w = clean.shape[:2]
    col = np.zeros((h, 3))
    col[:len(row)] = row
    for y in range(len(row), h):                            # 건물 사이로 보이는 하늘색을 아래로 이어 감
        px = clean[y][np.abs(clean[y] - col[y - 1]).max(1) < 12]
        col[y] = col[y - 1] * 0.7 + np.median(px, axis=0) * 0.3 if len(px) > 12 else col[y - 1]
    far = np.abs(clean - col[:, None, :]).max(2)
    lab, _ = ndi.label(far < 16)
    bg = lab == lab[0, w // 2]
    bg[:560] = True                                         # 별은 하늘 그림에 둠
    rim = ndi.binary_dilation(bg, iterations=2) & ~bg
    alpha = np.where(bg, 0.0, 1.0)
    alpha[rim] = np.clip(far[rim] / 110, 0.15, 1)
    sky = np.broadcast_to(col[:, None, :], clean.shape).copy()
    if stars:
        sky[:560] = clean[:560]
    pic = np.dstack([clean, alpha * 255]).round().astype(np.uint8)
    return Image.fromarray(pic, 'RGBA'), Image.fromarray(sky.round().astype(np.uint8))


def split_sky(path):
    """하늘의 구름·해·달·무지개를 떼어 내고 빈 하늘을 메움 → 게임이 구름을 흘려 보냄 (옆으로 이어 붙여도 해가 둘이 안 됨)"""
    rgb = np.asarray(Image.open(path).convert('RGB')).astype(float)
    top = 606                                               # 이 위로는 하늘만 있음
    sky = rgb[:top]
    row = ndi.gaussian_filter1d(np.median(sky, axis=1), 4, axis=0)[:, None, :]
    diff = np.abs(sky - row).max(2)
    lab, _ = ndi.label(ndi.binary_dilation(diff > 14, iterations=3))
    parts, gone = [], np.zeros(lab.shape, bool)
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        m = lab[sl] == i
        if m.sum() < 1500 and path.stem == 'fire':          # 별은 그대로 둠
            continue
        gone[sl] |= m
        if m.sum() < 500 or sl[0].stop >= top:
            continue
        a = np.clip((diff[sl] - 8) / 30, 0, 1) * m
        a = np.maximum(a, ndi.binary_fill_holes(a > 0.9))
        parts.append((sl[1].start, sl[0].start, np.dstack([sky[sl], a * 255]).round().astype(np.uint8)))
    clean = rgb.copy()
    clean[:top] = np.where(ndi.binary_dilation(gone, iterations=6)[..., None], row, sky)
    return clean, parts, row[:, 0]


names = []
(OUT / 'sky').mkdir(exist_ok=True)
for p in sorted((SRC / 'sprites').glob('*.png')):
    (OUT / 'sprites').mkdir(exist_ok=True)
    sheet(p).save(OUT / 'sprites' / f'{p.stem}.webp', quality=88, method=6)
    names.append(f'sprites/{p.stem}')
for p in sorted((SRC / 'bg').glob('*.png')):
    (OUT / 'bg').mkdir(exist_ok=True)
    clean, _, row = split_sky(p)
    town, sky = front(clean, row, p.stem == 'fire')
    town.save(OUT / 'bg' / f'{p.stem}.webp', quality=86, method=6)
    sky.save(OUT / 'sky' / f'{p.stem}.webp', quality=86, method=6)
    names.append(f'sky/{p.stem}')
    names.append(f'bg/{p.stem}')
# 하늘 조각: 가까이 붙은 광선(해)은 한 그림으로 묶음
for place, tag in (('alley', 'day'), ('school', 'rain'), ('fire', 'night')):
    parts = split_sky(SRC / 'bg' / f'{place}.png')[1]
    orb = [q for q in parts if tag != 'rain' and q[0] > 1240 and q[1] < 220]
    clouds = sorted([q for q in parts if not any(q is o for o in orb)], key=lambda q: -q[2].shape[1])
    if orb:
        x0, y0 = min(q[0] for q in orb), min(q[1] for q in orb)
        x1, y1 = max(q[0] + q[2].shape[1] for q in orb), max(q[1] + q[2].shape[0] for q in orb)
        cv = Image.new('RGBA', (x1 - x0, y1 - y0))
        for x, y, a in orb:
            cv.alpha_composite(Image.fromarray(a, 'RGBA'), (x - x0, y - y0))
        cv.save(OUT / 'sky' / f'{tag}-orb.webp', quality=90, method=6)
        names.append(f'sky/{tag}-orb')
    for i, q in enumerate(clouds[:3]):
        Image.fromarray(q[2], 'RGBA').save(OUT / 'sky' / f'{tag}-{i}.webp', quality=88, method=6)
        names.append(f'sky/{tag}-{i}')
(OUT / 'art.json').write_text(json.dumps(names, indent=1) + '\n')

icon = Image.open(SRC / 'icon.png').convert('RGB')
icon.resize((1024, 1024), Image.LANCZOS).save(ROOT / 'art/icon.png')
icon.resize((512, 512), Image.LANCZOS).save(ROOT / 'icons/icon-maskable-512.png')
for s in (192, 512):
    icon.resize((s, s), Image.LANCZOS).save(ROOT / f'icons/icon-{s}.png')
print('\n'.join(names))
