// ⑪ 지붕 위 추격: 적패지를 물고 달아나는 까마귀를 지붕 위로 쫓는다 (자동 달리기)
import { makeCanvas, banner } from '../minigame.js';
import { loadImage, ready, drawFit } from '../ui.js';

const GROUND = 500, PX = 260;
const HOUSE_T = 38, ROOF_T = 54;     // 해녀 집에 닿는 시각, 해녀 집 지붕을 지나는 시각(초)
const FORK_T = [13, 29];

export const chase = {
  info: () => ({
    title: '지붕 위 추격',
    desc: '적패지를 문 까마귀가 초가지붕 위로 달아난다.',
    how: [
      '강림은 저절로 달린다. Space(또는 ↑)로 뛰고, ↓ 로 몸을 낮춘다.',
      '지붕 사이 틈과 항아리는 뛰어넘고, 빨랫줄과 낮게 나는 까마귀는 몸을 낮춰 피한다.',
      '부딪히면 비틀거리고 까마귀와의 거리가 벌어진다.',
      '갈림 지붕에서 ↑ 높은 길(빠르지만 까마귀가 많다) / ↓ 낮은 길(안전하지만 느리다)을 고른다.'
    ],
    keys: [['Space / ↑', '뛰기'], ['↓', '몸 낮추기']],
    grade: '해녀 집에 닿기 전에 잡으면 대성공 · 해녀 집 지붕에서 잡으면 성공'
  }),

  play(ctx) {
    const g = makeCanvas(ctx.root);
    // 정식 그림: 달리는 강림(mg_gangrim_run)이 오면 이 놀이의 그림 묶음이 왔다고 보고 기존 까마귀·해안 배경도 함께 쓴다
    const art = { run: loadImage('mg_gangrim_run'), roof: loadImage('mg_roof'), line: loadImage('mg_laundry'), jar: loadImage('mg_prop_jar'),
      crow: loadImage('enemy_crow'), bg: loadImage('bg_coast') };
    const artOn = () => ready(art.run);
    let t = 0, gap = 100, y = 0, vy = 0, stun = 0, route = 'mid', choose = null, obs = [], spawnT = 1.2, scroll = 0, inv = 0, msg = '', msgT = 0, end = null, endT = 0;
    const rate = { mid: 2.9, high: 4.2, low: 2.1 };
    const say = (m, s = 1.6) => { msg = m; msgT = s; };
    ctx.expose({ get obs() { return obs; }, get y() { return y; }, get gap() { return gap; }, get t() { return t; }, get choose() { return choose; }, PX });

    const jump = () => { if (y === 0 && stun <= 0) { vy = 640; ctx.sfx('whoosh'); } };
    ctx.onKey(k => {
      if (choose) { if (k === 'up') { route = 'high'; choose = null; say('높은 지붕으로!'); } else if (k === 'down') { route = 'low'; choose = null; say('낮은 지붕으로.'); } return; }
      if (k === 'space' || k === 'up') jump();
    });

    const spawn = () => {
      const pool = route === 'high' ? ['crow', 'crow', 'gap', 'line', 'jar'] : route === 'low' ? ['jar', 'gap', 'line'] : ['crow', 'gap', 'line', 'jar'];
      const kind = pool[Math.floor(Math.random() * pool.length)];
      obs.push({ kind, x: 1340, hit: false });
      const base = route === 'high' ? 1.05 : route === 'low' ? 1.6 : 1.3;
      spawnT = (base + Math.random() * 0.7) * (ctx.easy ? 1.3 : 1);
    };

    return ctx.loop(dt => {
      t += dt;
      const speed = (stun > 0 ? 260 : 420);
      scroll += speed * dt;
      // 갈림 지붕
      for (const ft of FORK_T) if (t - dt < ft && t >= ft) { choose = { t: 2.4 }; obs = obs.filter(o => o.x < 600); say('갈림 지붕! ↑ 높은 길 / ↓ 낮은 길', 2.4); ctx.sfx('tick'); }
      if (choose) { choose.t -= dt; if (choose.t <= 0) { choose = null; route = 'mid'; } }
      if ((t > FORK_T[0] + 9 && t < FORK_T[1]) || t > FORK_T[1] + 9) route = 'mid';
      // 강림
      const duck = ctx.keys.has('down') && y === 0;
      vy -= 1700 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = 0;
      stun -= dt; inv -= dt;
      // 장애물
      if (!choose) { spawnT -= dt; if (spawnT <= 0 && t > 1.5) spawn(); }
      for (const o of obs) {
        o.x -= speed * dt;
        if (o.hit || inv > 0 || o.x > PX + 30 || o.x < PX - 40) continue;
        const high = o.kind === 'crow' || o.kind === 'line';
        const hit = high ? !duck && y < 60 : y < 34;
        if (hit) {
          o.hit = true; stun = 0.6; inv = 0.9; gap = Math.min(100, gap + 12); ctx.sfx('hit');
          say(o.kind === 'gap' ? '틈에 발이 빠졌다!' : o.kind === 'jar' ? '항아리에 걸렸다!' : o.kind === 'line' ? '빨랫줄에 걸렸다!' : '까마귀가 얼굴을 쳤다!');
        }
      }
      obs = obs.filter(o => o.x > -100);
      if (!end) gap -= (stun > 0 ? 0 : rate[route]) * dt;
      if (gap <= 0 && !end) { end = t < HOUSE_T ? 'great' : 'good'; ctx.sfx('victory'); say('잡았다! 적패지를 되찾았다!', 3); }
      if (t >= ROOF_T && !end) { end = 'fail'; ctx.sfx('bad'); say('까마귀가 해녀 집 지붕에 내려앉았다…', 3); }
      if (end) { endT += dt; if (endT > 1.6) return end; }
      if (Math.abs(t - HOUSE_T) < dt && !end) banner(ctx.root, '해녀의 집이 보인다!', 1500);
      msgT -= dt;
      draw(duck);
    });

    function draw(duck) {
      const on = artOn();
      if (on && ready(art.bg)) { const bw = 1280 + 200, bx = -((scroll * 0.08) % 200); g.drawImage(art.bg, bx, 0, bw, bw * art.bg.naturalHeight / art.bg.naturalWidth); }
      else {
        g.fillStyle = '#c8b99a'; g.fillRect(0, 0, 1280, 674);
        g.fillStyle = '#7b9bb5'; g.fillRect(0, 300, 1280, 60); // 바다
      }
      // 초가지붕 줄
      const off = scroll % 260;
      for (let x = -off; x < 1300; x += 260) {
        if (ready(art.roof)) {
          const rh = 290 * art.roof.naturalHeight / art.roof.naturalWidth;
          g.fillStyle = '#3d3630'; g.fillRect(x, GROUND + rh - 30, 262, 674);
          g.drawImage(art.roof, x - 15, GROUND - 22, 290, rh);
          continue;
        }
        g.fillStyle = '#a98a4f'; g.beginPath(); g.ellipse(x + 130, GROUND + 20, 140, 46, 0, Math.PI, 0); g.fill();
        g.fillStyle = '#8c7040'; g.fillRect(x, GROUND + 20, 260, 154);
      }
      // 장애물
      for (const o of obs) {
        if (o.kind === 'gap') { g.fillStyle = '#3a312a'; g.fillRect(o.x - 30, GROUND - 4, 70, 180); }
        if (o.kind === 'jar' && drawFit(g, art.jar, o.x, GROUND + 6, 64)) continue;
        if (o.kind === 'line' && drawFit(g, art.line, o.x, GROUND - 30, 92)) continue;
        if (o.kind === 'crow' && on && drawFit(g, art.crow, o.x, GROUND - 50 + Math.sin(t * 14) * 4, 52)) continue;
        if (o.kind === 'jar') { g.fillStyle = '#5b3a24'; g.beginPath(); g.ellipse(o.x, GROUND - 20, 22, 26, 0, 0, 7); g.fill(); }
        if (o.kind === 'line') { g.strokeStyle = '#1d1a16'; g.lineWidth = 3; g.beginPath(); g.moveTo(o.x - 60, GROUND - 72); g.lineTo(o.x + 60, GROUND - 72); g.stroke(); g.fillStyle = '#efe6d2'; g.fillRect(o.x - 20, GROUND - 72, 30, 34); }
        if (o.kind === 'crow') { g.fillStyle = '#1d1a16'; g.beginPath(); g.ellipse(o.x, GROUND - 70, 22, 11, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(o.x - 6, GROUND - 72); g.lineTo(o.x + 14, GROUND - 100 + Math.sin(t * 20) * 10); g.lineTo(o.x + 18, GROUND - 70); g.fill(); }
      }
      // 적패지 까마귀
      const cx = PX + 120 + gap * 8, cy = 210 + Math.sin(t * 6) * 16;
      if (on && ready(art.crow)) { drawFit(g, art.crow, cx, cy + 36, 82, true); g.fillStyle = '#a8382a'; g.fillRect(cx + 26, cy + 4, 14, 26); }
      else {
        g.fillStyle = '#1d1a16'; g.beginPath(); g.ellipse(cx, cy, 30, 15, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(cx - 10, cy - 4); g.lineTo(cx + 18, cy - 44 + Math.sin(t * 18) * 14); g.lineTo(cx + 24, cy); g.fill();
        g.fillStyle = '#a8382a'; g.fillRect(cx - 44, cy + 2, 18, 24);
      }
      // 강림
      const h = duck ? 34 : 64;
      g.globalAlpha = inv > 0 ? 0.55 : 1;
      if (on) {
        // 한 장짜리 달리기 그림: 몸 낮추면 눌러 그리고, 달리는 동안 살짝 들썩인다
        const bob = y === 0 && stun <= 0 ? Math.abs(Math.sin(t * 14)) * 5 : 0;
        const rh = 112, rw = rh * art.run.naturalWidth / art.run.naturalHeight;
        g.save(); g.translate(PX, GROUND - y - bob); if (duck) g.scale(1.1, 0.55); if (stun > 0) g.rotate(-0.15);
        g.drawImage(art.run, -rw / 2, -rh, rw, rh); g.restore();
      } else {
        g.fillStyle = '#2c3e5c'; g.fillRect(PX - 14, GROUND - y - h, 28, h);
        g.beginPath(); g.arc(PX, GROUND - y - h - 12, 12, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
      // HUD
      g.fillStyle = 'rgba(239,230,210,.92)'; g.fillRect(20, 20, 520, 52);
      g.fillStyle = '#1d1a16'; g.font = '18px "Nanum Myeongjo", serif'; g.fillText('까마귀와의 거리', 32, 52);
      g.fillStyle = '#b9ad94'; g.fillRect(180, 34, 340, 22); g.fillStyle = '#a8382a'; g.fillRect(180, 34, 3.4 * Math.max(0, gap), 22);
      // 진행 막대: 해녀 집, 지붕
      g.fillStyle = 'rgba(239,230,210,.92)'; g.fillRect(740, 20, 520, 52);
      g.fillStyle = '#b9ad94'; g.fillRect(760, 38, 480, 14);
      g.fillStyle = '#2c3e5c'; g.fillRect(760, 38, 480 * Math.min(1, t / ROOF_T), 14);
      g.fillStyle = '#a8382a'; g.fillRect(760 + 480 * HOUSE_T / ROOF_T, 32, 3, 26);
      g.fillStyle = '#1d1a16'; g.font = '14px "Nanum Myeongjo", serif'; g.fillText('해녀 집', 760 + 480 * HOUSE_T / ROOF_T - 20, 70); g.fillText('지붕', 1214, 70);
      if (route !== 'mid') { g.fillStyle = '#1d1a16'; g.font = '18px "Nanum Myeongjo", serif'; g.fillText(route === 'high' ? '높은 길' : '낮은 길', 32, 100); }
      if (choose) { g.fillStyle = 'rgba(20,16,12,.8)'; g.fillRect(390, 180, 500, 90); g.fillStyle = '#efe6d2'; g.font = 'bold 26px "Nanum Myeongjo", serif'; g.textAlign = 'center'; g.fillText('↑ 높은 길   /   ↓ 낮은 길', 640, 236); g.textAlign = 'left'; }
      if (msgT > 0) { g.fillStyle = 'rgba(20,16,12,.85)'; g.fillRect(340, 600, 600, 46); g.fillStyle = '#efe6d2'; g.textAlign = 'center'; g.font = '19px "Nanum Myeongjo", serif'; g.fillText(msg, 640, 630); g.textAlign = 'left'; }
    }
  }
};
