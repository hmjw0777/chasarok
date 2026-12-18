// 수사 길잡이 '까막이' — 막힌 사람에게 미리 써 둔 힌트를 1~2단계로 귀띔하는 대화창 (AI 없음)
// 설계: 길잡이설계.md · 마스코트설정.md / 글: data/guide.json (작성자 검수 필요 초안)
// ① 게임 상태 읽기(장면 · 단서 · 깃발 · 인덕 · 능력치) → ② "어디서 막히셨마씸?" 되묻기 → ③ 힌트 조회 → ④ 단계 결정 → ⑤ 카드 → ⑥ 기록(state.guide)
import { data, state, save, karmaTier } from './state.js';
import { sfx } from './fx.js';
import { toast, renderTop } from './ui.js';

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
    trialHint: (state.stats?.wis ?? 0) >= (tc.hintMinWis ?? 7) || (tc.hintFlag && (state.flags || []).includes(tc.hintFlag)),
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
      </div>
      <div class="gd-main">
        <div class="gd-log" aria-live="polite"></div>
        <div class="gd-acts"></div>
      </div>
      <button type="button" class="gd-x" aria-label="닫기">✕</button>
    </div>`;
  (document.getElementById('stage') || document.body).appendChild(root);
  $('.gd-back').onclick = close; $('.gd-x').onclick = close;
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
function pose(p) {
  const a = G.art || {}, name = (a.have || []).includes(p) ? p : a.fallback;
  const img = $('.gd-art img'); img.hidden = false; $('.gd-noart').hidden = true;
  const src = (a.dir || 'assets/mascot/') + 'mascot_' + name + '.webp';
  if (!img.src.endsWith(src)) img.src = src;
  $('.gd-art').dataset.pose = p;
}
function say(text, p) {
  if (p) pose(p);
  const d = document.createElement('div'); d.className = 'gd-b gd-k';
  d.innerHTML = [].concat(text).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join('');
  $('.gd-log').appendChild(d); scrollEnd();
}
function me(text) {
  const d = document.createElement('div'); d.className = 'gd-b gd-me'; d.textContent = text;
  $('.gd-log').appendChild(d); scrollEnd();
}
function hintCard(spot, lv, extra = []) {
  const h = spot.hints.find(x => x.level === lv); if (!h) return;
  const d = document.createElement('div'); d.className = 'gd-b gd-k gd-hint';
  d.innerHTML = `<span class="gd-lv">${lv}단계</span>${extra.map(t => `<p class="gd-pre">${esc(t)}</p>`).join('')}<p>${esc(h.text)}</p>`;
  $('.gd-log').appendChild(d); scrollEnd();
  const b = book(); b.used.push({ spot: spot.id, level: lv, scene: state.scene, t: Date.now() });   // ⑥ 기록 (서버 연결 전에는 저장 파일에만)
  if (b.used.length > 50) b.used.splice(0, b.used.length - 50);
  save();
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
  list.push({ text: T.dontKnow, cls: 'quiet', run: () => { me(T.dontKnow); here[0] ? pick(here[0], true) : (say(T.noMore, 'sorry'), endActs()); } });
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
  level2(spot, 'paid');
}
function level2(spot, why) {
  const T = G.talk;
  pose('idea');
  hintCard(spot, 2, [{ high: T.high, wise: T.wise, flagged: T.flagged }[why]].filter(Boolean));
  acts([{ text: '더 없나요?', run: () => { me('더 없나요?'); say(T.noMore, 'sorry'); endActs(); } }, { text: T.back, run: ask }, { text: T.close, cls: 'quiet', run: close }]);
}
function endActs() { acts([{ text: G.talk.back, run: ask }, { text: G.talk.close, cls: 'quiet', run: close }]); }

// ---------- 열기 · 닫기 ----------
export async function openGuide() {
  try { await loadGuide(); } catch (e) { toast(e.message, true); return; }
  if (!root) build();
  $('.gd-log').innerHTML = '';
  root.hidden = false; document.body.classList.add('guide-on');
  const T = G.talk, s = read();
  if (!s) { say(T.noGame, 'hello'); return acts([{ text: T.close, cls: 'quiet', run: close }]); }
  const b = book();
  say(b.met ? T.helloAgain : T.hello, 'hello');
  if (!b.met) { b.met = true; save(); }
  if (s.inMinigame) say(T.inMinigame);
  ask();
}
export function closeGuide() { close(); }
function close() { if (!root || root.hidden) return; root.hidden = true; document.body.classList.remove('guide-on'); }

// 상단 '길잡이' 단추 (index.html)
document.getElementById('btn-guide')?.addEventListener('click', e => { e.stopPropagation(); openGuide(); });
