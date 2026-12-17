# 흰 배경 위의 채색 그림에서 배경만 빼서 투명하게 (가장자리에서 이어진 흰 곳만 빼므로 흰 동정 · 바지는 남는다)
# 실행: python tools/cut-white.py <원본> <저장 이름.webp> [긴 변 픽셀=1200]
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageMath

src, out = sys.argv[1], sys.argv[2]
long_side = int(sys.argv[3]) if len(sys.argv) > 3 else 1200
im = Image.open(src).convert('RGB')
w, h = im.size

# 1) 흰 정도: 가장 어두운 채널이 밝고 채도가 낮으면 흰 바탕 후보
r, g, b = im.split()
lo = ImageChops.darker(ImageChops.darker(r, g), b)
hi = ImageChops.lighter(ImageChops.lighter(r, g), b)
sat = ImageChops.subtract(hi, lo)
cand = Image.eval(lo, lambda v: 255 if v > 228 else 0)
cand = ImageChops.multiply(cand, Image.eval(sat, lambda v: 255 if v < 22 else 0))

# 2) 가장자리에서 이어진 후보만 바탕으로 (테두리 한 줄을 후보로 칠한 뒤 바깥에서 채우기)
cand = cand.copy()
d = ImageDraw.Draw(cand)
d.rectangle((0, 0, w - 1, h - 1), outline=255)
ImageDraw.floodfill(cand, (0, 0), 128)
bg = Image.eval(cand, lambda v: 255 if v == 128 else 0)
# 2-1) 갇힌 바탕(오랏줄 고리 안 · 팔과 몸 사이): Gemini 바탕은 순백(255)이고 흰 옷은 누런 기가 있다.
#      순백에 가까운 곳 중 3px 보다 넓은 덩어리만 바탕으로 더한다(작은 반짝임은 남긴다)
pure = ImageChops.multiply(Image.eval(lo, lambda v: 255 if v >= 250 else 0), Image.eval(sat, lambda v: 255 if v < 6 else 0))
pure = pure.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
bg = ImageChops.lighter(bg, pure)

# 3) 가장자리 다듬기: 바탕을 1px 넓히고 살짝 흐려 부드러운 테두리
band = bg.filter(ImageFilter.MaxFilter(11))          # 바탕과 맞닿은 띠 (흰 옷 안쪽은 건드리지 않는다)
bg = bg.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
alpha = ImageChops.invert(bg)

# 4) 띠 안에서는 밝을수록 투명하게(흰 바탕이 섞인 테두리 픽셀), 그리고 섞인 흰 기운을 걷어 낸다
white_a = lo.point(lambda v: max(0, min(255, int((255 - v) * 255 / 70))))
alpha = Image.composite(ImageChops.darker(alpha, white_a), alpha, band)
def unwhite(c):  # c = a·색 + (1-a)·흰색 → 색
    return ImageMath.lambda_eval(lambda e: e['convert'](e['min'](e['max']((e['c'] - (255 - e['a'])) * 255 / e['max'](e['a'], 1), 0), 255), 'L'), c=c, a=alpha)
out_im = Image.merge('RGBA', (unwhite(r), unwhite(g), unwhite(b), alpha))
bb = alpha.point(lambda v: 255 if v > 8 else 0).getbbox()
out_im = out_im.crop((max(0, bb[0] - 6), max(0, bb[1] - 6), min(w, bb[2] + 6), min(h, bb[3] + 6)))
s = long_side / max(out_im.size)
if s < 1: out_im = out_im.resize((round(out_im.width * s), round(out_im.height * s)), Image.LANCZOS)
out_im.save(out, quality=86, method=6)
print(out, out_im.size)
