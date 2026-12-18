// 공통 화면 도구: 이미지, 대사 출력, 알림, 판정 연출, 상태 표시줄
import { data, state, maxHp, karmaTier, karmaName } from './state.js';
import { sfx } from './fx.js';

export const $ = sel => document.querySelector(sel);
export const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  return e;
};
export const show = (node, on = true) => { node.hidden = !on; };
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- 무대 크기 맞추기 ----------
// ---------- 휴대폰 전체 화면 ----------
// 안드로이드 · 아이패드: 전체 화면 기능을 쓴다. 아이폰 사파리는 웹페이지가 주소창을 숨기지 못해서, 홈 화면에 추가해 앱처럼 여는 길을 안내한다
const docEl = document.documentElement;
export const screenMode = {
  touch: matchMedia('(pointer: coarse)').matches,
  canFull: !!(docEl.requestFullscreen || docEl.webkitRequestFullscreen) && !/iPhone|iPod/.test(navigator.userAgent), // 아이폰은 함수가 있어도 페이지 전체 화면이 되지 않는다
  iphone: /iPhone|iPod/.test(navigator.userAgent),
  get app() { return matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true; },
  get full() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
};
export function enterFullscreen() {
  if (screenMode.full || !screenMode.canFull) return;
  try { const r = (docEl.requestFullscreen || docEl.webkitRequestFullscreen).call(docEl, { navigationUI: 'hide' }); r?.catch?.(() => {}); } catch { /* 막힘 */ }
  try { screen.orientation?.lock?.('landscape')?.catch?.(() => {}); } catch { /* 지원 안 함 */ }
}
export function exitFullscreen() { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); }
export function fullscreenHelp() {
  return askConfirm({ title: '주소창 없이 하려면', ok: '알겠습니다', cancel: '',
    body: '가장 좋은 방법: 사파리 아래의 공유 단추(네모에 위 화살표) → \'홈 화면에 추가\'. 홈 화면에 생긴 차사록 아이콘으로 열면 주소창 없이 화면 가득 열립니다. (이어하기 저장은 따로 쓰므로 처음부터 하는 셈이 됩니다.)\n\n바로 하려면: 주소창 왼쪽의 \'가가\'(또는 aA) 단추 → \'도구 막대 가리기\'를 누르세요. 화면이 더 넓어집니다.' });
}

