// 미니게임 틀: 안내 카드 → 게임 → (실패 시 1번 다시 하기) → 결과 적용
// 장면 형식 (noSkip: true 면 건너뛰기 단추가 없다, boons: 앞에서 받은 도움 컷인): { type: "minigame", game: "house", params: {...}, lines, results: { great|good|fail: { effects, lines, next } }, next }
import { data, state, save, apply, meta, saveMeta, test } from './state.js';
import { $, el, esc, show, hideDialog, setPortrait, setImage, toastAll, renderTop, session, screenMode, fitStage, safeSides, toggleLog } from './ui.js';
import { runScene, playLines } from './story.js';
import { hubBackHere, takeHubBack } from './investigate.js';
import { sfx, preloadSfx } from './fx.js';
import { GAMES } from './mg/index.js';
import { isIntro } from './difficulty.js';

// 예시 영상에서 가짜 포인터로 누를 때 setPointerCapture 가 오류를 내지 않게
const _spc = Element.prototype.setPointerCapture;
Element.prototype.setPointerCapture = function (id) { try { _spc.call(this, id); } catch { /* 가짜 포인터 */ } };

export const GRADE_NAME = { great: '대성공', good: '성공', fail: '실패' };
const RANK = { fail: 0, good: 1, great: 2 };

export async function runMinigame(id, scene) {
  const sid = session.id;
  preloadSfx();   // 녹음 효과음을 미리 받는다 (안 받으면 처음 한 번은 합성 소리가 난다)
  await playLines(scene.lines);
  if (sid !== session.id) return;
  hideDialog();
  setPortrait(null);
  const game = GAMES[scene.game];
  if (!game) { alert(`알 수 없는 미니게임: ${scene.game}`); return runScene(scene.next); }

  const panel = $('#minigame');
  patchCanvasText();
  const persist = {}; // 다시 해도 남는 것 (찾은 단서, 도달한 구역 등)
  let grade;
  let retried = false, midSkip = false;
  const choice = await introCard(id, scene, game, panel);
  // 12-21 작성자 요청: 이미 성공한 게임은 하는 도중에도 Esc(멈춤) 창에서 건너뛸 수 있다
  const canSkip = !scene.noSkip && (RANK[meta().mg?.[id]] ?? -1) >= RANK.good;
  const endless = isIntro();   // 12-21 작성자 요청: 입문은 몇 번이든 다시 할 수 있다 (그대로 이야기를 이을 수도 있다)
  if (sid !== session.id) return;
  if (choice === 'back') { show(panel, false); return runScene(takeHubBack()); }
  if (choice === 'play') { await boonCutins(scene, panel); if (sid !== session.id) return; } // 앞에서 받은 도움: 그 인물이 한마디 하고 시작
  if (choice === 'skip') { grade = 'good'; toastAll(apply(scene.skipEffects)); } // 게임 안에서 얻는 것 (예: 수색으로 찾는 단서)
  else {
    while (true) {
      const res = await playOnce(game, scene, panel, persist, retried, canSkip);
      if (sid !== session.id) return;
      if (res === 'skip') { grade = 'good'; midSkip = true; toastAll(apply(scene.skipEffects)); break; }
      const g = retried && res === 'great' ? 'good' : res; // 다시 한 결과는 ‘성공’까지
      if (g !== 'fail' || (!endless && (retried || scene.noRetry))) { grade = g; break; }
      const again = await resultCard(panel, scene, game, 'fail', true);
      if (sid !== session.id) return;
      if (!again) { grade = 'fail'; break; }
      retried = true;
    }
    if (!scene.noResultCard && !midSkip) await resultCard(panel, scene, game, grade, false);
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
  const gx = data.config.growth?.mgGreatXp || 0;   // 대성공 수련치 (12-21 극의 결정)
  if (grade === 'great' && choice !== 'skip' && !midSkip && gx) toastAll(apply({ xp: gx }));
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
    const hasDemo = !!game.demo;
    panel.innerHTML = `
      <div class="mg-card sheet${hasDemo ? ' wide' : ''}">
        ${hasDemo ? DEMO_HTML : ''}
        <div class="mg-card-text">
        <h2>${esc(scene.title || info.title)}</h2>
        <p class="mg-desc">${esc(info.desc || '')}</p>
        ${info.goal // 목표 한 줄만 보이고, 자세한 규칙은 접어 둔다 (해 보면서 배우기 · 예시 영상과 게임 속 말풍선이 보여 준다)
          ? `<p class="mg-goal">${esc(info.goal)}</p><details class="mg-more"><summary>규칙 자세히</summary><ul class="mg-how">${info.how.map(h => `<li>${esc(h)}</li>`).join('')}</ul></details>`
          : `<ul class="mg-how">${info.how.map(h => `<li>${esc(h)}</li>`).join('')}</ul>`}
        <div class="mg-keys">${touchKeys(info.keys || [], scene.game).map(k => `<span><kbd>${esc(k[0])}</kbd> ${esc(k[1])}</span>`).join('')}</div>
        <p class="mg-grade">${esc(info.grade || '')}</p>
        ${isIntro() ? '<p class="mg-easy">난이도 입문 · 판정이 넉넉합니다 (설정에서 바꿈)</p>' : ''}
        <div class="mg-btns">
          <button class="btn btn-red" type="button" data-a="play">${isTouch() ? '시작' : '시작 (Space)'}</button>
          ${scene.noSkip ? '' : cleared // 건너뛰기는 특전: 이 게임을 (어느 회차든) 성공한 뒤에만
            ? '<button class="btn" type="button" data-a="skip">건너뛰기 (성공한 게임 · 성공으로 처리, 대성공 보상 없음)</button>'
            : '<button class="btn mg-skip-locked" type="button" disabled>건너뛰기 · 한 번 성공한 게임만</button>'}
          ${hubBackHere(id) ? '<button class="btn" type="button" data-a="back">되돌아가기 (행동력을 쓰지 않음)</button>' : ''}
        </div>
        </div>
      </div>`;
    setGameWords(scene.game); touchDom(panel);
    show(panel);
    const demo = hasDemo ? runDemo(game, scene, panel.querySelector('.mg-demo')) : null;
    const done = v => { window.removeEventListener('keydown', onKey); demo?.stop(); resolve(v); };
    const onKey = e => { if (e.isTrusted === false) return; if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); done('play'); } };
    window.addEventListener('keydown', onKey);
    panel.querySelectorAll('.mg-btns button').forEach(b => (b.onclick = () => done(b.dataset.a)));
  });
}

