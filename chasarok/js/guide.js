// 수사 길잡이 '까막이' — 막힌 사람에게 미리 써 둔 힌트를 1~2단계로 귀띔하는 대화창 (AI 없음)
// 설계: 길잡이설계.md · 마스코트설정.md / 글: data/guide.json (작성자 검수 필요 초안)
// ① 게임 상태 읽기(장면 · 단서 · 깃발 · 인덕 · 능력치) → ② "어디서 막히셨마씸?" 되묻기 → ③ 힌트 조회 → ④ 단계 결정 → ⑤ 카드
// → ⑥ 기록: 이 기기(state.guide) + 장부를 펼쳤으면 서버(api/hints). '받은 귀띔 다시 보기'로 내가 받은 힌트를 다시 본다.
import { data, state, save, karmaTier, meta, saveMeta } from './state.js';
import { sfx } from './fx.js';
import { toast, renderTop } from './ui.js';
import * as acct from './guide-account.js';   // 까막이 장부(가입 · 로그인 · 받은 귀띔 서버 기록)
import { isIntro, setLevel } from './difficulty.js';
import { isTouch, touchEsc } from './minigame.js';

let G = null;                 // data/guide.json
let root = null, busy = false;
const $ = s => root.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fill = (t, v = {}) => String(t).replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));

async function loadGuide() {
  if (G) return G;
  const r = await fetch('data/guide.json', { cache: 'no-store' });
  if (!r.ok) throw new Error('길잡이 글을 불러오지 못했습니다');
  return (G = await r.json());
}

// ---------- ① 게임 상태 읽기 ----------
function read() {
  if (!state) return null;
  const sc = data.scenes?.[state.scene] || {};
  const tier = karmaTier();
  const tc = data.config?.trial || {};
  return {
    scene: state.scene, type: sc.type || 'story', chapter: sc.chapter || '',
    clues: state.clues || [], flags: state.flags || [], karma: state.karma ?? 0, tier: tier.id || 'mid',
    wis: state.stats?.wis ?? 0, coin: state.coin ?? 0, xp: state.xp ?? 0,
    hub: state.hubs?.ch1_hub || null,
    mgFails: Object.values(state.mg || {}).filter(g => g === 'fail').length, mgEasy: isIntro(),
    trialHint: isIntro() || (state.stats?.wis ?? 0) >= (tc.hintMinWis ?? 7) || (tc.hintFlag && (state.flags || []).includes(tc.hintFlag)),   // trial.js 의 canHint 와 같은 조건
    inMinigame: !document.querySelector('#minigame')?.hidden
  };
}
const book = () => (state.guide ||= { met: false, open: {}, used: [] });

function matches(spot, s) {
  const w = spot.when || {};
  if (w.type && s.type !== w.type) return false;
  if (w.chapter && !s.chapter.startsWith(w.chapter)) return false;
  if (w.scene && ![].concat(w.scene).includes(s.scene)) return false;
  return true;
}
function notesFor(spot, s) {
  const v = { ap: s.hub?.ap ?? 0, clues: s.clues.length };
  const ok = { xpLow: s.xp < 3, apLeft: s.hub && s.hub.ap > 0 && s.chapter.startsWith('1장'), fewClues: s.clues.length < 3, trialHint: s.trialHint };
  return (spot.notes || []).filter(n => ok[n.if]).map(n => fill(n.text, v));
}

// ---------- ④ 2단계를 열 수 있나 ----------
function gate(spot, s) {
  const u = G.unlock || {};
  if (book().open[spot.id]) return { ok: true, why: 'paid' };
  if (s.tier === 'high') return { ok: true, why: 'high' };
  if (s.wis >= (u.wisMin ?? 7)) return { ok: true, why: 'wise' };
  if (u.flag && s.flags.includes(u.flag)) return { ok: true, why: 'flagged' };
  if (s.tier === 'low') return { pay: true, coin: u.payCoin ?? 3 };
  return { locked: true };
}

