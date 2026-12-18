# Gemini가 그린 '도트풍' 그림 → 게임에 쓰는 진짜 도트 (작은 크기 · 정해진 색 수 · 투명 바탕)
# Gemini 그림은 점 크기가 고르지 않고 색이 수백 가지라 그대로 줄이면 뭉개진다. 이 도구가 한 번에 고친다.
#
# 실행: python tools/pixelize.py <원본> <저장.png> <가로 칸 수> [옵션]
#   --grid 열x행      스프라이트 시트: 원본을 열x행 칸으로 나눠 칸마다 줄인 뒤 다시 한 장으로 붙인다
#   --bg magenta|white|none   빼낼 바탕색 (캐릭터 · 소품은 magenta 를 권한다: 흰 옷이 지워지지 않게). 기본 magenta
#   --pal night       밤 판(장터 · 대청 · 명부전 · 매복 · 포박)의 24색(js/mg/pixel.js NIGHT)으로 맞춘다
#   --colors N        --pal 을 안 쓸 때 그림에서 뽑을 색 수 (기본 24)
#   --auto N         칸을 고르게 나누지 않고 붙어 있는 덩어리로 인물 N명을 찾아 나눈다 (Gemini 시트는 간격이 고르지 않고 겹친다)
#   --height H       가장 큰 칸의 키를 H 칸으로, 모든 칸을 같은 배율로 줄인다 (걷기 · 웅크림 키 차이가 유지된다)
#   --keep            바탕 판(배경)처럼 잘라 내지 않고 원본 비율 그대로 줄인다 (자동: --bg none 이면 켜짐)
#
# 예) 강림 걷기 4칸 시트, 칸당 16칸 폭:  python tools/pixelize.py gangrim.png ../assets/mg/gangrim_walk.png 16 --grid 4x1
#     장터 바탕 판 320 칸 폭:            python tools/pixelize.py market.png ../assets/mg/bg_market.png 320 --bg none
import sys, argparse
from PIL import Image

NIGHT = ['#07060a', '#100f19', '#1c1a28', '#2a2838', '#3f3d52', '#1e151b', '#5c3533', '#625352', '#7f6f68',
         '#7f361b', '#b9511f', '#d7722c', '#f0b358', '#fcd47c', '#fbe7a5', '#824b33', '#985a3a', '#a2755a',
         '#6b1f24', '#b23a26', '#c8c1c4', '#2f3a5c', '#4f5f8a', '#4a3a22']

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('width', type=int)
ap.add_argument('--grid', default='1x1'); ap.add_argument('--bg', default='magenta')
ap.add_argument('--pal', default=''); ap.add_argument('--colors', type=int, default=24)
ap.add_argument('--keep', action='store_true')
ap.add_argument('--auto', type=int, default=0, help='칸을 고르게 나누지 않고 붙어 있는 덩어리로 인물 N명을 찾아 나눈다')
ap.add_argument('--scale', type=float, default=0, help='원본 픽셀 → 도트 배율을 직접 준다 (여러 시트의 도트 굵기를 똑같이: 0.194 = 강림 키 64칸)')
ap.add_argument('--height', type=int, default=0, help='가장 큰 칸의 키를 이 칸 수로 맞추고, 모든 칸을 같은 배율로 줄인다')
a = ap.parse_args()
cols, rows = map(int, a.grid.lower().split('x'))
keep = a.keep or a.bg == 'none'

im = Image.open(a.src).convert('RGBA')
KEY = {'magenta': (255, 0, 255), 'white': (255, 255, 255)}.get(a.bg)

def unbg(c):
    if not KEY: return c
    px = c.load()
    for y in range(c.height):
        for x in range(c.width):
            r, g, b, al = px[x, y]
            if a.bg == 'magenta':
                # 자홍 바탕: 빨강 · 파랑이 높고 초록이 낮은 곳 (분홍빛 가장자리까지)
                # 자홍 바탕 + Gemini 반짝이 표시(연분홍): 빨강 · 파랑이 초록보다 확 높은 곳
                if r > 170 and b > 150 and r - g > 45 and b - g > 45 and abs(r - b) < 90: px[x, y] = (0, 0, 0, 0)
            elif min(r, g, b) > 236 and max(r, g, b) - min(r, g, b) < 14:
                px[x, y] = (0, 0, 0, 0)
    return c

