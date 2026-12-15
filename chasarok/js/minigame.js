// 미니게임 틀: 안내 카드 → 게임 → (실패 시 1번 다시 하기) → 결과 적용
// 장면 형식: { type: "minigame", game: "search", params: {...}, lines, results: { great|good|fail: { effects, lines, next } }, next }
import { data, state, save, apply, meta, saveMeta, test } from './state.js';
import { $, el, esc, show, hideDialog, setPortrait, toastAll, renderTop, session } from './ui.js';
import { runScene, playLines } from './story.js';
import { sfx } from './fx.js';
import { GAMES } from './mg/index.js';

export const GRADE_NAME = { great: '대성공', good: '성공', fail: '실패' };
const RANK = { fail: 0, good: 1, great: 2 };

export async function runMinigame(id, scene) {
  const sid = session.id;
  await playLines(scene.lines);
  if (sid !== session.id) return;
  hideDialog();
  setPortrait(null);
  const game = GAMES[scene.game];
  if (!game) { alert(`알 수 없는 미니게임: ${scene.game}`); return runScene(scene.next); }

  const panel = $('#minigame');
  const persist = {}; // 다시 해도 남는 것 (찾은 단서, 도달한 구역 등)
  let grade;
  let retried = false;
  const choice = await introCard(id, scene, game, panel);
  if (sid !== session.id) return;
  if (choice === 'skip') { grade = 'good'; toastAll(apply(scene.skipEffects)); } // 게임 안에서 얻는 것 (예: 수색으로 찾는 단서)
  else {
    while (true) {
      const res = await playOnce(game, scene, panel, persist, retried);
      if (sid !== session.id) return;
      const g = retried && res === 'great' ? 'good' : res; // 다시 한 결과는 ‘성공’까지
      if (g !== 'fail' || retried || scene.noRetry) { grade = g; break; }
      const again = await resultCard(panel, scene, game, 'fail', true);
      if (sid !== session.id) return;
      if (!again) { grade = 'fail'; break; }
      retried = true;
    }
    if (!scene.noResultCard) await resultCard(panel, scene, game, grade, false);
    if (sid !== session.id) return;
  }

  // 회차를 넘어 남는 기록: 가장 좋은 등급
  const m = meta();
  m.mg ||= {};
  if ((RANK[m.mg[id]] ?? -1) < RANK[grade]) { m.mg[id] = grade; saveMeta(m); }
  (state.mg ||= {})[id] = grade;

  show(panel, false);
  panel.innerHTML = '';
  const r = scene.results?.[grade] || scene.results?.good || {};
  toastAll(apply(r.effects));
  renderTop();
  save();
  await playLines(r.lines);
  if (sid !== session.id) return;
  hideDialog();
  return runScene(r.next || scene.next);
}

// ---------- 안내 카드 ----------
function introCard(id, scene, game, panel) {
  const info = game.info(scene);
  const m = meta();
  const cleared = (RANK[m.mg?.[id]] ?? -1) >= RANK.good;
  return new Promise(resolve => {
    panel.innerHTML = `
      <div class="mg-card sheet">
        <h2>${esc(scene.title || info.title)}</h2>
        <p class="mg-desc">${esc(info.desc || '')}</p>
        <ul class="mg-how">${info.how.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
        <div class="mg-keys">${(info.keys || []).map(k => `<span><kbd>${esc(k[0])}</kbd> ${esc(k[1])}</span>`).join('')}</div>
        <p class="mg-grade">${esc(info.grade || '')}</p>
        <label class="mg-easy"><input type="checkbox" ${m.mgEasy ? 'checked' : ''}> 미니게임 쉽게 (판정이 넉넉해진다)</label>
        <div class="mg-btns">
          <button class="btn btn-red" type="button" data-a="play">시작 (Space)</button>
          <button class="btn" type="button" data-a="skip">${cleared ? '건너뛰기 (지난 회차에 성공함)' : '건너뛰기 (성공으로 처리, 대성공 보상 없음)'}</button>
        </div>
      </div>`;
    show(panel);
    const cb = panel.querySelector('.mg-easy input');
    cb.onchange = () => { const mm = meta(); mm.mgEasy = cb.checked; saveMeta(mm); };
    const done = v => { window.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); done('play'); } };
    window.addEventListener('keydown', onKey);
    panel.querySelectorAll('.mg-btns button').forEach(b => (b.onclick = () => done(b.dataset.a)));
  });
}