// ---------- 화면 ----------
function build() {
  root = document.createElement('div');
  root.id = 'guide'; root.hidden = true;
  root.innerHTML = `
    <div class="gd-back"></div>
    <div class="gd-panel" role="dialog" aria-modal="true" aria-label="수사 길잡이">
      <div class="gd-side">
        <div class="gd-art"><img alt="까막이" draggable="false"><span class="gd-noart" hidden>까</span></div>
        <b class="gd-name">까막이</b><small>수사 길잡이</small>
        <button type="button" class="gd-book" hidden></button>
      </div>
      <div class="gd-main">
        <div class="gd-log" aria-live="polite"></div>
        <div class="gd-acts"></div>
      </div>
      <button type="button" class="gd-x" aria-label="닫기">✕</button>
    </div>`;
  (document.getElementById('stage') || document.body).appendChild(root);
  $('.gd-back').onclick = close; $('.gd-x').onclick = close;
  $('.gd-book').onclick = () => { if (busy) return; sfx('brush'); bookMenu(); };
  const img = $('.gd-art img');
  img.onerror = () => {       // 그림이 없거나 깨지면: 대신 쓸 그림 → 그것도 없으면 먹 동그라미 글자
    const fb = G?.art ? G.art.dir + 'mascot_' + G.art.fallback + '.webp' : '';
    if (fb && !img.src.endsWith(fb)) { img.src = fb; return; }
    img.hidden = true; $('.gd-noart').hidden = false;
  };
  // 대화창이 떠 있는 동안 키 입력이 이야기 · 놀이로 새지 않게 (Esc 는 닫기)
  window.addEventListener('keydown', e => {
    if (root.hidden) return;
    if (e.key === 'Escape') close();
    e.stopImmediatePropagation();
  }, true);
}
// 대화창이 열릴 때 까막이가 날갯짓하며 날아 들어온다(fly1 ↔ fly2). 그동안 들어온 자세는 날갯짓이 끝난 뒤에 보인다.
let flapT = null, flapNext = null;
function flyIn() {
  const have = G.art?.have || [];
  if (!have.includes('fly1') || !have.includes('fly2')) return;
  clearInterval(flapT); flapT = null; flapNext = null;
  const art = $('.gd-art'); pose('fly1');
  art.classList.remove('flyin'); void art.offsetWidth; art.classList.add('flyin');
  let n = 0;
  flapT = setInterval(() => {
    if (++n < 7) return pose(n % 2 ? 'fly2' : 'fly1', true);
    clearInterval(flapT); flapT = null; art.classList.remove('flyin'); pose(flapNext || 'hello');
  }, 110);
}
function pose(p, flap) {
  if (flapT && !flap) { flapNext = p; return; }
  const a = G.art || {}, name = (a.have || []).includes(p) ? p : a.fallback;
  const img = $('.gd-art img'); img.hidden = false; $('.gd-noart').hidden = true;
  const src = (a.dir || 'assets/mascot/') + 'mascot_' + name + '.webp';
  if (!img.src.endsWith(src)) img.src = src;
  $('.gd-art').dataset.pose = p;
}
// 까막이 말버릇: 말풍선 끝에 한 번 '까악' (guide.json voice.tic, 작성자 결정 12-18)
function tic(t) {
  const w = G?.voice?.tic; t = String(t).trim();
  if (!w || !t || t.includes(w)) return t;
  return t + ' ' + w + (/[!！]$/.test(t) ? '!' : '.');
}
function say(text, p) {
  if (p) pose(p);
  const d = document.createElement('div'); d.className = 'gd-b gd-k';
  const lines = [].concat(text).filter(Boolean); if (lines.length) lines[lines.length - 1] = tic(lines[lines.length - 1]);
  d.innerHTML = lines.map(t => `<p>${esc(t)}</p>`).join('');
  $('.gd-log').appendChild(d); scrollEnd();
}
function me(text) {
  const d = document.createElement('div'); d.className = 'gd-b gd-me'; d.textContent = text;
  $('.gd-log').appendChild(d); scrollEnd();
}
function hintCard(spot, lv, extra = [], how = 'free', coin = 0) {
  const h = spot.hints.find(x => x.level === lv); if (!h) return;
  const d = document.createElement('div'); d.className = 'gd-b gd-k gd-hint';
  d.innerHTML = `<span class="gd-lv">${lv}단계</span>${extra.map(t => `<p class="gd-pre">${esc(t)}</p>`).join('')}<p>${esc(tic(h.text))}</p>`;
  $('.gd-log').appendChild(d); scrollEnd();
  const b = book(); b.used.push({ spot: spot.id, level: lv, how, scene: state.scene, t: Date.now() });   // ⑥ 기록: 이 기기(저장 파일). 장부를 펼쳤으면 아래에서 서버에도 적는다
  if (b.used.length > 50) b.used.splice(0, b.used.length - 50);
  save();
  acct.record({ spot: spot.id, level: lv, how, coin, scene: state.scene }).then(ok => {
    if (ok === false) { const n = document.createElement('p'); n.className = 'gd-pre gd-fail'; n.textContent = G.book.writeFail; d.appendChild(n); }
    else if (ok) d.classList.add('gd-saved');
  });
}
function scrollEnd() { const l = $('.gd-log'); requestAnimationFrame(() => { l.scrollTop = l.scrollHeight; }); }
function acts(list) {
  const box = $('.gd-acts'); box.innerHTML = '';
  for (const a of list) {
    if (a.label) { const s = document.createElement('div'); s.className = 'gd-label'; s.textContent = a.label; box.appendChild(s); continue; }
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'gd-chip' + (a.cls ? ' ' + a.cls : ''); b.textContent = a.text;
    b.onclick = () => { if (busy) return; sfx('brush'); a.run(); };
    box.appendChild(b);
  }
}

