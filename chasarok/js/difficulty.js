// 난이도 (입문 · 보통) — 2026-12-21 작성자 결정. 추천안: 저장소의 난이도_설정안.md
// 값은 판(저장 칸)이 아니라 기기 설정(meta.level)에 둔다. 이어하기 · 새 판 모두 같은 값이고, 설정 창에서 언제든 바꾼다(다음 판 · 다음 전투부터).
// 옛 '미니게임 쉽게'(meta.mgEasy)를 켜 둔 사람은 처음 한 번 입문으로 옮긴다.
import { meta, saveMeta } from './state.js';
import { sfx } from './fx.js';

export const LEVELS = {
  intro: { name: '입문', desc: '이야기를 끝까지 보고 싶은 분께. 미니게임 · 전투가 넉넉하고, 고르기 어려운 곳에 제작자 추천이 붙습니다.' },
  normal: { name: '보통', desc: '처음 의도한 손맛 그대로. 추천 표시는 없습니다.' },
};

// 입문에서 바뀌는 값 (한곳에 모은다)
export const INTRO = {
  enemyHp: 0.75, enemyDmg: 0.7,          // 전투: 적 체력 · 적 피해
  bossDignity: 0.8, captureGain: 1 / 0.85, // 염라: 위엄 · 포박 게이지 목표 ×0.85 (= 얻는 양 ÷0.85)
  trialIncense: 1, trialHints: 1,        // 대질 심문: 신뢰의 향 +1 · 힌트 +1
};

export function level() {
  const m = meta();
  if (!m.level) { m.level = m.mgEasy ? 'intro' : 'normal'; delete m.mgEasy; try { saveMeta(m); } catch { /* 저장 막힘(시험) */ } }
  const q = new URLSearchParams(location.search).get('level');   // 시험: ?level=intro
  return q === 'intro' || q === 'normal' ? q : m.level;
}
export const isIntro = () => level() === 'intro';
export function setLevel(l) {
  const m = meta(); m.level = l; delete m.mgEasy;
  try { saveMeta(m); } catch { /* 저장 막힘 */ }
  document.body.classList.toggle('lv-intro', l === 'intro');
}
export function syncLevelClass() { document.body.classList.toggle('lv-intro', isIntro()); }

// '새 이야기'를 누르면 두 장 가운데 고른다. 고르면 'intro' | 'normal', 그만두면 null
export function pickLevel() {
  return new Promise(done => {
    const now = level();
    const o = document.createElement('div');
    o.className = 'confirm-ov lv-ov';
    o.innerHTML = `<div class="confirm-box lv-box" role="dialog" aria-modal="true" aria-label="난이도 고르기">
      <h3>난이도를 고르세요</h3>
      <div class="lv-cards">${Object.entries(LEVELS).map(([k, v]) => `
        <button type="button" class="lv-card${k === now ? ' now' : ''}" data-l="${k}"><b>${v.name}</b><span>${v.desc}</span></button>`).join('')}
      </div>
      <p class="lv-note">설정(톱니바퀴)에서 언제든 바꿀 수 있습니다.</p>
      <div class="confirm-btns"><button type="button" class="btn" data-a="cancel">그만두기</button></div>
    </div>`;
    const close = v => { window.removeEventListener('keydown', onKey, true); o.classList.add('out'); setTimeout(() => o.remove(), 160); done(v); };
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(null); }
      if (e.key === 'Enter' && document.activeElement?.dataset.l) { e.preventDefault(); e.stopImmediatePropagation(); document.activeElement.click(); }
    };
    o.addEventListener('click', e => {
      const c = e.target.closest('.lv-card');
      if (c) { sfx('brush'); setLevel(c.dataset.l); return close(c.dataset.l); }
      if (e.target === o || e.target.closest('[data-a=cancel]')) close(null);
    });
    window.addEventListener('keydown', onKey, true);
    (document.querySelector('#stage') || document.body).appendChild(o);
    o.querySelector(`.lv-card[data-l="${now}"]`).focus({ preventScroll: true });
  });
}

// 설정 창에 넣는 난이도 줄 (sound-settings.js 가 부른다)
export function levelRowHtml() {
  const now = level();
  return `<div class="snd-row lv-row"><span>난이도</span><div class="lv-seg">${Object.entries(LEVELS).map(([k, v]) =>
    `<button type="button" class="${k === now ? 'on' : ''}" data-l="${k}">${v.name}</button>`).join('')}</div><small>다음 미니게임 · 전투부터</small></div>`;
}
export function bindLevelRow(root) {
  root.querySelectorAll('.lv-seg button').forEach(b => (b.onclick = () => {
    setLevel(b.dataset.l); sfx('tick');
    root.querySelectorAll('.lv-seg button').forEach(x => x.classList.toggle('on', x === b));
  }));
}
