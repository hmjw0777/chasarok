// 미니게임 공통 정보판 (캔버스 위 HTML): 상태 한 줄 · 막대 · 시간 · 도움말 · 단서 칸 · 마침 단추
// 판마다 캔버스에 사각형을 칠하던 것을 한 부품으로 모았다. 한지 · 먹 테두리(안내 카드와 같은 재료), 판 크기는 글자에 맞춰 늘어난다.
//   const hud = makeHud(root, { bars: [{ id: 'sus', label: '눈치' }], timer: true, hint: '…', clues: { title: '핵심 단서', n: 3 }, end: { label: '수색을 마친다', key: 'Enter', onClick } });
//   sayTop: true 면 자막을 오른쪽 위에 둔다 (아래쪽이 놀이 자리인 판).
//   card: { img: 그림 주소, title, text } 를 주면 오른쪽 아래에 '찾을 사람의 표' 같은 그림 카드를 둔다.
//   매 프레임 hud.set({ say: '자막' 또는 '', hint: '바뀌는 도움말(줄바꿈 \n 가능)', status: ['글', 'warn'|'hot'|'calm'], bars: { sus: 0~1 }, time: 초(null 이면 지움), clues: ['찾은 이름' 또는 null, …] });
// 바뀐 값만 DOM 에 쓴다.
// PC · 휴대폰 문구: 글은 모두 touchText 를 거친다 ('마우스를 대면' → '손가락으로 짚으면', '클릭' → '누르기' …).
//   자동 변환으로 어색하면 글 자리에 { pc: 'PC 문구', m: '휴대폰 문구' } 를 넣는다.
import { esc } from '../ui.js';
import { touchText, isTouch } from '../minigame.js';
const tx = v => (v && typeof v === 'object' ? (isTouch() ? v.m : v.pc) : touchText(v)) ?? '';