// ---------- ② 되묻기 ----------
function ask() {
  const s = read(), T = G.talk;
  const here = G.spots.filter(sp => matches(sp, s)), other = G.spots.filter(sp => !here.includes(sp));
  say([T.ask, s.chapter ? fill(T.askHere, { chapter: s.chapter }) : ''], 'think');
  const list = here.map(sp => ({ text: sp.title, cls: 'here', run: () => pick(sp) }));
  if (other.length) { list.push({ label: T.otherPlaces }); other.forEach(sp => list.push({ text: sp.title, run: () => pick(sp) })); }
  list.push({ text: G.assist.chip, run: () => { me(G.assist.chip); assist(false); } });
  if (acct.hasServer()) list.push({ text: G.askAi.chip, cls: 'ai', run: () => { me(G.askAi.chip); askForm(); } });
  list.push({ text: T.dontKnow, cls: 'quiet', run: () => { me(T.dontKnow); here[0] ? pick(here[0], true) : (say(T.noMore, 'sorry'), endActs()); } });
  list.push({ text: G.seen.btn, cls: 'quiet', run: seen });
  acts(list);
}

// ---------- ③ 힌트 조회 → ⑤ 카드 ----------
function pick(spot, quiet = false) {
  const s = read();
  if (!quiet) me(spot.title);
  pose('point');
  hintCard(spot, 1, notesFor(spot, s));
  acts([{ text: G.talk.more, cls: 'main', run: () => more(spot) }, { text: G.talk.back, run: ask }, { text: G.talk.close, cls: 'quiet', run: close }]);
}
function more(spot) {
  const s = read(), T = G.talk, g = gate(spot, s);
  me(T.more);
  if (g.ok) return level2(spot, g.why);
  if (g.pay) {
    say(fill(T.payAsk, { coin: g.coin }), 'think');
    return acts([{ text: fill(T.payBtn, { coin: g.coin }), cls: 'main', run: () => pay(spot, g.coin) }, { text: T.back, run: ask }, { text: T.close, cls: 'quiet', run: close }]);
  }
  say([T.moreLocked, spot.id === 'trial' ? T.moreLockedFlag : ''], 'sorry');
  endActs();
}
function pay(spot, coin) {
  const T = G.talk, have = state.coin ?? 0;
  if (have < coin) { say(fill(T.payShort, { coin, have }), 'sorry'); return endActs(); }
  state.coin = have - coin; book().open[spot.id] = true; save();
  try { renderTop(document.getElementById('chapter')?.textContent || ''); } catch { /* 상단 바가 없을 때 */ }
  toast(fill(T.paid, { coin }), true);
  level2(spot, 'paid', coin);
}
function level2(spot, why, coin = 0) {
  const T = G.talk;
  pose('idea');
  hintCard(spot, 2, [{ high: T.high, wise: T.wise, flagged: T.flagged }[why]].filter(Boolean), why, coin);
  acts([{ text: T.moreAsk, run: () => { me(T.moreAsk); say(T.noMore, 'sorry'); endActs(); } }, { text: T.back, run: ask }, { text: T.close, cls: 'quiet', run: close }]);
}
function endActs() { acts([...(read() ? [{ text: G.talk.back, run: ask }] : []), { text: G.talk.close, cls: 'quiet', run: close }]); }
const home = () => (read() ? ask() : endActs());   // 이야기 밖(첫 화면)에서는 되묻기 대신 닫기만

