// 전투 연출: 기술과 공격의 움직임을 무대 위 캔버스 한 장에 그린다.
// config.json 의 fxTextures 에 적힌 그림(assets/fx/*.webp, Gemini · 12-17)을 불러 쓰고,
// 적혀 있지 않거나 아직 못 불러왔으면 붓 느낌으로 직접 그린다(예전 임시본).
// 그림: fx_slash 먹 베기 · fx_splat 먹물 튀김 · fx_rope_line / fx_rope_coil 오랏줄 · fx_talisman 퇴마 부적 · fx_redseal 적패지
//       fx_flame 불기둥 · fx_flame_wave 바닥 불길 · fx_shout 일갈 파동 · fx_spark 금빛 불티 · fx_claw 손톱 자국 · fx_mist 저주 안개
// 연출 함수는 '맞는 순간'에 끝나는 Promise를 돌려준다. 그 뒤 사라지는 부분은 혼자 이어서 그린다.
import { fast, setImage } from './ui.js';
import { data } from './state.js';

const W = 1280, H = 720;
const INK = '#17120e', RED = '#a8382a', PAPER = '#ecdfbd';
let cv = null, cx = null, list = [], raf = 0;

// ---------- 그림(있으면) ----------
const tex = {};
export function preloadFx() {
  for (const n of data.config.fxTextures || []) {
    if (n in tex) continue;
    tex[n] = null;
    const im = new Image();
    im.onload = () => { tex[n] = im; };
    im.onerror = () => { if (!im.src.endsWith('.png')) im.src = `assets/fx/${n}.png`; }; // 예전 png 도 받는다
    im.src = `assets/fx/${n}.webp`;
  }
}

// ---------- 틀 ----------
const spd = () => (fast.on ? 0.55 : 1);
const sleep = ms => new Promise(r => setTimeout(r, ms * spd()));
const ease = t => 1 - (1 - t) ** 3;
const clamp01 = t => Math.max(0, Math.min(1, t));
const rnd = (a, b) => a + Math.random() * (b - a);

function layer() {
  const st = document.querySelector('#stage');
  if (!cv || !cv.isConnected) {
    cv = document.createElement('canvas');
    cv.id = 'fx-layer';
    cv.width = W; cv.height = H;
    st.appendChild(cv);
    cx = cv.getContext('2d');
  }
  return cx;
}
function frame(now) {
  cx.clearRect(0, 0, W, H);
  list = list.filter(f => {
    cx.save();
    const keep = f.draw(cx, (now - f.t0) / f.k) !== false;
    cx.restore();
    return keep;
  });
  raf = list.length ? requestAnimationFrame(frame) : 0;
  if (!raf) cx.clearRect(0, 0, W, H);
}
function add(draw) {
  layer();
  list.push({ draw, t0: performance.now(), k: spd() });
  if (!raf) raf = requestAnimationFrame(frame);
}
export function clearFx() { list = []; if (cx) cx.clearRect(0, 0, W, H); }

// 화면 요소의 위치를 무대 좌표(1280×720)로
export function spot(node, fy = 0.5) {
  if (!node) return { x: W / 2, y: H / 2, w: 200, h: 200 };
  const s = document.querySelector('#stage').getBoundingClientRect(), k = s.width / W;
  const r = node.getBoundingClientRect();
  return { x: (r.left - s.left + r.width / 2) / k, y: (r.top - s.top + r.height * fy) / k, w: r.width / k, h: r.height / k };
}

