# Gemini가 그린 '도트풍' 그림 → 게임에 쓰는 진짜 도트 (작은 크기 · 정해진 색 수 · 투명 바탕)
# Gemini 그림은 점 크기가 고르지 않고 색이 수백 가지라 그대로 줄이면 뭉개진다. 이 도구가 한 번에 고친다.
#
# 실행: python tools/pixelize.py <원본> <저장.png> <가로 칸 수> [옵션]
#   --grid 열x행      스프라이트 시트: 원본을 열x행 칸으로 나눠 칸마다 줄인 뒤 다시 한 장으로 붙인다
#   --bg magenta|white|none   빼낼 바탕색 (캐릭터 · 소품은 magenta 를 권한다: 흰 옷이 지워지지 않게). 기본 magenta
#   --pal night       밤 판(장터 · 대청 · 명부전 · 매복 · 포박)의 24색(js/mg/pixel.js NIGHT)으로 맞춘다
#   --colors N        --pal 을 안 쓸 때 그림에서 뽑을 색 수 (기본 24)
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
                if r > 170 and b > 150 and g < 110 and abs(r - b) < 90: px[x, y] = (0, 0, 0, 0)
            elif min(r, g, b) > 236 and max(r, g, b) - min(r, g, b) < 14:
                px[x, y] = (0, 0, 0, 0)
    return c

def shrink(c, w):
    if not keep:
        box = c.getbbox()
        if box: c = c.crop(box)
    h = max(1, round(c.height * w / c.width))
    # 넓은 칸 평균으로 줄인 뒤 투명도는 반을 기준으로 딱 자른다 (도트에 반투명 테두리가 남지 않게)
    s = c.resize((w, h), Image.BOX)
    al = s.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
    s.putalpha(al)
    return s

cw, ch = im.width // cols, im.height // rows
cells = [shrink(unbg(im.crop((i * cw, j * ch, (i + 1) * cw, (j + 1) * ch))), a.width) for j in range(rows) for i in range(cols)]
H = max(c.height for c in cells)
sheet = Image.new('RGBA', (a.width * cols, H * rows), (0, 0, 0, 0))
for k, c in enumerate(cells):
    # 칸 안에서 발끝(아래)을 맞춘다: 걷기 프레임이 위아래로 튀지 않게
    sheet.paste(c, ((k % cols) * a.width + (a.width - c.width) // 2, (k // cols) * H + H - c.height))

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