// ---------- 열기 · 닫기 ----------
export async function openGuide() {
  try { await loadGuide(); } catch (e) { toast(e.message, true); return; }
  if (!root) build();
  $('.gd-log').innerHTML = ''; chat.length = 0;
  root.hidden = false; document.body.classList.add('guide-on');
  flyIn();
  const T = G.talk, s = read();
  busy = true; await acct.check().catch(() => false); busy = false;   // 장부(서버)가 닿는 주소인지, 펼친 장부가 아직 살아 있는지
  tag();
  if (root.hidden) return;
  if (!s) { say(T.noGame, 'hello'); return acts([...(acct.who() ? [{ text: G.seen.btn, run: seen }] : []), { text: T.close, cls: 'quiet', run: close }]); }
  const b = book();
  say(b.met ? T.helloAgain : T.hello, 'hello');
  if (!b.met) { b.met = true; save(); }
  if (acct.takeExpired()) say(G.book.expired, 'sorry');
  if (s.inMinigame) say(touchEsc(T.inMinigame));
  if (acct.hasServer() && !acct.who() && !acct.choice()) return bookIntro(ask);   // 처음 한 번만: 장부에 적어 둘지 묻는다
  if (s.mgFails > (b.offered ?? 0) && !s.mgEasy) return assist(true);           // 놀이 판을 새로 놓쳤으면 먼저 쉽게 하기를 권한다 (같은 실패로 두 번 묻지 않음)
  ask();
}

// ---------- 플레이 방식 바꿔 주기 (Agent: 상태를 읽고, 동의를 받아, 설정을 실제로 바꾸고, 기록한다) ----------
function assist(auto) {
  const A = G.assist, s = read(), b = book();
  b.offered = s.mgFails; save();
  if (s.mgEasy) {
    say(A.already, 'think');
    return acts([{ text: A.off, run: () => { me(A.off); setEasy(false); say(A.offSay, 'hello'); ask(); } }, { text: A.keep, cls: 'quiet', run: () => { me(A.keep); ask(); } }]);
  }
  say([s.mgFails ? fill(A.noticed, { n: s.mgFails }) : '', A.offer], auto ? 'sorry' : 'think');
  acts([
    { text: A.on, cls: 'main', run: () => { me(A.on); setEasy(true); say(A.onSay, 'idea'); ask(); } },
    { text: A.no, cls: 'quiet', run: () => { me(A.no); say(A.noSay); ask(); } }
  ]);
}
function setEasy(on) {
  setLevel(on ? 'intro' : 'normal');                                  // 난이도(설정 창의 '난이도' 줄과 같은 값)
  sfx('chime');
  const how = on ? 'on' : 'off', b = book();
  b.used.push({ spot: 'mg_easy', level: 1, how, scene: state.scene, t: Date.now() }); save();
  acct.record({ spot: 'mg_easy', level: 1, how, coin: 0, scene: state.scene });
}

