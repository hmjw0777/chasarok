# 화면 재료 5장 다듬기: 바탕 질감은 이음새 없게, 붓 획 · 테두리 · 도장은 배경을 빼서 투명하게
# 실행: python tools/make-ui-art.py <Gemini 원본 폴더(1~5.webp)> assets/ui
import sys, os
from PIL import Image, ImageChops, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
src = lambda n: Image.open(os.path.join(SRC, f'{n}.webp')).convert('RGB')

def edge_mask(size):
    # 가운데 1, 가장자리 0 으로 부드럽게 (이음새 감추기용)
    n = 256; m = Image.new('L', (n, n))
    px = m.load()
    for y in range(n):
        for x in range(n):
            d = min(x, n - 1 - x, y, n - 1 - y) / (n / 2)  # 0 가장자리 .. 1 가운데
            k = min(1, d / 0.45)
            px[x, y] = int(255 * k * k * (3 - 2 * k))
    return m.resize(size, Image.BICUBIC)

def seamless(im):
    w, h = im.size
    shifted = ImageChops.offset(im, w // 2, h // 2)
    return Image.composite(im, shifted, edge_mask(im.size))

# 1. 한지
han = seamless(src(1)).resize((1024, 1024), Image.LANCZOS)
han.save(os.path.join(OUT, 'ui_hanji.webp'), quality=80)

# 2. 먹 바탕: 오른쪽 아래 Gemini 표식을 옆의 결로 덮고 나서 이음새 없앰
ink = src(2)
patch = ink.crop((1600, 1760, 1760, 1920))
ink.paste(patch, (1760, 1760))
ink.paste(ink.crop((1600, 1600, 1760, 1760)), (1760, 1600))
ink = seamless(ink).resize((1024, 1024), Image.LANCZOS)
ink.save(os.path.join(OUT, 'ui_ink.webp'), quality=80)

def ink_alpha(im, white=232, black=30):
    L = im.convert('L')
    a = L.point(lambda v: max(0, min(255, int((white - v) * 255 / (white - black)))))
    out = Image.new('RGBA', im.size, (14, 12, 12, 0)); out.putalpha(a)
    return out

def crop_alpha(im, pad=8):
    bb = im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()
    x0, y0, x1, y1 = bb
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))

# 3. 붓 획 6개: 2열 3행으로 나눠 각각 저장
st = ink_alpha(src(3))
W, H = st.size
names = ['stroke_long_a', 'stroke_long_b', 'stroke_bold_a', 'stroke_bold_b', 'stroke_dab', 'stroke_wave']
for i, nm in enumerate(names):
    c, r = i % 2, i // 2
    cell = st.crop((c * W // 2, r * H // 3, (c + 1) * W // 2, (r + 1) * H // 3))
    piece = crop_alpha(cell)
    if piece.width > 900: piece = piece.resize((900, round(piece.height * 900 / piece.width)), Image.LANCZOS)
    piece.save(os.path.join(OUT, f'ui_{nm}.webp'), quality=88)

# 4. 먹 테두리
fr = crop_alpha(ink_alpha(src(4)), pad=4)
fr = fr.resize((1200, round(fr.height * 1200 / fr.width)), Image.LANCZOS)
fr.save(os.path.join(OUT, 'ui_frame.webp'), quality=88)
print('frame', fr.size)

# 5. 도장 3개: 녹색 채널로 붉은 정도를 재서 투명도로, 색은 주홍 한 가지
se = src(5)
G = se.getchannel('G')
a = G.point(lambda v: max(0, min(255, int((228 - v) * 255 / (228 - 80)))))
red = Image.new('RGBA', se.size, (214, 62, 44, 0)); red.putalpha(a)
for nm, box in [('square', (100, 650, 700, 1300)), ('round', (740, 680, 1330, 1300)), ('tall', (1380, 620, 1880, 1340))]:
    s = crop_alpha(red.crop(box), pad=6)
    s.thumbnail((360, 360), Image.LANCZOS)
    s.save(os.path.join(OUT, f'ui_seal_{nm}.webp'), quality=88)
for f in sorted(os.listdir(OUT)):
    p = os.path.join(OUT, f); print(f, Image.open(p).size, os.path.getsize(p) // 1024, 'KB')