// ---------- 붓 도구 ----------
// a→b 곡선 위의 점들 (bend: 곡선이 휘는 정도, +면 진행 방향 왼쪽)
function curve(a, b, bend = 0, n = 48) {
  const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
  const c = { x: (a.x + b.x) / 2 - (dy / L) * bend, y: (a.y + b.y) / 2 + (dx / L) * bend };
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    pts.push({ x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y, j: Math.random() });
  }
  return pts;
}
// 끝이 가늘어지는 붓 획. p: 그려진 비율(0~1)
function brush(c, pts, p, width, color = INK, alpha = 1) {
  const n = Math.max(2, Math.round((pts.length - 1) * clamp01(p)) + 1);
  c.globalAlpha = alpha;
  c.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const u = i / (pts.length - 1);
    const r = width * Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.95)), 0.55) * (0.85 + 0.3 * pts[i].j);
    c.beginPath(); c.arc(pts[i].x, pts[i].y, Math.max(0.6, r), 0, 7); c.fill();
  }
  // 마른 붓 결
  c.globalAlpha = alpha * 0.5;
  c.strokeStyle = color; c.lineWidth = 1.2;
  for (const off of [-1, 1]) {
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[i];
      const nx = -(q.y - o.y), ny = q.x - o.x, L = Math.hypot(nx, ny) || 1;
      const x = o.x + (nx / L) * width * 1.15 * off, y = o.y + (ny / L) * width * 1.15 * off;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  }
  c.globalAlpha = 1;
}
// 그림으로 된 획을 a→b 방향으로 펼쳐 그린다(p만큼 드러냄)
function drawStrip(c, im, a, b, p, thick, alpha) {
  const ang = Math.atan2(b.y - a.y, b.x - a.x), L = Math.hypot(b.x - a.x, b.y - a.y) * 1.2;
  const h = Math.max(thick, (L * im.height) / im.width * 1.5);
  c.globalAlpha = alpha;
  halo(c);
  c.translate((a.x + b.x) / 2, (a.y + b.y) / 2);
  c.rotate(ang);
  c.beginPath(); c.rect(-L / 2, -h, L * clamp01(p), h * 2); c.clip();
  c.drawImage(im, -L / 2, -h / 2, L, h);
}
// 먹 그림 둘레의 옅은 한지빛 번짐: 전투 배경이 어두워 먹만으로는 묻히므로
function halo(c, k = 1) { c.shadowColor = `rgba(236,223,189,${0.75 * k})`; c.shadowBlur = 14; }
// 그림을 한 가지 색으로 물들인 사본(붉은 손톱 자국 등). 한 번 만들면 다시 쓴다.
const tinted = {};
function tint(name, color) {
  const key = name + color, im = tex[name];
  if (!im) return null;
  if (tinted[key]) return tinted[key];
  const c = document.createElement('canvas');
  c.width = im.width; c.height = im.height;
  const g = c.getContext('2d');
  g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = color; g.globalAlpha = 0.85; g.fillRect(0, 0, c.width, c.height);
  return (tinted[key] = c);
}
// 그림을 점들(pts)을 따라 휘어 그린다: 그림을 가로로 잘게 나눠 마디마다 돌려 붙인다(날아가는 오랏줄)
function bendStrip(c, im, pts, n, thick, sagFn) {
  const L = pts.length - 1;
  for (let i = 0; i < n - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const ay = a.y + sagFn(i / L), by = b.y + sagFn((i + 1) / L);
    const len = Math.hypot(b.x - a.x, by - ay) + 1.5;
    const sx = (i / L) * im.width, sw = im.width / L + 1;
    c.save();
    c.translate(a.x, ay); c.rotate(Math.atan2(by - ay, b.x - a.x));
    c.drawImage(im, sx, 0, sw, im.height, 0, -thick / 2, len, thick);
    c.restore();
  }
}

// 먹물 튀김
function splatter(x, y, { n = 16, r = 70, color = INK, size = 7, life = 650 } = {}) {
  const im = tex.fx_splat;
  const dots = Array.from({ length: n }, () => ({ a: rnd(0, 6.28), d: r * rnd(0.25, 1.1), s: size * rnd(0.3, 1.2) }));
  const rot = rnd(0, 6.28);
  add((c, t) => {
    const p = ease(clamp01(t / 160)), fade = 1 - clamp01((t - life * 0.5) / (life * 0.5));
    if (fade <= 0) return false;
    c.globalAlpha = fade;
    if (im) {
      const s = r * 2.4 * (0.6 + 0.4 * p);
      c.translate(x, y); c.rotate(rot);
      if (color === INK) halo(c, 0.8);
      c.drawImage(im, -s / 2, -s / 2, s, s);
      return;
    }
    c.fillStyle = color;
    for (const o of dots) { c.beginPath(); c.arc(x + Math.cos(o.a) * o.d * p, y + Math.sin(o.a) * o.d * p, o.s, 0, 7); c.fill(); }
  });
}
// 둥글게 퍼지는 빛
function glow(x, y, { r = 120, color = '255,190,90', life = 450, peak = 0.7 } = {}) {
  add((c, t) => {
    const p = clamp01(t / life);
    if (p >= 1) return false;
    const a = peak * (1 - p), R = r * (0.5 + 0.7 * ease(p));
    const g = c.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2);
  });
}