// ---------- 까막이 장부 (가입 · 로그인은 선택) ----------
function tag() {
  const t = $('.gd-book'), B = G.book, n = acct.who();
  t.hidden = false;
  t.textContent = n ? fill(B.tagName, { name: n }) : acct.hasServer() ? B.tagNone : B.tagLocal;
  t.classList.toggle('on', !!n);
}
function bookIntro(next) {
  const B = G.book;
  say([B.ask, B.safe], 'think');
  acts([
    { text: B.join, cls: 'main', run: () => { me(B.join); bookForm('signup', next); } },
    { text: B.open, run: () => { me(B.open); bookForm('login', next); } },
    { text: B.skip, cls: 'quiet', run: () => { me(B.skip); acct.setChoice('guest'); say(B.skipSay); next(); } }
  ]);
}
function bookForm(kind, next) {
  const B = G.book, box = $('.gd-acts');
  box.innerHTML = `<form class="gd-form" autocomplete="on" novalidate>
      <label><span>${esc(B.name)}</span><input name="u" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="12" placeholder="${esc(B.namePh)}" required></label>
      <label><span>${esc(B.pw)}</span><input name="p" type="password" autocomplete="${kind === 'signup' ? 'new-password' : 'current-password'}" maxlength="64" placeholder="${esc(B.pwPh)}" required></label>
      <p class="gd-err" role="alert" hidden></p>
      <div class="gd-row"><button type="submit" class="gd-chip main">${esc(kind === 'signup' ? B.joinGo : B.openGo)}</button>
      <button type="button" class="gd-chip quiet gd-cancel">${esc(B.later)}</button></div></form>`;
  const f = box.querySelector('form'), err = f.querySelector('.gd-err');
  f.querySelector('.gd-cancel').onclick = () => { if (busy) return; me(B.later); next(); };   // 나중에: 이번에는 이 기기에만 적고, 다음에 열 때 다시 묻는다
  f.onsubmit = async e => {
    e.preventDefault(); if (busy) return;
    const u = f.u.value, p = f.p.value;
    busy = true; err.hidden = false; err.classList.add('wait'); err.textContent = B.wait;
    const r = await acct.enter(kind, u, p).catch(() => ({ error: B.wait }));
    busy = false; err.classList.remove('wait');
    if (r.error) { err.textContent = r.error; sfx('brush'); return; }
    f.p.value = '';
    tag(); sfx('chime');
    say(fill(kind === 'signup' ? B.joinOk : B.openOk, { name: r.username }), 'idea');
    next();
  };
  setTimeout(() => f.u.focus({ preventScroll: true }), 30);
}
function bookMenu() {
  const B = G.book, n = acct.who();
  if (!acct.hasServer()) return seen();
  if (!n) return bookIntro(home);
  say(fill(B.mine, { name: n }), 'hello');
  acts([
    { text: G.seen.btn, cls: 'main', run: seen },
    { text: B.close, run: () => { me(B.close); acct.leave(); tag(); say(B.closed); home(); } },
    { text: G.talk.back, cls: 'quiet', run: home }
  ]);
}

// ---------- 까막이에게 직접 묻기 (AI · api/ask.js) ----------
const ASK_KEY = 'chasarok_ask_v1';   // 이 기기의 오늘 질문 수
function askCount(add = 0) {
  const day = new Date().toDateString();
  let c; try { c = JSON.parse(localStorage.getItem(ASK_KEY)) || {}; } catch { c = {}; }
  if (c.day !== day) c = { day, n: 0 };
  if (add) { c.n += add; try { localStorage.setItem(ASK_KEY, JSON.stringify(c)); } catch { /* 저장 불가 */ } }
  return c.n;
}
let askMem = 0;   // 저장이 막힌 경우(시험 모드 등)에도 한 화면에서 끝없이 묻지 않게
const chat = [];  // 이번에 연 대화창에서 주고받은 말 [[물음, 답], …]. '어디서 얻어?' 처럼 이어 물을 때 쓴다
const HUB = [['외전 2', 'ext2_hub'], ['외전', 'side_hub'], ['1장', 'ch1_hub'], ['2장', 'ch2_under_hub']];
/** 서버에 보내는 것: 질문 · 앞에 주고받은 말 · 지금 장면과 능력치. 이름이나 장부는 보내지 않는다 */
function askBody(q) {
  const s = read(), ends = meta().endings, hub = s && HUB.find(h => s.chapter.startsWith(h[0]));
  const lite = Math.max(askCount(), askMem) >= (G.askAi.dayMax || 20);   // AI가 답한 수가 하루 한도를 넘으면 미리 공부해 둔 자료로만 답한다
  return { q, lite, touch: isTouch(), hist: chat.slice(-4), done: ['true', 'dark', 'scatter', 'normal'].some(e => ends.includes(e)),
    ...(s && { chapter: s.chapter, scene: s.scene, type: s.type, s: { ...state.stats, karma: s.karma, tier: s.tier, xp: s.xp, coin: s.coin, ap: hub && state.hubs?.[hub[1]]?.ap, clues: s.clues.length, level: s.mgEasy ? 'intro' : 'normal' } }) };
}
function askForm(first = true) {
  const A = G.askAi, box = $('.gd-acts');
  if (first) say(A.intro, 'think');
  box.innerHTML = `<form class="gd-form gd-askf" autocomplete="off" novalidate>
      <label class="gd-wide"><input name="q" maxlength="120" placeholder="${esc(A.ph)}" enterkeyhint="send"></label>
      <p class="gd-err" role="alert" hidden></p>
      <div class="gd-row"><button type="submit" class="gd-chip main">${esc(A.send)}</button>
      <button type="button" class="gd-chip quiet gd-cancel">${esc(G.talk.back)}</button></div></form>`;
  const f = box.querySelector('form'), err = f.querySelector('.gd-err');
  f.querySelector('.gd-cancel').onclick = () => { if (!busy) home(); };
  f.onsubmit = async e => {
    e.preventDefault(); if (busy) return;
    const q = f.q.value.trim(); if (q.length < 2) return;
    me(q); f.q.value = '';
    busy = true; err.hidden = false; err.classList.add('wait'); err.textContent = A.wait; pose('think');
    const r = await acct.askAi(askBody(q)).catch(() => ({ error: 'fail' }));
    busy = false; err.hidden = true; err.classList.remove('wait');
    if (r.error) { say(A.fail, 'sorry'); return endActs(); }
    if (r.ai) { askCount(1); askMem++; }
    if (r.code === 'limit') r.a = A.limit;
    chat.push([q, r.a]);
    const d = document.createElement('div'); d.className = 'gd-b gd-k' + (r.ai ? ' gd-ai' : '');
    d.innerHTML = (r.ai ? `<span class="gd-aitag">${esc(A.tag)}</span>` : '') + `<p>${esc(tic(touchEsc(r.a)))}</p>`;
    $('.gd-log').appendChild(d); scrollEnd(); pose(r.ai || r.ok ? 'idea' : 'sorry');
    acts([{ text: A.again, cls: 'main', run: () => askForm(false) }, { text: G.talk.back, run: home }, { text: G.talk.close, cls: 'quiet', run: close }]);
  };
  setTimeout(() => f.q.focus({ preventScroll: true }), 30);
}