// ---------- 도움 컷인 ----------
// 장면 값 boons: [{ if: {flag:...}, who: "이원사자", line: "그 인물 말투의 한마디", effect: "게임에서 달라지는 점", mark: "門"(초상이 없을 때) }]
// 조건을 채운 도움마다 인물이 옆에서 들어와 한마디 하고, 받은 혜택을 한 줄로 알린다. 누르거나 잠시 뒤 다음으로.
async function boonCutins(scene, panel) {
  const list = (scene.boons || []).filter(b => test(b.if));
  for (const b of list) {
    const pic = data.config.portraits?.[b.who];
    const box = el('div', 'mg-boon',
      `<div class="boon-band"></div>
       <div class="boon-fig">${pic ? '<div class="boon-pic"></div>' : `<div class="boon-mark">${esc(b.mark || b.who[0])}</div>`}</div>
       <div class="boon-text">
         <div class="boon-who">${esc(b.who)}</div>
         <p class="boon-line">${esc(b.line)}</p>
         ${b.effect ? `<p class="boon-effect"><span>도움</span>${esc(touchText(b.effect))}</p>` : ''}
       </div>`);
    panel.appendChild(box);
    if (pic) setImage(box.querySelector('.boon-pic'), pic);
    sfx('chime');
    await new Promise(resolve => {
      let over = false;
      const done = () => { if (over) return; over = true; clearTimeout(t); window.removeEventListener('keydown', onKey); box.classList.add('out'); setTimeout(() => { box.remove(); resolve(); }, 260); };
      const onKey = e => { if (e.code === 'Space' || e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); done(); } };
      const t = setTimeout(done, 3600);
      setTimeout(() => { window.addEventListener('keydown', onKey); box.onclick = done; }, 300); // 시작 단추를 누른 그 입력으로 바로 넘어가지 않게
    });
  }
}

// ---------- 결과 카드 ----------
function resultCard(panel, scene, game, grade, offerRetry) {
  return new Promise(resolve => {
    const box = el('div', 'mg-result sheet',
      `<div class="mg-grade-big ${grade}">${GRADE_NAME[grade]}</div>
       <p>${esc(scene.gradeText?.[grade] || '')}</p>
       <div class="mg-btns">${offerRetry
        ? '<button class="btn btn-red" type="button" data-a="retry">다시 한다</button><button class="btn" type="button" data-a="go">그대로 이야기를 잇는다</button><p class="mg-retry-note">다시 하면 결과는 ‘성공’까지만 받는다</p>'
        : `<button class="btn btn-red" type="button" data-a="go">${isTouch() ? '계속' : '계속 (Space)'}</button>`}</div>`);
    panel.appendChild(box);
    sfx(grade === 'fail' ? 'fail' : 'success');
    if (grade !== 'fail') setTimeout(() => { box.classList.add('landed'); sfx('drum'); }, 300); // 도장이 닿는 순간
    const done = v => { window.removeEventListener('keydown', onKey); box.remove(); resolve(v); };
    const onKey = e => { if (!offerRetry && (e.code === 'Space' || e.key === 'Enter')) { e.preventDefault(); done(false); } };
    setTimeout(() => window.addEventListener('keydown', onKey), 350);
    box.querySelectorAll('button').forEach(b => (b.onclick = () => done(b.dataset.a === 'retry')));
  });
}

// ---------- 게임 한 판 ----------
// ---------- 휴대폰 안내 문구 ----------
// 휴대폰에는 마우스가 없다: 안내 글의 '마우스 · 클릭'을 손가락 말로 바꿔 보여 준다 (캔버스 글씨 포함)
const TOUCH_Q = new URLSearchParams(location.search).has('touch');   // 주소는 판 도중 바뀌지 않으므로 한 번만 읽는다 (프레임마다 불려서)
export const isTouch = () => screenMode.touch || TOUCH_Q;
const TOUCH_WORDS = [[/마우스를 올려 두라/g, '손가락으로 짚어 두라'], [/마우스를 올리면/g, '손가락으로 짚으면'], [/마우스를 대면/g, '손가락으로 짚으면'], [/마우스를 대어/g, '손가락으로 짚어'],
  [/마우스를 대 보라/g, '손가락으로 짚어 보라'], [/마우스를 이리저리 대 보라/g, '손가락으로 이리저리 짚어 보라'], [/마우스를 댄/g, '손가락으로 짚은'], [/마우스를 누르고 있어도/g, '화면을 누르고 있어도'],
  [/마우스가/g, '손가락이'], [/마우스를/g, '손가락을'], [/마우스 대기/g, '손가락 대기'], [/마우스/g, '손가락'],
  [/클릭해/g, '눌러'], [/클릭하라/g, '눌러라'], [/클릭한다/g, '누른다'], [/클릭/g, '누르기']];
// 게임마다 키 이름을 그 게임의 화면 단추 이름으로 바꾼다 (예: 종치기 'Space' → ‘종’ 단추)
let gameWords = [];
const FLOWER_WORDS = [
  [/← → 로 꽃밭을 걷다가 꽃 앞에서 Space \(꽃을 클릭하면 걸어가 살펴본다\)\./g, '꽃을 누르면 강림이 걸어가 살펴본다.'],
  [/← → 로 걷다 꽃 앞에서 Space \(꽃을 클릭해도 된다\)/g, '꽃을 눌러 살펴본다'],
  [/← → 로 걸어 꽃 앞에서 Space — 꽃을 클릭해도 된다/g, '꽃을 눌러 살펴본다'],
  [/꽃밭을 걸어 꽃 앞에서 Space/g, '꽃을 눌러 살펴보라'],
  [/꽃을 집어\(클릭 · ← →\) 뼈 위에 놓는다\(클릭 · Space\)/g, '꽃을 눌러 집고, 뼈를 눌러 놓는다'],
  [/꽃을 클릭해 집고 — ← → 로 골라도 된다/g, '꽃을 눌러 집는다']];