// ---------- 강림의 공격 ----------
// 기본 공격: 대상 위로 비스듬히 긋는 먹 획
export async function slash(to) {
  const a = { x: to.x - to.w * 0.42, y: to.y - to.h * 0.32 }, b = { x: to.x + to.w * 0.42, y: to.y + to.h * 0.28 };
  const pts = curve(a, b, -26);
  add((c, t) => {
    const p = ease(clamp01(t / 130)), fade = 1 - clamp01((t - 300) / 300);
    if (fade <= 0) return false;
    if (tex.fx_slash) drawStrip(c, tex.fx_slash, a, b, p, 40, fade);
    else brush(c, pts, p, 15, INK, fade * 0.92);
  });
  await sleep(130);
  splatter(b.x - 10, b.y - 6, { n: 12, r: 50, size: 6 });
}

// 오랏줄: 붉은 줄이 날아가 대상을 세 번 감고 조인다
export async function rope(from, to) {
  const start = { x: from.x + 40, y: from.y - 20 };
  const end = { x: to.x, y: to.y };
  const pts = curve(start, end, -140, 60);
  const rx = to.w * 0.36, ry = to.h * 0.12;
  const rings = [-0.18, 0, 0.18].map(o => ({ y: to.y + to.h * o * 0.9, tilt: rnd(-0.12, 0.12) }));
  add((c, t) => {
    const fly = ease(clamp01(t / 260));
    const fade = 1 - clamp01((t - 900) / 300);
    if (fade <= 0) return false;
    c.globalAlpha = fade;
    c.lineCap = 'round';
    // 날아가는 줄 (꼬인 무늬)
    const n = Math.max(2, Math.round((pts.length - 1) * fly) + 1);
    const slack = t > 520 ? clamp01((t - 520) / 200) : 0; // 다 감은 뒤 줄이 느슨해지며 사라진다
    if (tex.fx_rope_line && tex.fx_rope_coil) {
      bendStrip(c, tex.fx_rope_line, pts, n, 13, u => Math.sin(u * Math.PI) * 40 * slack);
      // 감기: 260ms부터 고리 그림이 왼쪽에서 오른쪽으로 감기고, 560ms쯤 조여 든다
      const p = clamp01((t - 260) / 280);
      if (p > 0) {
        const im = tex.fx_rope_coil, tighten = 1 - 0.1 * ease(clamp01((t - 560) / 120));
        const w = to.w * 0.95 * tighten, h = (w * im.height) / im.width;
        c.save();
        c.translate(end.x, end.y + to.h * 0.02);
        c.beginPath(); c.rect(-w / 2, -h / 2, w * ease(p), h); c.clip();
        c.drawImage(im, -w / 2, -h / 2, w, h);
        c.restore();
      }
      return;
    }
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const sag = Math.sin((i / (pts.length - 1)) * Math.PI) * 40 * slack;
      i ? c.lineTo(pts[i].x, pts[i].y + sag) : c.moveTo(pts[i].x, pts[i].y + sag);
    }
    c.strokeStyle = '#6e2018'; c.lineWidth = 7; c.stroke();
    c.strokeStyle = RED; c.lineWidth = 4.5; c.setLineDash([7, 5]); c.stroke(); c.setLineDash([]);
    // 줄 끝
    const tip = pts[n - 1];
    if (fly < 1) { c.fillStyle = '#6e2018'; c.beginPath(); c.arc(tip.x, tip.y, 6, 0, 7); c.fill(); }
    // 감기: 260ms부터 고리가 하나씩 생기고, 560ms쯤 조여 든다
    const tighten = 1 - 0.14 * ease(clamp01((t - 560) / 120));
    rings.forEach((rg, i) => {
      const p = clamp01((t - 260 - i * 90) / 140);
      if (p <= 0) return;
      c.save();
      c.translate(end.x, rg.y); c.rotate(rg.tilt);
      c.beginPath(); c.ellipse(0, 0, rx * tighten, ry * tighten, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
      c.strokeStyle = '#6e2018'; c.lineWidth = 7; c.stroke();
      c.strokeStyle = RED; c.lineWidth = 4.5; c.setLineDash([7, 5]); c.stroke();
      c.restore();
    });
  });
  await sleep(560);
  glow(end.x, end.y, { r: to.w * 0.6, color: '168,56,42', life: 380, peak: 0.45 });
  await sleep(90);
}

