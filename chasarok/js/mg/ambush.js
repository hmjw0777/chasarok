// ⑧ 행차 매복 (도트 · 옆모습 · 밤): 고갯길 위 갈대숲에 엎드려 염라의 행렬을 지켜본다
// 가마가 셋, 대왕은 하나에만 타고 있다. 행렬을 읽고 고른다: 귀졸이 고개를 숙이는 가마, 가마꾼이 여섯인 가마,
// 휘장이 펄럭일 때 일월 문양이 비치는 가마. (이원사자를 도왔으면: 검은 술이 달린 가마)
// 오랏줄은 한 번만 던진다. 고른 가마가 바로 앞에 오고, 횃불이 갈대숲을 비추지 않는 때를 골라 Space · 클릭.
import { makeCanvas } from '../minigame.js';
import { paletteLUT, lightPass } from './pixel.js';
import { frames } from './market.js';

const BW = 320, BH = 168, S = 4;
const ROAD = 118, ME = 160, SPEED = 18;
const C = {
  sky: '#1c1a28', skyR: '#6b1f24', hill: '#100f19', hillL: '#2a2838', road: '#625352', roadD: '#3f3d52',
  reed: '#4a3a22', reedL: '#824b33', ink: '#07060a', red: '#b23a26', redD: '#6b1f24', gold: '#f0b358', paper: '#c8c1c4',
  wood: '#5c3533', flame: '#fcd47c', flameW: '#fbe7a5', black: '#07060a', white: '#c8c1c4'
};

