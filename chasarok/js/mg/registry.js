// ⑥ 장적 찾기: 귀졸의 순찰을 피해 명부전 서가를 걸으며 과양 고을의 장적을 찾는다
import { makeCanvas, banner } from '../minigame.js';
import { loadImage, ready, drawFit } from '../ui.js';

const COLS = [160, 460, 760, 1060], ROWS = [110, 285, 460], SW = 160, SH = 70;
const PLACES = [
  ['과양 고을', '1~5년 전'], ['과양 고을', '6~14년 전'], ['과양 고을', '15~20년 전'], ['과양 고을', '21~40년 전'],
  ['제주목', '15~20년 전'], ['대정 고을', '15~20년 전'], ['정의 고을', '1~20년 전'], ['애월 고을', '15~20년 전'],
  ['조천 고을', '21~40년 전'], ['성산 고을', '15~20년 전'], ['한림 고을', '1~14년 전'], ['과양 고을', '41~60년 전']
];
const TARGET = 2;
const GUARD_PATH = [[390, 230], [990, 230], [990, 410], [390, 410]];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export const registry = {
  info: () => ({
    title: '장적 찾기',
    desc: '끝없는 명부전 서가. 귀졸 하나가 서가 사이를 돌며 지킨다.',
    how: [
      '서가에 다가가면 표지(고을 · 연도)가 보인다. 과양 고을, 그 일이 있던 해의 장적을 찾아라.',
      '찾을 서가 앞에서 Space 를 누르면 장을 펼쳐 본다. 엉뚱한 서가를 뒤지면 시간만 간다.',
      '모은 단서가 범위를 좁혀 준다: 그 일이 언제였는지, 은그릇의 문양이 어떻게 생겼는지.',
      '귀졸의 시야(붉은 부채꼴)에 들면 입구로 쫓겨난다. 두 번 쫓겨나면 끝이다.'
    ],
    keys: [['방향키/WASD', '이동'], ['Space', '장을 펼친다']],
    grade: '45초 안에 찾으면 대성공 · 시간 안에 찾으면 성공'
  }),

  play(ctx) {
    const g = makeCanvas(ctx.root);
    // 정식 그림: 서가(mg_shelf)가 오면 이 놀이의 그림 묶음이 왔다고 보고, 귀졸·강림도 전투 그림을 줄여 세운다
    const art = { shelf: loadImage('mg_shelf'), guard: loadImage('enemy_guard'), me: loadImage('char_gangrim_battle') };
    const artOn = () => ready(art.shelf);
    const order = shuffle([...PLACES.keys()]);
    const shelves = order.map((pi, k) => ({ x: COLS[k % 4], y: ROWS[Math.floor(k / 4)], place: PLACES[pi][0], years: PLACES[pi][1], target: pi === TARGET, checked: false }));
    const knowYear = ctx.has({ any: [{ clue: 'C07' }, { clue: 'C13' }] });
    const knowMark = ctx.has({ clue: 'C04' });
    const limit = 90 * (ctx.easy ? 1.3 : 1), greatT = 45 * (ctx.easy ? 1.3 : 1);
    const me = { x: 640, y: 630 };
    const guard = { x: 390, y: 230, wp: 1, face: 0 };
    let time = 0, caught = 0, inv = 0, search = null, msg = '', msgT = 0, done = null, endAt = null;
    const say = (m, s = 1.8) => { msg = m; msgT = s; };
    ctx.expose({ me, guard, shelves, get time() { return time; }, get caught() { return caught; } });
    say(knowYear ? '열여덟 해 전쯤의 일이다. 과양 고을, 15~20년 전 서가를 찾자.' : '그 일이 언제였는지 모른다. 과양 고을 서가를 하나씩 뒤져야 한다.', 3);

    const blocked = (x, y) => shelves.some(s => x > s.x - 14 && x < s.x + SW + 14 && y > s.y - 14 && y < s.y + SH + 14);
    const near = s => Math.hypot(me.x - (s.x + SW / 2), me.y - (s.y + SH / 2)) < 150;
    const adjacent = s => me.x > s.x - 40 && me.x < s.x + SW + 40 && me.y > s.y - 40 && me.y < s.y + SH + 40;

    ctx.onKey(k => {
      if (k !== 'space' || search || done) return;
      const s = shelves.find(adjacent);
      if (!s) { say('가까이에 서가가 없다.'); return; }
      search = { s, t: 0 };
      ctx.sfx('brush');
    });

    return ctx.loop(dt => {
      time += dt;
      // 이동
      if (!search) {
        const k = ctx.keys, sp = 190;
        let dx = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0), dy = (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0);
        if (dx && dy) { dx *= 0.707; dy *= 0.707; }
        const nx = Math.max(30, Math.min(1250, me.x + dx * sp * dt)); if (!blocked(nx, me.y)) me.x = nx;
        const ny = Math.max(50, Math.min(650, me.y + dy * sp * dt)); if (!blocked(me.x, ny)) me.y = ny;
      } else {
        search.t += dt;
        if (search.t >= 1.2) {
          const s = search.s; search = null; s.checked = true;
          if (s.target) { done = time <= greatT ? 'great' : 'good'; ctx.sfx('chime'); say('찾았다! 과양 고을, 열여덟 해 전의 장적이다.', 3); }
          else { ctx.sfx('bad'); say(`${s.place} · ${s.years} — 여기가 아니다.`); }
        }
      }
      // 귀졸
      const [tx, ty] = GUARD_PATH[guard.wp];
      const gdx = tx - guard.x, gdy = ty - guard.y, gd = Math.hypot(gdx, gdy), gv = 95 * dt;
      guard.face = Math.atan2(gdy, gdx);
      if (gd <= gv) { guard.x = tx; guard.y = ty; guard.wp = (guard.wp + 1) % GUARD_PATH.length; }
      else { guard.x += (gdx / gd) * gv; guard.y += (gdy / gd) * gv; }
      inv -= dt;
      const dist = Math.hypot(me.x - guard.x, me.y - guard.y);
      let a = Math.atan2(me.y - guard.y, me.x - guard.x) - guard.face; a = Math.atan2(Math.sin(a), Math.cos(a));
      const reach = 170 / (ctx.easy ? 1.3 : 1);
      const seen = dist < 45 || (dist < reach && Math.abs(a) < 0.6 && !lineBlocked(guard, me));
      if (seen && inv <= 0 && ctx.elapsed > 3 && !done) {
        caught++; inv = 2; search = null; ctx.sfx('alert');
        if (caught >= 2) { say('귀졸: 또 너냐! 썩 나가라!', 2); done = 'fail'; }
        else { say('귀졸: 산 놈이 어딜 기웃거려! (입구로 쫓겨났다 · 한 번 더 걸리면 끝)', 2.4); me.x = 640; me.y = 630; }
      }
      if (time >= limit && !done) { done = 'fail'; say('시간이 다 되었다. 귀졸이 다가온다…'); }
      msgT -= dt;
      draw();
      if (done) { endAt ??= time; if (time - endAt > 1.4) return done; }
    });
    function lineBlocked(a, b) {
      for (let i = 1; i < 10; i++) { const x = a.x + (b.x - a.x) * i / 10, y = a.y + (b.y - a.y) * i / 10; if (shelves.some(s => x > s.x && x < s.x + SW && y > s.y && y < s.y + SH)) return true; }
      return false;
    }
    function draw() {
      g.fillStyle = '#2a2420'; g.fillRect(0, 0, 1280, 674);
      g.fillStyle = '#3a312a'; for (let x = 0; x < 1280; x += 64) g.fillRect(x, 0, 2, 674);
      // 입구
      g.fillStyle = '#6e1f18'; g.fillRect(560, 650, 160, 24);
      // 서가
      g.font = '17px "Nanum Myeongjo", serif';
      for (const s of shelves) {
        const glow = knowMark && s.target && near(s);
        if (artOn()) {
          g.drawImage(art.shelf, s.x - 6, s.y - 10, SW + 12, SH + 16);
          if (s.checked) { g.fillStyle = 'rgba(20,16,12,.5)'; g.fillRect(s.x - 6, s.y - 10, SW + 12, SH + 16); }
        } else {
          g.fillStyle = s.checked ? '#4a3b2c' : '#6b4f35'; g.fillRect(s.x, s.y, SW, SH);
          g.fillStyle = '#8c6a46'; for (let i = 0; i < 7; i++) g.fillRect(s.x + 8 + i * 21, s.y + 8, 14, SH - 16);
        }
        if (glow) { g.strokeStyle = '#f3d99a'; g.lineWidth = 4; g.strokeRect(s.x - 4, s.y - 4, SW + 8, SH + 8); }
        g.fillStyle = 'rgba(239,230,210,.95)'; g.fillRect(s.x + 6, s.y - 22, SW - 12, 22);
        g.fillStyle = '#1d1a16';
        g.fillText(near(s) ? `${s.place} · ${s.years}` : '……', s.x + 12, s.y - 5);
        if (glow) { g.fillStyle = '#f3d99a'; g.fillText('은그릇의 문양!', s.x + 24, s.y + SH + 22); }
      }
      // 귀졸 시야
      g.fillStyle = 'rgba(168,56,42,.28)';
      g.beginPath(); g.moveTo(guard.x, guard.y); g.arc(guard.x, guard.y, 170 / (ctx.easy ? 1.3 : 1), guard.face - 0.6, guard.face + 0.6); g.closePath(); g.fill();
      if (!(artOn() && drawFit(g, art.guard, guard.x, guard.y + 14, 70, Math.cos(guard.face) > 0))) { g.fillStyle = '#1d1a16'; g.beginPath(); g.arc(guard.x, guard.y, 16, 0, 7); g.fill(); }
      g.fillStyle = '#efe6d2'; g.fillText('귀졸', guard.x - 16, guard.y - 22);
      // 강림
      g.globalAlpha = inv > 0 ? 0.5 : 1;
      if (!(artOn() && drawFit(g, art.me, me.x, me.y + 14, 62))) { g.fillStyle = '#5b7bab'; g.beginPath(); g.arc(me.x, me.y, 13, 0, 7); g.fill(); }
      g.globalAlpha = 1;
      g.fillStyle = '#efe6d2'; g.fillText('강림', me.x - 16, me.y + 32);
      if (search) { g.fillStyle = '#f3d99a'; g.fillRect(me.x - 30, me.y - 34, 60 * Math.min(1, search.t / 1.2), 7); }
      // HUD
      g.fillStyle = 'rgba(239,230,210,.92)'; g.fillRect(20, 14, 420, 40);
      g.fillStyle = '#1d1a16'; g.font = '18px "Nanum Myeongjo", serif';
      g.fillText(`남은 시간 ${Math.max(0, Math.ceil(limit - time))}초 · 쫓겨난 횟수 ${caught} / 2`, 32, 41);
      g.fillStyle = 'rgba(239,230,210,.92)'; g.fillRect(820, 14, 440, 40);
      g.fillStyle = '#1d1a16'; g.fillText(`찾을 것: 과양 고을 · ${knowYear ? '15~20년 전' : '언제인지 모름'}`, 832, 41);
      if (msgT > 0) {
        g.fillStyle = 'rgba(20,16,12,.85)'; g.fillRect(240, 580, 800, 46);
        g.fillStyle = '#efe6d2'; g.textAlign = 'center'; g.font = '19px "Nanum Myeongjo", serif'; g.fillText(msg, 640, 610); g.textAlign = 'left';
      }
    }
  }
};