// ---------- 특수기 컷인 ----------
// 화면이 어두워지고 비스듬한 띠 위로 강림이 들어오며 기술 이름이 붓글씨로 찍힌다.
// tone: 띠 가장자리 색(불씨는 주황). 누르면 바로 넘어간다.
export function skillCutin({ name, sub = '', pic = 'char_gangrim', tone = 'fire', max = false }) {
  const st = document.querySelector('#stage');
  const box = document.createElement('div');
  box.className = `sk-cut ${tone}${max ? ' max' : ''}`;   // max: 기술 극의 (css/mastery.css)
  box.innerHTML = `<div class="sk-band"></div><div class="sk-pic"></div>
    <div class="sk-name">${name}</div>${sub ? `<div class="sk-sub">${sub}</div>` : ''}${max ? '<div class="sk-max">極</div>' : ''}`;
  st.appendChild(box);
  setImage(box.querySelector('.sk-pic'), pic);
  return new Promise(resolve => {
    let over = false;
    const done = () => { if (over) return; over = true; box.classList.add('out'); setTimeout(() => { box.remove(); }, 240); resolve(); };
    box.onclick = done;
    setTimeout(done, fast.on ? 750 : (max ? 1700 : 1350));
  });
}

// 조왕의 불씨: 강림 발밑에서 불길이 번져 적들 발밑을 훑고, 불기둥이 치솟는다
export async function wildfire(from, targets) {
  const base = Math.max(...targets.map(t => t.y + t.h * 0.42), from.y);
  const x0 = from.x + 40, x1 = W + 80, run = 620;
  const flames = [];
  let spawned = x0 - 140;
  add((c, t) => {
    // 화면 전체가 붉게 달아오른다
    const heat = t < run ? 0.2 * ease(t / run) : 0.2 * (1 - clamp01((t - run) / 450));
    if (heat > 0) { c.fillStyle = `rgba(150,40,10,${heat})`; c.fillRect(0, 0, W, H); }
    const p = clamp01(t / run), front = x0 + (x1 - x0) * ease(p);
    // 불길의 앞머리까지 새 불꽃을 깐다
    if (t < run + 80) {
      while (spawned < front) {
        spawned += 9;
        for (let k = 0; k < 2; k++) flames.push({ x: spawned + rnd(-6, 6), y: base + rnd(-12, 14), r: rnd(10, 22), h: rnd(70, 170), t0: t, life: rnd(520, 820) });
      }
      // 적 위치에서는 불기둥
      for (const tg of targets) if (!tg.lit && front > tg.x - tg.w * 0.4) {
        tg.lit = true;
        for (let k = 0; k < 24; k++) flames.push({ x: tg.x + rnd(-tg.w * 0.42, tg.w * 0.42), y: base + rnd(-8, 10), r: rnd(18, 34), h: rnd(tg.h * 0.6, tg.h * 1.15), t0: t, life: rnd(600, 850) });
      }
      // 번지는 앞머리의 밝은 빛
      const g = c.createRadialGradient(front, base, 0, front, base, 140);
      g.addColorStop(0, 'rgba(255,240,190,.9)'); g.addColorStop(1, 'rgba(255,150,50,0)');
      c.fillStyle = g; c.fillRect(front - 140, base - 140, 280, 280);
    }
    if (tex.fx_flame_wave && tex.fx_flame) {
      // 그림판: 바닥 불길이 앞머리까지 펼쳐지고, 적 발밑에서 불기둥이 치솟는다
      const out = 1 - clamp01((t - run - 150) / 450);
      if (out <= 0) return false;
      const wv = tex.fx_flame_wave, wh = 150, ww = (wh * wv.width) / wv.height;
      c.save();
      c.globalAlpha = out;
      c.beginPath(); c.rect(x0 - 60, 0, front - x0 + 60, H); c.clip();
      for (let x = x0 - 60, k = 0; x < front + ww; x += ww * 0.8, k++) {
        const fl = 1 + 0.08 * Math.sin(t / 70 + k * 1.7);
        c.drawImage(wv, x, base + 18 - wh * fl, ww, wh * fl);
      }
      c.restore();
      for (const tg of targets) {
        if (tg.litAt == null && tg.lit) tg.litAt = t;
        if (tg.litAt == null) continue;
        const a = t - tg.litAt, rise = ease(clamp01(a / 220)), f = (1 - clamp01((a - 450) / 350)) * out;
        if (f <= 0) continue;
        const fm = tex.fx_flame, fh = tg.h * 1.25 * rise, fw = (fh * fm.width) / fm.height;
        c.globalAlpha = f;
        [[-0.22, 0.8], [0.2, 0.85], [0, 1]].forEach(([dx, k], i) => {
          const sway = 1 + 0.06 * Math.sin(t / 60 + i * 2);
          c.drawImage(fm, tg.x + dx * tg.w - fw * k / 2, base + 14 - fh * k * sway, fw * k, fh * k * sway);
        });
      }
      return true;
    }
    let any = t < run + 80;
    for (const f of flames) {
      const a = (t - f.t0) / f.life;
      if (a >= 1) continue;
      any = true;
      const rise = ease(clamp01(a * 1.6)), fade = a < 0.6 ? 1 : 1 - (a - 0.6) / 0.4;
      const top = f.y - f.h * rise, w = f.r * (1 - a * 0.4), sway = Math.sin((t + f.x) / 90) * w * 0.5;
      const g = c.createLinearGradient(0, top, 0, f.y);
      g.addColorStop(0, `rgba(190,45,15,0)`); g.addColorStop(0.3, `rgba(230,95,30,${0.8 * fade})`); g.addColorStop(0.75, `rgba(255,170,60,${0.9 * fade})`); g.addColorStop(1, `rgba(255,230,160,${0.95 * fade})`);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(f.x + sway, top);
      c.quadraticCurveTo(f.x + w * 1.2, f.y - f.h * rise * 0.35, f.x, f.y + w * 0.3);
      c.quadraticCurveTo(f.x - w * 1.2, f.y - f.h * rise * 0.35, f.x + sway, top);
      c.fill();
    }
    return any;
  });
  // 불길이 마지막 적을 덮을 때가 '맞는 순간'
  const last = Math.max(...targets.map(t => t.x + t.w * 0.4));
  await sleep(run * Math.min(1, 0.25 + (last - x0) / (x1 - x0) * 0.6));
  for (const tg of targets) glow(tg.x, tg.y, { r: tg.w * 0.8, color: '255,150,50', life: 600, peak: 0.7 });
  await sleep(80);
}