// 지붕 추격: 휴대폰은 갈림길에서 길을 직접 누른다 (↑ 단추가 없다)
const ROOF_WORDS = [
  [/굴뚝 연기가 위 길로 흘러가면 ↑, 아래 길로 흘러가면 ↓ \(길을 클릭해도 된다\)/g, '굴뚝 연기가 흘러가는 쪽 길을 눌러 고른다'],
  [/종이도 위로\. ↑/g, '종이도 위로. 위 길을 누른다'], [/종이도 아래로\. ↓/g, '종이도 아래로. 아래 길을 누른다'],
  [/↑ 언덕 지붕/g, '▲ 언덕 지붕'], [/↓ 바닷가 담장/g, '▼ 바닷가 담장'], [/ 마우스를 대면 마당이 크게 보인다\./g, '']];   // 휴대폰엔 마우스 올리기가 없다
// 길찾기: 휴대폰은 끌어서 살피고, 같은 가닥을 한 번 더 눌러야 간다
const THREAD_WORDS = [[/갈 가닥을 클릭한다/g, '갈 가닥을 누르고, 한 번 더 눌러 간다'], [/가닥 고르기/g, '가닥 고르기 (같은 가닥 두 번)'], [/갈 가닥 위를 클릭하라/g, '갈 가닥 위를 눌러라']];
const MARKET_WORDS = [
  [/마우스가 강림의 눈이다\. 옥단 위에 눈을 올려 두고/g, '왼쪽 방향 패드로 강림의 눈을 옮긴다. 옥단 위에 눈을 올려 두고'],
  [/옥단을 클릭해 짚어라/g, '눈을 옥단 위에 두고 ‘짚기’ 단추로 짚어라 (옥단을 바로 눌러도 된다)'],
  [/마우스가 강림의 눈이다\. 옥단 위에 올려 두라/g, '방향 패드로 강림의 눈을 옥단 위에 옮겨 두라'],
  [/진짜 옥단을 클릭하라/g, '진짜 옥단을 짚어라'], [/마우스로 옥단을 눈으로 쫓아라/g, '방향 패드로 옥단을 눈으로 쫓아라'],
  [/옥단이다 — 마우스를 올려 두라/g, '옥단이다 — 방향 패드로 눈을 올려 두라'], [/클릭해 짚어라!/g, '‘짚기’ 단추로 짚어라!'],
  [/이 차림을 찾아 클릭하라/g, '이 차림을 찾아 짚어라']];