// ---------- 결과 카드 ----------
function resultCard(panel, scene, game, grade, offerRetry) {
  return new Promise(resolve => {
    const box = el('div', 'mg-result sheet',
      `<div class="mg-grade-big ${grade}">${GRADE_NAME[grade]}</div>
       <p>${esc(scene.gradeText?.[grade] || '')}</p>
       <div class="mg-btns">${offerRetry
        ? '<button class="btn btn-red" type="button" data-a="retry">다시 한다 (최대 ‘성공’)</button><button class="btn" type="button" data-a="go">그대로 이야기를 잇는다</button>'
        : '<button class="btn btn-red" type="button" data-a="go">계속 (Space)</button>'}</div>`);
    panel.appendChild(box);
    sfx(grade === 'fail' ? 'fail' : 'success');
    const done = v => { window.removeEventListener('keydown', onKey); box.remove(); resolve(v); };
    const onKey = e => { if (!offerRetry && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); done(false); } };
    setTimeout(() => window.addEventListener('keydown', onKey), 350);
    box.querySelectorAll('button').forEach(b => (b.onclick = () => done(b.dataset.a === 'retry')));
  });
}

// ---------- 게임 한 판 ----------
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'space', ShiftLeft: 'shift', ShiftRight: 'shift', KeyJ: 'j', Enter: 'enter'
};

function playOnce(game, scene, panel, persist, retried) {
  const sid = session.id;
  panel.innerHTML = '';
  const root = el('div', 'mg-root mg-' + scene.game);
  const pauseBox = el('div', 'mg-pause', '<div class="sheet"><h2>잠시 멈춤</h2><p>Esc 를 누르면 이어서 한다.</p></div>');
  pauseBox.hidden = true;
  const escHint = el('div', 'mg-esc', 'Esc 멈춤');
  panel.append(root, pauseBox, escHint);
  show(panel);

  const easy = !!meta().mgEasy;
  const ctx = {
    root, scene, persist, retried, easy,
    p: scene.params || {},
    ease: easy ? 1.5 : 1,                 // 판정 폭·여유 시간에 곱한다
    stat: s => state.stats[s] || 0,
    has: cond => test(cond),
    give: eff => { toastAll(apply(eff)); renderTop(); save(); },
    sfx,
    keys: new Set(),                      // 지금 눌려 있는 키 (left/right/up/down/space/shift/j)
    paused: false, dead: false, elapsed: 0,
    handlers: [],
    // 자동 시험용: window.__mgDebugOn 이 켜져 있을 때만 게임 속 상태를 밖에서 볼 수 있게 한다
    expose(obj) { if (window.__mgDebugOn) window.__mgDebug = obj; },
    onKey(fn) { this.handlers.push(fn); },
    // 프레임 반복: fn(dt) 이 undefined 가 아닌 값을 돌려주면 끝
    loop(fn) {
      return new Promise(res => {
        let last = performance.now();
        const tick = now => {
          if (ctx.dead || sid !== session.id) return res(undefined);
          const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));   // 첫 프레임 시각이 시작 시각보다 이를 수 있어 음수를 막는다
          last = now;
          if (!ctx.paused) {
            ctx.elapsed += dt;
            const r = fn(dt);
            if (r !== undefined) return res(r);
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    },
    wait(ms) { // 멈춘 동안은 흐르지 않는 기다림
      return this.loop((() => { let t = 0; return dt => ((t += dt * 1000) >= ms ? true : undefined); })());
    }
  };
  const down = e => {
    if (e.key === 'Escape') { ctx.paused = !ctx.paused; pauseBox.hidden = !ctx.paused; return; }
    const k = KEYMAP[e.code] || (e.key >= '1' && e.key <= '9' ? e.key : null);
    if (!k) return;
    if (['space', 'up', 'down', 'left', 'right'].includes(k)) e.preventDefault();
    if (ctx.paused) return;
    if (!e.repeat) { ctx.keys.add(k); ctx.handlers.forEach(h => h(k, e)); }
  };
  const up = e => { const k = KEYMAP[e.code]; if (k) ctx.keys.delete(k); };
  const blur = () => ctx.keys.clear();
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);

  return Promise.resolve(game.play(ctx)).then(res => {
    ctx.dead = true;
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
    escHint.remove();
    pauseBox.remove();
    return res || 'fail';
  });
}

// 캔버스 하나를 만들어 붙인다 (무대 1280 × 674 기준)
export function makeCanvas(root, w = 1280, h = 674) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.className = 'mg-canvas';
  root.appendChild(c);
  return c.getContext('2d');
}

// 게임 위에 잠깐 뜨는 글자
export function banner(root, text, ms = 1400, cls = '') {
  const b = el('div', 'mg-banner ' + cls, esc(text));
  root.appendChild(b);
  setTimeout(() => b.remove(), ms);
}