// 부적 한 장 그리기 (그림이 없으면 종이와 붉은 획)
function talisman(c, x, y, rot, scale, alpha, burn = 0, kind = 'fx_talisman') {
  const im = tex[kind];
  const h = (im ? 84 : 72) * scale, w = im ? (h * im.width) / im.height : 34 * scale;
  c.save();
  c.globalAlpha = alpha;
  c.translate(x, y); c.rotate(rot);
  if (im) c.drawImage(im, -w / 2, -h / 2, w, h);
  else {
    c.fillStyle = kind === 'fx_redseal' ? '#b8463a' : PAPER; c.fillRect(-w / 2, -h / 2, w, h);
    c.strokeStyle = RED; c.lineWidth = 2 * scale; c.strokeRect(-w / 2 + 3 * scale, -h / 2 + 3 * scale, w - 6 * scale, h - 6 * scale);
    c.lineWidth = 3 * scale; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-w * 0.2, -h * 0.32); c.lineTo(w * 0.2, -h * 0.32);
    c.moveTo(0, -h * 0.38); c.lineTo(0, h * 0.3);
    c.moveTo(-w * 0.22, -h * 0.08); c.lineTo(w * 0.22, -h * 0.14);
    c.moveTo(-w * 0.18, h * 0.12); c.quadraticCurveTo(0, h * 0.02, w * 0.2, h * 0.16);
    c.moveTo(-w * 0.1, h * 0.3); c.lineTo(w * 0.12, h * 0.36);
    c.stroke();
  }
  if (burn > 0) { // 아래에서 위로 타 들어간다
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = '#000';
    c.fillRect(-w, h / 2 - h * burn, w * 2, h * 2);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(255,140,40,.9)';
    c.fillRect(-w / 2, h / 2 - h * burn - 2 * scale, w, 3 * scale);
  }
  c.restore();
}

