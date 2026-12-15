// ③ 옥단 미행: 돌담 골목에서 옥단의 뒤를 밟는다 (위에서 내려다본 화면)
import { makeCanvas, banner } from '../minigame.js';
import { loadImage, ready, drawFit } from '../ui.js';

const W = 3000, H = 674;
const TOP = 182, BOT = 458;               // 걸을 수 있는 길의 위·아래 끝
const WALL_T = [0, 150], WALL_B = [490, 674];
const OBST = [
  { x: 520, y: 270, w: 70, h: 54, name: '짚단' }, { x: 1180, y: 380, w: 60, h: 50, name: '돌하르방' },
  { x: 1450, y: 250, w: 90, h: 50, name: '짚단' }, { x: 1780, y: 330, w: 64, h: 64, name: '물허벅' },
  { x: 2330, y: 300, w: 80, h: 56, name: '짚단' }, { x: 2650, y: 250, w: 60, h: 50, name: '돌하르방' }
];
const DOGS = [{ x: 820, y: 200, r: 95 }, { x: 1990, y: 440, r: 95 }];
const PATH = [
  { x: 250, y: 330 }, { x: 640, y: 380, look: true }, { x: 980, y: 300 }, { x: 1320, y: 300, look: true },
  { x: 1650, y: 400 }, { x: 1900, y: 300, look: true }, { x: 2200, y: 380 }, { x: 2520, y: 330, look: true }, { x: 2920, y: 330 }
];
// 돌담 그림자: 담 밑에 띄엄띄엄 진다 (위·아래 번갈아)
const SHADOWS = [];
for (let x = 120; x < 2880; x += 330) {
  SHADOWS.push({ x, y: TOP - 30, w: 170, h: 66 });
  SHADOWS.push({ x: x + 165, y: BOT - 36, w: 170, h: 66 });
}
const ZONES = [{ x: 0, name: '마을 돌담길', wp: 0 }, { x: 1000, name: '밭담 사이', wp: 3 }, { x: 2000, name: '연못가', wp: 6 }];

const inRect = (x, y, r, pad = 0) => x > r.x - pad && x < r.x + r.w + pad && y > r.y - pad && y < r.y + r.h + pad;