// 휴대폰: 조작 표에서 화면에 단추가 없는 키는 빼고, WASD 같은 PC 전용 표기는 지운다
const KEY_TOKENS = [[/Space/, 'Space'], [/\bJ\b/, 'KeyJ'], [/Enter/, 'Enter'], [/Shift/, 'ShiftLeft'], [/←/, 'ArrowLeft'], [/→/, 'ArrowRight'], [/↑/, 'ArrowUp'], [/↓/, 'ArrowDown']];
function touchKeys(keys, gameName) {
  if (!isTouch()) return keys;
  const conf = TOUCH[gameName] || {}, have = new Set([...(conf.left || []), ...(conf.right || []).map(r => r[0])]);
  if (conf.stick) for (const c of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) have.add(c);
  if (have.has('ArrowUp') && have.has('ArrowLeft')) for (const c of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) have.add(c);
  return keys.map(([k, v]) => [k.replace(/\s*\/\s*WASD/g, ''), v])
    .filter(([k]) => !/방향키/.test(k) || conf.left?.length === 4 || conf.stick)
    .filter(([k]) => !conf.noDrag || !/마우스|클릭/.test(k))   // 끌기 대신 패드를 쓰는 게임은 손가락 끌기 안내를 뺀다
    .filter(([k]) => KEY_TOKENS.every(([re, code]) => !re.test(k) || have.has(code)));
}
function setGameWords(gameName) {
  const conf = TOUCH[gameName] || {}, w = [];
  if (gameName === 'flowers') w.push(...FLOWER_WORDS);
  if (gameName === 'market') w.push(...MARKET_WORDS);
  if (gameName === 'roof') w.push(...ROOF_WORDS);
  if (gameName === 'thread') w.push(...THREAD_WORDS);
  const btn = l => `‘${l}’ 단추`;
  const keyRe = { Space: 'Space', KeyJ: 'J', Enter: 'Enter', ShiftLeft: 'Shift' };
  for (const [code, label] of conf.right || []) {
    if (ARROWS[code]) { const sym = { ArrowUp: '↑', ArrowDown: '↓' }[code]; if (sym) { w.push([new RegExp(sym + ' 로', 'g'), btn(label) + '로']); w.push([new RegExp(sym + '(?![^(]*\\))', 'g'), btn(label)]); } continue; }
    const k = keyRe[code]; if (!k) continue;
    w.push([new RegExp(`\\[?${k}\\]?\\s?\\([^)]*\\)`, 'g'), btn(label)]);   // Space(종) · Space (누르고 있기)
    w.push([new RegExp(`\\[?\\b${k}\\b\\]?`, 'g'), btn(label)]);
  }
  for (const code of conf.left || []) { const sym = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' }[code]; w.push([new RegExp(sym, 'g'), ARROWS[code]]); }
  w.push(conf.stick ? [/방향키|방향 단추/g, '방향 패드'] : [/방향키/g, '방향 단추']);
  gameWords = w;
}
export function touchText(t) {
  if (!isTouch() || typeof t !== 'string') return t;
  for (const [a, b] of gameWords) t = t.replace(a, b);
  t = t.replace(/단추 (로|를|을|가)(?=\s|$|[,.!])/g, '단추$1');
  for (const [a, b] of TOUCH_WORDS) t = t.replace(a, b);
  return t;
}
// 이야기 · 까막이 글: 휴대폰엔 Esc 가 없으므로 화면 위 '멈춤' 단추로 바꿔 보여 준다 (12-22 작성자 지적. PC 글은 그대로)
// 까막이의 답이 괄호 밖에서 이미 'PC는 … 휴대폰은 …' 으로 나눠 설명하면 손대지 않는다
export function touchEsc(t) {
  if (!isTouch() || typeof t !== 'string' || /휴대폰|PC|컴퓨터/.test(t.replace(/\([^)]*\)/g, ''))) return t;
  return t.replace(/Esc ?(\([^)]*\))? ?(키|단추|버튼)? ?[을를]/g, '화면 위 ‘멈춤’ 단추를');
}
export function touchDom(root) {
  if (!isTouch() || !root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const t = touchText(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
}
let fillPatched = false;
function patchCanvasText() {
  if (fillPatched || !isTouch()) return; fillPatched = true;
  const P = CanvasRenderingContext2D.prototype, fill = P.fillText, stroke = P.strokeText, measure = P.measureText;
  P.fillText = function (t, ...r) { return fill.call(this, touchText(t), ...r); };
  P.strokeText = function (t, ...r) { return stroke.call(this, touchText(t), ...r); };
  P.measureText = function (t) { return measure.call(this, touchText(t)); };
}

// ---------- 휴대폰 터치 단추 ----------
// 키보드로 하는 미니게임에 화면 단추를 띄운다. 단추는 진짜 키를 누른 것과 같은 신호를 보내므로 게임 코드는 그대로 쓴다.
// [키 코드, 글자] — 왼쪽 묶음(방향)과 오른쪽 묶음(동작). 캔버스를 누르고 끄는 게임(꽃 · 수색 · 장터 · 갈림길 등)은 따로 없다.
const ARROWS = { ArrowUp: '▲', ArrowDown: '▼', ArrowLeft: '◀', ArrowRight: '▶' };
const TOUCH = {
  ambush: { left: ['ArrowUp', 'ArrowDown'], right: [['Space', '던지기', '누른 채 힘 모으기']] },
  temple: { tap: true, right: [['KeyJ', '목탁'], ['Space', '종']] },   // tap: 앞 손가락을 떼기 전에 같은 단추를 또 눌러도 한 번 더 친 것으로 (갤럭시에서 빠른 박이 빠지던 것)
  registry: { stick: true, right: [['ShiftLeft', '촛불 가리기', '누른 채'], ['Space', '펼치기']] },
  roof: { inside: true, left: ['ArrowLeft', 'ArrowRight'], right: [['ArrowDown', '낮추기'], ['Space', '뛰기']] },   // inside: 휴대폰에서 단추를 게임 화면 아래 구석에 겹친다 (아래가 담벼락이라 놀이 자리를 가리지 않고, ◀ ▶ 를 가로로 놓을 수 있다). 그 밖의 게임은 화면 밖 여백   // 갈림길은 길을 눌러 고른다 ('위 길' 단추는 뺐다)
  thread: { right: [['Space', '불씨']] },
  tug: { right: [['Space', '감기', '누르고 있는 동안 감는다']] },
  yutpan: { right: [['Space', '던지기', '누른 채 힘 모으기']] },
  house: { right: [['Enter', '수색 마침']] },
  market: { stick: true, noDrag: true, right: [['Space', '짚기', '눈이 닿은 사람']] }   // 손가락으로 끌면 손이 옥단을 가린다 → 방향 패드
};
const KEYNAME = { Space: ' ', Enter: 'Enter', ShiftLeft: 'Shift', KeyJ: 'j', Digit1: '1', Digit2: '2' };
let activePad = null;
// 방향 패드를 얼마나 밀었는지 (-1~1, 가운데 빈 자리는 0). 키 입력은 그대로 보내고, 세게 · 살짝을 가려 쓰는 게임(장터)이 따로 읽는다
const stick = { x: 0, y: 0 };
function touchPad(gameName) {
  const conf = TOUCH[gameName] || {};   // 단추가 필요 없는 게임도 멈춤 단추는 둔다
  if (!isTouch()) return null;
  const pad = el('div', 'mg-pad');
  pad.dataset.game = gameName;
  noLoupe(pad);
  const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: KEYNAME[code] || code, bubbles: true }));
  const button = (code, label, sub, cls) => {
    const b = el('button', 'mg-pad-btn ' + cls, `<b>${esc(label)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`);
    b.type = 'button';
    let held = null;
    const ids = new Set();   // tap 게임: 단추 위에 있는 손가락들
    const release = e => {
      if (conf.tap) { if (!ids.delete(e.pointerId) || ids.size) return; b.classList.remove('on'); send('keyup', code); return; }
      if (held == null) return; held = null; b.classList.remove('on'); send('keyup', code);
    };
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (conf.tap) {   // 누를 때마다 한 번씩 친다 (앞 손가락이 아직 닿아 있으면 떼었다 누른 것으로 보낸다)
        if (ids.size) send('keyup', code);
        ids.add(e.pointerId); try { b.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
        b.classList.add('on'); send('keydown', code); return;
      }
      if (held != null) return; held = e.pointerId; try { b.setPointerCapture(e.pointerId); } catch { /* 무시 */ } b.classList.add('on'); send('keydown', code);
    });
    b.addEventListener('pointerup', release); b.addEventListener('pointercancel', release); b.addEventListener('lostpointercapture', release);
    b.addEventListener('contextmenu', e => e.preventDefault());
    return b;
  };
  // 휴대폰엔 Esc가 없으므로 멈춤 단추를 따로 둔다. 조작 단추와 떨어진 상단 바(빨리 · 소리 · 기록 줄)에 둔다 — 잘못 누르지 않게, 카메라 쪽도 피한다
  const pause = el('button', 'mg-pause-top', '멈춤'); pause.type = 'button'; pause.dataset.short = '멈춤';
  pause.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); });
  pad._pause = pause;
  if (conf.stick) {   // 방향 패드: 360도로 끌고, 입력은 8방향 (상하좌우 + 대각선은 두 키를 함께 누른 것으로 보낸다)
    const g = el('div', 'mg-pad-l stickwrap'), base = el('div', 'mg-stick', '<i></i><s class="u">▲</s><s class="d">▼</s><s class="l">◀</s><s class="r">▶</s>'), knob = base.querySelector('i');
    let held = null, dir = [];
    const OCT = [['ArrowRight'], ['ArrowRight', 'ArrowDown'], ['ArrowDown'], ['ArrowDown', 'ArrowLeft'], ['ArrowLeft'], ['ArrowLeft', 'ArrowUp'], ['ArrowUp'], ['ArrowUp', 'ArrowRight']];
    const setDir = d => {
      for (const c of dir) if (!d.includes(c)) send('keyup', c);
      for (const c of d) if (!dir.includes(c)) send('keydown', c);
      dir = d; base.dataset.dir = d.join(' ');
    };
    const track = e => {
      const r = base.getBoundingClientRect(), rad = r.width / 2;
      let dx = e.clientX - (r.left + rad), dy = e.clientY - (r.top + rad); const m = Math.hypot(dx, dy);
      if (m > rad * 0.62) { dx *= rad * 0.62 / m; dy *= rad * 0.62 / m; }
      knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
      setDir(m < rad * 0.22 ? [] : OCT[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]);
      const lim = rad * 0.62; stick.x = m < rad * 0.22 ? 0 : dx / lim; stick.y = m < rad * 0.22 ? 0 : dy / lim;
    };
    const release = () => { if (held == null) return; held = null; stick.x = stick.y = 0; knob.style.transform = ''; base.classList.remove('on'); setDir([]); };
    base.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (held != null) return; held = e.pointerId; try { base.setPointerCapture(e.pointerId); } catch { /* 무시 */ } base.classList.add('on'); track(e); });
    base.addEventListener('pointermove', e => { if (e.pointerId === held) track(e); });
    base.addEventListener('pointerup', release); base.addEventListener('pointercancel', release); base.addEventListener('lostpointercapture', release);
    g.appendChild(base); pad.appendChild(g);
  }
  if (conf.left) { const g = el('div', 'mg-pad-l' + (conf.left.length === 4 ? ' dpad' : '')); for (const c of conf.left) g.appendChild(button(c, ARROWS[c], '', 'arrow ' + c)); pad.appendChild(g); }
  if (conf.right) { const g = el('div', 'mg-pad-r'); for (const [c, l, sub] of conf.right) g.appendChild(button(c, l, sub, 'act')); pad.appendChild(g); }
  return pad;
}
// 단추는 게임 화면 밖의 검은 여백에 둔다 (게임 화면을 가리지 않게).
//  양옆 여백이 넉넉하면(가로로 긴 휴대폰) 양옆 세로줄, 위아래 여백이 넉넉하면(태블릿) 아래 줄, 둘 다 좁으면 화면 아래 모서리에 겹쳐 둔다.
function placePad() {
  const pad = activePad; if (!pad) return;
  const st = $('#stage').getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
  const ins = safeSides(), wl = st.left - ins.l, wr = W - st.right - ins.r;   // 카메라 자리를 뺀 양옆 폭
  const side = Math.min(wl, wr), below = H - st.bottom;
  const n = Math.max(pad.querySelectorAll('.mg-pad-l .mg-pad-btn').length, pad.querySelectorAll('.mg-pad-r .mg-pad-btn').length, 1);
  let mode, size;
  if (document.body.classList.contains('phone') && (TOUCH[pad.dataset.game] || {}).inside) { mode = 'over'; size = Math.max(50, Math.min(64, st.height * 0.15)); }
  else if (side >= 56) { mode = 'side'; size = Math.min(side - 10, 76, (H - 64) / n - 8); }
  else if (below >= 70) { mode = 'below'; size = Math.min(below - 12, 84); }
  else { mode = 'over'; size = Math.max(48, Math.min(72, st.height * 0.16)); }
  pad.className = 'mg-pad ' + mode;
  pad.style.setProperty('--stick', Math.floor(mode === 'over' ? Math.min(110, st.height * 0.3) : mode === 'side' ? Math.min(side - 8, 120) : mode === 'below' ? Math.min(below - 10, 130) : 120) + 'px');
  pad.style.setProperty('--b', Math.floor(size) + 'px');
  pad.style.setProperty('--side', Math.floor(side) + 'px');
  pad.style.setProperty('--il', Math.floor(ins.l) + 'px'); pad.style.setProperty('--ir', Math.floor(ins.r) + 'px');
  pad.style.setProperty('--wl', Math.floor(wl) + 'px'); pad.style.setProperty('--wr', Math.floor(wr) + 'px');
  pad.style.setProperty('--sl', Math.floor(st.left) + 'px');
  pad.style.setProperty('--sr', Math.floor(W - st.right) + 'px');
  pad.style.setProperty('--st', Math.floor(st.top) + 'px');
  pad.style.setProperty('--sb', Math.floor(H - st.bottom) + 'px');
}
window.addEventListener('resize', () => setTimeout(placePad, 60));
window.visualViewport?.addEventListener('resize', () => setTimeout(placePad, 60));

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  Space: 'space', ShiftLeft: 'shift', ShiftRight: 'shift', KeyJ: 'j', Enter: 'enter', Digit1: '1', Digit2: '2'
};