export function makeHud(root, spec = {}) {
  const box = document.createElement('div');
  box.className = 'mg-hud' + (spec.right ? ' right' : '');
  // 'Esc 멈춤 · 하는 법 다시 보기' 는 화면 오른쪽 아래 구석 대신 정보판 맨 아래에 둔다 (구석의 그림 · 글과 겹치지 않게). 휴대폰은 '멈춤' 단추가 대신한다
  const escLine = !isTouch() && !root.closest('.mg-demo') ? document.querySelector('#minigame .mg-esc') : null;
  const bars = spec.bars || [];
  box.innerHTML = `
    <div class="hud-panel hud-top">
      <div class="hud-row"><span class="hud-status"></span>${spec.timer ? '<span class="hud-time"></span>' : ''}</div>
      ${bars.map(b => `<div class="hud-bar" data-id="${b.id}"><span class="hud-label">${esc(b.label)}</span><span class="hud-track"><i></i></span></div>`).join('')}
      ${spec.hint != null ? `<div class="hud-hint">${esc(tx(spec.hint))}</div>` : ''}
      ${escLine ? `<div class="hud-esc">${esc(escLine.textContent)}</div>` : ''}
    </div>
    ${spec.clues ? `<div class="hud-panel hud-clues"><span class="hud-ctitle">${esc(spec.clues.title || '단서')} <b>0 / ${spec.clues.n}</b></span>${'<span class="hud-slot">?</span>'.repeat(spec.clues.n)}</div>` : ''}
    ${spec.card ? `<div class="hud-panel hud-card"><img alt="" src="${spec.card.img}"><span><b>${esc(tx(spec.card.title))}</b>${esc(tx(spec.card.text))}</span></div>` : ''}
    <div class="hud-say${spec.sayTop ? ' top' : ''}" hidden></div>
    ${spec.end ? `<button type="button" class="btn btn-red hud-end">${esc(tx(spec.end.label))}${spec.end.key && !isTouch() ? ` <small>${esc(spec.end.key)}</small>` : ''}</button>` : ''}`;
  root.appendChild(box);
  // 판 크기는 바뀔 때만 잰다 (이름표마다 clientWidth 를 읽으면 위치를 쓴 직후라 매번 레이아웃을 다시 계산했다 — 프레임 드랍 대책)
  let boxW = 0, boxH = 0;
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { boxW = box.clientWidth; boxH = box.clientHeight; }) : null;
  ro?.observe(box);
  const q = s => box.querySelector(s);
  const say = q('.hud-say'), st = q('.hud-status'), tm = q('.hud-time'), ct = q('.hud-ctitle b'), slots = [...box.querySelectorAll('.hud-slot')];
  const lowIds = new Set(bars.filter(b => b.low).map(b => b.id));   // low: 남은 양 막대 (적을 때 붉게)
  const plainIds = new Set(bars.filter(b => b.plain).map(b => b.id));   // plain: 나아간 양 막대 (붉게 바뀌지 않는다)
  const fills = Object.fromEntries(bars.map(b => [b.id, box.querySelector(`.hud-bar[data-id="${b.id}"] i`)]));
  const endBtn = q('.hud-end'), hintEl = q('.hud-hint');
  const escEl = q('.hud-esc');
  if (escEl) { if (escLine.classList.contains('click')) escEl.classList.add('click'); escEl.onclick = e => { e.stopPropagation(); escLine.click(); }; }
  if (endBtn) endBtn.onclick = e => { e.stopPropagation(); spec.end.onClick?.(); };
  // 휴대폰: 도움말은 바뀐 뒤 6초 보이고 접힌다 (게임 화면을 덜 가리게). 정보판을 누르면 다시 펼친다
  let foldT = 0;
  const top = q('.hud-top');
  const unfold = () => { if (!hintEl) return; top.classList.remove('fold'); clearTimeout(foldT); foldT = setTimeout(() => top.classList.add('fold'), 6000); };
  if (isTouch() && hintEl) { top.classList.add('foldable'); top.onpointerdown = e => { e.stopPropagation(); top.classList.contains('fold') ? unfold() : (clearTimeout(foldT), top.classList.add('fold')); }; unfold(); }
  const last = {}, tags = new Map();
  const put = (k, v, f) => { if (last[k] !== v) { last[k] = v; f(v); } };
  return {
    el: box,
    set({ status, bars: bv, time, clues, hint, say: sv } = {}) {
      if (hintEl && hint !== undefined) put('h', tx(hint), v => { hintEl.textContent = v; hintEl.hidden = !v; if (v && isTouch()) unfold(); });
      if (sv !== undefined) put('say', tx(sv), v => { say.textContent = v; say.hidden = !v; });
      if (status) put('st', tx(status[0]) + '|' + (status[1] || ''), () => { st.textContent = tx(status[0]); st.dataset.tone = status[1] || ''; });
      if (bv) for (const id in bv) put('b' + id, Math.round(Math.max(0, Math.min(1, bv[id])) * 200), v => { fills[id].style.width = v / 2 + '%'; fills[id].classList.toggle('hot', plainIds.has(id) ? false : lowIds.has(id) ? v < 50 : v > 130); });
      if (tm && time !== undefined) put('t', time == null ? -1 : Math.max(0, Math.ceil(time)), v => { tm.textContent = v < 0 ? '' : `남은 시간 ${v}초`; tm.classList.toggle('low', v >= 0 && v <= 10); });
      if (clues) put('c', clues.join('|'), () => {
        ct.textContent = `${clues.filter(Boolean).length} / ${clues.length}`;
        clues.forEach((c, i) => { slots[i].textContent = c || '?'; slots[i].classList.toggle('got', !!c); });
      });
    },
    // 캔버스 위 이름표 (판 좌표 1280×674 기준): 글쇠 표시 · 고르는 길 이름. onClick 을 주면 누를 수 있는 단추가 된다.
    //   tag('up', { x, y, key: '↑', text: '언덕 지붕', cls: 'pulse', onClick }) · tag('up', null) 로 지운다
    tag(id, o) {
      let el = tags.get(id);
      if (!o) { if (el) { el.remove(); tags.delete(id); } return; }
      if (!el) {
        el = document.createElement(o.onClick ? 'button' : 'div');
        if (o.onClick) { el.type = 'button'; el.onclick = e => { e.stopPropagation(); el._f?.(); }; el.onpointerdown = e => e.stopPropagation(); }
        box.appendChild(el); tags.set(id, el);
      }
      el._f = o.onClick;
      let key = o.key && !(o.onClick && isTouch()) ? (isTouch() ? touchText(o.key) : o.key) : '';   // 휴대폰에서 누르는 이름표는 글쇠 표시 없이
      if (key && isTouch() && o.text) { const m = key.match(/‘([^’]+)’/); if (m && tx(o.text).includes(m[1])) key = ''; }   // 휴대폰: 글에 이미 단추 이름이 있으면 글쇠 표시를 빼서 두 번 쓰지 않는다
      const html = (key ? `<kbd>${esc(key)}</kbd>` : '') + (o.text ? `<span>${esc(tx(o.text))}</span>` : '');
      if (el._h !== html) { el._h = html; el.innerHTML = html; el._w = 0; }
      const cls = 'hud-tag' + (o.text ? '' : ' key') + (o.onClick && isTouch() ? ' tap' : '') + (o.cls ? ' ' + o.cls : '');
      if (el.className !== cls) { el.className = cls; el._w = 0; }
      // 화면 가장자리 이름표는 판 안으로 밀어 넣는다 (가운데 정렬이라 반쪽이 밖으로 잘리지 않게). 크기는 글이 바뀔 때만 잰다
      if (!ro || !boxW) { boxW = box.clientWidth; boxH = box.clientHeight; }
      const bw = boxW || 1280, bh = boxH || 674, k = bw / 1280;
      if (!el._w) { const sc = parseFloat(getComputedStyle(el).getPropertyValue('--s')) || 1; el._w = el.offsetWidth * sc * 1.06; el._hh = el.offsetHeight * sc * 1.06; }   // 1.06: 깜빡임(pulse) 확대 몫
      const hw = el._w / 2 + 6 * k, hh = el._hh / 2 + 4 * k;
      const px = Math.max(hw, Math.min(bw - hw, o.x * k)), py = Math.max(hh, Math.min(bh - hh, o.y * bh / 674));
      el.style.left = (px / bw * 100).toFixed(2) + '%'; el.style.top = (py / bh * 100).toFixed(2) + '%';
    },
    tagsOnly(ids) { for (const id of [...tags.keys()]) if (!ids.has(id)) this.tag(id, null); },
    hide(on = true) { box.hidden = on; },
    remove() { clearTimeout(foldT); ro?.disconnect(); box.remove(); }
  };
}
