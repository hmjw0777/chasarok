// 그려 둔 것 다시 쓰기 (12-21 프레임 드랍 대책 · 작성자: "줄당기기 · 윷놀이 끊김")
// 한지 무늬 · 붓글씨 같은 장식은 매 프레임 새로 그리면 느린 PC에서 끊긴다.
// 바뀌지 않는 조각은 처음 한 번 작은 캔버스에 그려 두고 drawImage 로 붙인다. (종 치기 temple.js keep 과 같은 방법)
const store = new Map();
export function keep(key, w, h, draw) {
  let c = store.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    draw(c.getContext('2d'));
    store.set(key, c);
    if (store.size > 400) store.delete(store.keys().next().value);   // 오래된 것부터 버린다
  }
  return c;
}

// 글자 한 줄을 그림으로 담아 두었다가 붙인다. fillText(str, x, y) 와 같은 자리 (textAlign 'left' | 'center' | 'right', 바탕선 기준).
// 웹 글꼴(그 글자들)이 아직 안 왔으면 담지 않고 그냥 그린다 (대체 글꼴로 굳지 않게).
// 글꼴은 글자 묶음별로 받으므로 check 에 글자를 함께 넘긴다
let scratch;
export function text(g, str, x, y, font, color, align = 'left') {
  str = String(str);
  if (!document.fonts?.check?.(font, str)) { g.save(); g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(str, x, y); g.restore(); return; }
  scratch ||= document.createElement('canvas').getContext('2d');
  scratch.font = font;
  const m = scratch.measureText(str);
  const left = Math.ceil(m.actualBoundingBoxLeft || 0) + 2, asc = Math.ceil(m.actualBoundingBoxAscent || 0) + 2;
  const w = left + Math.ceil(m.actualBoundingBoxRight || m.width) + 2, h = asc + Math.ceil(m.actualBoundingBoxDescent || 0) + 2;
  const c = keep(`t|${font}|${color}|${str}`, w, h, q => { q.font = font; q.fillStyle = color; q.textAlign = 'left'; q.fillText(str, left, asc); });
  const ax = align === 'center' ? x - m.width / 2 : align === 'right' ? x - m.width : x;
  g.drawImage(c, Math.round(ax - left), Math.round(y - asc));
}