// ---------- 받은 귀띔 다시 보기 (내가 받은 힌트) ----------
async function seen() {
  const S = G.seen, n = acct.who();
  me(S.btn);
  let items, from;
  if (n) {
    busy = true; const r = await acct.list().catch(() => ({ error: G.book.writeFail })); busy = false;
    if (r && r.error) { say(r.error, 'sorry'); }
    else { items = r || []; from = fill(S.fromBook, { name: n }); }
  }
  if (!items) { items = (state?.guide?.used || []).map(u => ({ spot: u.spot, level: u.level, how: u.how, at: u.t })).reverse(); from = S.fromHere; }
  const d = document.createElement('div'); d.className = 'gd-b gd-k gd-seen';
  if (!items.length) d.innerHTML = `<b>${esc(S.title)}</b><p>${esc(S.none)}</p>`;
  else {
    const grp = new Map();   // 같은 곳 · 같은 단계는 한 줄로 묶고 몇 번 받았는지만 센다 (최근 것이 위)
    for (const it of items) { const k = it.spot + ':' + it.level + (it.spot === 'mg_easy' ? ':' + it.how : ''); const g = grp.get(k); g ? g.n++ : grp.set(k, { ...it, n: 1 }); }
    const when = t => { const x = new Date(t); return isNaN(x) ? '' : `${x.getMonth() + 1}월 ${x.getDate()}일 ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
    d.innerHTML = `<b>${esc(S.title)}</b><p class="gd-pre">${esc(from)}</p>` + [...grp.values()].map(g => {
      const cnt = g.n > 1 ? ' · ' + esc(fill(S.times, { n: g.n })) : '';
      if (g.spot === 'mg_easy') return `<div class="gd-seen-i"><small>${esc(G.assist.seenTitle)} · ${esc(when(g.at))}${cnt}</small><p>${esc(g.how === 'off' ? G.assist.seenOff : G.assist.seenOn)}</p></div>`;
      const sp = G.spots.find(x => x.id === g.spot), h = sp?.hints.find(x => x.level === g.level);
      return `<div class="gd-seen-i"><small>${esc(sp?.title || g.spot)} · <em>${g.level}단계</em> · ${esc(when(g.at))}${cnt}</small><p>${esc(h?.text || S.gone)}</p></div>`;
    }).join('');
  }
  pose('idle');   // 받은 귀띔을 다시 보는 중: 가만히 서 있는 모습
  $('.gd-log').appendChild(d); scrollEnd();
  endActs();
}
export function closeGuide() { close(); }
function close() { if (!root || root.hidden) return; root.hidden = true; document.body.classList.remove('guide-on'); }

// 상단 '길잡이' 단추 (index.html)
document.getElementById('btn-guide')?.addEventListener('click', e => { e.stopPropagation(); openGuide(); });
