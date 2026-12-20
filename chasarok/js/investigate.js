// 수사 허브, 단서 수첩 (대질 심문은 trial.js)
import { data, state, save, test } from './state.js';
import { $, el, esc, show, hideDialog, setPortrait } from './ui.js';
import { runScene, playLines, sceneKind } from './story.js';

// ---------- 수사 허브 ----------
export async function runHub(id, scene) {
  let h = state.hubs[id];
  if (!h) h = state.hubs[id] = { ap: scene.ap, visited: [], intro: false };
  if (!h.intro) { await playLines(scene.lines); h.intro = true; save(); }
  hideDialog();
  setPortrait(null);

  const panel = $('#hub');
  panel.innerHTML = '';
  const head = el('div', 'hub-head',
    h.ap > 0
      ? `남은 행동력 <span class="ap">${'●'.repeat(h.ap)}${'○'.repeat(Math.max(0, scene.ap - h.ap))}</span> &nbsp; 어디를 살필까?`
      : '날이 저물었다. 이제 관아로 돌아가야 한다.');
  const cards = el('div', 'hub-cards');
  for (const loc of scene.locations.filter(l => test(l.if))) {
    // free: 행동력을 쓰지 않는 활동 (limit 번까지)
    const plays = (h.plays ||= {})[loc.id] || 0;
    const visited = loc.free ? plays >= (loc.limit || 1) : h.visited.includes(loc.id);
    const b = el('button', 'hub-card' + (loc.free ? ' free' : ''),
      `<h3>${esc(loc.name)}</h3><p>${esc(loc.desc)}</p>${(k => k ? `<p class="kind-tag ${k.kind}">${esc(k.text)}</p>` : '')(sceneKind(loc.next))}${loc.free ? `<p class="free-tag">행동력을 쓰지 않음${loc.limit ? ` · 남은 판 ${Math.max(0, loc.limit - plays)}` : ''}</p>` : ''}${visited ? `<p class="done">${loc.free && loc.limit ? '오늘은 그만' : '조사 완료'}</p>` : ''}`);
    b.type = 'button';
    b.disabled = visited || (!loc.free && h.ap <= 0);
    b.onclick = () => {
      if (loc.free) h.plays[loc.id] = plays + 1;
      else { h.ap -= 1; h.visited.push(loc.id); state.hubBack = { hub: id, loc: loc.id, scene: loc.next }; } // 들어가자마자는 행동력을 돌려받고 되돌아올 수 있다
      save();
      show(panel, false);
      runScene(loc.next);
    };
    cards.appendChild(b);
  }
  const exit = el('button', 'btn hub-exit', esc(scene.exitText || '떠난다'));
  exit.type = 'button';
  exit.onclick = () => { show(panel, false); runScene(scene.exit); };
  panel.append(head, cards, exit);
  show(panel);
}

// ---------- 단서 수첩 ----------
// select: true 이면 단서를 골라 돌려준다. 닫으면 null.
export function openNotebook({ select = false, title } = {}) {
  const o = $('#notebook');
  const all = Object.entries(data.clues);
  const owned = all.filter(([id]) => state.clues.includes(id));
  const unknown = all.length - owned.length;
  o.innerHTML = '';
  const sheet = el('div', 'sheet');
  sheet.appendChild(el('h2', '', esc(title || (select ? '어떤 증거를 내밀까?' : '단서 수첩'))));
  sheet.appendChild(el('p', 'nb-sub', `모은 단서 <b>${owned.length}</b>개 · 아직 찾지 못한 단서 <b>${unknown}</b>개`));
  const list = el('div', 'nb-list');
  return new Promise(resolve => {
    const close = v => { show(o, false); resolve(v); };
    for (const [id, c] of owned) {
      const item = el(select ? 'button' : 'div', 'nb-item' + (c.kind === 'required' ? ' key' : ''),
        `${c.img ? `<img class="nb-img" src="${esc(c.img)}" alt="">` : ''}<h4>${esc(c.name)}<span class="tag">${c.kind === 'required' ? '핵심' : c.kind === 'side' ? '외전' : ''}</span></h4><p>${esc(c.desc)}</p>${c.from ? `<small class="nb-from">얻은 곳 · ${esc(c.from)}</small>` : ''}`);
      if (select) { item.type = 'button'; item.onclick = () => close(id); }
      list.appendChild(item);
    }
    if (!select) for (let i = 0; i < unknown; i++) list.appendChild(el('div', 'nb-item unknown', '<h4>? ? ?</h4><p>아직 찾지 못한 단서</p>'));
    sheet.appendChild(list);
    const foot = el('div', 'nb-foot');
    const btn = el('button', 'btn', select ? '다시 생각한다' : '닫기');
    btn.type = 'button';
    btn.onclick = () => close(null);
    foot.appendChild(btn);
    sheet.appendChild(foot);
    o.appendChild(sheet);
    show(o);
  });
}

// ---------- 잘못 들어온 곳에서 되돌아가기 ----------
// 장소에 들어선 첫 장면(단서 · 효과를 받기 전)에서만, 행동력을 돌려받고 수사 허브로 돌아간다.
export function hubBackHere(id) { return state.hubBack?.scene === id ? state.hubBack : null; }
export function takeHubBack() {
  const hb = state.hubBack; if (!hb) return null;
  const h = state.hubs[hb.hub];
  if (h) { h.ap += 1; h.visited = h.visited.filter(v => v !== hb.loc); }
  state.hubBack = null;
  save();
  return hb.hub;
}
// 다른 장면으로 넘어가면 되돌아가기는 사라진다. 다만 선택지 없이 바로 이어지는 첫 장면(대사만 있고 받는 것이 없는)은 다음 장면까지 따라간다
export function passHubBack(id) {
  const hb = state.hubBack; if (!hb || hb.scene === id) return;
  const prev = data.scenes[hb.scene];
  if (prev && !(prev.choices || []).length && !prev.onEnter && prev.next === id) hb.scene = id;
  else state.hubBack = null;
}
