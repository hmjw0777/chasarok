// 타이틀 덧붙임 (12-21 작성자 요청)
// - 외전: 타이틀에는 '외전' 하나만 두고, 누르면 외전 1 · 2 가운데 고른다
// - 미니게임: 이야기 밖에서 미니게임만 따로 한다. 한 번 성공한 판만 열린다.
//   '염라대왕 포박' 은 본편에서 염라를 이긴 뒤 열리고, 보통보다 어렵다 (장비 · 부적 다 갖춤, 8/8/8, 기술 모두 극의)
// 미니게임 판은 주소 ?mg=…&arcade=1 로 새로 열어 저장을 막은 채 한다 (main.js trialMinigame). 하던 이야기 저장은 건드리지 않는다.
import { data, meta, skillMax } from './state.js';
import { el, esc, toast } from './ui.js';
import { sfx } from './fx.js';

const RANK = { fail: 0, good: 1, great: 2 };
export const ARCADE = [
  ['mg_bell', '새벽 종', '옛이야기 · 동관음절'],
  ['mg_house', '대청 수색', '1장 · 과양생이의 집'],
  ['mg_maid', '장터 인파 추적', '1장 · 장터'],
  ['mg_yut', '주막 윷놀이', '1장 · 길목 주막'],
  ['mg_road', '일흔여덟 갈래 길', '2장 · 저승길'],
  ['mg_registry', '장적 찾기', '2장 · 명부전'],
  ['mg_flower_learn', '서천꽃밭', '2장 · 서천꽃밭'],
  ['mg_ambush', '행차 매복', '3장 · 염라대왕 행차'],
  ['mg_tug', '마지막 포박 (줄다리기)', '3장 · 염라대왕'],
  ['mg_flower_place', '꽃 놓기', '결 · 몸과 혼'],
  ['mg_chase', '지붕 위 추격', '외전 · 바닷가 지붕'],
  ['arcade_yeomra', '염라대왕 포박', '전투 · 보통보다 어렵다']
];
// 염라를 이긴 적이 있는가: 기록(meta.mg.yeomra) 또는 염라 뒤에만 볼 수 있는 결말
const AFTER_YEOMRA = ['true', 'dark', 'fail', 'scatter'];
export function cleared(id) {
  const m = meta();
  if (id === 'arcade_yeomra') return (RANK[m.mg?.yeomra] ?? -1) >= RANK.good || m.endings.some(e => AFTER_YEOMRA.includes(e));
  return (RANK[m.mg?.[id]] ?? -1) >= RANK.good;
}

// 작은 고르기 창 (설정 창과 같은 틀)
function sheet(title, bodyHtml) {
  const o = el('div', 'confirm-ov tx-ov', `<div class="confirm-box tx-box" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <h3>${esc(title)}</h3>${bodyHtml}
    <div class="confirm-btns"><button type="button" class="btn btn-red" data-a="close">닫기</button></div></div>`);
  const close = () => { window.removeEventListener('keydown', onKey, true); o.remove(); sfx('brush'); };
  const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  o.addEventListener('click', e => { if (e.target === o || e.target.closest('[data-a=close]')) close(); });
  window.addEventListener('keydown', onKey, true);
  document.getElementById('stage').appendChild(o);
  sfx('brush');
  return { o, close };
}

// 외전 고르기: onPick('side' | 'side2')
export function openSidePicker({ sideOpen, side2Open, onPick }) {
  const row = (key, name, open, lockText) => open
    ? `<button type="button" class="btn tx-item" data-k="${key}"><b>${esc(name)}</b></button>`
    : `<button type="button" class="btn tx-item locked" data-k="${key}" aria-disabled="true"><b>${esc(name)}</b><small>${esc(lockText)}</small></button>`;
  const { o, close } = sheet('외전', `<div class="tx-list">
    ${row('side', '외전 1 · 까마귀의 적패지', sideOpen, '결말을 하나 보면 열립니다')}
    ${row('side2', '외전 2 · 숯 씻는 차사', side2Open, '외전 1을 끝내면 열립니다')}</div>`);
  o.querySelectorAll('[data-k]').forEach(b => (b.onclick = () => {
    const k = b.dataset.k, open = k === 'side' ? sideOpen : side2Open;
    if (!open) { sfx('bad'); return toast(k === 'side' ? '결말을 하나 보면 외전이 열립니다' : '외전 1을 끝내면 외전 2가 열립니다'); }
    close(); onPick(k);
  }));
}

// 미니게임 고르기: 고르면 그 판을 저장을 막은 새 화면으로 연다
export function openArcade() {
  const list = ARCADE.map(([id, name, where]) => cleared(id)
    ? `<button type="button" class="btn tx-item" data-id="${id}"><b>${esc(name)}</b><small>${esc(where)}</small></button>`
    : `<button type="button" class="btn tx-item locked" data-id="${id}" aria-disabled="true"><b>${esc(name)}</b><small>${id === 'arcade_yeomra' ? '본편에서 염라대왕을 사로잡으면 열림' : '이야기에서 한 번 성공하면 열림'}</small></button>`).join('');
  const { o } = sheet('미니게임', `<p class="tx-note">이야기에서 성공한 판을 따로 해 봅니다. 여기서 한 판은 이어하기 저장에 남지 않습니다.</p><div class="tx-list tx-grid">${list}</div>`);
  o.querySelectorAll('[data-id]').forEach(b => (b.onclick = () => {
    const id = b.dataset.id;
    if (!cleared(id)) { sfx('bad'); return toast(id === 'arcade_yeomra' ? '본편에서 염라대왕을 사로잡으면 열립니다' : '이야기에서 한 번 성공하면 열립니다'); }
    location.href = `./?mg=${id}&arcade=1${id === 'arcade_yeomra' ? '&level=normal' : ''}`;
  }));
}

// 염라대왕 포박 (미니게임 탭): 본편 염라 전투를 바탕으로 더 어렵게
export function yeomraArcade(state) {
  const cfg = data.config, base = data.scenes.battle_04;
  Object.assign(state, { stats: { str: 8, wis: 8, sin: 8 }, skills: ['rope', 'shout', 'fire', 'redseal'] });
  state.skillLv = Object.fromEntries(state.skills.map(k => [k, skillMax(k)]));
  state.gear = [...cfg.market.gear];
  state.items = Object.fromEntries(cfg.market.items.map(({ item }) => [item, 3]));
  return {
    ...base, lines: [], mods: [],
    hard: { atk: 1.25, dignity: 1.25 },                       // 보통 위에 더: 공격력 ×1.25 · 위엄 ×1.25
    phase2: { ...base.phase2, grow: 1.5 }                      // 2페이즈 최대치 ×1.5 (보통 1.3)
  };
}