export function fitStage() {
  // 휴대폰은 돌린 직후 창 크기가 늦게 바뀐다: 지금 보이는 영역(visualViewport)과 창 크기 중 작은 쪽에 맞춘다
  const vv = window.visualViewport;
  const w = Math.min(window.innerWidth, vv ? vv.width : Infinity), h = Math.min(window.innerHeight, vv ? vv.height : Infinity);
  let s = Math.min(w / 1280, h / 720), dx = 0, dy = 0;
  // 휴대폰 미니게임 단추가 떠 있으면, 단추가 게임을 가리지 않도록 양옆(70px씩)이나 아래(80px)에 자리를 낸다.
  //  이미 여백이 넉넉하면 크기는 그대로다. 아래에 자리를 낼 때는 게임 화면을 위로 붙인다.
  //  아이폰 카메라(노치 · 다이내믹 아일랜드) 쪽은 그 폭만큼 더 비워 단추가 카메라 밑에 깔리지 않게 하고, 게임 화면을 반대쪽으로 민다.
  if (document.body.classList.contains('pad-on')) {
    const { l, r } = safeSides(), nl = 70 + l, nr = 70 + r;
    const sSide = Math.min((w - nl - nr) / 1280, h / 720), sBelow = Math.min((w - 2 * Math.max(l, r)) / 1280, (h - 80) / 720);
    if (sBelow > sSide && sBelow < s) dy = -(h - 720 * sBelow) / 2 + 4;
    else if (sSide >= sBelow) dx = (nl - nr) / 2;
    s = Math.min(s, Math.max(sSide, sBelow));
  }
  $('#stage').style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${s})`;
  // 휴대폰 모드: 무대가 0.7배보다 작게 줄면 글씨 · 단추를 키운다 (style.css '휴대폰 모드'). 미니게임 단추 때문에 잠깐 줄어드는 것은 따지지 않는다
  const base = Math.min(w / 1280, h / 720);
  document.body.classList.toggle('phone', base < 0.7 || new URLSearchParams(location.search).has('phone'));
}
// 화면 양옆의 '안전 영역'(카메라 자리) 폭. 아이폰은 가로일 때 양옆을 똑같이 알려 주므로, 화면이 돌아간 방향으로 카메라 쪽만 고른다.
//  시험용: window.__safeInsets = { l, r } 로 덮어쓸 수 있다.
let insetProbe = null;
export function safeSides() {
  if (window.__safeInsets) return window.__safeInsets;
  if (!insetProbe) { insetProbe = document.createElement('div'); insetProbe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)'; document.body.appendChild(insetProbe); }
  const cs = getComputedStyle(insetProbe);
  let l = parseFloat(cs.paddingLeft) || 0, r = parseFloat(cs.paddingRight) || 0;
  if (l && r && Math.abs(l - r) < 2) {
    const a = window.orientation ?? screen.orientation?.angle;   // 아이폰은 window.orientation 이 정확하다 (90: 왼쪽으로 돌림)
    if (a === 90) r = 0;                     // 왼쪽으로 돌림: 카메라가 왼쪽
    else if (a === 270 || a === -90) l = 0;  // 오른쪽으로 돌림: 카메라가 오른쪽
  }
  return { l, r };
}
// 휴대폰에서 손가락 두 개로 확대하는 것을 막는다 (아이폰 사파리는 확대 금지 설정을 무시해서 따로 막는다). 두 번 눌러 확대는 CSS touch-action이 막는다
export function lockZoom() {
  const stop = e => e.preventDefault();
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, stop, { passive: false }));
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  const editable = t => (t?.nodeType === 1 ? t : t?.parentElement)?.closest?.('input, textarea');
  document.addEventListener('selectstart', e => { if (!editable(e.target)) e.preventDefault(); });
  // 그래도 잡힌 선택은 손을 떼는 순간 지운다 (길게 누르기 · 두 번 누르기 · 끌기)
  const clear = () => { const s = window.getSelection?.(); if (s && s.rangeCount && !editable(document.activeElement)) s.removeAllRanges(); };
  ['pointerup', 'touchend', 'dblclick'].forEach(t => document.addEventListener(t, clear, true));
  document.addEventListener('contextmenu', e => { if (!editable(e.target)) e.preventDefault(); });
  const refit = () => { fitStage(); setTimeout(fitStage, 250); setTimeout(fitStage, 700); };
  window.visualViewport?.addEventListener('resize', fitStage);
  window.addEventListener('orientationchange', refit);
  window.scrollTo(0, 0);
}

// ---------- 이미지 (없으면 자리표시) ----------
const imgCache = new Map();
// 같은 이름의 그림을 확장자 순서대로 찾는다: 실제 그림(.png 등)이 있으면 그것을, 없으면 임시 데모 그림(.svg)
export function imageCandidates(name) {
  if (!name) return [];
  const paths = data.config.assetPaths;
  const prefix = name.split('_')[0];
  const base = (paths[prefix] || 'assets/') + name;
  return (data.config.assetExt || ['png']).map(ext => `${base}.${ext}`);
}
async function resolveImage(name) {
  for (const url of imageCandidates(name)) if (await probe(url)) return url;
  return null;
}
function probe(url) {
  if (!imgCache.has(url)) {
    imgCache.set(url, new Promise(res => {
      const img = new Image();
      img.onload = () => res(true);
      img.onerror = () => res(false);
      img.src = url;
    }));
  }
  return imgCache.get(url);
}
// name 은 이름 하나 또는 배열(앞에서부터 처음 찾은 그림). 하나도 없으면 자리표시
export async function setImage(node, name) {
  const key = [].concat(name || []).flat().join('|');
  node.classList.remove('img-missing');
  node.style.backgroundImage = '';
  node.dataset.name = key;
  if (!key) return;
  node.classList.add('img-box');
  const r = await resolveAny(name);
  if (node.dataset.name !== key) return; // 그사이 다른 이미지로 바뀜
  if (r) node.style.backgroundImage = `url("${r.url}")`;
  else node.classList.add('img-missing');
}

// 캔버스에 그릴 그림: 찾으면 Image 를 채워 준다 (못 찾으면 비어 있는 Image)
// 이름을 배열로 주면 앞에서부터 처음 찾은 그림을 쓴다 (새 그림 → 옛 그림 순서)
export function loadImage(name) {
  const img = new Image();
  resolveAny(name).then(r => { if (r) { img.src = r.url; img.dataset.name = r.name; } });
  return img;
}
// 그림이 다 불러와져 그릴 수 있는지 (없거나 아직이면 false → 도형으로 대신 그린다)
export const ready = img => !!(img && img.complete && img.naturalWidth);
// 캔버스에 비율을 지켜 그린다: 가운데 x, 발밑 y, 높이 h 기준. flip 이면 좌우를 뒤집는다
export function drawFit(g, img, cx, bottom, h, flip = false) {
  if (!ready(img)) return false;
  const w = h * img.naturalWidth / img.naturalHeight;
  if (flip) { g.save(); g.translate(cx, 0); g.scale(-1, 1); g.drawImage(img, -w / 2, bottom - h, w, h); g.restore(); }
  else g.drawImage(img, cx - w / 2, bottom - h, w, h);
  return true;
}
async function resolveAny(names) {
  for (const n of [].concat(names || []).flat()) { const url = await resolveImage(n); if (url) return { url, name: n }; }
  return null;
}
// 정식 그림이 있을 때만 입히는 그림: 없으면 아무것도 바꾸지 않아 지금 모양이 그대로 남는다.
// 찾으면 배경으로 깔고 has-art 클래스를 붙인다 (CSS 가 글자·테두리를 숨기는 데 쓴다)
export async function artImage(node, names) {
  const key = [].concat(names || []).flat().join('|');
  node.dataset.art = key;
  const r = await resolveAny(names);
  if (!r || node.dataset.art !== key) return false;
  node.style.backgroundImage = `url("${r.url}")`;
  node.dataset.artName = r.name; // 실제로 찾은 그림 이름 (대신 쓴 옛 그림인지 CSS 가 구분)
  node.classList.add('has-art');
  return true;
}

export function setBg(name) { if (name && $('#bg').dataset.name !== name) { $('#bg').classList.remove('storm'); setImage($('#bg'), name); } }

export function setPortrait(speaker) {
  const p = $('#portrait');
  const name = speaker ? data.config.portraits[speaker] : null;
  if (!name) { p.classList.add('hidden-portrait'); return; }
  const wasHidden = p.classList.contains('hidden-portrait');
  p.classList.remove('hidden-portrait');
  if (p.dataset.name !== name || wasHidden) {
    if (p.dataset.name !== name) setImage(p, name);
    p.classList.remove('enter'); void p.offsetWidth; p.classList.add('enter'); // 새 인물이 등장할 때
  }
}

// ---------- 화면 전환 ----------
export async function fade(fn) {
  const f = $('#fade');
  f.classList.add('on');
  await wait(350);
  await fn();
  f.classList.remove('on');
}

// 빨리 넘기기: on = 버튼 상태, seenScene = 지금 장면을 전에 본 적이 있는가
export const fast = { on: false, seenScene: false };

// 타이틀로 돌아가면 id가 바뀌고, 그 전에 시작된 흐름은 더 진행하지 않는다
export const session = { id: 0 };

// ---------- 대사 ----------
let typing = null;
// 대사 한 줄을 출력하고 클릭을 기다린다
export function say(line) {
  const sid = session.id;
  const box = $('#dialog'), text = $('#text'), speaker = $('#speaker');
  show(box);
  speaker.textContent = line.speaker || '';
  text.classList.toggle('narration', !line.speaker);
  if (line.fx === 'hide') hidePortraitAway(); else setPortrait(line.speaker);
  if (line.fx) lineFx(line.fx);
  const full = line.text;
  text.textContent = '';
  return new Promise(resolve => {
    let i = 0, done = false;
    const finish = () => { done = true; clearInterval(typing); text.textContent = full; };
    typing = setInterval(() => { i++; text.textContent = full.slice(0, i); if (i >= full.length) finish(); }, 22);
    if (fast.on && fast.seenScene) { finish(); setTimeout(() => { if (sid === session.id && fast.on) onClick(); }, 140); }
    const detach = () => { box.removeEventListener('click', onClick); window.removeEventListener('keydown', onKey); };
    let resolved = false;
    const onClick = () => {
      if (resolved) return;
      if (sid !== session.id) { detach(); return; } // 버려진 흐름
      if (!done) { finish(); return; }
      resolved = true;
      detach();
      resolve();
    };
    const onKey = e => {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      if (!$('#notebook').hidden || !$('#dice').hidden) return; // 다른 창이 열려 있을 때는 무시
      e.preventDefault(); onClick();
    };
    box.addEventListener('click', onClick);
    window.addEventListener('keydown', onKey);
  });
}

// ---------- 대사 한 줄에 붙는 연출 (장면 값 fx) ----------
// thunder: 번쩍 · 흔들림 · 배경이 어두운 폭풍빛으로 / calm: 폭풍빛을 거둔다
// loom: 인물이 어둠 속에서 크게 다가온다 / tremble: 인물이 덜덜 떤다 / hide: 지금 인물이 옆으로 허둥지둥 빠져 숨는다
function lineFx(fx) {
  const st = $('#stage'), bg = $('#bg'), p = $('#portrait');
  const replay = (n, c) => { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };
  if (fx === 'thunder') {
    bg.classList.add('storm');
    for (const [t, o] of [[0, .95], [180, .5], [330, .85]]) setTimeout(() => { const f = el('div', 'thunder-flash'); f.style.opacity = o; st.appendChild(f); setTimeout(() => f.remove(), 260); }, t);
    replay(st, 'quake'); setTimeout(() => st.classList.remove('quake'), 700);
    sfx('gong'); setTimeout(() => sfx('drum'), 160);
  } else if (fx === 'calm') bg.classList.remove('storm');
  else if (fx === 'loom') { replay(p, 'loom'); sfx('drum'); }
  else if (fx === 'tremble') replay(p, 'tremble');
}
function hidePortraitAway() {
  const p = $('#portrait');
  if (p.classList.contains('hidden-portrait')) return;
  p.classList.remove('tremble', 'loom'); p.classList.add('hide-away'); sfx('step');
  setTimeout(() => { p.classList.add('hidden-portrait'); p.classList.remove('hide-away'); }, 650);
}

export function hideDialog() { show($('#dialog'), false); }

// ---------- 선택지 ----------
export function choose(options) {
  const box = $('#choices');
  box.innerHTML = '';
  show(box);
  const open = options.filter(o => !o.locked).length;
  return new Promise(resolve => {
    // 숫자 키 1~9로도 고를 수 있다 (잠긴 선택지는 번호가 없다)
    const onKey = e => {
      const n = Number(e.key);
      if (!n || n > open || box.hidden || !$('#dice').hidden || !$('#notebook').hidden) return;
      pick(n - 1);
    };
    const pick = idx => { window.removeEventListener('keydown', onKey); sfx('brush'); show(box, false); resolve(idx); };
    options.forEach((o, idx) => {
      const b = o.locked
        ? el('button', 'choice locked', `<span class="num lock" aria-hidden="true"></span>${esc(o.label)}<span class="lock-why">${esc(o.locked)}</span>`)
        : el('button', 'choice', `<span class="num">${idx + 1}</span>` + esc(o.label) + (o.tag ? `<span class="check ${o.tagKind || ''}">${esc(o.tag)}</span>` : ''));
      b.type = 'button';
      if (o.locked) { b.disabled = true; b.title = '아직 고를 수 없다 — ' + o.locked; }
      else b.onclick = () => pick(idx);
      box.appendChild(b);
    });
    window.addEventListener('keydown', onKey);
  });
}

// ---------- 게임 안 확인창 (브라우저 confirm 대신) ----------
// 돌려주는 값: true(확인) / false(취소). Esc · 바깥 누르기 = 취소, Enter = 확인
export function askConfirm({ title, body = '', ok = '확인', cancel = '그만두기', danger = false }) {
  return new Promise(resolve => {
    const o = el('div', 'confirm-ov', `<div class="confirm-box" role="dialog" aria-modal="true">
      <div class="confirm-seal" aria-hidden="true">${danger ? '警' : '問'}</div>
      <h3>${esc(title)}</h3>${body ? `<p>${esc(body)}</p>` : ''}
      <div class="confirm-btns">${cancel ? `<button type="button" class="btn" data-v="0">${esc(cancel)}</button>` : ''}<button type="button" class="btn ${danger ? 'btn-red' : ''}" data-v="1">${esc(ok)}</button></div></div>`);
    const done = v => { window.removeEventListener('keydown', onKey, true); o.classList.add('out'); setTimeout(() => o.remove(), 160); sfx('brush'); resolve(v); };
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); done(false); } else if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); done(true); } };
    o.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v === '1'); else if (e.target === o) done(false); });
    window.addEventListener('keydown', onKey, true);
    $('#stage').appendChild(o);
    (o.querySelector('[data-v="0"]') || o.querySelector('[data-v="1"]')).focus();
  });
}

// ---------- 알림 ----------
// 알림은 4.5초 떠 있다가 사라지고, 지난 알림은 상단 '기록'에서 다시 본다 (state.log, 최근 60개, 저장에 함께 남는다)
const LOG_MAX = 60;
let unread = 0;
export function toast(text, bad = false) {
  const isClue = text.startsWith('단서');
  const t = el('div', 'toast' + (bad ? ' bad' : '') + (isClue ? ' clue' : ''), esc(text));
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), 4600);
  if (state) {
    (state.log ||= []).push({ t: text, bad: !!bad, ch: $('#chapter').textContent || '' });
    if (state.log.length > LOG_MAX) state.log.splice(0, state.log.length - LOG_MAX);
    if ($('#logpanel').hidden) { unread++; syncLogBadge(); } else renderLog();
  }
}
function syncLogBadge() {
  const b = $('#btn-log .badge');
  b.textContent = unread > 9 ? '9+' : unread;
  b.hidden = !unread;
}
// '단서 획득: 이름' 알림에서 단서를 찾는다 (예전 저장의 기록도 이름으로 찾는다)
function clueIdOf(text) {
  const name = text.replace(/^단서[^:]*:\s*/, '').trim();
  return Object.keys(data.clues).find(k => data.clues[k].name === name) || null;
}
function renderLog() {
  const list = [...(state?.log || [])].reverse();
  let lastCh = null;
  const rows = list.map(n => {
    const head = n.ch !== lastCh ? `<li class="log-ch">${esc(n.ch || '—')}</li>` : '';
    lastCh = n.ch;
    const kind = n.t.startsWith('단서') ? 'clue' : n.bad ? 'bad' : '';
    const cid = kind === 'clue' ? clueIdOf(n.t) : null;
    return head + `<li class="log-row ${kind}${cid ? ' has-tip' : ''}"${cid ? ` data-clue="${cid}" tabindex="0"` : ''}>${esc(n.t)}</li>`;
  }).join('');
  $('#logpanel').innerHTML = `<div class="log-head">지난 알림 <small>최근 ${LOG_MAX}개까지</small></div>
    <ul class="log-list">${rows || '<li class="log-empty">아직 받은 알림이 없다.</li>'}</ul>`;
}
export function toggleLog(on = $('#logpanel').hidden) {
  const p = $('#logpanel');
  if (on) { renderLog(); unread = 0; syncLogBadge(); }
  show(p, on);
  show($('#stat-tip'), false); // 열 때도 닫는다: '기록' 단추 설명 상자가 창 밑에 깔려 보이지 않게
  $('#btn-log').classList.toggle('on', on);
}
export function resetLogBadge() { unread = 0; syncLogBadge(); toggleLog(false); }

export function toastAll(notes) {
  notes.forEach((n, i) => setTimeout(() => {
    toast(n.text, n.bad);
    if (n.text.startsWith('단서')) sfx('chime');
    else if (n.text.startsWith('기술')) sfx('clang');
    else if (n.bad) sfx('bad');
  }, i * 250));
}

// ---------- 판정 연출 ----------
export function showRoll({ statName, statValue, roll, dc, success, title }) {
  const o = $('#dice');
  o.innerHTML = `
    <div class="sheet dice-sheet">
      <div class="dice-title">${esc(title || '판정')}</div>
      <div class="dice-row">
        <div class="dice-face rolling">?</div>
        <div class="dice-sum" style="visibility:hidden"><span>+ ${esc(statName)} ${statValue}</span><b>${roll + statValue}</b><span class="dice-goal">목표 ${dc}</span></div>
      </div>
      <div class="dice-result ${success ? 'ok' : 'ng'}" style="visibility:hidden"><span>${success ? '성공' : '실패'}</span></div>
      <div class="dice-calc" style="visibility:hidden">주사위 ${roll} + ${esc(statName)} ${statValue} = ${roll + statValue} · 목표 ${dc} ${success ? '이상' : '미만'}</div>
      <button class="btn" type="button" style="visibility:hidden">계속</button>
    </div>`;
  show(o);
  const face = o.querySelector('.dice-face');
  const spin = setInterval(() => { face.textContent = 1 + Math.floor(Math.random() * 10); }, 60);
  sfx('dice');
  return new Promise(resolve => {
    setTimeout(() => {
      clearInterval(spin);
      sfx(success ? 'success' : 'fail');
      face.classList.remove('rolling');
      face.textContent = roll;
      o.querySelectorAll('.dice-calc, .dice-sum, .dice-result, .btn').forEach(n => (n.style.visibility = 'visible'));
      o.querySelector('.btn').onclick = () => { show(o, false); resolve(); };
    }, 700);
  });
}

// ---------- 상단 표시줄 ----------
export function renderTop(chapter) {
  show($('#topbar'));
  if (chapter !== undefined) $('#chapter').textContent = chapter || '';
  if (!state) return;
  const n = data.config.statNames;
  const k = state.karma, kt = karmaTier();
  const stat = (key, label, val, cls = '', extra = '') => `<span class="stat ${cls}" data-k="${key}" tabindex="0">${label}<b>${val}</b>${extra}</span>`;
  $('#stats').innerHTML = `
    <span class="st-group">${stat('str', n.str, state.stats.str)}${stat('wis', n.wis, state.stats.wis)}${stat('sin', n.sin, state.stats.sin)}</span>
    <span class="st-group">${stat('karma', esc(karmaName()), (k > 0 ? '+' : '') + k, kt.id === 'high' ? 'karma-pos' : kt.id === 'low' ? 'karma-neg' : '', `<small class="karma-tier">${esc(kt.name)}</small>`)}</span>
    <span class="st-group">${stat('hp', '체력', `${state.hp}/${maxHp()}`)}${stat('items', '부적', Object.values(state.items).reduce((a, b) => a + b, 0))}</span>
    <span class="st-group">${stat('xp', '수련', state.xp || 0)}${stat('coin', '엽전', state.coin || 0)}</span>`;
}

// ---------- 상태 설명 (항목에 손을 올리면, 휴대폰은 누르면) ----------
function statTip(key) {
  const info = data.config.statInfo || {}, n = data.config.statNames;
  const title = { karma: karmaName(), hp: '체력', items: '부적', xp: '수련', coin: '엽전' }[key] || n[key];
  let body = esc(info[key] || ''), now = '';
  if (key === 'karma') { const kt = karmaTier(); now = `지금 <b>${esc(kt.name)}</b> — ${esc(kt.desc || '')}`; }
  if (key === 'hp') now = `최대 체력 ${maxHp()} (40 + 힘 × 4)`;
  if (key === 'items') {
    const it = data.config.items || {};
    now = Object.keys(it).map(id => `${esc(it[id].name)} ${state.items[id] || 0}장`).join(' · ');
  }
  return `<b class="tip-title">${esc(title)}</b><p>${body}</p>${now ? `<p class="tip-now">${now}</p>` : ''}`;
}
export function initStatTips() {
  const tip = $('#stat-tip'), stats = $('#stats');
  // 휴대폰 모드에선 상자에 zoom 이 걸린다: 실제 보이는 폭(무대 단위)으로 자리를 셈하고, left · top 은 zoom 으로 나눠 넣는다
  const tz = () => parseFloat(getComputedStyle(tip).zoom) || 1;
  const tipW = () => tip.offsetWidth * tz(), tipH = () => tip.offsetHeight * tz();
  const put = (x, y) => { tip.style.left = x / tz() + 'px'; if (y != null) tip.style.top = y / tz() + 'px'; };
  let cur = null;
  let openedAt = 0;
  const open = s => {
    if (cur !== s || tip.hidden) openedAt = performance.now();
    cur = s; tip.style.top = '';
    tip.innerHTML = statTip(s.dataset.k);
    show(tip);
    const stage = $('#stage').getBoundingClientRect(), r = s.getBoundingClientRect(), k = stage.width / 1280;
    const x = (r.left + r.width / 2 - stage.left) / k;
    put(Math.max(12, Math.min(1280 - tipW() - 12, x - tipW() / 2)));
  };
  const close = () => { cur = null; show(tip, false); };
  // 상단 단추: 손을 올리면 짧은 설명 (data-tip). 누르는 동작은 그대로
  const btns = $('.top-buttons');
  btns.addEventListener('pointerover', e => {
    const b = e.target.closest('button[data-tip]'); if (!b || e.pointerType !== 'mouse') return;
    cur = b; tip.style.top = ''; tip.innerHTML = `<b class="tip-title">${esc(b.firstChild.textContent.trim())}</b><p>${esc(b.dataset.tip)}</p>`; show(tip);
    const stage = $('#stage').getBoundingClientRect(), r = b.getBoundingClientRect(), k = stage.width / 1280;
    put(Math.min(1280 - tipW() - 12, (r.left + r.width / 2 - stage.left) / k - tipW() / 2));
  });
  btns.addEventListener('pointerleave', () => { if (cur?.dataset?.tip) close(); });
  btns.addEventListener('click', () => close());
  stats.addEventListener('pointerover', e => { const s = e.target.closest('.stat'); if (s && e.pointerType === 'mouse') open(s); });
  stats.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') close(); });
  stats.addEventListener('focusin', e => { const s = e.target.closest('.stat'); if (s) open(s); });
  stats.addEventListener('focusout', close);
  // 손가락: 누르면 열고, 같은 것을 다시 누르거나 다른 곳을 누르면 닫는다
  // (휴대폰에서 누르면 초점(focusin)이 먼저 열고 곧바로 click 이 오므로, 막 열린 것은 닫지 않는다)
  stats.addEventListener('click', e => { const s = e.target.closest('.stat'); if (!s) return; if (cur === s && !tip.hidden && performance.now() - openedAt > 400) close(); else open(s); e.stopPropagation(); });
  document.addEventListener('click', e => { if (!e.target.closest('#stats, #logpanel .has-tip')) close(); });
  // 지난 알림의 단서: 손을 올리면(휴대폰은 누르면) 그 단서의 짧은 설명을 기록 창 왼쪽에 띄운다
  const log = $('#logpanel');
  const openClue = row => {
    const c = data.clues[row.dataset.clue]; if (!c) return;
    cur = row;
    tip.innerHTML = `<b class="tip-title">${esc(c.name)}</b><p>${esc(c.desc)}</p>`;
    show(tip);
    const stage = $('#stage').getBoundingClientRect(), r = row.getBoundingClientRect(), pr = log.getBoundingClientRect(), k = stage.width / 1280;
    put(Math.max(12, (pr.left - stage.left) / k - tipW() - 10), Math.max(50, Math.min(720 - tipH() - 12, (r.top - stage.top) / k - 6)));
  };
  const closeClue = () => { if (cur?.dataset?.clue) { close(); tip.style.top = ''; } };
  log.addEventListener('pointerover', e => { const r = e.target.closest('.has-tip'); if (r && e.pointerType === 'mouse') openClue(r); });
  log.addEventListener('pointerout', e => { if (e.pointerType === 'mouse' && e.target.closest('.has-tip') && !e.relatedTarget?.closest?.('.has-tip')) closeClue(); });
  log.addEventListener('focusin', e => { const r = e.target.closest('.has-tip'); if (r) openClue(r); });
  log.addEventListener('focusout', closeClue);
  log.addEventListener('click', e => { const r = e.target.closest('.has-tip'); if (!r) return; if (cur === r && !tip.hidden) closeClue(); else openClue(r); });
}

export function hideAllPanels() {
  ['#choices', '#dialog', '#hub', '#battle', '#trial', '#prep', '#minigame', '#notebook', '#dice', '#ending'].forEach(s => show($(s), false));
  clearTouchPad();
}
// 휴대폰 미니게임 단추는 게임 화면 밖(body)에 붙어 있다. 게임 도중 타이틀로 나가거나 다른 장면으로 넘어가면
//  게임의 마무리 코드가 돌지 않을 수 있으므로, 화면을 비울 때 여기서도 떼고 줄였던 게임 화면 크기를 되돌린다.
export function clearTouchPad() {
  document.querySelectorAll('.mg-pad').forEach(p => p.remove());
  if (document.body.classList.contains('pad-on')) { document.body.classList.remove('pad-on'); fitStage(); }
}