// 적패지: 붉은 부적이 날아가 붙고, 붉은 원이 퍼진 뒤 타서 사라진다
// 12-21 작성자 요청: 받은 그림(fx_redseal_bind, 붉은 결박 고리)으로 바꾼다. 고리가 적 몸에 감기듯 커지며 돌다가 사라진다.
//  그림이 없으면 예전 연출(붉은 패가 날아가 붙는다)
export async function redseal(from, targets) {
  const im = tex.fx_redseal_bind;
  if (!im) return redsealOld(from, targets);
  // 적이 여럿이면 고리 셋이 겹쳐 어수선하다 → 무리 가운데에 큰 고리 하나로 다 감싼다
  const rings = targets.length > 1
    ? (() => { const xs = targets.map(t => t.x), lo = Math.min(...xs), hi = Math.max(...xs), avg = k => targets.reduce((a, t) => a + t[k], 0) / targets.length;
        return [{ x: (lo + hi) / 2, y: avg('y'), h: avg('h'), w: hi - lo + avg('w') * 1.6 }]; })()
    : targets;
  rings.forEach((to, i) => {
    const delay = i * 120, W0 = Math.max(420, to.w * (targets.length > 1 ? 1.0 : 2.6)), cx = to.x, cy = to.y - to.h * 0.05, spin = Math.random() < 0.5 ? -1 : 1;
    add((c, t) => {
      t -= delay;
      if (t < 0) return;
      if (t > 1350) return false;
      const pin = ease(clamp01(t / 380)), out = clamp01((t - 980) / 370);
      const w = W0 * (0.3 + 0.7 * pin) * (1 + 0.05 * Math.sin(t / 85)), h = w * im.height / im.width;
      c.save();
      c.translate(cx, cy); c.rotate(spin * ((1 - pin) * 0.7 + t * 0.00025));
      c.globalAlpha = pin * (1 - out); c.drawImage(im, -w / 2, -h / 2, w, h);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4 * pin * (1 - out); c.drawImage(im, -w / 2, -h / 2, w, h);   // 붉은 빛이 번지게 한 번 더
      c.restore();
    });
  });
  await sleep(380);
  targets.forEach(to => glow(to.x, to.y, { r: to.w * 0.7, color: '200,60,40', life: 520, peak: 0.55 }));
  await sleep(420);
}
async function redsealOld(from, targets) {
  const start = { x: from.x + 30, y: from.y - 40 };
  targets.forEach((to, i) => {
    const end = { x: to.x, y: to.y - to.h * 0.05 };
    const pts = curve(start, end, rnd(-160, -80), 40);
    const delay = i * 110, spin = rnd(5, 8) * (Math.random() < 0.5 ? -1 : 1);
    add((c, t) => {
      t -= delay;
      if (t < 0) return;
      if (t > 1150) return false;
      const fly = ease(clamp01(t / 300));
      const o = pts[Math.round(fly * (pts.length - 1))];
      const rot = (1 - fly) * spin;
      if (t > 300) { // 붙은 자리에서 붉은 원
        const p = clamp01((t - 300) / 420);
        c.strokeStyle = `rgba(168,56,42,${0.85 * (1 - p)})`;
        c.lineWidth = 5 * (1 - p) + 1;
        c.beginPath(); c.arc(end.x, end.y, 20 + to.w * 0.5 * ease(p), 0, 7); c.stroke();
      }
      const burn = clamp01((t - 700) / 400);
      talisman(c, o.x, o.y, rot, 1 + 0.25 * clamp01((t - 300) / 120), 1, burn, 'fx_redseal');
    });
  });
  await sleep(300 + (targets.length - 1) * 110);
  targets.forEach(to => glow(to.x, to.y, { r: to.w * 0.6, color: '168,56,42', life: 420, peak: 0.5 }));
  await sleep(120);
}

// 퇴마 부적: 부적 한 장이 날아가 터진다
export async function ward(from, to) {
  const start = { x: from.x + 30, y: from.y - 40 }, end = { x: to.x, y: to.y };
  const pts = curve(start, end, -110, 36);
  add((c, t) => {
    if (t > 300) return false;
    const fly = ease(clamp01(t / 300));
    const o = pts[Math.round(fly * (pts.length - 1))];
    talisman(c, o.x, o.y, (1 - fly) * 6, 1, 1);
  });
  await sleep(300);
  glow(end.x, end.y, { r: to.w * 0.7, color: '255,240,200', life: 420, peak: 0.9 });
  splatter(end.x, end.y, { n: 14, r: 70, color: RED, size: 5 });
}