// 길잡이 · 단서 수첩 · 기록 · 설정(과 같은 틀의 확인 창)을 열어 보는 동안에는 놀이 판도 멈춘다
const logOpen = () => !$('#logpanel').hidden;
const windowOpen = () => logOpen() || !$('#notebook').hidden || document.body.classList.contains('guide-on') || !!$('.confirm-ov');

// 게임 하나 돌릴 ctx (본 게임과 예시 영상이 같이 쓴다)
function makeCtx({ root, scene, persist, retried, easy, sid, demo, flags }) {
  const tips = [];
  let tipEl = null;
  let frameNow = -1;
  const ctx = {
    root, scene, persist, retried, easy, intro: !!easy, demo: !!demo, touch: !demo && isTouch(),
    p: scene.params || {},
    ease: easy ? 1.5 : 1,                 // 판정 폭·여유 시간에 곱한다
    stat: s => state.stats[s] || 0,
    has: demo ? cond => (cond && cond.flag ? flags.includes(cond.flag) : test(cond)) : cond => test(cond),
    give: demo ? () => {} : eff => { toastAll(apply(eff)); renderTop(); save(); },
    sfx: demo ? () => {} : sfx,
    keys: new Set(),                      // 지금 눌려 있는 키 (left/right/up/down/space/shift/j)
    stick,                                // 휴대폰 방향 패드를 민 정도 {x, y} (-1~1)
    paused: false, dead: false, elapsed: 0,
    handlers: [], cleanups: [],
    // 자동 시험용: window.__mgDebugOn 이 켜져 있을 때만 게임 속 상태를 밖에서 볼 수 있게 한다 (예시 영상은 늘 받는다)
    expose(obj) { if (demo) ctx.debug = obj; else if (window.__mgDebugOn) window.__mgDebug = obj; },
    onKey(fn) { this.handlers.push(fn); },
    // window 등에 붙이는 리스너: 게임이 끝나면(또는 예시 영상을 멈추면) 저절로 뗀다
    listen(target, type, fn) { target.addEventListener(type, fn); this.cleanups.push(() => target.removeEventListener(type, fn)); },
    // 처음 따라 하기: 화면의 한 곳을 가리키는 말풍선. until() 이 참이 되면 다음 것으로 넘어간다. 다시 할 때 · 예시 영상에서는 띄우지 않는다
    tip(text, { at = null, until = () => false, min = 0.8, gap = 58 } = {}) {
      if (demo || retried) return;
      tips.push({ text: text && typeof text === 'object' ? (isTouch() ? text.m : text.pc) : touchText(text), at, until, min, gap, t: 0 });
    },
    // 프레임 반복: fn(dt) 이 undefined 가 아닌 값을 돌려주면 끝
    loop(fn) {
      return new Promise(res => {
        let last = performance.now();
        const tick = now => {
          if (ctx.dead || (sid != null && sid !== session.id)) return res(undefined);
          const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));   // 첫 프레임 시각이 시작 시각보다 이를 수 있어 음수를 막는다
          last = now;
          if (!ctx.paused && !ctx.hold && !windowOpen()) {
            // 여러 loop 가 함께 돌아도(예시 영상의 기다림 등) 한 프레임에 한 번만 센다
            const first = now !== frameNow; frameNow = now;
            if (first) ctx.elapsed += dt;
            const r = fn(dt);
            if (first) tipTick(dt);
            if (r !== undefined) { clearTip(); return res(r); }
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    },
    // 게임 도중 도움 컷인: 그 인물이 잠깐 들어와 한마디 한다. 그동안 게임은 멈춘다 (누르면 바로 넘어간다)
    cutin({ who, line, tag = '도움', mark = '' }) {
      if (demo || ctx.dead) return Promise.resolve();
      const pic = data.config.portraits?.[who];
      const box = el('div', 'mg-boon quick',
        `<div class="boon-band"></div>
         <div class="boon-fig">${pic ? '<div class="boon-pic"></div>' : `<div class="boon-mark">${esc(mark || who[0])}</div>`}</div>
         <div class="boon-text"><div class="boon-who">${esc(who)}</div><span class="boon-tag">${esc(tag)}</span><p class="boon-line">${esc(line)}</p></div>`);
      (root.parentNode || root).appendChild(box);
      if (pic) setImage(box.querySelector('.boon-pic'), pic);
      ctx.hold = true; ctx.keys.clear();
      return new Promise(resolve => {
        let over = false;
        const done = () => { if (over) return; over = true; clearTimeout(t); window.removeEventListener('keydown', onKey, true); box.classList.add('out'); setTimeout(() => { box.remove(); ctx.hold = false; resolve(); }, 220); };
        const onKey = e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(); } };
        const t = setTimeout(done, 2200);
        setTimeout(() => { if (!over) { window.addEventListener('keydown', onKey, true); box.onclick = done; } }, 350);
      });
    },
    wait(ms) { // 멈춘 동안은 흐르지 않는 기다림
      return this.loop((() => { let t = 0; return dt => ((t += dt * 1000) >= ms ? true : undefined); })());
    }
  };
  function clearTip() { tipEl?.remove(); tipEl = null; }
  function tipTick(dt) {
    const tp = tips[0];
    if (!tp) return;
    tp.t += dt;
    let ok = false;
    try { ok = tp.t >= tp.min && tp.until(); } catch { ok = true; }
    if (ok) { tips.shift(); clearTip(); return; }
    if (!tipEl) { tipEl = el('div', 'mg-tip', `<div class="mg-tip-box">${esc(tp.text)}</div><div class="mg-tip-stem"></div><div class="mg-tip-arrow"></div>`); root.appendChild(tipEl); }
    // 말풍선이 가리키는 것을 가리지 않게: 말풍선은 대상에서 gap 만큼 떨어져 있고 가는 줄로 이어진다. 다 읽을 즈음엔 흐려진다
    tipEl.style.setProperty('--gap', tp.gap + 'px');
    tipEl.classList.toggle('dim', tp.t > 4);
    const at = typeof tp.at === 'function' ? tp.at() : tp.at;
    if (at) {
      const below = at[1] < 110 + tp.gap;   // 위쪽 가까이를 가리키면 말풍선을 아래에 둔다
      tipEl.classList.toggle('below', below); tipEl.classList.remove('free');
      // 말풍선이 화면 밖으로 잘리지 않게 실제 너비만큼 안쪽으로 당긴다 (휴대폰 글귀는 더 길다)
      const half = tp.half ||= Math.max(150, (tipEl.offsetWidth || 300) / 2 + 8), cx = Math.max(half, Math.min(1280 - half, at[0]));
      if (tp.cx === cx && tp.cy === at[1]) return;   // 자리가 그대로면 스타일을 다시 쓰지 않는다 (매 프레임 배치 계산 방지)
      tp.cx = cx; tp.cy = at[1];
      tipEl.style.left = (cx / 1280 * 100) + '%';
      tipEl.style.top = (at[1] / 674 * 100) + '%';
      const ax = `calc(50% + ${Math.max(-half + 14, Math.min(half - 14, at[0] - cx))}px)`;
      tipEl.querySelector('.mg-tip-arrow').style.left = ax; tipEl.querySelector('.mg-tip-stem').style.left = ax;
    } else { tipEl.classList.add('free'); tipEl.style.left = '50%'; tipEl.style.top = '20%'; }
  }
  ctx.dispose = () => { ctx.dead = true; clearTip(); ctx.cleanups.splice(0).forEach(f => f()); };
  return ctx;
}