if a.auto:
    im = unbg(im); W0, H0 = im.size
    # 붙어 있는 덩어리(연결 성분)로 사람을 찾는다: 인물끼리 세로줄이 겹쳐도(담뱃대 연기 · 멍석 · 던진 돌) 나뉜다.
    #  큰 덩어리 N개가 사람이고, 작은 덩어리(연기 · 돌 · 떨어진 띠)는 가장 가까운 사람에게 붙인다.
    import numpy as np
    from collections import deque
    A = np.array(im.getchannel('A'))[::2, ::2] > 0
    h2, w2 = A.shape; lab = np.zeros((h2, w2), np.int32); comps = []
    for y0 in range(h2):
        for x0 in range(w2):
            if A[y0, x0] and not lab[y0, x0]:
                n = len(comps) + 1; lab[y0, x0] = n; q = deque([(y0, x0)]); pts = []
                while q:
                    y, x = q.popleft(); pts.append((y, x))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            yy, xx = y + dy, x + dx
                            if 0 <= yy < h2 and 0 <= xx < w2 and A[yy, xx] and not lab[yy, xx]:
                                lab[yy, xx] = n; q.append((yy, xx))
                ys, xs = zip(*pts); comps.append({'n': n, 'size': len(pts), 'cx': sum(xs) / len(xs), 'cy': sum(ys) / len(ys),
                                                  'box': (min(xs), min(ys), max(xs), max(ys))})
    big = sorted(comps, key=lambda c: -c['size'])[:a.auto]
    # 여러 줄로 놓인 시트(소품 6×2 등): 위아래로 크게 떨어진 줄마다 왼쪽부터 센다
    big.sort(key=lambda c: c['cy']); line, prev = 0, None
    for c in big:
        if prev is not None and c['box'][1] > prev: line += 1
        c['line'] = line; prev = max(prev or 0, c['box'][3]) if c['box'][1] <= (prev or 0) else c['box'][3]
    big.sort(key=lambda c: (c['line'], c['cx']))
    owner = {c['n']: i for i, c in enumerate(big)}
    for c in comps:
        if c['n'] in owner or c['size'] < 6: continue      # 6점 미만 티끌은 버린다
        d = lambda b: max(0, b['box'][0] - c['cx'], c['cx'] - b['box'][2]) + max(0, b['box'][1] - c['cy'], c['cy'] - b['box'][3])
        owner[c['n']] = min(range(len(big)), key=lambda i: d(big[i]))
    full = np.array(im)
    labf = np.repeat(np.repeat(lab, 2, 0), 2, 1)[:H0, :W0]
    raw = []
    for i in range(len(big)):
        keepn = [n for n, o in owner.items() if o == i]
        m = np.isin(labf, keepn)
        one = full.copy(); one[..., 3] = np.where(m, one[..., 3], 0)
        c = Image.fromarray(one); raw.append(c.crop(c.getbbox()))
    cols, rows = len(raw), 1
else:
    cw, ch = im.width // cols, im.height // rows
    raw = [unbg(im.crop((i * cw, j * ch, (i + 1) * cw, (j + 1) * ch))) for j in range(rows) for i in range(cols)]
    if not keep: raw = [c.crop(c.getbbox()) if c.getbbox() else c for c in raw]

def down(c, k):
    # 평균 대신 '칸 안에서 가장 많은 색'을 고른다: 섞인 색 · 자홍 테두리가 생기지 않고 윤곽선이 산다
    from collections import Counter
    from PIL import ImageFilter
    al = c.getchannel('A').filter(ImageFilter.MinFilter(3))      # 바탕과 섞인 가장자리 1칸을 먼저 걷어 낸다
    c = c.copy(); c.putalpha(al)
    w, h = max(1, round(c.width * k)), max(1, round(c.height * k))
    q = c.convert('RGB').quantize(colors=48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    qp, ap_, pal = q.load(), al.load(), q.getpalette()
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0)); op = out.load()
    for ty in range(h):
        y0, y1 = int(ty / k), max(int(ty / k) + 1, int((ty + 1) / k))
        for tx in range(w):
            x0, x1 = int(tx / k), max(int(tx / k) + 1, int((tx + 1) / k))
            cnt, solid, tot = Counter(), 0, 0
            for y in range(y0, min(y1, c.height)):
                for x in range(x0, min(x1, c.width)):
                    tot += 1
                    if ap_[x, y]: solid += 1; cnt[qp[x, y]] += 1
            if tot and solid * 3 >= tot:   # 3분의 1만 차도 칠한다: 갓 챙 같은 가는 선이 끊기지 않게
                i = cnt.most_common(1)[0][0]
                op[tx, ty] = (pal[i * 3], pal[i * 3 + 1], pal[i * 3 + 2], 255)
    return out

if a.scale or a.height:
    k = a.scale or a.height / max(c.height for c in raw)          # 모든 칸 같은 배율 (웅크린 칸은 그만큼 낮게)
    cells = [down(c, k) for c in raw]
    CW = max(c.width for c in cells)
else:
    cells = [down(c, a.width / c.width) for c in raw]
    CW = a.width
H = max(c.height for c in cells)
if a.scale or a.height: CW = max(CW, a.width)
sheet = Image.new('RGBA', (CW * cols, H * rows), (0, 0, 0, 0))
for k, c in enumerate(cells):
    # 칸 안에서 발끝(아래)을 맞춘다: 걷기 프레임이 위아래로 튀지 않게
    sheet.paste(c, ((k % cols) * CW + (CW - c.width) // 2, (k // cols) * H + H - c.height))
a.width = CW

# 색 줄이기: 정해진 묶음 색 또는 그림에서 뽑은 N색. 투명한 곳은 건드리지 않는다
alpha = sheet.getchannel('A')
rgb = sheet.convert('RGB')
if a.pal == 'night':
    pal = Image.new('P', (1, 1))
    flat = [int(h[i:i + 2], 16) for h in NIGHT for i in (1, 3, 5)]
    pal.putpalette(flat + flat[:3] * (256 - len(NIGHT)))
    q = rgb.quantize(palette=pal, dither=Image.Dither.NONE)
else:
    q = rgb.quantize(colors=a.colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
out = q.convert('RGBA'); out.putalpha(alpha)
out.save(a.out)
print(f'{a.out}: {out.width}x{out.height}, 칸 {cols}x{rows} (칸당 {a.width}x{H})')