// 사령의 일갈: 강림에게서 먹빛 파동이 퍼진다
export async function shout(from) {
  const o = { x: from.x, y: from.y - 30 };
  const lines = Array.from({ length: 22 }, () => ({ a: rnd(-Math.PI * 0.95, -Math.PI * 0.05), len: rnd(260, 520), w: rnd(4, 9) }));
  add((c, t) => {
    if (t > 900) return false;
    if (tex.fx_shout) { // 그림판: 먹 파동 고리 두 겹이 커지며 옅어진다
      const im = tex.fx_shout;
      for (let i = 0; i < 2; i++) {
        const p = clamp01((t - i * 160) / 700);
        if (p <= 0 || p >= 1) continue;
        const s = 260 + 1300 * ease(p);
        c.globalAlpha = (1 - p) ** 1.1;
        halo(c);
        c.drawImage(im, o.x - s / 2, o.y - s / 2, s, (s * im.height) / im.width);
      }
      return;
    }
    for (let i = 0; i < 3; i++) {
      const p = clamp01((t - i * 110) / 650);
      if (p <= 0 || p >= 1) continue;
      c.strokeStyle = `rgba(23,18,14,${0.75 * (1 - p)})`;
      c.lineWidth = 16 * (1 - p) + 2;
      c.beginPath(); c.arc(o.x, o.y, 40 + 900 * ease(p), 0, 7); c.stroke();
    }
    const q = clamp01(t / 260), f = 1 - clamp01((t - 300) / 400);
    if (f > 0) {
      c.fillStyle = INK; c.globalAlpha = 0.8 * f;
      for (const l of lines) {
        const r0 = 60 + l.len * 0.25 * q, r1 = 60 + l.len * q;
        const ca = Math.cos(l.a), sa = Math.sin(l.a), nx = -sa * l.w, ny = ca * l.w;
        c.beginPath();
        c.moveTo(o.x + ca * r0, o.y + sa * r0);
        c.lineTo(o.x + ca * r1 + nx * 0.2, o.y + sa * r1 + ny * 0.2);
        c.lineTo(o.x + ca * (r0 + 20) + nx, o.y + sa * (r0 + 20) + ny);
        c.fill();
      }
    }
  });
  await sleep(260);
}

// 회복 부적: 강림 둘레로 금빛 불티가 오른다
export async function heal(at) {
  glow(at.x, at.y, { r: at.w * 0.7, color: '235,170,40', life: 650, peak: 0.55 });
  const parts = Array.from({ length: 30 }, () => ({ x: at.x + rnd(-at.w * 0.45, at.w * 0.45), y: at.y + rnd(-10, at.h * 0.4), r: rnd(3, 6), life: rnd(550, 900), vy: rnd(70, 150) }));
  add((c, t) => {
    let any = false;
    for (const q of parts) {
      const a = t / q.life;
      if (a >= 1) continue;
      any = true;
      const x = q.x + Math.sin(a * 8 + q.x) * 6, y = q.y - q.vy * a, r = q.r * (1 - a * 0.4);
      c.globalAlpha = Math.sin(a * Math.PI);
      if (tex.fx_spark) { const s = r * 11; c.drawImage(tex.fx_spark, x - s / 2, y - s / 2, s, s); continue; }
      // 반짝이는 십자 불티 (밝은 종이 위에서도 보이게 진한 금색 테두리)
      c.fillStyle = '#c98a14';
      c.beginPath(); c.moveTo(x, y - r * 2.2); c.lineTo(x + r * 0.55, y); c.lineTo(x, y + r * 2.2); c.lineTo(x - r * 0.55, y); c.fill();
      c.beginPath(); c.moveTo(x - r * 2.2, y); c.lineTo(x, y + r * 0.55); c.lineTo(x + r * 2.2, y); c.lineTo(x, y - r * 0.55); c.fill();
      c.fillStyle = '#fff2b8';
      c.beginPath(); c.arc(x, y, r * 0.5, 0, 7); c.fill();
    }
    return any;
  });
  await sleep(250);
}

