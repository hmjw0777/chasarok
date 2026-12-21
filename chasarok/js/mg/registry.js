// ⑥ 명부전 (도트 · 3/4 내려다보기): 촛불 하나로 끝없는 서고를 뒤져 과양 고을의 장적을 찾는다
// 1) 서가 좁히기: 촛불이 다 타면 끝. 모은 단서(고을 · 해)로 좁혀 간다. 엉뚱한 서가를 펼치면 초가 더 탄다.
// 2) 문양 대조: 장을 펼치면 비슷한 집안 문양이 여럿. 은그릇(C04)에서 본 문양을 고른다.
// 3) 여백 비추기: 과양생이 집안 장, 아들 셋 자리가 비어 있다. 촛불을 여백에 대면 숨은 글씨가 떠오른다.
// 졸던 귀졸이 가끔 고개를 든다. 그때는 Shift 로 촛불을 손으로 가린다.
import { makeCanvas, isTouch } from '../minigame.js';
import { paletteLUT, lightPass, art, artReady, cell } from './pixel.js';
import { frames } from './market.js';
import { makeHud } from './hud.js';
import { paper } from './ink.js';

// 그림 판: 서고 배경 · 귀졸(검은 옷 사령) · 위에서 본 강림
const ARTS = ['bg_registry', 'cast', 'gangrim_top'];
ARTS.forEach(n => art(n));

const BW = 320, BH = 168, S = 4;
const COLS = [20, 96, 172, 248], ROWS = [58, 100, 142], SW = 56;   // 서가 왼쪽 x · 바닥 y · 폭
const PLACES = [
  ['과양 고을', '1~5년 전'], ['과양 고을', '6~14년 전'], ['과양 고을', '15~20년 전'], ['과양 고을', '21~40년 전'],
  ['제주목', '15~20년 전'], ['대정 고을', '15~20년 전'], ['정의 고을', '1~20년 전'], ['애월 고을', '15~20년 전'],
  ['조천 고을', '21~40년 전'], ['성산 고을', '15~20년 전'], ['한림 고을', '1~14년 전'], ['과양 고을', '41~60년 전']
];
const TARGET = 2;
export const MARK = 7;                                  // 버무왕 집안 문양의 씨앗
const CRESTS = [                                 // 장에 찍힌 집안들: [씨앗, 나라, 달라진 점]
  [MARK, '동경국', 0], [MARK, '동경국', 1], [21, '제주목', 0], [34, '동경국', 0], [55, '대정 고을', 0], [13, '과양 고을', 0]
];
const MARGIN = '이 해 과양 땅에 사람 대신 꽃 세 송이 구슬 세 알이 났다';
const P = {
  ink: '#07060a', dark: '#100f19', wall: '#1c1a28', wallL: '#2a2838', wood: '#5c3533', woodL: '#824b33', woodD: '#1e151b',
  spine: ['#6b1f24', '#2f3a5c', '#4a3a22', '#625352', '#7f361b'], paper: '#c8c1c4', paperD: '#7f6f68', gold: '#f0b358', flame: '#fcd47c', flameW: '#fbe7a5', red: '#b23a26'
};
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 집안 문양: 씨앗으로 만든 15×15 네 겹 대칭 무늬. diff 가 있으면 가운데가 조금 다르다
export function crest(seed, diff) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const q = [];
  for (let y = 0; y < 8; y++) { q.push([]); for (let x = 0; x < 8; x++) q[y].push(rnd() < 0.45 + (x + y < 4 ? -0.2 : 0)); }
  for (let i = 0; i < 8; i++) q[i][7] = q[7][i] = i % 2 === 0;   // 둘레 테
  if (diff) { q[1][1] = !q[1][1]; q[1][2] = !q[1][2]; q[2][1] = !q[2][1]; }
  const c = document.createElement('canvas'); c.width = 15; c.height = 15;
  const g = c.getContext('2d'); g.fillStyle = P.ink;
  for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
    const qx = Math.abs(x - 7), qy = Math.abs(y - 7);
    if (q[qy][qx]) g.fillRect(x, y, 1, 1);
  }
  return c;
}

// 그림 판의 집안 문양: 같은 15×15 무늬를 붉은 인주 도장으로 찍는다.
//  칸마다 네모를 찍지 않고, 이웃한 칸끼리 획으로 이어 '매듭 무늬'처럼 보이게 한다 (QR 같은 격자 느낌을 없앤다)
export function crestArt(seed, diff) {
  const src = crest(seed, diff), on = (x, y) => x >= 0 && y >= 0 && x < 15 && y < 15 && src.getContext('2d').getImageData(x, y, 1, 1).data[3] > 0;
  const c = document.createElement('canvas'); c.width = c.height = 60;
  const g = c.getContext('2d');
  for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
    if (!on(x, y)) continue;
    const px = x * 4, py = y * 4;
    g.fillStyle = '#9a2a1e'; g.fillRect(px + 1, py + 1, 2, 2);
    if (on(x + 1, y)) g.fillRect(px + 2, py + 1, 4, 2);
    if (on(x, y + 1)) g.fillRect(px + 1, py + 2, 2, 4);
    if (!on(x - 1, y) && !on(x + 1, y) && !on(x, y - 1) && !on(x, y + 1)) { g.fillRect(px, py + 1, 4, 2); g.fillRect(px + 1, py, 2, 4); }   // 외딴 점은 작은 꽃점
  }
  // 인주가 덜 묻은 자리
  const im = g.getImageData(0, 0, 60, 60), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] && ((i * 2654435761) >>> 0) % 11 === 0) d[i + 3] = 150;
  g.putImageData(im, 0, 0);
  return c;
}