const DEMO_HTML = `<div class="mg-demo-col">
  <div class="mg-demo"><div class="mg-demo-stage"></div><div class="mg-demo-key" hidden></div><div class="mg-demo-tag">예시 · 저절로 움직인다</div></div>
  <div class="mg-demo-cap"></div>
</div>`;

// ---------- 예시 영상: 진짜 게임을 작게 띄우고, 게임마다 적어 둔 손놀림대로 저절로 둔다 ----------
// game.demo = { flags: [...], max: 초, script: async (api) => { ... } }
// api.D (게임 속 상태) · api.wait(초) · api.until(fn, 초) · api.move(x, y) · api.glide(x, y, 초) · api.down() · api.up() · api.click(x, y)
// api.hold(key) · api.release(key) · api.tap(key, 초) · api.say(글) — 좌표는 화면 1280 × 674 기준
function runDemo(game, scene, box) {
  const stage = box.querySelector('.mg-demo-stage'), keyEl = box.querySelector('.mg-demo-key');
  const cap = box.parentElement.querySelector('.mg-demo-cap');
  const KEYNAME = { space: 'Space', up: '↑', down: '↓', left: '←', right: '→', shift: 'Shift', enter: 'Enter' };
  const CODE = { space: 'Space', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', shift: 'ShiftLeft', enter: 'Enter' };
  let stopped = false, ctx = null, run = 0;
  // 휴대폰에서는 예시 화면에도 PC 키 대신 화면 단추 이름을 띄운다
  const keyLabel = k => {
    if (!isTouch()) return KEYNAME[k] || k;
    const code = CODE[k] || k, conf = TOUCH[scene.game] || {};
    const r = (conf.right || []).find(x => x[0] === code);
    return r ? r[1] : (conf.left || []).includes(code) || ARROWS[code] ? ARROWS[code] || code : '누르기';
  };
  const STOP = {};
  // 카메라: 지금 일어나는 곳을 확대해 따라간다. 기본은 손(커서)을 따라가고, 대본이 focus/wide 로 바꾼다
  const BOX_W = box.clientWidth || 600, BOX_H = box.clientHeight || 316, BASE = BOX_W / 1280;
  const cam = { x: 640, y: 337, z: 1, tx: 640, ty: 337, tz: 1, mode: 'wide', target: null };
  let camLast = 0, camOn = true;
  const camTick = now => {
    if (!camOn) return;
    const dt = camLast ? Math.min(0.1, Math.max(0, (now - camLast) / 1000)) : 0; camLast = now;
    if (cam.mode === 'follow') { cam.tx = curPX(); cam.ty = curPY(); }
    else if (cam.mode === 'focus' && cam.target) { const p = typeof cam.target === 'function' ? (() => { try { return cam.target(); } catch { return null; } })() : cam.target; if (p) { cam.tx = p[0]; cam.ty = p[1]; } }
    else if (cam.mode === 'wide') { cam.tx = 640; cam.ty = 337; }
    const k = 1 - Math.exp(-dt * 3.5);
    cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; cam.z += (cam.tz - cam.z) * k;
    const sc = BASE * cam.z;
    const tx = Math.min(0, Math.max(BOX_W - 1280 * sc, BOX_W / 2 - cam.x * sc));
    const ty = Math.min(0, Math.max(BOX_H - 674 * sc, BOX_H / 2 - cam.y * sc));
    stage.style.transform = `translate(${tx}px, ${ty}px) scale(${sc})`;
    requestAnimationFrame(camTick);
  };
  let curPX = () => 640, curPY = () => 337;
  requestAnimationFrame(camTick);
  async function once() {
    const my = ++run;
    stage.innerHTML = '';
    const root = el('div', 'mg-root mg-' + scene.game);
    stage.appendChild(root);
    ctx = makeCtx({ root, scene, persist: {}, retried: false, easy: false, sid: null, demo: true, flags: game.demo.flags || [] });
    if (window.__mgDebugOn) window.__demoCtx = ctx;
    const c = ctx;
    const alive = () => { if (stopped || c.dead || my !== run) throw STOP; };
    let px = 640, py = 400;
    curPX = () => px; curPY = () => py;
    Object.assign(cam, { mode: 'wide', tz: 1, target: null });
    const cv = () => root.querySelector('canvas');
    const fire = (type, x, y) => {
      const canvas = cv(); if (!canvas) return;
      const r = canvas.getBoundingClientRect();
      const ev = new PointerEvent(type, { clientX: r.left + x / 1280 * r.width, clientY: r.top + y / 674 * r.height, pointerId: 1, bubbles: true, button: 0, buttons: type === 'pointerup' ? 0 : 1 });
      (type === 'pointerup' ? window : canvas).dispatchEvent(ev);
      if (type === 'pointerup') canvas.dispatchEvent(new PointerEvent('pointerup', ev));
    };
    const held = new Set();
    const showKeys = () => { keyEl.hidden = !held.size; keyEl.innerHTML = [...held].map(k => `<kbd>${esc(keyLabel(k))}</kbd>`).join(' '); };
    const api = {
      get D() { return c.debug; },
      wait: s => c.loop((() => { let t = 0; return dt => { return (t += dt) >= s ? true : undefined; }; })()).then(() => alive()),
      async until(fn, s = 8) { let t = 0; await c.loop(dt => { t += dt; let ok = false; try { ok = fn(); } catch { ok = false; } return ok || t >= s ? true : undefined; }); alive(); },
      move(x, y) { px = x; py = y; fire('pointermove', x, y); },
      async glide(x, y, s = 0.6) {
        const x0 = px, y0 = py; let t = 0;
        await c.loop(dt => { t = Math.min(s, t + dt); const k = t / s, e = k * k * (3 - 2 * k); api.move(x0 + (x - x0) * e, y0 + (y - y0) * e); return t >= s ? true : undefined; });
        alive();
      },
      down() { fire('pointerdown', px, py); },
      up() { fire('pointerup', px, py); },
      async click(x, y) { if (x != null) await api.glide(x, y, 0.5); api.down(); await api.wait(0.12); api.up(); },
      hold(k) { if (!c.keys.has(k)) { c.keys.add(k); c.handlers.forEach(h => h(k, {})); } held.add(k); showKeys(); },
      release(k) { c.keys.delete(k); held.delete(k); showKeys(); window.dispatchEvent(new KeyboardEvent('keyup', { code: CODE[k] || k })); },
      async tap(k, s = 0.15) { api.hold(k); await api.wait(s); api.release(k); },
      // 카메라: follow(배율) 손을 따라감 · focus([x,y] 또는 () => [x,y], 배율) · wide() 전체
      follow(z = 1.9) { cam.mode = 'follow'; cam.tz = z; },
      focus(at, z = 1.9) { cam.mode = 'focus'; cam.target = at; cam.tz = z; },
      wide() { cam.mode = 'wide'; cam.tz = 1; },
      say(text) { cap.innerHTML = `<span>▶</span> ${esc(touchText(text))}`; cap.classList.remove('cap-pop'); void cap.offsetWidth; cap.classList.add('cap-pop'); }
    };
    const played = Promise.resolve(game.play(c)).catch(() => {});
    const scripted = (async () => { await api.until(() => c.debug, 3); await game.demo.script(api); })().catch(e => { if (e !== STOP) console.warn('예시 영상', e); });
    const limit = api.wait(game.demo.max || 18).catch(() => {});
    await Promise.race([played, limit, scripted.then(() => api.wait(2.2)).catch(() => {})]);
    held.clear(); showKeys();
    c.dispose();
  }
  (async () => { while (!stopped) { await once(); if (!stopped) await new Promise(r => setTimeout(r, 500)); } })();
  return { stop() { stopped = true; camOn = false; ctx?.dispose(); stage.innerHTML = ''; } };
}

function playOnce(game, scene, panel, persist, retried, canSkip = false) {
  const sid = session.id;
  panel.innerHTML = '';
  const root = el('div', 'mg-root mg-' + scene.game);
  const padOn = isTouch();
  const skipHtml = canSkip ? '<p class="mg-pause-skip"><button class="btn" type="button" data-a="skip">건너뛰기 (성공으로 처리, 대성공 보상 없음)</button></p>' : '';
  const resumeHint = padOn ? '멈춤 단추를 다시 누르면 이어서 한다.' : 'Esc 를 누르면 이어서 한다.';
  const pauseBox = el('div', 'mg-pause', game.demo
    ? `<div class="sheet mg-pause-demo"><h2>잠시 멈춤 · 하는 법</h2>${DEMO_HTML}<p>${resumeHint}</p>${skipHtml}</div>`
    : `<div class="sheet"><h2>잠시 멈춤</h2><p>${resumeHint}</p>${skipHtml}</div>`);
  pauseBox.hidden = true;
  const escHint = el('div', 'mg-esc', game.demo ? 'Esc 멈춤 · 하는 법 다시 보기' : 'Esc 멈춤');
  let pauseDemo = null;
  const setPaused = on => {
    ctx.paused = on; pauseBox.hidden = !on;
    if (on && game.demo) pauseDemo = runDemo(game, scene, pauseBox.querySelector('.mg-demo'));
    else { pauseDemo?.stop(); pauseDemo = null; }
  };
  if (game.demo) { escHint.classList.add('click'); escHint.onclick = () => setPaused(!ctx.paused); }
  panel.append(root, pauseBox, escHint);
  setGameWords(scene.game);
  const pad = touchPad(scene.game);
  activePad?._pause?.remove(); activePad?.remove(); activePad = pad;
  if (pad) {
    document.body.appendChild(pad); document.querySelector('#topbar .top-buttons')?.prepend(pad._pause);
    if ((TOUCH[scene.game] || {}).inside) document.body.dataset.padInside = '1'; else delete document.body.dataset.padInside;
    document.body.classList.add('pad-on'); fitStage(); placePad(); panel.classList.add('has-pad');
  } else panel.classList.remove('has-pad');
  show(panel);

  const easy = isIntro();   // 난이도 입문 = 옛 '미니게임 쉽게' + 판마다 더한 완화(ctx.intro)
  const ctx = makeCtx({ root, scene, persist, retried, easy, sid, demo: false });
  const down = e => {
    const k = KEYMAP[e.code] || (e.key >= '1' && e.key <= '9' ? e.key : null);
    if (windowOpen()) {   // 창을 보는 동안의 키는 놀이 판에 보내지 않는다. 기록 창은 판을 다 덮지 않으므로 조작 키를 누르면 창부터 닫는다
      if (k && logOpen() && !e.target.closest?.('#logpanel')) { e.preventDefault(); toggleLog(false); }
      return;
    }
    if (e.key === 'Escape') { setPaused(!ctx.paused); return; }
    if (!k) return;
    if (['space', 'up', 'down', 'left', 'right'].includes(k)) e.preventDefault();
    if (ctx.paused || ctx.hold) return;
    if (!e.repeat) { ctx.keys.add(k); ctx.handlers.forEach(h => h(k, e)); }
  };
  const up = e => { const k = KEYMAP[e.code]; if (k) ctx.keys.delete(k); };
  const blur = () => ctx.keys.clear();
  // 휴대폰에서 앱을 바꾸거나 화면을 끄면 저절로 멈춘다 (돌아와서 멈춤 단추로 잇는다)
  const hide = () => { if (!document.hidden) return; ctx.keys.clear(); if (!ctx.paused && !ctx.dead) setPaused(true); };
  // 판을 누르면 기록 창부터 닫는다 (휴대폰은 판을 눌러도 click 이 생기지 않아, 창이 열린 채 굳은 것처럼 보인다). 그 누름은 놀이에 쓰지 않는다
  const shutLog = e => { if (!logOpen() || e.target.closest('#logpanel, #btn-log')) return; toggleLog(false); if (e.target.tagName === 'CANVAS') e.stopPropagation(); };
  document.addEventListener('pointerdown', shutLog, true);
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);

  // 게임 도중 타이틀로 나가면(세션이 바뀌면) 게임 흐름이 입력을 기다리며 멈춘 채로 남을 수 있다(예: 윷 던지기 대기).
  //  그래도 마무리(키 · 단추 정리)는 돌도록 세션이 바뀌는 것을 함께 기다린다.
  let watch;
  const gone = new Promise(r => { watch = setInterval(() => { if (sid !== session.id) r(undefined); }, 250); });
  const skipped = new Promise(r => { const sb = pauseBox.querySelector('[data-a=skip]'); if (sb) sb.onclick = () => { ctx.dead = true; r('skip'); }; });
  return Promise.race([Promise.resolve(game.play(ctx)), gone, skipped]).then(res => {
    clearInterval(watch);
    ctx.dispose();
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
    document.removeEventListener('visibilitychange', hide);
    document.removeEventListener('pointerdown', shutLog, true);
    pauseDemo?.stop();
    escHint.remove();
    pauseBox.remove();
    if (activePad === pad) { pad?._pause?.remove(); pad?.remove(); activePad = null; delete document.body.dataset.padInside; if (document.body.classList.contains('pad-on')) { document.body.classList.remove('pad-on'); fitStage(); } }
    return res || 'fail';
  });
}

// 캔버스 하나를 만들어 붙인다 (무대 1280 × 674 기준)
// 아이폰: 게임 화면을 꾹 누르면 글자 고르기용 돋보기(작은 확대 상자)가 뜬다 → 터치 시작의 기본 동작을 막는다.
//  손가락 입력은 pointer 이벤트로 받으므로 게임 조작에는 영향이 없다.
function noLoupe(node) { if (isTouch()) node.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); }
export function makeCanvas(root, w = 1280, h = 674) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.className = 'mg-canvas';
  noLoupe(c);
  root.appendChild(c);
  return c.getContext('2d');
}

// 게임 위에 잠깐 뜨는 글자
export function banner(root, text, ms = 1400, cls = '') {
  const b = el('div', 'mg-banner ' + cls, esc(text));
  root.appendChild(b);
  setTimeout(() => b.remove(), ms);
}