export const stealth = {
  info: () => ({
    title: '옥단 미행',
    desc: '물동이를 인 옥단이 어디로 가는지, 들키지 않고 따라간다.',
    how: [
      '옥단이 멈칫하면 곧 뒤를 돌아본다. 돌담 그림자나 짚단 뒤로 숨어라.',
      '그림자 밖에서 옥단의 시야(노란 부채꼴)에 들어가면 의심이 오른다.',
      'Shift 를 누르고 걸으면 느리지만 소리가 나지 않는다. 개 앞을 그냥 지나가면 짖는다.',
      '너무 멀어지면 놓친다. 실패하면 마지막으로 지난 구역부터 다시 한다.'
    ],
    keys: [['방향키/WASD', '이동'], ['Shift', '숨죽여 걷기']],
    grade: '의심이 절반도 차지 않으면 대성공 · 들키지 않고 도착하면 성공'
  }),

  play(ctx) {
    const g = makeCanvas(ctx.root);
    // 정식 그림: 각각 있으면 쓰고 없으면 지금 도형. 옥단 그림(mg_okdan)이 오면 강림도 전투 그림을 줄여 세운다
    const art = { wall: loadImage('mg_stonewall'), dog: loadImage('mg_dog'), okdan: loadImage('mg_okdan'), me: loadImage('char_gangrim_battle'),
      짚단: loadImage('mg_prop_straw'), 돌하르방: loadImage('mg_prop_hareubang'), 물허벅: loadImage('mg_prop_jar') };
    const zone = ctx.persist.zone || 0;
    const z = ZONES[zone];
    const startWp = PATH[z.wp];
    const me = { x: Math.max(80, startWp.x - 170), y: startWp.y };
    const ok = { x: startWp.x, y: startWp.y, wp: z.wp + 1, mode: 'walk', t: 0, face: 0, nextLook: 9 };
    let sus = 0, peak = 0, farT = 0, barkCd = 0, msg = '', msgT = 0, curZone = zone;
    const tell = (0.6 + 0.1 * ctx.stat('wis')) * ctx.ease;
    const say = (t, s = 2) => { msg = t; msgT = s; };
    banner(ctx.root, z.name, 1300);

    ctx.expose({ me, ok, get sus() { return sus; }, get peak() { return peak; }, TOP, BOT, OBST, SHADOWS });
    const startLook = (t = tell) => { if (ok.mode === 'walk') { ok.mode = 'tell'; ok.t = t; } };

    return ctx.loop(dt => {
      // ---- 강림 이동 ----
      const k = ctx.keys, quiet = k.has('shift');
      const sp = quiet ? 92 : 165;
      let dx = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0), dy = (k.has('down') ? 1 : 0) - (k.has('up') ? 1 : 0);
      const moving = dx || dy;
      if (moving) { const l = Math.hypot(dx, dy); dx /= l; dy /= l; }
      const nx = Math.max(20, Math.min(W - 20, me.x + dx * sp * dt));
      if (!OBST.some(o => inRect(nx, me.y, o, 12))) me.x = nx;
      const ny = Math.max(TOP, Math.min(BOT, me.y + dy * sp * dt));
      if (!OBST.some(o => inRect(me.x, ny, o, 12))) me.y = ny;

      // 구역 기록
      for (let i = ZONES.length - 1; i > curZone; i--) if (me.x > ZONES[i].x + 60) { curZone = i; ctx.persist.zone = i; banner(ctx.root, ZONES[i].name, 1300); break; }

      // ---- 개 ----
      barkCd -= dt;
      if (moving && !quiet && barkCd <= 0 && DOGS.some(d => Math.hypot(me.x - d.x, me.y - d.y) < d.r)) {
        barkCd = 4; ctx.sfx('bark'); say('멍! 멍! 개가 짖는다!'); startLook(0.5 * ctx.ease);
      }

      // ---- 옥단 ----
      ok.nextLook -= dt;
      if (ok.mode === 'walk') {
        const tgt = PATH[ok.wp];
        if (!tgt) return finish();
        const ddx = tgt.x - ok.x, ddy = tgt.y - ok.y, d = Math.hypot(ddx, ddy);
        ok.face = Math.atan2(ddy, ddx);
        const v = 72 * dt;
        if (d <= v) {
          ok.x = tgt.x; ok.y = tgt.y; ok.wp++;
          if (tgt.look) startLook();
          if (!PATH[ok.wp]) return finish();
        } else { ok.x += (ddx / d) * v; ok.y += (ddy / d) * v; }
        if (ok.nextLook <= 0 && ok.mode === 'walk') { ok.nextLook = 8 + Math.random() * 5; startLook(); }
      } else if (ok.mode === 'tell') {
        ok.t -= dt;
        if (ok.t <= 0) { ok.mode = 'look'; ok.t = 1.9; ctx.sfx('alert'); }
      } else if (ok.mode === 'look') {
        ok.t -= dt;
        if (ok.t <= 0) { ok.mode = 'walk'; ok.nextLook = 7 + Math.random() * 5; }
      }

      // ---- 의심 ----
      const inShadow = SHADOWS.some(s => inRect(me.x, me.y, s)) || OBST.some(o => inRect(me.x, me.y, o, 34));
      const dist = Math.hypot(me.x - ok.x, me.y - ok.y);
      let gain = 0;
      if (ok.mode === 'look' && !inShadow) {
        const back = ok.face + Math.PI;
        let a = Math.atan2(me.y - ok.y, me.x - ok.x) - back;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        if (dist < 280 && Math.abs(a) < 0.68) gain += 75 / (ctx.easy ? 1.6 : 1);
      }
      if (dist < 70 && moving && !quiet) { gain += 40; if (msgT <= 0) say('발소리가 너무 가깝다!', 1.2); }
      if (ctx.elapsed < 5) gain = 0; // 처음 5초는 봐준다
      sus = gain ? Math.min(100, sus + gain * dt) : Math.max(0, sus - 12 * dt);
      peak = Math.max(peak, sus);
      if (sus >= 100) { say('옥단: 누, 누구요?! …나리?'); draw(); ctx.sfx('bad'); return 'fail'; }

      if (dist > 380) { farT += dt; if (msgT <= 0) say('놓치겠다! 서두르자.', 1.2); } else farT = 0;
      if (farT > 1.8 * ctx.ease) { say('옥단이 모퉁이를 돌아 사라졌다…'); draw(); ctx.sfx('bad'); return 'fail'; }
      msgT -= dt;
      draw();

      function draw() {
        const cam = Math.max(0, Math.min(W - 1280, me.x - 420));
        g.save();
        g.fillStyle = '#d9cdb2'; g.fillRect(0, 0, 1280, H);
        g.translate(-cam, 0);
        // 길
        g.fillStyle = '#c9b48d'; g.fillRect(cam, TOP - 30, 1280, BOT - TOP + 60);
        // 돌담
        for (const [y0, y1] of [WALL_T, WALL_B]) {
          if (ready(art.wall)) {
            const ww = (y1 - y0) * art.wall.naturalWidth / art.wall.naturalHeight;
            g.fillStyle = '#3e3a35'; g.fillRect(cam, y0, 1280, y1 - y0);
            for (let x = Math.floor(cam / ww) * ww; x < cam + 1300; x += ww - 2) g.drawImage(art.wall, x, y0, ww, y1 - y0);
            continue;
          }
          g.fillStyle = '#3e3a35'; g.fillRect(cam, y0 + (y0 ? 0 : 0), 1280, y1 - y0);
          g.fillStyle = '#58524a';
          for (let x = Math.floor(cam / 46) * 46; x < cam + 1300; x += 46) for (let y = y0 + 6; y < y1 - 6; y += 30) {
            g.beginPath(); g.ellipse(x + ((y / 30) % 2) * 20, y + 10, 19, 11, 0, 0, Math.PI * 2); g.fill();
          }
        }
        // 그림자
        g.fillStyle = 'rgba(30,26,22,.38)';
        for (const s of SHADOWS) { g.beginPath(); g.ellipse(s.x + s.w / 2, s.y + s.h / 2, s.w / 2 + 6, s.h / 2 + 4, 0, 0, Math.PI * 2); g.fill(); }
        for (const o of OBST) { g.beginPath(); g.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w / 2 + 34, o.h / 2 + 34, 0, 0, Math.PI * 2); g.fill(); }
        // 구역 표시
        g.fillStyle = 'rgba(29,26,22,.5)'; g.font = '18px "Nanum Myeongjo", serif';
        for (const zz of ZONES) if (zz.x) { g.fillRect(zz.x, TOP - 30, 3, BOT - TOP + 60); g.fillText(zz.name, zz.x + 8, TOP - 8); }
        g.fillStyle = '#4c6a8a'; g.fillRect(2880, TOP - 30, 120, BOT - TOP + 60);
        g.fillStyle = '#efe6d2'; g.fillText('주천강 연못', 2890, 330);
        // 장애물
        for (const o of OBST) {
          if (!drawFit(g, art[o.name], o.x + o.w / 2, o.y + o.h + 6, o.h * 1.5)) {
            g.fillStyle = o.name === '짚단' ? '#b8913f' : o.name === '물허벅' ? '#7a4d2e' : '#55524c';
            g.fillRect(o.x, o.y, o.w, o.h);
          }
          g.fillStyle = '#1d1a16'; g.font = '14px "Nanum Myeongjo", serif'; g.fillText(o.name, o.x + 4, o.y - 4);
        }
        // 개
        for (const d of DOGS) {
          g.strokeStyle = 'rgba(168,56,42,.35)'; g.setLineDash([6, 6]); g.beginPath(); g.arc(d.x, d.y, d.r, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
          if (!drawFit(g, art.dog, d.x, d.y + 16, 48)) { g.fillStyle = '#6b4a2a'; g.beginPath(); g.ellipse(d.x, d.y, 20, 12, 0, 0, Math.PI * 2); g.fill(); }
          g.fillStyle = '#1d1a16'; g.fillText('개', d.x - 6, d.y - 18);
        }
        // 옥단의 시야
        if (ok.mode !== 'walk') {
          const back = ok.face + Math.PI;
          g.fillStyle = ok.mode === 'look' ? 'rgba(243,200,90,.45)' : 'rgba(243,200,90,.15)';
          g.beginPath(); g.moveTo(ok.x, ok.y); g.arc(ok.x, ok.y, 280, back - 0.68, back + 0.68); g.closePath(); g.fill();
        }
        // 옥단
        // 옥단 그림은 오른쪽을 보고 걷는다. 뒤돌아볼 때(look)는 좌우를 뒤집는다
        const okFlip = ok.mode === 'look' ? Math.cos(ok.face) > 0 : Math.cos(ok.face) < 0;
        if (!drawFit(g, art.okdan, ok.x, ok.y + 16, 78, okFlip)) {
          g.fillStyle = '#a8382a'; g.beginPath(); g.arc(ok.x, ok.y, 15, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#7a4d2e'; g.beginPath(); g.arc(ok.x, ok.y - 4, 8, 0, Math.PI * 2); g.fill();
        }
        g.fillStyle = '#1d1a16'; g.font = '16px "Nanum Myeongjo", serif'; g.fillText('옥단', ok.x - 16, ok.y + 34);
        if (ok.mode === 'tell') { g.font = 'bold 30px serif'; g.fillStyle = '#a8382a'; g.fillText('…', ok.x - 12, ok.y - 26); }
        if (ok.mode === 'look') { g.font = 'bold 30px serif'; g.fillStyle = '#a8382a'; g.fillText('?', ok.x - 7, ok.y - 26); }
        // 강림
        g.fillStyle = inShadow ? '#3b4d6b' : '#2c3e5c';
        g.globalAlpha = inShadow ? 0.65 : 1;
        if (!(ready(art.okdan) && drawFit(g, art.me, me.x, me.y + 16, 70))) { g.beginPath(); g.arc(me.x, me.y, 13, 0, Math.PI * 2); g.fill(); }
        g.globalAlpha = 1;
        g.fillStyle = '#1d1a16'; g.fillText('강림', me.x - 16, me.y + 32);
        g.restore();
        // HUD
        g.fillStyle = 'rgba(239,230,210,.92)'; g.fillRect(20, 20, 330, 58);
        g.fillStyle = '#1d1a16'; g.font = '18px "Nanum Myeongjo", serif'; g.fillText('의심', 32, 55);
        g.fillStyle = '#b9ad94'; g.fillRect(84, 38, 250, 22);
        g.fillStyle = sus > 60 ? '#a8382a' : '#b08a3e'; g.fillRect(84, 38, 2.5 * sus, 22);
        g.fillStyle = 'rgba(239,230,210,.92)'; g.fillRect(940, 20, 320, 58);
        g.fillStyle = '#1d1a16'; g.fillText(`${ZONES[curZone].name} · 거리 ${dist > 380 ? '멀다!' : dist > 260 ? '조금 멀다' : '알맞다'}`, 956, 55);
        if (inShadow) { g.fillStyle = '#2c3e5c'; g.fillText('그림자 속', 32, 108); }
        if (msgT > 0) {
          g.fillStyle = 'rgba(20,16,12,.8)'; g.fillRect(340, 590, 600, 50);
          g.fillStyle = '#efe6d2'; g.font = '20px "Nanum Myeongjo", serif'; g.textAlign = 'center'; g.fillText(msg, 640, 622); g.textAlign = 'left';
        }
      }
    });

    function finish() {
      ctx.persist.zone = 0;
      return peak < 50 ? 'great' : 'good';
    }
  }
};
