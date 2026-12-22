// 공통 화면 도구: 이미지, 대사 출력, 알림, 판정 연출, 상태 표시줄
import { data, state, maxHp, karmaTier, karmaName } from './state.js';
import { sfx, sfxReady } from './fx.js';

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
// 화면을 꽉 채웠는가(F11 · 전체 화면): body.is-full — PC 타이틀의 'F11' 안내를 숨기는 데 쓴다
{ const chk = () => document.body.classList.toggle('is-full', screenMode.full || (innerHeight >= screen.height - 1 && innerWidth >= screen.width - 1));
  addEventListener('resize', chk); document.addEventListener('fullscreenchange', chk); chk(); }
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

// 무대는 스크롤되면 안 된다: overflow: clip 을 모르는 옛 사파리(15 이하)를 위해 밀리면 바로 되돌린다
{ const st = document.getElementById('stage'); st?.addEventListener('scroll', () => { if (st.scrollLeft || st.scrollTop) { st.scrollLeft = 0; st.scrollTop = 0; } }); }
export function fitStage() {
  // 휴대폰은 돌린 직후 창 크기가 늦게 바뀐다: 지금 보이는 영역(visualViewport)과 창 크기 중 작은 쪽에 맞춘다
  const vv = window.visualViewport;
  const w = Math.min(window.innerWidth, vv ? vv.width : Infinity), h = Math.min(window.innerHeight, vv ? vv.height : Infinity);
  let s = Math.min(w / 1280, h / 720), dx = 0, dy = 0;
  // 휴대폰 미니게임 단추가 떠 있으면, 단추가 게임을 가리지 않도록 양옆(70px씩)이나 아래(80px)에 자리를 낸다.
  //  이미 여백이 넉넉하면 크기는 그대로다. 아래에 자리를 낼 때는 게임 화면을 위로 붙인다.
  //  아이폰 카메라(노치 · 다이내믹 아일랜드) 쪽은 그 폭만큼 더 비워 단추가 카메라 밑에 깔리지 않게 하고, 게임 화면을 반대쪽으로 민다.
  // 휴대폰에서 단추를 게임 화면 안에 겹쳐도 되는 게임(minigame.js TOUCH 의 inside)은 무대를 줄이지 않는다. 카메라 쪽만 비운다.
  const small = Math.min(w / 1280, h / 720) < 0.7;
  if (document.body.classList.contains('pad-on') && small && document.body.dataset.padInside) {
    const { l, r } = safeSides();
    s = Math.min((w - l - r) / 1280, h / 720); dx = (l - r) / 2;
  } else if (document.body.classList.contains('pad-on')) {
    const { l, r } = safeSides(), nl = 70 + l, nr = 70 + r;
    const sSide = Math.min((w - nl - nr) / 1280, h / 720), sBelow = Math.min((w - 2 * Math.max(l, r)) / 1280, (h - 80) / 720);
    if (sBelow > sSide && sBelow < s) dy = -(h - 720 * sBelow) / 2 + 4;
    else if (sSide >= sBelow) dx = (nl - nr) / 2;
    s = Math.min(s, Math.max(sSide, sBelow));
  }
  $('#stage').style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${s})`;
  // 휴대폰 모드: 무대가 0.7배보다 작게 줄면 글씨 · 단추를 키운다 (style.css '휴대폰 모드'). 미니게임 단추 때문에 잠깐 줄어드는 것은 따지지 않는다
  const base = Math.min(w / 1280, h / 720);
  { const q = new URLSearchParams(location.search); document.body.classList.toggle('phone', base < 0.7 || q.has('phone') || q.has('mobile')); }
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
// ---------- 아이폰 홈 화면 앱: 아래에 남는 빈 띠 ----------
// 앱이 켜지는 도중에(또는 다른 앱에 갔다가 눕힌 채 돌아오면) iOS가 화면 높이를 상태 표시줄만큼(20 ~ 62px) 짧게 알려 주고, 그 자리에는 아무것도 그려지지 않는다.
//  애플의 버그다(bugs.webkit.org 336512 · 313800. 2026-12 현재 고쳐지지 않음). 무대를 실제 화면 크기에 억지로 맞추면 아래가 잘리므로, 무대는 늘 알려 준 크기에 맞춘다.
//  ① 쪽 길이를 실제 화면만큼 두어 iOS가 앱을 늘리게 한다 (style.css 의 html.ios-app)  ② 그래도 짧으면 쪽 길이를 잠깐 줄였다 되돌려 다시 재게 한다
//  ③ 그래도 남으면 푸는 법(세로로 세웠다가 다시 가로로. 앱을 끄지 않아도 된다)을 한 번 알린다. 아이폰 홈 화면 앱이 아니면 아무것도 하지 않는다
export function watchAppGap() {
  if (!docEl.classList.contains('ios-app')) return;   // index.html 머리에서 정한다
  let timer = 0, seen = '';
  const field = e => /^(INPUT|TEXTAREA)$/.test(e?.tagName || '');
  const told = v => { try { return v === undefined ? sessionStorage.getItem('gap_told') : v ? sessionStorage.setItem('gap_told', '1') : sessionStorage.removeItem('gap_told'); } catch { return null; } };   // 알렸는데도 그대로면 앱을 켜 둔 동안 되풀이하지 않는다 (미니게임 판은 쪽을 새로 연다)
  const hint = on => {
    $('#gap-hint')?.remove();
    if (!on) return;
    const h = el('div', '', '화면 아래가 비어 보이면<br>휴대폰을 세로로 세웠다가 다시 가로로 돌려 주세요');
    h.id = 'gap-hint'; h.setAttribute('role', 'status'); document.body.appendChild(h);
  };
  const nudge = () => { docEl.classList.add('gap-nudge'); setTimeout(() => docEl.classList.remove('gap-nudge'), 120); };
  const watch = () => {   // 켠 직후 · 돌린 직후 · 돌아온 직후 · 글쇠판을 닫은 직후, 12초 동안 0.3초마다 본다
    clearInterval(timer); hint(false);
    let full = 0, short = 0;
    timer = setInterval(() => {
      if (field(document.activeElement)) return;   // 글쇠판이 떠 있으면 짧은 것이 정상이다
      if (scrollX || scrollY) scrollTo(0, 0);
      const h = Math.min(innerHeight, window.visualViewport?.height ?? Infinity), land = innerWidth > innerHeight, now = innerWidth + 'x' + h;
      if (now !== seen) { seen = now; dispatchEvent(new Event('resize')); }   // 크기만 바뀌고 알림이 오지 않았을 수 있다 → 무대와 미니게임 단추를 다시 맞춘다
      const gap = land ? Math.min(screen.width, screen.height) - h : 0;
      if (gap < 12 || gap > 100) { short = 0; hint(false); if (land) told(false); if (++full > 40) clearInterval(timer); return; }
      short++;
      if (short === 3 || short === 6) nudge();
      if (short === 10 && !told() && $('#minigame').hidden) { told(true); hint(true); }   // 미니게임 중에는 가리지 않는다
      if (short > 40) { clearInterval(timer); hint(false); }
    }, 300);
  };
  window.addEventListener('orientationchange', watch);
  window.addEventListener('pageshow', watch);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) watch(); });
  document.addEventListener('focusout', e => { if (field(e.target)) watch(); });
  watch();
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
export async function resolveAny(names) {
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
// 대화 기록 (12-20): 지금 대화의 대사만 메모리에 모은다(저장하지 않음).
// 대화가 끝나면(조사 지도 · 전투 · 미니게임 · 심문 · 결말 · 타이틀로 넘어가면) endTalk() 로 표시하고, 다음 대사부터 새로 기록한다.
const TALK_MAX = 200;
const talk = { lines: [], ended: false };
export function endTalk() { talk.ended = true; }
function recordTalk(line) {
  if (talk.ended) { talk.lines = []; talk.ended = false; }
  talk.lines.push({ s: line.speaker || '', t: line.text || '' });
  if (talk.lines.length > TALK_MAX) talk.lines.splice(0, talk.lines.length - TALK_MAX);
  if (!$('#logpanel').hidden && logTab === 'talk') renderLog();
}

export function say(line) {
  const sid = session.id;
  recordTalk(line);
  const box = $('#dialog'), text = $('#text'), speaker = $('#speaker');
  show(box);
  speaker.textContent = line.speaker || '';
  text.classList.toggle('narration', !line.speaker);
  if (line.fx === 'hide') hidePortraitAway(); else setPortrait(line.speaker);
  if (line.fx) lineFx(line.fx);
  lineHooks.forEach(h => h(line));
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

// 다른 파일이 대사 줄마다 할 일을 거는 고리 (storm.js: 염라대왕 장면 · 곡)
export const lineHooks = [];

// ---------- 대사 한 줄에 붙는 연출 (장면 값 fx) ----------
// thunder: 번쩍 · 흔들림 · 배경이 어두운 폭풍빛으로 / calm: 폭풍빛을 거둔다
// loom: 인물이 어둠 속에서 크게 다가온다 / tremble: 인물이 덜덜 떤다 / hide: 지금 인물이 옆으로 허둥지둥 빠져 숨는다
function lineFx(fx) {
  const st = $('#stage'), bg = $('#bg'), p = $('#portrait');
  const replay = (n, c) => { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };
  if (fx === 'thunder') {
    bg.classList.add('storm');
    for (const [t, o] of [[0, .95], [180, .5], [330, .85]]) setTimeout(() => { const f = el('div', 'thunder-flash'); f.style.opacity = o; st.appendChild(f); setTimeout(() => f.remove(), 260); }, t);
    // 흔들림은 배경 · 인물에만 (무대 #stage 에 주면 무대의 가운데 맞춤 · 축소가 풀려 화면 전체가 오른쪽 아래로 밀렸다)
    [bg, p].forEach(n => { replay(n, 'quake'); setTimeout(() => n.classList.remove('quake'), 700); });
    sfxReady('thunder');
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
        : el('button', 'choice', `<span class="num">${idx + 1}</span>` + esc(o.label) + (o.rec ? '<span class="rec-badge">제작자 추천</span>' : '') + (o.tag ? `<span class="check ${o.tagKind || ''}">${esc(o.tag)}</span>` : ''));
      b.type = 'button';
      if (o.rec) b.classList.add('rec');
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
    (o.querySelector('[data-v="0"]') || o.querySelector('[data-v="1"]')).focus({ preventScroll: true });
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
let logTab = 'note';   // 'note' 지난 알림 · 'talk' 대화 기록
function renderTalk() {
  const rows = talk.lines.map(l => l.s
    ? `<li class="talk-row"><b>${esc(l.s)}</b>${esc(l.t)}</li>`
    : `<li class="talk-row narr">${esc(l.t)}</li>`).join('');
  return `<ul class="log-list talk-list">${rows || '<li class="log-empty">이번 대화에서 나온 대사가 아직 없다.</li>'}</ul>`;
}
function renderLog() {
  const tabs = `<div class="log-tabs"><button type="button" data-tab="note"${logTab === 'note' ? ' class="on"' : ''}>지난 알림</button><button type="button" data-tab="talk"${logTab === 'talk' ? ' class="on"' : ''}>대화 기록</button></div>`;
  const p = $('#logpanel');
  p.classList.toggle('talk', logTab === 'talk');
  if (logTab === 'talk') {
    p.innerHTML = `<div class="log-head">대화 기록 <small>지금 대화만 · 대화가 끝나면 비운다</small></div>${tabs}${renderTalk()}`;
    const ul = p.querySelector('.talk-list'); ul.scrollTop = ul.scrollHeight;   // 최근 대사가 아래
  } else renderNotes(tabs);
  p.querySelectorAll('.log-tabs button').forEach(b => { b.onclick = e => { e.stopPropagation(); logTab = b.dataset.tab; sfx('brush'); renderLog(); }; });
}
function renderNotes(tabs) {
  const list = [...(state?.log || [])].reverse();
  let lastCh = null;
  const rows = list.map(n => {
    const head = n.ch !== lastCh ? `<li class="log-ch">${esc(n.ch || '—')}</li>` : '';
    lastCh = n.ch;
    const kind = n.t.startsWith('단서') ? 'clue' : n.bad ? 'bad' : '';
    const cid = kind === 'clue' ? clueIdOf(n.t) : null;
    return head + `<li class="log-row ${kind}${cid ? ' has-tip' : ''}"${cid ? ` data-clue="${cid}" tabindex="0"` : ''}>${esc(n.t)}</li>`;
  }).join('');
  $('#logpanel').innerHTML = `<div class="log-head">지난 알림 <small>최근 ${LOG_MAX}개까지</small></div>${tabs}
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
// 순서: 주사위가 구른다 → 숫자가 멈춘다 → 상단 바의 능력치가 날아와 식에 붙는다 → 주사위 숫자가 합까지 올라간다 → 목표와 견줘 도장.
//  누르면 남은 연출을 건너뛴다. 주사위 그림(Gemini)은 config.diceArt 에 이름이 있을 때만 불러 쓴다(assets/ui/<이름>.webp).
const diceArt = [];
// 휴대폰은 첫 판정 때 받기 시작하면 굴림(약 1초)이 끝날 때까지 그림이 안 와서 옛 검은 사각형이 남았다 → 시작할 때 미리 받고,
// 판정 창이 떠 있는 동안 늦게 도착하면 그 자리에서 그림으로 바꾼다
export function loadDiceArt() {
  if (loadDiceArt.done || !data?.config) return; loadDiceArt.done = true;
  (data.config.diceArt || []).forEach((n, i) => { const im = new Image(); const ready = () => { diceArt[i] = im.src; loadDiceArt.late?.(); }; im.onload = () => (im.decode ? im.decode().then(ready, ready) : ready()); im.src = `assets/ui/${n}.webp`; });
}
export function showRoll({ statName, statKey, statValue, roll, dc, baseDc, success, title, reroll = null }) {
  loadDiceArt();
  const o = $('#dice'), total = roll + statValue, eased = baseDc != null && baseDc !== dc;
  o.innerHTML = `
    <div class="sheet dice-sheet">
      <div class="dice-title">${esc(title || '판정')}</div>
      <div class="dice-goal"><small>목표</small>${eased ? `<s>${baseDc}</s>` : ''}<b>${dc}</b><small>이상이면 성공</small></div>
      <div class="dice-stage"><div class="dice-face rolling"><span class="dice-back"></span><i>?</i></div></div>
      <div class="dice-eq">
        <span class="de de-roll">주사위 <b>${roll}</b></span><span class="de de-op">+</span><span class="de de-stat">${esc(statName)} <b>${statValue}</b></span><span class="de de-op de-eqs">=</span><span class="de de-total"><b>${total}</b></span>
      </div>
      <div class="dice-result ${success ? 'ok' : 'ng'}"><span>${success ? '성공' : '실패'}</span></div>
      <div class="dice-btns"><button class="btn dice-go" type="button">계속</button>${!success && reroll ? `<button class="btn btn-red dice-reroll" type="button">${esc(reroll)}</button>` : ''}</div>
    </div>`;
  show(o);
  const $$ = s => o.querySelector(s), face = $$('.dice-face'), num = face.querySelector('i');
  // PC: 구르는 동안 그림 두 장을 번갈아 보인다(원래 연출). 휴대폰 · 태블릿: 그 방식이 심하게 번쩍여서(12-21 작성자 지적) 그림은 한 번만 걸고 돌리기만 한다.
  //  검은 면이 앞인 그림(.dice-back)을 위에 겹쳐 두고, 도는 중간에 한 번만 흐려져 주홍 면이 나온다 (style: .smooth · diceSpin · diceBack)
  const smooth = screenMode.touch || document.body.classList.contains('phone');
  face.classList.toggle('smooth', smooth);
  const art = on => {
    if (smooth) {
      if (!diceArt[0] || face.classList.contains('art')) return;
      face.style.backgroundImage = `url("${diceArt[0]}")`; if (diceArt[2]) $$('.dice-back').style.backgroundImage = `url("${diceArt[2]}")`;
      face.classList.add('art'); return;
    }
    const src = diceArt[on] || diceArt[0]; face.classList.toggle('art', !!src); if (src) face.style.backgroundImage = `url("${src}")`;
  };
  art(0);
  loadDiceArt.late = () => { if (!face.isConnected || face.classList.contains('art')) return; art(face.classList.contains('rolling') ? 1 : 0); };
  const openedAt = performance.now();
  let skip = false, done = false, spin = null;
  const waiters = [];
  const wait = ms => new Promise(r => { if (skip) return r(); const t = setTimeout(r, ms); waiters.push(() => { clearTimeout(t); r(); }); });
  const reveal = (...sels) => sels.forEach(s => o.querySelectorAll(s).forEach(n => n.classList.add('on')));
  const finish = () => {
    if (done) return; done = true;
    clearInterval(spin); o.querySelector('.dice-fly')?.remove();
    o.querySelector('.de-stat')?.classList.remove('slot');   // 날아오는 도중에 건너뛰면 빈 자리(점선)로 남던 것
    face.classList.remove('rolling'); art(0); face.classList.add('sum', success ? 'ok' : 'ng'); num.textContent = total;
    reveal('.de', '.dice-result', '.btn'); $$('.dice-goal').classList.add(success ? 'ok' : 'ng');
    sfx(success ? 'success' : 'fail');
  };
  // 대사를 넘기던 손가락 연타가 창이 뜨자마자 연출을 통째로 건너뛰지 않게, 뜬 뒤 0.6초 동안의 누름은 건너뛰기로 치지 않는다
  o.onclick = e => { if (done || e.target.closest('.btn') || performance.now() - openedAt < 600) return; skip = true; waiters.splice(0).forEach(f => f()); };
  return new Promise(resolve => {
    $$('.dice-go').onclick = () => { if (!done) return; o.onclick = null; show(o, false); resolve(); };
    // 인덕이 두터우면 실패한 판정을 한 번 다시 굴린다 (resolve('reroll'))
    const rr = $$('.dice-reroll'); if (rr) rr.onclick = () => { if (!done) return; o.onclick = null; show(o, false); resolve('reroll'); };
    (async () => {
      // 1. 구른다
      sfx('dice');
      let k = 0;
      spin = setInterval(() => { num.textContent = 1 + Math.floor(Math.random() * 10); if (!smooth && diceArt.length > 1) art(1 + (k++ % (diceArt.length - 1))); }, 70);
      await wait(900); if (skip) return finish();
      clearInterval(spin); art(0);
      face.classList.remove('rolling'); num.textContent = roll; sfx('brush');
      reveal('.de-roll');
      await wait(380); if (skip) return finish();
      // 2. 능력치가 상단 바에서 날아와 식에 붙는다
      const dst = $$('.de-stat');
      if (statValue) {
        const ov = o.getBoundingClientRect(), z = ov.width / (o.offsetWidth || 1);
        const from = statKey && document.querySelector(`#stats .stat[data-k="${statKey}"]`)?.getBoundingClientRect();
        const s0 = from && from.width ? from : { left: ov.left + ov.width * 0.18, top: ov.top + ov.height * 0.2, width: 0, height: 0 };
        const fly = el('div', 'dice-fly', `${esc(statName)} <b>+${statValue}</b>`);
        o.appendChild(fly);
        dst.classList.add('slot');
        const d = dst.getBoundingClientRect();
        const pt = r => [(r.left + r.width / 2 - ov.left) / z, (r.top + r.height / 2 - ov.top) / z];
        const [x0, y0] = pt(s0), [x1, y1] = pt(d);
        sfx('clang');
        const anim = fly.animate([
          { transform: `translate(${x0}px, ${y0}px) translate(-50%, -50%) scale(.7)`, opacity: 0 },
          { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 40}px) translate(-50%, -50%) scale(1.25)`, opacity: 1, offset: .45 },
          { transform: `translate(${x1}px, ${y1}px) translate(-50%, -50%) scale(1)`, opacity: 1 }
        ], { duration: 620, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
        await Promise.race([anim.finished.catch(() => {}), new Promise(r => waiters.push(r))]);
        fly.remove(); if (skip) return finish();
      }
      dst.classList.remove('slot');
      reveal('.de-op:not(.de-eqs)', '.de-stat');
      // 3. 주사위 숫자가 합까지 올라간다
      face.classList.add('sum');
      const steps = Math.max(1, statValue), per = Math.min(90, 520 / steps);
      for (let i = 1; i <= statValue; i++) { await wait(per); if (skip) return finish(); num.textContent = roll + i; sfx('tick'); face.classList.remove('bump'); void face.offsetWidth; face.classList.add('bump'); }
      reveal('.de-eqs', '.de-total');
      await wait(420); if (skip) return finish();
      // 4. 목표와 견준다
      finish();
    })();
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
