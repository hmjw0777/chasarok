// 캔버스 위 종이 · 먹 재료: 정보판(한지 · 먹 테두리)과 같은 결로 캔버스 안 UI(두루마리 · 장부 등)를 그린다.
// 그림판처럼 납작한 사각형 대신 한지 결 · 도장 먹점 · 붓 자국을 쓴다.
const TEX = {};
const tex = n => (TEX[n] ||= Object.assign(new Image(), { src: `assets/ui/${n}.webp` }));
['ui_hanji', 'ui_seal_round', 'ui_seal_square', 'ui_stroke_dab', 'ui_stroke_long_a'].forEach(tex);
const ok = im => im.complete && im.naturalWidth > 0;
// 종이 · 먹 그림이 다 불러졌는가 (불러진 뒤에만 그린 결과를 담아 둘 수 있다)
export const inkReady = () => Object.values(TEX).every(ok);

// 한지 결을 깐 종이 (x, y, w, h). 가장자리는 조금 어둡게.
export function paper(g, x, y, w, h, tone = 0) {
  const im = tex('ui_hanji');
  g.save();
  if (ok(im)) { g.fillStyle = g.createPattern(im, 'repeat'); g.translate(x, y); g.fillRect(0, 0, w, h); g.translate(-x, -y); }
  else { g.fillStyle = '#ece4d0'; g.fillRect(x, y, w, h); }
  if (tone) { g.fillStyle = `rgba(60,40,20,${tone})`; g.fillRect(x, y, w, h); }
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, 'rgba(90,60,30,.22)'); gr.addColorStop(0.12, 'rgba(90,60,30,0)'); gr.addColorStop(0.88, 'rgba(90,60,30,0)'); gr.addColorStop(1, 'rgba(90,60,30,.25)');
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.restore();
}
// 도장 결의 먹점 · 붉은 인: kind 'round' | 'square', color '#1c1a1e' 등. 물들인 그림을 담아 둔다.
const tinted = new Map();
export function seal(g, kind, color, cx, cy, size, alpha = 1) {
  const im = tex(kind === 'square' ? 'ui_seal_square' : 'ui_seal_round');
  if (!ok(im)) { g.save(); g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); g.arc(cx, cy, size / 2, 0, 7); g.fill(); g.restore(); return; }
  const key = kind + color;
  if (!tinted.has(key)) {
    const c = document.createElement('canvas'); c.width = 120; c.height = Math.round(120 * im.naturalHeight / im.naturalWidth);
    const q = c.getContext('2d'); q.drawImage(im, 0, 0, c.width, c.height); q.globalCompositeOperation = 'source-in'; q.fillStyle = color; q.fillRect(0, 0, c.width, c.height);
    tinted.set(key, c);
  }
  const c = tinted.get(key), h = size * c.height / c.width;
  g.save(); g.globalAlpha = alpha; g.drawImage(c, cx - size / 2, cy - h / 2, size, h); g.restore();
}
// 붓 자국 (가로 획): 밑줄 · 지운 표시
export function stroke(g, x, y, w, h, alpha = 1, long = false) {
  const im = tex(long ? 'ui_stroke_long_a' : 'ui_stroke_dab');
  if (!ok(im)) { g.save(); g.globalAlpha = alpha; g.fillStyle = '#17130f'; g.fillRect(x, y, w, h); g.restore(); return; }
  g.save(); g.globalAlpha = alpha; g.drawImage(im, x, y, w, h); g.restore();
}
// 대사 상자: 한지 · 먹 테두리. 글 폭에 맞춰 줄을 나누고 높이를 돌려준다 (글이 상자 밖으로 나가지 않는다)
export function talk(g, x, y, w, who, text, font, col = '#1c1a1e') {
  g.font = font(19);
  const lines = [];
  let cur = '';
  for (const word of String(text).split(' ')) { const t = cur ? cur + ' ' + word : word; if (g.measureText(t).width > w - 40 && cur) { lines.push(cur); cur = word; } else cur = t; }
  if (cur) lines.push(cur);
  const h = (who ? 50 : 24) + lines.length * 28;
  paper(g, x, y, w, h, 0.03);
  g.strokeStyle = '#1d1a16'; g.lineWidth = 3; g.strokeRect(x, y, w, h);
  if (who) { g.fillStyle = '#7a1c12'; g.font = font(16); g.fillText(who, x + 20, y + 26); }
  g.fillStyle = col; g.font = font(19);
  lines.forEach((l, i) => g.fillText(l, x + 20, y + (who ? 54 : 30) + i * 28));
  return h;
}