// ---------- 적의 공격 ----------
// 카드가 뒤로 젖혔다가(예비 동작) 앞으로 덮친다. heavy면 붉게 오래 모은다.
export async function enemyStrike(card, playerBox, kind, heavy) {
  if (!card) return;
  card.classList.remove('windup', 'lunge', 'heavy');
  void card.offsetWidth;
  card.classList.add('windup');
  if (heavy) card.classList.add('heavy');
  await sleep(heavy ? 560 : 300);
  card.classList.remove('windup');
  card.classList.add('lunge');
  await sleep(90);
  const p = spot(playerBox, 0.45);
  const big = heavy ? 1.5 : 1;
  if (kind === 'ghost') claws(p, big, heavy ? RED : '#2c3440');
  else if (kind === 'beast') pecks(p, big);
  else if (kind === 'god') {
    const a = { x: p.x - p.w * 0.55, y: p.y - p.h * 0.6 }, b = { x: p.x + p.w * 0.55, y: p.y + p.h * 0.5 };
    const pts = curve(a, b, 30);
    add((c, t) => { const f = 1 - clamp01((t - 280) / 320); if (f <= 0) return false; brush(c, pts, ease(clamp01(t / 150)), 20 * big, heavy ? RED : INK, f); });
    splatter(p.x, p.y, { n: 18, r: 90 * big, color: heavy ? RED : INK });
  } else { // 사람: 둔탁한 타격
    splatter(p.x + rnd(-30, 30), p.y, { n: 18, r: 80 * big, size: 7 * big });
    const a = { x: p.x - 70 * big, y: p.y - 40 }, b = { x: p.x + 70 * big, y: p.y + 30 };
    const pts = curve(a, b, -18);
    add((c, t) => { const f = 1 - clamp01((t - 200) / 260); if (f <= 0) return false; brush(c, pts, ease(clamp01(t / 110)), 12 * big, INK, f * 0.9); });
  }
  await sleep(60);
}
function claws(p, big, color) {
  const im = color === RED ? tint('fx_claw', RED) : tex.fx_claw;
  if (im) { // 그림판: 세 줄 자국이 위에서 아래로 그어진다
    const s = 210 * big, h = (s * im.height) / im.width;
    add((c, t) => {
      const f = 1 - clamp01((t - 300) / 300);
      if (f <= 0) return false;
      const p2 = ease(clamp01(t / 140));
      c.globalAlpha = f;
      halo(c);
      c.beginPath(); c.rect(p.x - s / 2, p.y - h / 2, s, h * p2); c.clip();
      c.drawImage(im, p.x - s / 2, p.y - h / 2, s, h);
    });
    return;
  }
  [-1, 0, 1].forEach((k, i) => {
    const a = { x: p.x - 60 * big + k * 26, y: p.y - 55 * big }, b = { x: p.x + 50 * big + k * 26, y: p.y + 50 * big };
    const pts = curve(a, b, 22);
    add((c, t) => {
      t -= i * 40;
      if (t < 0) return;
      const f = 1 - clamp01((t - 260) / 300);
      if (f <= 0) return false;
      brush(c, pts, ease(clamp01(t / 120)), 7 * big, color, f * 0.9);
    });
  });
}
function pecks(p, big) {
  for (let i = 0; i < 4; i++) {
    const x = p.x + rnd(-p.w * 0.35, p.w * 0.35), y = p.y + rnd(-p.h * 0.3, p.h * 0.3), s = 18 * big;
    add((c, t) => {
      t -= i * 70;
      if (t < 0) return;
      const f = 1 - clamp01((t - 160) / 220);
      if (f <= 0) return false;
      c.globalAlpha = f; c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - s, y - s * 0.6); c.lineTo(x, y); c.lineTo(x - s * 0.3, y - s * 1.1); c.stroke();
    });
  }
}
// 적의 약화 기술(모래 뿌리기, 곡소리, 명부 펼치기): 잿빛 안개가 강림에게 몰려든다
export async function enemyHex(card, playerBox) {
  const from = spot(card, 0.4), to = spot(playerBox, 0.45);
  const parts = Array.from({ length: 26 }, (_, i) => ({ d: i * 12, off: rnd(-40, 40), r: rnd(10, 22) }));
  add((c, t) => {
    let any = false;
    for (const q of parts) {
      const a = (t - q.d) / 520;
      if (a < 0 || a >= 1) { if (a < 0) any = true; continue; }
      any = true;
      const e = ease(a);
      const x = from.x + (to.x - from.x) * e + q.off * Math.sin(a * 3), y = from.y + (to.y - from.y) * e + q.off * 0.5;
      c.globalAlpha = 0.45 * Math.sin(a * Math.PI);
      if (tex.fx_mist) { // 어두운 배경 위라 잿빛을 밝게 물들여 쓴다
        const s = q.r * (0.6 + a) * 6, m = tint('fx_mist', '#c9c2d2');
        c.globalAlpha = 0.75 * Math.sin(a * Math.PI);
        c.drawImage(m, x - s / 2, y - s / 2, s, s * 0.84); continue;
      }
      c.fillStyle = '#4a4550';
      c.beginPath(); c.arc(x, y, q.r * (0.6 + a), 0, 7); c.fill();
    }
    return any;
  });
  await sleep(520);
}
// 묶여서 못 움직인 적: 버둥거린다
export async function struggle(card) {
  if (!card) return;
  card.classList.remove('struggle'); void card.offsetWidth;
  card.classList.add('struggle');
  await sleep(380);
}