export const registry = {
  info: () => ({
    title: '장적 찾기',
    goal: '초가 다 타기 전에, 아는 것과 맞는 서가에서 삼형제의 장을 찾아라.',
    desc: '끝없는 명부전 서고. 강림의 손에는 짧은 초 한 자루뿐이다.',
    how: [
      '방향키로 걷는다. 촛불이 닿는 서가만 표지(고을 · 연도)가 보인다. 초가 다 타면 끝이다.',
      '아는 것(왼쪽 위)으로 서가를 좁혀 Space 로 펼친다. 엉뚱한 서가를 펼치면 초가 더 탄다.',
      isTouch() ? '장을 펼치면 집안 문양을 눌러 고른다. 마지막엔 촛불을 여백에 대어(손가락으로 짚거나 방향 패드) 숨은 글씨를 비춘다.'
        : '장을 펼치면 집안 문양을 고른다(방향키 · Space 또는 클릭). 마지막엔 촛불을 여백에 대어 숨은 글씨를 비춘다.',
      '졸던 귀졸이 “흠…” 하며 고개를 들려 하면, Shift 를 누르고 있어 촛불을 손으로 가린다.'
    ],
    keys: [['방향키/WASD', '걷기 · 고르기'], ['Space', '펼치기 · 고르기'], ['Shift (누르고 있기)', '촛불 가리기'], ['마우스', '고르기 · 여백 비추기']],
    grade: '여백의 숨은 글씨까지 읽으면 대성공 · 삼형제의 장을 찾으면 성공'
  }),

  // 예시 영상: 길목으로 올라가 맞는 서가 앞에 서고, 귀졸이 깨면 Shift, 펼쳐서 문양 고르고, 여백을 비춘다
  demo: {
    flags: [],
    max: 28,
    async script(api) {
      const D = api.D;
      D.guard.t = 99;                                    // 귀졸은 보여 줄 때만 깨운다
      const tg = D.shelves.find(s => s.target);
      const tx = Math.min(tg.x + SW / 2, 268), ty = tg.y + 8;   // 맨 아래 오른쪽 서가는 귀졸 책상 때문에 왼쪽 끝에 선다
      api.say('촛불이 닿는 서가만 표지가 보인다');
      api.focus(() => [D.me.x * S, (D.me.y - 16) * S], 2);
      await api.wait(1.2);
      if (D.me.y > ty) {                                  // 가운데 길목(x 160)을 따라 그 줄까지 올라간다
        api.hold('up'); await api.until(() => D.me.y <= ty, 6); api.release('up');
      }
      api.say('아는 것: 과양 고을, 열여덟 해 전');
      const dir = tx > D.me.x ? 'right' : 'left';
      api.hold(dir); await api.until(() => Math.abs(D.me.x - tx) < 1.5, 6); api.release(dir);
      api.say('‘과양 고을 · 15~20년 전’ — 이 서가다');
      await api.wait(1.6);
      D.guard.t = 0;
      await api.until(() => D.guard.st === 'stir', 1);
      api.say('귀졸이 “흠…” — Shift 로 촛불을 가린다');
      api.wide();
      api.hold('shift');
      await api.until(() => D.guard.st === 'doze', 5);
      api.release('shift');
      D.guard.t = 99;
      api.say('다시 잠들었다. 서가 앞에서 Space');
      api.focus(() => [D.me.x * S, (D.me.y - 16) * S], 2);
      await api.wait(0.7);
      await api.tap('space');
      await api.until(() => D.mode === 'crest', 1);
      api.say('은그릇 밑에서 본 문양과 같은 것을 고른다');
      api.wide();
      await api.wait(1.3);
      const k = D.crestOrder.indexOf(0);                  // CRESTS[0] 이 버무왕 집안
      if (k >= 3) { await api.tap('down'); await api.wait(0.35); }
      for (let i = 0; i < k % 3; i++) { await api.tap('right'); await api.wait(0.35); }
      await api.wait(0.4);
      await api.tap('space');
      api.say('찾았다! 삼형제의 장이다');
      await api.until(() => D.mode === 'margin', 5);
      api.say('여백에 촛불을 대면 숨은 글씨가 떠오른다');
      api.follow(1.5);
      await api.glide(1160, 70, 0.6);
      for (let i = 0; i < 4 && D.book.rev < 0.85; i++) await api.glide(1160, i % 2 ? 70 : 610, 2.6);
      await api.until(() => D.book.rev >= 0.85, 3);
      api.say('아들 셋의 정체가 드러났다');
    }
  },

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const cv = g.canvas;
    const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
    const b = buf.getContext('2d', { willReadFrequently: true }); b.imageSmoothingEnabled = false;
    const lut = paletteLUT();
    const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;
    const A = artReady(...ARTS);
    const board = A ? makeHud(ctx.root, { hint: '', sayTop: true, bars: [{ id: 'candle', label: '남은 초', low: true }] }) : null;
    if (board) ctx.cleanups.push(() => board.remove());

    // 예시 영상은 단서를 다 아는 셈 치고 보여 준다
    const knowYear = ctx.demo || ctx.has({ clue: 'C13' }), vagueYear = !knowYear && ctx.has({ clue: 'C07' });
    const knowMark = ctx.demo || ctx.has({ clue: 'C04' });
    const T = (80 + ctx.stat('wis') * 1.5) * (ctx.easy ? 1.3 : 1);   // 초 한 자루
    const checked = ctx.persist.checked ||= [];
    const order = ctx.persist.order ||= shuffle([...PLACES.keys()]);
    const shelves = order.map((pi, k) => ({ x: COLS[k % 4], y: ROWS[Math.floor(k / 4)], pi, place: PLACES[pi][0], years: PLACES[pi][1], target: pi === TARGET }));
    const crestImgs = CRESTS.map(([sd, , d]) => crest(sd, d));
    const markImg = crest(MARK, 0);
    const crestArts = CRESTS.map(([sd, , d]) => crestArt(sd, d)), markArt = crestArt(MARK, 0);
    const crestOrder = shuffle([...CRESTS.keys()]);
    const me = { x: 160, y: 162, face: 'r', anim: 0, fr: frames({ robe: 'ink', head: 'gat', ribbon: 'none', carry: 'none' }) };
    const guardFr = frames({ robe: 'guard', head: 'towel', ribbon: 'none', carry: 'none' });

    let burnt = 0, covered = false, mode = 'walk', sel = 0, book = null, msg = '', msgT = 0, ending = null, t = 0;
    let caught = 0, mouse = null, cand = [BW / 2, BH / 2];
    const guard = { st: 'doze', t: 6 + Math.random() * 3 };   // doze → stir(예고) → look → doze
    const say = (s, d = 2.2) => { msg = s; msgT = d; };
    const left = () => Math.max(0, T - burnt);
    say(knowYear ? '열여덟 해 전, 과양 고을. 그 해의 장적을 찾자.' : vagueYear ? '‘스무 해 가까이 전’이라 했다. 과양 고을 서가를 좁혀 가며 뒤지자.' : '언제 일인지 모른다. 과양 고을 서가를 하나씩 뒤져야 한다.', 3);

    const foot = s => [s.x, s.y - 8, s.x + SW, s.y];
    const blocked = (x, y) => shelves.some(s => { const [a, c, z, d] = foot(s); return x > a - 3 && x < z + 3 && y > c && y < d + 3; })
      || (x > 272 && y > 146);   // 귀졸 책상
    const front = () => shelves.find(s => me.x > s.x - 2 && me.x < s.x + SW + 2 && me.y >= s.y + 2 && me.y < s.y + 16);

    // ---- 마우스 (장 안에서만 쓴다) ----
    const toBuf = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width / S, (e.clientY - r.top) / r.height * cv.height / S]; };
    cv.addEventListener('pointermove', e => { mouse = toBuf(e); if (mode === 'margin') cand = mouse.slice(); if (mode === 'crest') { const k = crestAt(...mouse); if (k >= 0) sel = k; } });
    cv.addEventListener('pointerdown', e => { mouse = toBuf(e); if (mode === 'margin') cand = mouse.slice(); if (mode === 'crest') { const k = crestAt(...mouse); if (k >= 0) { sel = k; pickCrest(); } } });

    const crestPos = k => [22 + (k % 3) * 46, (k < 3 ? 30 : 92) + (A ? 18 : 0)];   // 그림 판은 정보판에 안 가리게 조금 아래로   // 왼쪽 장에 셋씩 두 줄
    function crestAt(x, y) { for (let k = 0; k < 6; k++) { const [cx, cy] = crestPos(k); if (x > cx - 2 && x < cx + 32 && y > cy - 2 && y < cy + 32) return k; } return -1; }

    function openShelf(s) {
      opened = true;
      if (!checked.includes(s.pi)) checked.push(s.pi);
      if (!s.target) { burnt += 5; ctx.sfx('bad'); say(`${s.place} · ${s.years} — 여기가 아니다. (초가 더 탔다)`, 2); return; }
      ctx.sfx('brush'); mode = 'crest'; sel = 0;
      say(knowMark ? '버무왕 집안의 문양은? 은그릇 밑에서 본 것과 같은 문양을 골라라.' : '문양을 모른다. 동경국에서 온 집안을 찾아라.', 3);
    }
    function pickCrest() {
      const k = crestOrder[sel], [sd, land, d] = CRESTS[k];
      if (sd === MARK && !d) {
        ctx.sfx('chime'); mode = 'entry'; book = { t: 3.2 };
        say('찾았다! 동경국 버무왕의 아들 삼형제…', 3);
        return;
      }
      burnt += 6; ctx.sfx('bad');
      say(land === '동경국' ? '동경국 집안이지만… 문양이 조금 다르다. 다른 집안이다.' : `${land} 집안이다. 아니다.`, 2);
    }

    ctx.onKey(k => {
      if (ending) return;
      if (mode === 'walk' && k === 'space') { const s = front(); if (s) openShelf(s); else say('서가 앞에 서서 펼쳐라.', 1.2); }
      else if (mode === 'crest') {
        if (k === 'left') sel = (sel + 5) % 6; else if (k === 'right') sel = (sel + 1) % 6;
        else if ((k === 'up' || k === 'down') && !ctx.keys.has('left') && !ctx.keys.has('right')) sel = (sel + 3) % 6;   // 휴대폰 패드를 대각선으로 기울이면 두 키가 함께 온다: 한 칸만
        else if (k === 'space') pickCrest();
      } else if (mode === 'margin' && k === 'space' && book.rev < 0.85) { finish('good', '여백까지는 읽지 못하고 장을 덮었다.'); }
    });

    function finish(res, text) { ending = { t: 2.4, res }; say(text, 2.6); ctx.persist.checked = checked; }

    ctx.expose({
      get mode() { return mode; }, get burnt() { return burnt; }, get guard() { return guard; }, get caught() { return caught; }, get book() { return book; },
      me, shelves, T, crestOrder, get sel() { return sel; }, setSel(v) { sel = v; }, pickCrest, openShelf, setCand(x, y) { cand = [x, y]; }, setBurnt(v) { burnt = v; }
    });

    // ---- 처음 따라 하기 말풍선 ----
    // 걷기 · 펼치기 말풍선은 귀졸이 처음 깨면 비켜 주고(Shift 말풍선이 먼저), 아직 못 했으면 그 뒤에 다시 뜬다
    let moved = false, opened = false, warned = false, marginTip = false;
    const tipWalk = esc => ctx.tip('방향키로 걸어 서가를 비춰라', { at: () => [me.x * S, (me.y - 24) * S], until: () => moved || mode !== 'walk' || (esc && guard.st !== 'doze'), min: 0 });
    const tipFacts = esc => ctx.tip('아는 것과 맞는 서가 앞에서 Space', { at: A ? [300, 130] : [230, 556], until: () => opened || mode !== 'walk' || (esc && guard.st !== 'doze'), min: 0 });
    const tipGuard = () => ctx.tip('귀졸이 깬다! Shift 를 누르고 있어라', {
      at: () => mode === 'walk' ? [1170, 520] : [640, 622], until: () => covered || guard.st === 'doze', min: 0.3
    });
    tipWalk(true); tipFacts(true);

    return ctx.loop(dt => {
      t += dt; msgT -= dt;
      if (ending) { ending.t -= dt; draw(); return ending.t <= 0 ? ending.res : undefined; }
      covered = ctx.keys.has('shift');
      burnt += dt * (covered ? 0.5 : 1);

      // 귀졸: 졸다가 “흠…” 하고 고개를 든다
      guard.t -= dt;
      if (guard.t <= 0) {
        if (guard.st === 'doze') {
          guard.st = 'stir'; guard.t = 1.4 * ctx.ease; ctx.sfx('heart');
          if (!warned) { warned = true; tipGuard(); if (!moved) tipWalk(false); if (!opened && mode === 'walk') tipFacts(false); }
        }
        else if (guard.st === 'stir') { guard.st = 'look'; guard.t = 2.2; }
        else { guard.st = 'doze'; guard.t = 8 + Math.random() * 5; }
      }
      if (guard.st === 'look' && !covered && t > 4 && !guard.hit) {
        guard.hit = true; caught++; ctx.sfx('alert');
        if (caught >= 2) return void finish(book ? 'good' : 'fail', '귀졸: 거기 누구냐! — 쫓겨났다.');
        burnt += 8; say('귀졸이 눈을 비비며 둘러본다… 촛불을 봤나? (한 번 더 걸리면 쫓겨난다)', 2.6);
      }
      if (guard.st !== 'look') guard.hit = false;

      if (mode === 'walk') {
        const k = ctx.keys, sp = 46;
        let dx = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0), dy = (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0);
        if (dx && dy) { dx *= 0.707; dy *= 0.707; }
        if (dx) me.face = dx > 0 ? 'r' : 'l';
        if (dx || dy) me.dir = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 1 : 0) : dx < 0 ? 2 : 3;
        if (dx || dy) { me.anim += dt * 7; moved = true; }
        const nx = Math.max(6, Math.min(314, me.x + dx * sp * dt)); if (!blocked(nx, me.y)) me.x = nx;
        const ny = Math.max(24, Math.min(166, me.y + dy * sp * dt)); if (!blocked(me.x, ny)) me.y = ny;
      } else if (mode === 'entry') {
        book.t -= dt;
        if (book.t <= 0) { mode = 'margin'; book = { rev: 0, cells: new Float32Array(6 * 14) }; cand = [200, 80]; say('과양생이 집안의 장… 아들 셋 자리가 비어 있다. 여백에 촛불을 대 보라.', 3.2);
          if (!marginTip) { marginTip = true; ctx.tip({ pc: '마우스로 촛불을 여백에 대라', m: '손가락으로 여백을 짚어 촛불을 대라' }, { at: [1160, 340], until: () => book.rev > 0.15 }); }
        }
      } else if (mode === 'margin') {
        const k = ctx.keys, sp = 70;
        cand[0] = Math.max(170, Math.min(306, cand[0] + ((k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0)) * sp * dt));
        cand[1] = Math.max(14, Math.min(156, cand[1] + ((k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0)) * sp * dt));
        if (!covered) {
          let sum = 0;
          for (let i = 0; i < book.cells.length; i++) {
            const cx = 282 + (i % 6) * 3 + 1, cy = 16 + Math.floor(i / 6) * 10 + 5;
            if (Math.hypot(cx - cand[0], (cy - cand[1]) * 0.8) < 15) book.cells[i] = Math.min(1, book.cells[i] + dt * 1.6);
            sum += book.cells[i];
          }
          book.rev = sum / book.cells.length;
          if (book.rev >= 0.85) { ctx.sfx('chime'); return void finish('great', '‘꽃 세 송이, 구슬 세 알’… 명부에 없는 아들 셋의 정체다.'); }
        }
      }
      if (left() <= 0) {
        ctx.sfx('fail');
        return void finish(mode === 'margin' ? 'good' : 'fail', mode === 'margin' ? '초가 다 탔다. 여백의 글씨는 끝내 읽지 못했다.' : '초가 다 탔다. 어둠 속에서 귀졸의 발소리가 다가온다…');
      }
      draw();
    });

    // ================= 그림 판 =================
    // 서고 배경(비스듬히 내려다본 그림)에서 서가 · 벽 · 바닥을 잘라 정면으로 펴서 쓴다 (세로 띠마다 기울기만큼 올려 붙인다)
    var hb, h, dk, dq, ART;
    function sheared(x0, y0, w, hh, sl) {
      const c = document.createElement('canvas'); c.width = w; c.height = hh;
      const q = c.getContext('2d'), im = art('bg_registry');
      for (let i = 0; i < w; i++) q.drawImage(im, x0 + i, Math.round(y0 + sl * i), 1, hh, i, 0, 1, hh);
      return c;
    }
    function buildArt() {
      hb = document.createElement('canvas'); hb.width = 640; hb.height = 336; h = hb.getContext('2d'); h.imageSmoothingEnabled = false;
      dk = document.createElement('canvas'); dk.width = 640; dk.height = 336; dq = dk.getContext('2d');
      const shelf = sheared(32, 140, 116, 92, 0.38);
      // 서가 윗면 위로 비친 뒷배경(바닥)은 지운다: 맨 윗줄 몇 도트
      shelf.getContext('2d').clearRect(0, 0, 116, 3);
      const floor = sheared(90, 290, 100, 36, 0.38), wall = sheared(0, 65, 150, 66, -0.4);
      // 바닥 · 뒤 벽을 판 하나로 깔아 둔다
      const base = document.createElement('canvas'); base.width = 640; base.height = 336;
      const q = base.getContext('2d'); q.imageSmoothingEnabled = false;
      for (let y = 0; y < 336; y += 36) for (let x = -((y / 36) % 2) * 50; x < 640; x += 100) {
        const f = ((x / 100 + y / 36) & 1);
        q.save(); q.translate(x + (f ? 100 : 0), y); q.scale(f ? -1 : 1, 1); q.drawImage(floor, 0, 0); q.restore();
      }
      for (let x = 0, k = 0; x < 640; x += 150, k++) { q.save(); q.translate(x + (k % 2 ? 150 : 0), -8); q.scale(k % 2 ? -1 : 1, 1); q.drawImage(wall, 0, 0); q.restore(); }
      const gr = q.createLinearGradient(0, 50, 0, 70); gr.addColorStop(0, 'rgba(10,8,12,.55)'); gr.addColorStop(1, 'rgba(10,8,12,0)'); q.fillStyle = gr; q.fillRect(0, 50, 640, 20);
      const desk = document.createElement('canvas'); desk.width = 72; desk.height = 50;
      desk.getContext('2d').drawImage(art('bg_registry'), 300, 311, 72, 50, 0, 0, 72, 50);
      ART = { shelf, base, desk };
    }
    function drawHallArt() {
      if (!hb) buildArt();
      h.drawImage(ART.base, 0, 0);
      const ents = [];
      for (const s of shelves) ents.push({ y: s.y, d: () => {
        h.drawImage(ART.shelf, s.x * 2 - 2, s.y * 2 - 92);
        if (checked.includes(s.pi)) { h.fillStyle = 'rgba(178,58,38,.85)'; h.fillRect(s.x * 2 + 48, s.y * 2 - 90, 16, 3); }   // 펼쳐 본 서가: 붉은 띠
      } });
      ents.push({ y: 160, d: () => {
        const dy = guard.st === 'look' ? 0 : guard.st === 'stir' ? 6 : 12;
        cell(h, 'cast', 8, 7, 562, 304 + dy);
        h.drawImage(ART.desk, 548, 282);
      } });
      ents.push({ y: me.y, d: () => {
        h.fillStyle = 'rgba(7,6,10,.5)'; h.fillRect(Math.round(me.x * 2) - 9, Math.round(me.y * 2) - 2, 18, 3);
        cell(h, 'gangrim_top', 4, me.dir ?? 1, Math.round(me.x * 2) - 17, Math.round(me.y * 2) + 1 - (Math.floor(me.anim) % 2));
      } });
      ents.sort((a, c) => a.y - c.y).forEach(e => e.d());
      // 어둠 · 촛불 하나 + 귀졸 책상의 등잔
      const r = (covered ? 10 : 24 + 40 * (left() / T)) * 2;
      const fl = 0.94 + Math.sin(t * 13) * 0.04 + Math.sin(t * 29) * 0.02;
      const cx = (me.x + (me.dir === 2 ? -5 : 5)) * 2, cy = (me.y - 20) * 2;
      dark(h, 640, 336, [[cx, cy, r * fl * 1.15, 1], [584, 290, 46, 0.8]], 0.93);
      if (!covered) {
        h.fillStyle = '#ece4d0'; h.fillRect(Math.round(cx), Math.round(cy) + 2, 2, 6);
        h.fillStyle = '#fcd47c'; h.fillRect(Math.round(cx), Math.round(cy) - 2, 2, 4); h.fillStyle = '#fbe7a5'; h.fillRect(Math.round(cx), Math.round(cy) - 3, 2, 2);
      }
      g.drawImage(hb, 0, 0, BW * S, BH * S);
    }
    // 어둠을 깔고 빛 자리만 둥글게 걷는다. lights: [x, y, r, 세기]
    function dark(q, w, hh, lights, a) {
      dq.setTransform(w / 640, 0, 0, hh / 336, 0, 0); dq.globalCompositeOperation = 'source-over';
      dq.clearRect(0, 0, 640, 336); dq.fillStyle = `rgba(6,5,12,${a})`; dq.fillRect(0, 0, 640, 336);
      dq.setTransform(1, 0, 0, 1, 0, 0);
      dq.globalCompositeOperation = 'destination-out';
      const sx = 640 / w, sy = 336 / hh;
      for (const [x, y, r, i] of lights) {
        const gr = dq.createRadialGradient(x * sx, y * sy, 0, x * sx, y * sy, r * sx);
        gr.addColorStop(0, `rgba(0,0,0,${i})`); gr.addColorStop(0.55, `rgba(0,0,0,${i * 0.8})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        dq.fillStyle = gr; dq.fillRect(x * sx - r * sx, y * sy - r * sx, r * sx * 2, r * sx * 2);   // 빛이 닿는 네모만 (밖은 투명이라 그림은 같다 · 프레임 드랍 대책)
      }
      dq.globalCompositeOperation = 'source-over';
      q.save(); q.imageSmoothingEnabled = true; q.drawImage(dk, 0, 0, w, hh);
      q.globalCompositeOperation = 'lighter';
      for (const [x, y, r, i] of lights) { const gr = q.createRadialGradient(x, y, 0, x, y, r * 0.8); gr.addColorStop(0, `rgba(120,70,20,${0.22 * i})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(x - r, y - r, r * 2, r * 2); }
      q.restore();
    }
    // 펼친 장: 판 크기(1280×674)에 바로 그린다. 한지 · 먹 · 붉은 인
    function drawBookArt() {
      if (!hb) buildArt();
      g.fillStyle = '#0c0a10'; g.fillRect(0, 0, 1280, 674);
      g.fillStyle = '#2a1810'; g.fillRect(40, 24, 1200, 632);
      g.strokeStyle = '#120a06'; g.lineWidth = 4; g.strokeRect(40, 24, 1200, 632);
      paper(g, 56, 32, 576, 608, 0.04); paper(g, 648, 32, 576, 608, 0.04);
      const sg = g.createLinearGradient(612, 0, 668, 0); sg.addColorStop(0, 'rgba(60,40,20,0)'); sg.addColorStop(0.45, 'rgba(60,40,20,.45)'); sg.addColorStop(0.55, 'rgba(60,40,20,.45)'); sg.addColorStop(1, 'rgba(60,40,20,0)');
      g.fillStyle = sg; g.fillRect(612, 32, 56, 608);
      g.strokeStyle = 'rgba(60,40,24,.25)'; g.lineWidth = 1.5;
      for (let y = 80; y < 624; y += 40) { g.beginPath(); g.moveTo(680, y); g.lineTo(1080, y); g.stroke(); }
      g.imageSmoothingEnabled = false;
      if (mode === 'crest' || mode === 'entry') {
        g.font = font(15); g.textAlign = 'center';
        for (let k = 0; k < 6; k++) {
          const [cx, cy] = crestPos(k);
          g.strokeStyle = 'rgba(154,42,30,.85)'; g.lineWidth = 3; g.strokeRect(cx * S - 4, cy * S - 4, 128, 128); g.lineWidth = 1; g.strokeRect(cx * S - 8, cy * S - 8, 136, 136);
          g.drawImage(crestArts[crestOrder[k]], cx * S, cy * S, 120, 120);
          if (mode === 'crest' && k === sel) { g.strokeStyle = 'rgba(178,58,38,.9)'; g.lineWidth = 4; g.strokeRect(cx * S - 10, cy * S - 10, 140, 140); g.lineWidth = 1.5; g.strokeRect(cx * S - 15, cy * S - 14, 150, 148); }
          if (mode === 'crest') { g.fillStyle = '#2a2420'; g.fillText(CRESTS[crestOrder[k]][1], (cx + 15) * S, (cy + 40) * S); }
        }
        g.textAlign = 'left';
      }
      if (mode === 'margin') { g.fillStyle = 'rgba(60,40,24,.35)'; g.fillRect(279 * S, 48, 2, 584); }   // 여백 경계
      const r = (covered ? 8 : 18 + 20 * (left() / T)) * S;
      if (mode === 'margin') dark(g, 1280, 674, [[cand[0] * S, cand[1] * S, r * 1.2, 1]], 0.55);
      else dark(g, 1280, 674, [[344, 304, 440 * Math.max(0.6, left() / T), 1]], 0.5);
      if (mode === 'margin' && !covered) {
        const x = cand[0] * S, y = cand[1] * S;
        g.fillStyle = '#ece4d0'; g.fillRect(x - 3, y + 2, 6, 22); g.fillStyle = '#fcd47c'; g.fillRect(x - 3, y - 10, 6, 12); g.fillStyle = '#fbe7a5'; g.fillRect(x - 1, y - 14, 3, 8);
      }
    }
    function hudArt() {
      const ids = new Set(), tag = (id, o) => { ids.add(id); board.tag(id, o); };
      const T2 = ctx.touch;
      const status = mode === 'walk' ? ['서고 — 맞는 서가를 찾아라', ''] : mode === 'crest' ? ['어느 집안인가', ''] : mode === 'entry' ? ['삼형제의 장', 'hot'] : [`여백 ${Math.round(book.rev / 0.85 * 100)}%`, 'hot'];
      const know = '아는 것 — 과양 고을 (과양생이가 사는 고을) · ' + (knowYear ? '열여덟 해 전 (행기못 넋의 말)' : vagueYear ? '‘스무 해 가까이 전’ (주모의 말, 정확한 해는 모른다)' : '언제 일인지 모른다');
      const hint = mode === 'walk' ? know + (T2 ? '\n방향 패드로 걷고, 서가 앞에서 ‘펼치기’' : '\n방향키로 걷고, 서가 앞에서 Space 로 펼친다') + (caught ? `\n귀졸 눈에 띌 뻔함 ${caught} / 2` : '')
        : mode === 'crest' ? (knowMark ? '은그릇 밑에서 본 문양과 같은 집안을 골라라' : '문양을 모른다 — 동경국에서 온 집안을 찾아라') + (T2 ? '\n문양을 눌러 고른다' : '\n방향키 · Space 또는 클릭')
        : mode === 'margin' ? (T2 ? '손가락이나 방향 패드로 촛불을 오른쪽 여백에 댄다' : '마우스나 방향키로 촛불을 오른쪽 여백에 댄다') : '';
      board.set({ status, hint, bars: { candle: left() / T }, say: msgT > 0 && msg && !ctx.demo ? msg : '' });
      board.el.querySelector('.hud-say').classList.toggle('top', mode === 'walk' || mode === 'crest');   // 장을 펼치면 오른쪽 위 여백을 가리지 않게 아래로
      // 귀졸 기척
      if (guard.st !== 'doze' || mode === 'walk') {
        const [gx, gy] = mode === 'walk' ? [1170, 520] : [640, 636];
        const txt = guard.st === 'look' ? '귀졸이 고개를 들었다!' : guard.st === 'stir' ? '귀졸: 흠……?' : '드르렁…';
        tag('guard', { x: gx, y: gy, key: guard.st !== 'doze' && !T2 ? 'Shift' : null, text: guard.st !== 'doze' && T2 ? txt + ' — ‘촛불 가리기’' : txt, cls: guard.st === 'look' ? 'warn pulse' : guard.st === 'stir' ? 'pulse' : 'dim' });
      }
      if (mode === 'walk') {
        const r = covered ? 10 : 24 + 40 * (left() / T);
        for (const s of shelves) {
          const cx = s.x + SW / 2, cy = s.y - 46;
          if (covered || Math.hypot(cx - me.x, s.y - 30 - (me.y - 20)) > r * 1.1) continue;
          tag('s' + s.pi, { x: cx * S, y: (s.y - 27) * S, text: `${s.place} · ${s.years}`, cls: checked.includes(s.pi) ? 'dim' : '' });
        }
        const s = front();
        if (s && !ending) tag('open', { x: me.x * S, y: (me.y + 9) * S, key: 'Space', text: '펼친다', cls: 'pulse', onClick: () => openShelf(s) });
        if (knowMark) markBox(20, 548);
      } else if (mode === 'crest' && knowMark) markBox(690, 420);
      if (mode === 'entry' || mode === 'margin') {
        g.fillStyle = '#1c1a1e'; g.font = font(mode === 'entry' ? 21 : 19);
        (mode === 'entry' ? ['동경국 버무왕의 아들 삼형제.', '수명 아직 다하지 않았음.', '혼, 이승 주천강 물속에 묶여 있음.'] : ['과양 고을 과양생이 집안', '과양생이 · 그 처', '아들 —', '아들 —', '아들 —'])
          .forEach((l, i) => g.fillText(l, 690, (mode === 'entry' ? 150 : 116) + i * (mode === 'entry' ? 48 : 44)));
      }
      if (mode === 'margin') {
        g.save(); g.beginPath();
        for (let i = 0; i < book.cells.length; i++) if (book.cells[i] > 0.5) g.rect((282 + (i % 6) * 3 - 1) * S, (16 + Math.floor(i / 6) * 10) * S, 3 * S + 2, 10 * S + 1);
        g.clip();
        g.fillStyle = '#7a1c12'; g.font = font(17); g.textAlign = 'center';
        const chars = [...MARGIN.replace(/\s/g, '')], per = Math.ceil(chars.length / 2);
        [chars.slice(0, per), chars.slice(per)].forEach((col, ci) => col.forEach((ch, i) => g.fillText(ch, (296 - ci * 10) * S, 78 + i * (520 / per))));
        g.restore(); g.textAlign = 'left';
      }
      board.tagsOnly(ids);
    }
    function markBox(x, y) {
      paper(g, x, y, 330, 104, 0.04); g.strokeStyle = '#1d1a16'; g.lineWidth = 3; g.strokeRect(x, y, 330, 104);
      g.imageSmoothingEnabled = false; g.drawImage(markArt, x + 14, y + 12, 80, 80);
      g.fillStyle = '#1c1a1e'; g.font = font(17); g.fillText('은그릇 밑의 문양', x + 112, y + 44);
      g.fillStyle = '#4a4038'; g.font = font(15); g.fillText('이 문양의 집안을 찾는다', x + 112, y + 72);
    }
    // ---------- 그리기 ----------
    function draw() {
      if (A) { if (mode === 'walk') drawHallArt(); else drawBookArt(); return hudArt(); }
      if (mode === 'walk' || (ending && !book && mode === 'walk')) drawHall(); else drawBook();
      g.drawImage(buf, 0, 0, BW * S, BH * S);
      hud();
    }

    function drawHall() {
      // 바닥 · 뒤 벽
      b.fillStyle = P.wall; b.fillRect(0, 0, BW, BH);
      for (let y = 22; y < BH; y += 8) for (let x = (y % 16 ? 0 : 8); x < BW; x += 16) { b.fillStyle = P.wallL; b.fillRect(x, y, 15, 7); }
      b.fillStyle = P.woodD; b.fillRect(0, 0, BW, 20);
      for (let x = 2; x < BW; x += 4) { b.fillStyle = P.spine[(x * 7) % 5]; b.fillRect(x, 3, 3, 15); }
      b.fillStyle = P.wood; b.fillRect(0, 18, BW, 2);
      const ents = [];
      for (const s of shelves) ents.push({ y: s.y, d: () => shelf(s) });
      // 귀졸 (책상에 엎드려 졸고 있다)
      ents.push({ y: 160, d: () => {
        b.fillStyle = P.wood; b.fillRect(274, 150, 40, 10); b.fillStyle = P.woodL; b.fillRect(274, 150, 40, 2);
        const up = guard.st === 'look', fr = guardFr.l[0];
        b.drawImage(fr, 292, up ? 132 : 138);
        b.fillStyle = P.wood; b.fillRect(274, 152, 40, 8);
        b.fillStyle = P.paperD; b.fillRect(280, 148, 8, 2);
      } });
      ents.push({ y: me.y, d: () => { b.fillStyle = P.ink; b.fillRect(Math.round(me.x - 4), Math.round(me.y), 8, 1);
        b.drawImage(me.fr[me.face][Math.floor(me.anim) % 2], Math.round(me.x - 6), Math.round(me.y - 19)); } });
      ents.sort((a, c) => a.y - c.y).forEach(e => e.d());
      // 빛: 촛불 하나 + 귀졸 책상의 작은 등잔
      const r = covered ? 10 : 24 + 40 * (left() / T);
      const fl = 0.94 + Math.sin(t * 13) * 0.04 + Math.sin(t * 29) * 0.02;
      const lights = [{ x: me.x + (me.face === 'r' ? 5 : -5), y: me.y - 12, r: r * fl, i: 1.3, warm: 1 }, { x: 284, y: 146, r: 22, i: 0.55, warm: 1 }];
      lightPass(b, BW, BH, lights, lut, 0.07);
      if (!covered) { const fx = Math.round(me.x + (me.face === 'r' ? 5 : -5)); b.fillStyle = P.paper; b.fillRect(fx, me.y - 11, 1, 3); b.fillStyle = P.flame; b.fillRect(fx, me.y - 13, 1, 2); b.fillStyle = P.flameW; b.fillRect(fx, me.y - 14, 1, 1); }
      b.fillStyle = P.flame; b.fillRect(284, 145, 1, 2);
    }
    function shelf(s) {
      const x = s.x, y = s.y;
      b.fillStyle = P.woodL; b.fillRect(x, y - 34, SW, 6);           // 윗면
      b.fillStyle = P.wood; b.fillRect(x, y - 28, SW, 28);            // 앞면
      for (let row = 0; row < 3; row++) {
        const yy = y - 26 + row * 9;
        b.fillStyle = P.woodD; b.fillRect(x + 2, yy, SW - 4, 7);
        for (let i = x + 3; i < x + SW - 3; i += 3) { b.fillStyle = P.spine[(i * 3 + row + s.pi) % 5]; b.fillRect(i, yy + 1 + ((i + row) % 2), 2, 6 - ((i + row) % 2)); }
      }
      b.fillStyle = P.paper; b.fillRect(x + SW / 2 - 6, y - 33, 12, 4);   // 표지
      if (checked.includes(s.pi)) { b.fillStyle = P.red; b.fillRect(x + SW / 2 - 6, y - 32, 12, 1); }
    }

    function drawBook() {
      b.fillStyle = P.dark; b.fillRect(0, 0, BW, BH);
      b.fillStyle = P.woodD; b.fillRect(10, 6, 300, 158);
      b.fillStyle = P.paper; b.fillRect(14, 8, 144, 152); b.fillRect(162, 8, 144, 152);
      b.fillStyle = P.paperD; b.fillRect(157, 8, 6, 152); b.fillRect(14, 158, 292, 2);
      for (let y = 20; y < 156; y += 10) { b.fillStyle = '#b9b0b0'; b.fillRect(170, y, 100, 1); }
      if (mode === 'crest' || (mode === 'entry')) {
        for (let k = 0; k < 6; k++) {
          const [cx, cy] = crestPos(k);
          b.drawImage(crestImgs[crestOrder[k]], cx, cy, 30, 30);
          if (mode === 'crest' && k === sel) { b.strokeStyle = P.red; b.lineWidth = 1; b.strokeRect(cx - 2.5, cy - 2.5, 35, 35); }
        }
      }
      // 숨은 글씨 자리 (여백)
      if (mode === 'margin') { b.fillStyle = '#b9b0b0'; b.fillRect(279, 12, 1, 146); }   // 여백 경계
      const r = covered ? 8 : 18 + 20 * (left() / T);
      const lights = mode === 'margin' ? [{ x: cand[0], y: cand[1], r, i: 1.1, warm: 1 }] : [{ x: 86, y: 76, r: 110 * Math.max(0.6, left() / T), i: 0.7, warm: 1 }];
      lightPass(b, BW, BH, lights, lut, mode === 'margin' ? 0.62 : 0.5);
      if (mode === 'margin' && !covered) { b.fillStyle = P.flame; b.fillRect(Math.round(cand[0]), Math.round(cand[1]) - 2, 1, 3); b.fillStyle = P.flameW; b.fillRect(Math.round(cand[0]), Math.round(cand[1]) - 3, 1, 1); }
    }

    function hud() {
      // 촛불 남은 길이
      g.fillStyle = 'rgba(7,6,10,.75)'; g.fillRect(900, 20, 360, 50);
      g.fillStyle = '#ece4d0'; g.font = font(18); g.fillText('초', 918, 52);
      g.fillStyle = '#2a2838'; g.fillRect(950, 36, 292, 18);
      g.fillStyle = left() / T < 0.25 ? '#b23a26' : '#f0b358'; g.fillRect(950, 36, 292 * left() / T, 18);
      if (caught) { g.fillStyle = '#ece4d0'; g.font = font(15); g.fillText('귀졸 눈에 띌 뻔함 ' + caught + ' / 2', 918, 92); }
      if (mode === 'walk') {
        // 촛불이 닿는 서가의 표지
        const r = covered ? 10 : 24 + 40 * (left() / T);
        for (const s of shelves) {
          const cx = s.x + SW / 2, cy = s.y - 31;
          if (covered || Math.hypot(cx - me.x, cy - (me.y - 12)) > r * 0.95) continue;
          const txt = `${s.place} · ${s.years}`;
          g.font = font(15); const w = g.measureText(txt).width + 14;
          g.fillStyle = 'rgba(7,6,10,.82)'; g.fillRect(cx * S - w / 2, cy * S - 34, w, 24);
          g.fillStyle = checked.includes(s.pi) ? '#7f6f68' : '#ece4d0'; g.textAlign = 'center'; g.fillText(txt, cx * S, cy * S - 16); g.textAlign = 'left';
        }
        const s = front();
        if (s && !ending) { g.font = font(16); g.fillStyle = 'rgba(7,6,10,.82)'; g.fillRect(560, 616, 160, 34); g.fillStyle = '#ece4d0'; g.textAlign = 'center'; g.fillText('[Space] 펼친다', 640, 639); g.textAlign = 'left'; }
        // 귀졸 기척
        if (guard.st !== 'doze') {
          g.font = font(20); g.fillStyle = guard.st === 'look' ? '#b23a26' : '#f0b358'; g.textAlign = 'center';
          g.fillText(guard.st === 'look' ? '귀졸이 고개를 들었다!' : '귀졸: 흠……?', 1170, 548); g.textAlign = 'left';
        } else { g.font = font(15); g.fillStyle = '#7f6f68'; g.fillText('드르렁…', 1150, 556); }
      } else {
        if (guard.st !== 'doze') {
          g.font = font(20); g.fillStyle = guard.st === 'look' ? '#b23a26' : '#f0b358'; g.textAlign = 'center';
          g.fillText(guard.st === 'look' ? '귀졸이 고개를 들었다! (Shift)' : '귀졸: 흠……?', 640, 650); g.textAlign = 'left';
        }
        g.font = font(15);
        if (mode === 'crest') for (let k = 0; k < 6; k++) {
          const [cx, cy] = crestPos(k);
          g.fillStyle = '#2a2838'; g.textAlign = 'center'; g.fillText(CRESTS[crestOrder[k]][1], (cx + 15) * S, (cy + 40) * S); g.textAlign = 'left';
        }
        if (mode === 'crest') { g.fillStyle = '#2a2838'; g.font = font(17); g.fillText('어느 집안인가 — 방향키 · Space 또는 클릭', 680, 120); g.fillText('', 680, 150); }
        if (mode === 'entry') {
          g.fillStyle = '#1c1a28'; g.font = font(19);
          ['동경국 버무왕의 아들 삼형제.', '수명 아직 다하지 않았음.', '혼, 이승 주천강 물속에 묶여 있음.'].forEach((l, i) => g.fillText(l, 690, 140 + i * 44));
        }
        if (mode === 'margin') {
          g.fillStyle = '#1c1a28'; g.font = font(18);
          ['과양 고을 과양생이 집안', '과양생이 · 그 처', '아들 —', '아들 —', '아들 —'].forEach((l, i) => g.fillText(l, 690, 110 + i * 44));
          // 비춘 칸만 글씨가 보인다 (여백에 세로로)
          g.save(); g.beginPath();
          for (let i = 0; i < book.cells.length; i++) if (book.cells[i] > 0.5) g.rect((282 + (i % 6) * 3 - 1) * S, (16 + Math.floor(i / 6) * 10) * S, 3 * S + 2, 10 * S + 1);
          g.clip();
          g.fillStyle = '#6b1f24'; g.font = font(17); g.textAlign = 'center';
          const chars = [...MARGIN.replace(/\s/g, '')];
          const per = Math.ceil(chars.length / 2);
          [chars.slice(0, per), chars.slice(per)].forEach((col, ci) => col.forEach((ch, i) => g.fillText(ch, (296 - ci * 10) * S / 1 - 0, 78 + i * (520 / per))));
          g.restore(); g.textAlign = 'left';
          g.fillStyle = '#ece4d0'; g.font = font(15); g.fillText(`여백 ${Math.round(book.rev / 0.85 * 100)}%  ·  마우스나 방향키로 촛불을 옮긴다`, 40, 650);
        }
      }
      // 아는 것
      if (mode === 'walk' || mode === 'crest') {
        const lines = ['과양 고을 — 과양생이가 사는 고을',
          knowYear ? '열여덟 해 전 — 행기못 넋의 말' : vagueYear ? '‘스무 해 가까이 전’ — 주모의 말 (정확한 해는 모른다)' : '언제 일인지 모른다',
          knowMark ? '은그릇 밑의 문양 →' : '문양은 모른다 — 동경국 집안을 찾아라'];
        const x0 = mode === 'crest' ? 680 : 20, y0 = mode === 'crest' ? 400 : 556;   // 장을 펼쳤을 땐 오른쪽 장 위에
        g.fillStyle = 'rgba(7,6,10,.82)'; g.fillRect(x0, y0, 420, 100);
        g.fillStyle = '#f0b358'; g.font = font(16); g.fillText('아는 것', x0 + 16, y0 + 26);
        g.fillStyle = '#ece4d0'; g.font = font(15); lines.forEach((l, i) => g.fillText(l, x0 + 16, y0 + 50 + i * 22));
        if (knowMark) { g.fillStyle = '#c8c1c4'; g.fillRect(x0 + 352, y0 + 32, 60, 60); g.drawImage(markImg, x0 + 355, y0 + 35, 54, 54); }
      }
      if (msgT > 0 && msg && !ctx.demo) {   // 예시 영상에서는 자막이 대신한다
        g.font = font(20); const w = g.measureText(msg).width + 50;
        const my = mode === 'walk' ? 96 : 588;   // 장을 펼쳤을 땐 글을 가리지 않게 아래로
        g.fillStyle = 'rgba(107,31,36,.92)'; g.fillRect(640 - w / 2, my, w, 44);
        g.fillStyle = '#ece4d0'; g.textAlign = 'center'; g.fillText(msg, 640, my + 29); g.textAlign = 'left';
      }
    }
  }
};