export const ambush = {
  info: s => ({
    title: '행차 매복',
    desc: '고갯길 위 갈대숲. 염라대왕의 행렬이 발아래로 지나간다.',
    how: [
      '가마 셋(가 · 나 · 다) 중 하나에 대왕이 탔다. 위쪽 ‘가마 장부’에 본 것이 저절로 적힌다.',
      '칸이 모두 ●로 찬 가마가 대왕의 가마다. 오랏줄은 늘 강림 바로 앞의 과녁(네모)으로 날아간다. 그 가마가 과녁 안에 들어오면 Space(또는 클릭). 기회는 한 번.',
      '화면 아래가 붉게 “횃불이 비춘다”일 때 던지면 들킨다. 꺼지면 던진다.'
    ],
    keys: [['Space · 클릭', '오랏줄 던지기 (한 번)']],
    grade: '대왕의 가마가 한가운데 왔을 때 들키지 않고 던지면 대성공 · 대왕의 가마에 던지면 성공'
  }),

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
    const b = buf.getContext('2d', { willReadFrequently: true }); b.imageSmoothingEnabled = false;
    const lut = paletteLUT();
    const font = s => `700 ${s}px "Nanum Myeongjo", serif`;
    const hint = ctx.has(ctx.p.hintIf || { flag: 'iwon_ally' });
    const zone = 9 * (ctx.easy ? 1.4 : 1) + ctx.stat('str') * 0.3;   // 바로 앞으로 치는 폭

    // 가마 셋: 진짜 하나 + 가짜 둘. 가짜는 표 셋 중 하나만 맞는다
    const looks = [
      { real: true, bearers: 6, tassel: 'black', emblem: true },
      { real: false, bearers: 6, tassel: hint ? 'red' : 'black', emblem: false },
      { real: false, bearers: 4, tassel: hint ? 'white' : 'red', emblem: false }
    ].sort(() => Math.random() - 0.5);
    if (!hint) looks.forEach(l => { if (!l.real) l.tassel = Math.random() < 0.5 ? 'black' : 'red'; });

    const guardFr = frames({ robe: 'guard', head: 'gat', ribbon: 'none', carry: 'none' });
    const bearerFr = frames({ robe: 'stone', head: 'towel', ribbon: 'none', carry: 'none' });
    // 행렬 (x 는 행렬 안에서의 자리, 왼쪽으로 걷는다)
    const units = [];
    const add = (type, off, extra = {}) => units.push({ type, off, ...extra });
    add('flag', 0); add('torch', 18); add('guard', 34);
    let off = 58;
    looks.forEach((l, i) => { add('kago', off, { look: l, flut: 2 + Math.random() * 3, name: '가나다'[i], seen: { bow: null, six: null, emblem: null, black: null }, onT: 0 }); off += l.bearers === 6 ? 62 : 52; add('torch', off, { ph: i * 2.1 }); add('guard', off + 16); off += 40; });
    add('torch', off, { ph: 5 }); add('guard', off + 16);
    const len = off + 30;
    let shift = -BW + 60, t = 0, rope = null, ending = null, msg = '', msgT = 0, aim = null;
    const say = (s, d = 2.2) => { msg = s; msgT = d; };
    const ux = u => u.off - shift;       // 판 위의 x
    units.filter(u => u.type === 'torch').forEach((u, i) => { u.look = 0; u.next = 3 + i * 2.3 + Math.random() * 2; });
    say(hint ? '이원사자의 귀띔: 대왕의 가마엔 검은 술이 달렸다.' : '가마가 셋… 어느 가마일까. 잘 지켜보라.', 3);

    function throwRope() {
      if (rope || ending) return;
      const k = units.filter(u => u.type === 'kago').map(u => ({ u, d: ux(u) + 20 - ME })).sort((a, c) => Math.abs(a.d) - Math.abs(c.d))[0];
      const spotted = units.some(u => u.type === 'torch' && u.look > 0.3 && Math.abs(ux(u) - ME) < 90);
      rope = { t: 0, x: ME, k, spotted };   // 줄은 늘 과녁으로 날아간다
      ctx.sfx('rope');
    }
    function resolve() {
      const { k, spotted } = rope;
      if (spotted) return end('fail', '횃불이 갈대숲을 비추고 있었다! — “산 놈이 숨어 있다!”');
      if (!k || Math.abs(k.d) > zone) return end('fail', '오랏줄이 허공을 갈랐다. 귀졸들이 돌아본다!');
      if (!k.u.look.real) return end('fail', '빈 가마다! 휘장 안에는 아무도 없었다.');
      ctx.sfx('success');
      return end(Math.abs(k.d) <= zone * 0.45 ? 'great' : 'good', '오랏줄이 대왕의 가마 기둥을 휘감았다!');
    }
    function end(res, text) { ending = { t: 2.4, res }; say(text, 2.6); if (res === 'fail') ctx.sfx('alert'); }

    ctx.onKey(k => { if (k === 'space') throwRope(); });
    g.canvas.addEventListener('pointerdown', () => throwRope());
    g.canvas.addEventListener('pointermove', e => { const r = g.canvas.getBoundingClientRect(); aim = (e.clientX - r.left) / r.width * BW; });

    ctx.expose({ get shift() { return shift; }, units, looks, zone, throwRope, get rope() { return rope; }, ux, setShift(v) { shift = v; } });

    return ctx.loop(dt => {
      t += dt; msgT -= dt;
      if (ending) { ending.t -= dt; draw(); return ending.t <= 0 ? ending.res : undefined; }
      shift += SPEED * (ctx.easy ? 0.85 : 1) * dt;
      for (const u of units) {
        if (u.type === 'torch') {   // 가끔 돌아서서 횃불을 갈대숲 쪽으로 쳐든다
          u.next -= dt;
          if (u.next <= 0 && u.look === 0) { u.look = 0.01; u.dur = 1.8; }
          if (u.look > 0) { u.dur -= dt; u.look = Math.min(1, u.look + dt * 3); if (u.dur <= 0) { u.look = 0; u.next = 4 + Math.random() * 3; } }
        }
        if (u.type === 'kago') {
          u.flut -= dt; if (u.flut <= 0) { u.flut = 2.5 + Math.random() * 2.5; u.flutT = 0.9; }
          if (u.flutT > 0) u.flutT -= dt;
          // 가마 장부: 화면에 보이는 동안 본 것을 적는다 (● 맞다 · ✕ 아니다)
          const x = ux(u), on = x > 0 && x < BW - 40;
          if (on) {
            u.onT += dt;
            const sn = u.seen, l = u.look;
            if (sn.six === null) sn.six = l.bearers === 6;
            if (hint && sn.black === null) sn.black = l.tassel === 'black';
            if (u.flutT > 0.3 && !sn.emblem) sn.emblem = l.emblem;
            if (l.real && !sn.bow && units.some(gd => (gd.type === 'guard' || gd.type === 'torch') && nearReal(gd) && ux(gd) > 0 && ux(gd) < BW)) sn.bow = true;
            if (!l.real && u.onT > 6) sn.bow = false;
          }
        }
      }
      if (rope) { rope.t += dt; if (rope.t >= 0.45) return void resolve(); }
      if (shift > len + 10 && !rope) end('fail', '머뭇거리는 사이 행렬이 고개를 넘어가 버렸다.');
      draw();
    });

    // ---------- 그리기 ----------
    function draw() {
      // 하늘 · 산
      for (let y = 0; y < 60; y++) { b.fillStyle = y < 14 ? C.skyR : C.sky; b.fillRect(0, y, BW, 1); }
      b.fillStyle = C.hillL; for (let x = 0; x < BW; x++) { const h = 36 + Math.sin(x * 0.03) * 8 + Math.sin(x * 0.11) * 3; b.fillRect(x, h, 1, 70); }
      b.fillStyle = C.hill; for (let x = 0; x < BW; x++) { const h = 58 + Math.sin(x * 0.05 + 2) * 6; b.fillRect(x, h, 1, 70); }
      b.fillStyle = C.road; b.fillRect(0, ROAD - 8, BW, 14); b.fillStyle = C.roadD; b.fillRect(0, ROAD + 6, BW, 3);
      for (let x = (-shift * 0) % 9; x < BW; x += 9) { b.fillStyle = C.roadD; b.fillRect(x, ROAD - 4 + (x % 3), 2, 1); }

      const lights = [];
      // 행렬
      for (const u of units) {
        const x = Math.round(ux(u)); if (x < -60 || x > BW + 40) continue;
        if (u.type === 'flag') { b.fillStyle = C.wood; b.fillRect(x + 6, ROAD - 40, 1, 40); b.fillStyle = C.red; b.fillRect(x + 7, ROAD - 40, 9, 12); b.drawImage(guardFr.l[Math.floor(t * 3) % 2], x, ROAD - 19); }
        if (u.type === 'guard') { const bow = nearReal(u) ? 2 : 0; b.fillStyle = C.wood; b.fillRect(x + 1, ROAD - 30, 1, 28); b.fillStyle = C.paper; b.fillRect(x, ROAD - 32, 3, 2); b.drawImage(guardFr.l[Math.floor(t * 3) % 2], x, ROAD - 19 + bow); }
        if (u.type === 'torch') {
          const up = u.look > 0.3, fr = up ? guardFr.r[0] : guardFr.l[Math.floor(t * 3) % 2];
          const tx = x + (up ? 9 : 2), ty = ROAD - (up ? 30 : 24);
          b.drawImage(fr, x, ROAD - 19 + (nearReal(u) ? 2 : 0));
          b.fillStyle = C.wood; b.fillRect(tx, ty, 1, 8);
          u.fx = tx; u.fy = ty - 2;
          lights.push(up ? { x: tx + 10, y: ty + 30, r: 80, i: 1.1, warm: 1, sq: 0.8 } : { x: tx, y: ty, r: 38, i: 1, warm: 1 });
        }
        if (u.type === 'kago') drawKago(u, x, lights);
      }
      // 오랏줄
      if (rope) {
        const k = Math.min(1, rope.t / 0.45), sx = ME, sy = 136, ex = rope.x, ey = ROAD - 22;
        b.fillStyle = C.gold;
        for (let i = 0; i <= 20 * k; i++) { const p = i / 20; b.fillRect(Math.round(sx + (ex - sx) * p - Math.sin(p * Math.PI) * 10), Math.round(sy + (ey - sy) * p), 1, 1); }
      }
      // 앞쪽 갈대숲 + 강림
      b.fillStyle = C.ink; b.fillRect(0, 134, BW, 34);
      for (let x = 0; x < BW; x += 2) {
        const sway = Math.round(Math.sin(t * 2 + x * 0.3) * 1.5), h = 14 + ((x * 37) % 11);
        b.fillStyle = (x % 6) ? C.reed : C.reedL; b.fillRect(x + sway, 136 - h + 10, 1, h);
        if (x % 8 === 0) { b.fillStyle = C.reedL; b.fillRect(x + sway - 1, 136 - h + 9, 3, 2); }
      }
      b.fillStyle = C.ink; b.fillRect(ME - 6, 138, 13, 2); b.fillRect(ME - 3, 135, 7, 3);   // 갓
      b.fillStyle = '#1c1a28'; b.fillRect(ME - 4, 140, 9, 8);
      lights.push({ x: 300, y: 10, r: 140, i: 0.12, warm: 0 });   // 달빛
      lightPass(b, BW, BH, lights, lut, 0.3);
      // 과녁 + 오랏줄이 날아갈 길 (빛과 상관없이 늘 보이게 맨 위에)
      if (!rope && !ending) {
        const inZone = units.find(u => u.type === 'kago' && Math.abs(ux(u) + 20 - ME) <= zone);
        const sx = ME, sy = 136, ex = ME, ey = ROAD - 22;
        b.fillStyle = inZone ? C.gold : '#7f6f68';
        for (let i = 2; i < 20; i += 2) { const p = i / 20; b.fillRect(Math.round(sx + (ex - sx) * p - Math.sin(p * Math.PI) * 10), Math.round(sy + (ey - sy) * p), 1, 1); }
        const w = Math.round(zone), h = 14, cy = ey;
        b.fillStyle = inZone ? C.gold : C.paper;
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dy]) => { const x = ME + dx * w, y = cy + dy * h; b.fillRect(dx < 0 ? x : x - 3, y, 4, 1); b.fillRect(x, dy < 0 ? y : y - 3, 1, 4); });
        b.fillRect(ME, cy, 1, 1);
      }
      // 불꽃 · 문양 (빛 위에)
      for (const u of units) if (u.type === 'torch' && u.fx != null && ux(u) > -40 && ux(u) < BW + 20) { b.fillStyle = C.flame; b.fillRect(u.fx - 1, u.fy - 1, 3, 3); b.fillStyle = C.flameW; b.fillRect(u.fx, u.fy - 2, 1, 2); }
      for (const u of units) if (u.type === 'kago' && u.flutT > 0 && u.look.emblem) { const x = Math.round(ux(u)); b.fillStyle = C.gold; b.fillRect(x + 15, ROAD - 33, 3, 3); b.fillStyle = C.paper; b.fillRect(x + 21, ROAD - 33, 3, 3); }

      g.drawImage(buf, 0, 0, BW * S, BH * S);
      hud();
    }
    function nearReal(u) { return units.some(k => k.type === 'kago' && k.look.real && Math.abs(ux(k) + 20 - ux(u)) < 46) && Math.sin(t * 2.2 + u.off) > 0.2; }
    function drawKago(u, x, lights) {
      const l = u.look, n = l.bearers / 2, bob = Math.round(Math.sin(t * 6) * 0.6);
      // 가마꾼 (앞 n · 뒤 n)
      for (let i = 0; i < n; i++) { b.drawImage(bearerFr.l[Math.floor(t * 3 + i) % 2], x - 6 - i * 6, ROAD - 19); b.drawImage(bearerFr.l[Math.floor(t * 3 + i + 1) % 2], x + 30 + i * 6, ROAD - 19); }
      b.fillStyle = C.wood; b.fillRect(x - 8 - (n - 1) * 6, ROAD - 14 + bob, 52 + (n - 1) * 12, 1);   // 가마채
      // 가마 몸
      const y0 = ROAD - 38 + bob;
      b.fillStyle = C.redD; b.fillRect(x + 6, y0 + 6, 28, 20);
      b.fillStyle = C.red; b.fillRect(x + 4, y0 + 2, 32, 4); b.fillRect(x + 2, y0 + 4, 36, 2);   // 지붕
      b.fillStyle = C.gold; b.fillRect(x + 18, y0, 4, 2);
      // 휘장: 펄럭이면 안이 보인다
      if (u.flutT > 0) { b.fillStyle = C.ink; b.fillRect(x + 12, y0 + 8, 16, 12); }
      else { b.fillStyle = C.paper; b.fillRect(x + 12, y0 + 8, 16, 14); b.fillStyle = '#7f6f68'; for (let i = 0; i < 16; i += 3) b.fillRect(x + 12 + i, y0 + 8, 1, 14); }
      // 술
      b.fillStyle = C.gold; b.fillRect(x + 3, y0 + 5, 2, 1); b.fillRect(x + 35, y0 + 5, 2, 1);   // 매듭
      b.fillStyle = l.tassel === 'black' ? '#1c1a28' : C[l.tassel]; b.fillRect(x + 3, y0 + 6, 2, 8); b.fillRect(x + 35, y0 + 6, 2, 8);
      lights.push({ x: x + 20, y: y0 + 12, r: 30, i: 0.6, warm: 1 });   // 가마 등롱
    }

    function hud() {
      const watched = units.some(u => u.type === 'torch' && u.look > 0.3 && Math.abs(ux(u) - ME) < 90);
      const kagos = units.filter(u => u.type === 'kago');
      // 가마 이름표 (가마 위)
      g.font = font(20); g.textAlign = 'center';
      for (const u of kagos) { const x = (ux(u) + 20) * S; if (x < -40 || x > 1320) continue; g.fillStyle = 'rgba(236,228,208,.92)'; g.fillRect(x - 16, (ROAD - 50) * S - 22, 32, 30); g.fillStyle = '#1c1a28'; g.fillText(u.name, x, (ROAD - 50) * S); }
      g.textAlign = 'left';
      // 가마 장부: 가마마다 본 것
      const rows = [['bow', '귀졸이 고개 숙임'], ['six', '가마꾼 여섯'], ['emblem', '휘장 속 일월 문양'], ...(hint ? [['black', '검은 술']] : [])];
      kagos.forEach((u, i) => {
        const x0 = 20 + i * 300, h = 44 + rows.length * 24, full = rows.every(([k]) => u.seen[k] === true);
        g.fillStyle = 'rgba(7,6,10,.8)'; g.fillRect(x0, 16, 288, h);
        if (full) { g.strokeStyle = '#f0b358'; g.lineWidth = 3; g.strokeRect(x0 + 1.5, 17.5, 285, h - 3); }
        g.fillStyle = full ? '#f0b358' : '#ece4d0'; g.font = font(18); g.fillText(`가마 「${u.name}」` + (full ? ' — 대왕이다!' : ''), x0 + 14, 42);
        g.font = font(15);
        rows.forEach(([k, label], j) => {
          const v = u.seen[k], y = 68 + j * 24;
          g.fillStyle = v === true ? '#f0b358' : v === false ? '#7f6f68' : '#4f5f8a'; g.fillText(v === true ? '●' : v === false ? '✕' : '?', x0 + 16, y);
          g.fillStyle = v === false ? '#7f6f68' : '#ece4d0'; g.fillText(label, x0 + 40, y);
        });
      });
      // 아래: 지금 던질 수 있나
      if (!ending && !rope) {
        const inZone = kagos.find(u => Math.abs(ux(u) + 20 - ME) <= zone);
        const text = watched ? '횃불이 갈대숲을 비춘다 — 지금 던지면 들킨다!' : inZone ? `지금 던지면 가마 「${inZone.name}」 — [Space · 클릭]` : '가마가 과녁(네모 표시) 안에 들어오면 던져라';
        g.font = font(20); const w = g.measureText(text).width + 50;
        g.fillStyle = watched ? 'rgba(178,58,38,.92)' : inZone ? 'rgba(127,54,27,.92)' : 'rgba(7,6,10,.7)';
        g.fillRect(640 - w / 2, 616, w, 42);
        g.fillStyle = '#ece4d0'; g.textAlign = 'center'; g.fillText(text, 640, 644); g.textAlign = 'left';
      }
      if (msgT > 0 && msg) {
        g.font = font(20); const w = g.measureText(msg).width + 50;
        g.fillStyle = 'rgba(107,31,36,.92)'; g.fillRect(640 - w / 2, 190, w, 44);
        g.fillStyle = '#ece4d0'; g.textAlign = 'center'; g.fillText(msg, 640, 219); g.textAlign = 'left';
      }
    }
  }
};
