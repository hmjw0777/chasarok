// 염라대왕의 공격: 붓을 휘두르지 않고 먹을 다스린다 (12-22 작성자 요청)
//  먹 연기가 손끝으로 모여들고(예비 동작), 한 줄기로 뻗어 나와 강림을 덮친다. 강공격은 붉게 달아오른 세 줄기.
//  먹 연기 그림(fx_ink_surge)은 작성자가 Gemini에서 받은 2페이즈 염라 그림에서 떼어 낸 것이다. 튀는 먹과 안개도 받은 그림(fx_splat · fx_mist)을 쓴다.
//  걸리는 시간은 다른 적의 공격(battlefx.js enemyStrike)과 같다: 모으기 300(강공격 560) → 덮침 90 → 맞은 뒤 60
import { add, tex, tint, spot, splatter, glow, sleep, spd, ease, clamp01, rnd } from './battlefx.js';
import { sfx, duck, flash, quakeAll } from './fx.js';
import { boltPic } from './storm.js';

const HEAD = { x: 98, y: 168 }, TAIL = { x: 336, y: 22 };   // 그림 속 먹 줄기의 머리(날아가는 쪽)와 꼬리
const DIR = Math.atan2(HEAD.y - TAIL.y, HEAD.x - TAIL.x), LEN = Math.hypot(HEAD.x - TAIL.x, HEAD.y - TAIL.y);

// 붉은 기를 뺀 먹색 사본 (본모습을 드러내기 전의 보통 공격)
let gray = null;
function plain(im) {
  if (gray) return gray;
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  g.globalCompositeOperation = 'saturation'; g.fillStyle = '#777'; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);
  return (gray = c);
}

// 염라 그림에서 먹이 나오는 자리: 본모습은 치켜든 손, 그 전에는 모은 소매
function handAt(card) {
  const pic = card.querySelector('.pic'), r = spot(pic, 0), awake = /awake/.test(pic?.dataset.name || pic?.style.backgroundImage || '');
  const h = r.h * 1.26, w = h * (awake ? 1 : 0.87), at = awake ? [0.15, 0.24] : [0.3, 0.47];   // 그림 크기는 css/yeomra.css 의 auto 126%
  return { x: r.x + (at[0] - 0.5) * w, y: r.y + at[1] * h, awake };
}

// 모으기: 둘레의 먹 연기가 돌면서 손끝으로 빨려 든다. at(u) 는 진행(0~1)에 따른 손의 자리
function gather(at, wait, heavy, red) {
  const puffs = Array.from({ length: heavy ? 18 : 9 }, (_, i) => ({ a: rnd(0, 6.28), d: rnd(110, heavy ? 260 : 170), s: rnd(70, heavy ? 150 : 110), t0: (i / 18) * wait * 0.7, turn: rnd(1.2, 2.2) }));
  add((c, t) => {
    if (t > wait + 120) return false;
    const m = tint('fx_mist', red ? '#3a1210' : '#1b1714'), from = at(clamp01(t / wait));
    if (red) {   // 손끝이 붉게 달아오른다
      const k = ease(clamp01(t / wait)) * (1 - clamp01((t - wait) / 120)), R = (heavy ? 190 : 120) * (0.5 + 0.5 * k), g = c.createRadialGradient(from.x, from.y, 0, from.x, from.y, R);
      g.addColorStop(0, `rgba(226,70,40,${0.6 * k})`); g.addColorStop(1, 'rgba(226,70,40,0)');
      c.fillStyle = g; c.fillRect(from.x - R, from.y - R, R * 2, R * 2);
    }
    if (!m) return;
    for (const p of puffs) {
      const u = clamp01((t - p.t0) / (wait - p.t0)); if (u <= 0 || u >= 1) continue;
      const d = p.d * (1 - ease(u)), a = p.a + p.turn * u, s = p.s * (1 - 0.55 * u);
      c.globalAlpha = 0.85 * Math.sin(u * Math.PI);
      c.drawImage(m, from.x + Math.cos(a) * d - s / 2, from.y + Math.sin(a) * d * 0.8 - s / 2, s, s * 0.84);
    }
  });
}

// 덮침: 줄기가 손끝에서 강림까지 뻗는다. 머리가 닿는 순간이 맞는 순간
// thick < 1 (2페이즈): 가늘고 빠르게. 꼬리가 머리를 따라잡아 닿을 때는 짧은 덩어리가 되므로 함께 날아드는 염라의 얼굴을 가리지 않는다
function surge(from, to, go, fly, heavy, red, thick = 1) {
  const lanes = heavy ? [{ bend: -90, d: 0, k: 1, f: 1 }, { bend: 70, d: 45, k: 0.92, f: -1 }, { bend: -10, d: 20, k: 1.15, f: 1 }] : [{ bend: 46, d: 0, k: 0.95, f: 1 }];
  const dx = to.x - from.x, dy = to.y - from.y, L = Math.hypot(dx, dy) || 1, q0 = fly / 240;
  add((c, t) => {
    const im = tex.fx_ink_surge && (red ? tex.fx_ink_surge : plain(tex.fx_ink_surge));
    if (!im || t > go + fly + 420) return false;
    for (const q of lanes) {
      const late = q.d * q0, v = t - go - late; if (v < 0) continue;
      const u = Math.min(1, (v / (fly - late)) ** 1.5), out = clamp01((v - fly) / (300 * thick * thick)); if (out >= 1) continue;
      const gone = thick < 1 ? 0.7 * clamp01((u - 0.3) / 0.7) : 0, tx = from.x + dx * gone, ty = from.y + dy * gone;   // 꼬리의 자리
      const b = Math.sin(u * Math.PI) * q.bend, x = from.x + dx * u - (dy / L) * b - out * 40, y = from.y + dy * u + (dx / L) * b + out * 14;   // 머리의 자리
      const s = Math.max(0.55, (Math.hypot(x - tx, y - ty) + 60) / LEN) * q.k;
      const ang = Math.atan2(y - ty + 1, x - tx - 30);
      c.save();
      c.globalAlpha = clamp01(v / 50) * (1 - out);
      c.translate(x, y); c.rotate(ang); c.scale(s, s * q.f * thick * (1 + 0.25 * Math.sin(v / 60))); c.rotate(-DIR);
      c.drawImage(im, -HEAD.x, -HEAD.y);
      c.restore();
    }
  });
}

export async function inkStrike(card, heroBox, heavy) {
  if (!card) return;
  const from = handAt(card), to = spot(heroBox, 0.42), red = heavy || from.awake, wait = heavy ? 560 : 300, fly = 240;
  card.classList.remove('windup', 'lunge', 'heavy');
  void card.offsetWidth;
  card.classList.add('windup');
  if (heavy) card.classList.add('heavy');
  gather(() => from, wait, heavy, red);
  surge(from, to, wait + 90 - fly, fly, heavy, red);

  await sleep(wait);
  card.classList.remove('windup');
  card.classList.add('lunge');
  await sleep(90);
  const big = heavy ? 1.6 : 1;
  if (red) glow(to.x, to.y, { r: 170 * big, color: '214,58,34', life: heavy ? 560 : 420, peak: heavy ? 0.6 : 0.35 });   // 붉은 빛은 먹 뒤에 둔다
  splatter(to.x, to.y, { r: 88 * big, life: heavy ? 800 : 620 });
  const m = tint('fx_mist', '#1b1412'), drift = Array.from({ length: heavy ? 6 : 4 }, () => ({ x: rnd(-90, 90) * big, y: rnd(-80, 70) * big, s: rnd(120, 200) * big, vx: rnd(-50, 10), vy: rnd(-70, -20) }));
  if (m) add((c, t) => {   // 맞은 자리에 먹 안개가 남았다가 흩어진다
    const u = t / (heavy ? 900 : 650); if (u >= 1) return false;
    for (const p of drift) { c.globalAlpha = 0.45 * (1 - u) * clamp01(t / 80); const s = p.s * (0.7 + 0.5 * u); c.drawImage(m, to.x + p.x + p.vx * u - s / 2, to.y + p.y + p.vy * u - s / 2, s, s * 0.84); }
  });
  await sleep(60);
}

// ---------- 2페이즈: 온몸으로 내리꽂는 타격 (12-22 작성자 요청: "하스스톤에서 공격력이 아주 높은 하수인이 때릴 때의 묵직함") ----------
// 무게는 박자에서 나온다: 천천히 물러나 힘을 모으고 → 0.09초 만에 내리꽂고 → 닿은 채로 멈칫했다가 → 느리게 제자리로 돌아간다.
//  slamIn   모으기부터 닿는 순간까지. 끝나면 battle.js 가 피해를 셈해 판을 다시 그린다
//  slamHit  새로 그린 판에서 이어받는다: 부딪힌 자리(먹 · 고리 · 흙먼지) · 화면 흔들림 · 뒤로 밀리는 강림 · 돌아가는 염라
// 자세는 [가로, 세로, 크기, 기울기]. 이름표는 그대로 두고 그림(.pic)만 움직인다 (css/yeomra.css 의 .slam)
const calm = matchMedia('(prefers-reduced-motion: reduce)');   // 움직임 줄이기: 번쩍임 · 흔들림을 빼고 몸도 조금만 움직인다
const DROP = 90;
const SLAM = {
  light: { wait: 430, back: [50, -30, 1.1, 4], hit: [-430, 34, 1.3, -8], hold: 110, home: 470, big: 1, dark: 0.34 },
  heavy: { wait: 740, back: [84, -46, 1.17, 6], hit: [-470, 46, 1.46, -9], hold: 170, home: 560, big: 1.35, dark: 0.6 }
};
const less = p => (calm.matches ? [p[0] * 0.4, p[1] * 0.4, 1 + (p[2] - 1) * 0.4, p[3] * 0.4] : p);
const css = ([x, y, s, r], dx = 0, dy = 0) => `translate(${x + dx}px, ${y + dy}px) scale(${s}) rotate(${r}deg)`;

// 첫 타격이 끊기지 않게: 2페이즈로 넘어가는 대사 동안 그림을 물들이고, 한 장면에 하나씩 보이지 않게 그려 그래픽 쪽에 올려 둔다
export function warmSlam() {
  const jobs = [hotBolt, () => tex.fx_splat, () => tex.fx_ink_surge, () => tex.fx_spark, () => tint('fx_mist', '#3a1210'), ...Object.keys(INKS).flatMap(n => Object.values(INKS[n]).map(v => () => tint(n, v)))];
  add(c => { const im = jobs.shift()?.(); if (im) { c.globalAlpha = 0.01; c.drawImage(im, 0, 0, im.width / 4, im.height / 4); } return jobs.length > 0; });
}

export async function slamIn(card, heroBox, heavy) {
  if (!card) return;
  const M = heavy ? SLAM.heavy : SLAM.light, k = spd(), pic = card.querySelector('.pic'), back = less(M.back), hit = less(M.hit);
  card.classList.add('slam');
  const from = handAt(card), to = spot(heroBox, 0.42), r = spot(pic, 0), o = getComputedStyle(pic).transformOrigin.split(' ').map(parseFloat);
  const O = { x: r.x - r.w / 2 + o[0], y: r.y + o[1] }, q = back[3] * Math.PI / 180, vx = (from.x - O.x) * back[2], vy = (from.y - O.y) * back[2];
  const hand = { x: O.x + back[0] + vx * Math.cos(q) - vy * Math.sin(q), y: O.y + back[1] + vx * Math.sin(q) + vy * Math.cos(q) };   // 물러난 몸의 손

  // 둘레가 어두워지고 손끝만 붉게 남는다: 뒤이은 번쩍임이 더 크게 느껴진다
  add((c, t) => {
    if (t > M.wait + DROP) return false;
    const a = M.dark * clamp01(t / (M.wait * 0.8)), g = c.createRadialGradient(hand.x, hand.y, 60, hand.x, hand.y, 800);
    g.addColorStop(0, 'rgba(8,5,8,0)'); g.addColorStop(0.4, `rgba(8,5,8,${a * 0.6})`); g.addColorStop(1, `rgba(8,5,8,${a})`);
    c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
  });
  gather(u => ({ x: from.x + (hand.x - from.x) * ease(u), y: from.y + (hand.y - from.y) * ease(u) }), M.wait, true, true);
  surge(hand, to, M.wait + DROP - 170, 170, heavy, true, 0.5);
  if (k === 1) sfx('slam_in', { gain: heavy ? 1 : 0.8, rate: 740 / M.wait });   // 소리는 0.74초: 때리기 직전에 뚝 끊긴다

  // 물러나 버티며 떤다 → 내리꽂는다
  const shaky = [[-2, 1], [2, -2], [-3, 1], [3, -1]].map(([x, y]) => ({ transform: css(back, x, y) }));
  pic.animate([{ transform: 'none', easing: 'cubic-bezier(.3,0,.2,1)' }, { transform: css(back), offset: 0.72 }, ...shaky], { duration: M.wait * k, fill: 'forwards' });
  if (heavy) bolt(to, M.wait + 20);
  await sleep(M.wait);
  pic.animate([{ transform: css(back, 3, -1) }, { transform: css(hit) }], { duration: DROP * k, easing: 'cubic-bezier(.7,0,.9,.5)', fill: 'forwards' });
  await sleep(DROP);
}

export async function slamHit(card, hero, { heavy, guard }) {
  const M = heavy ? SLAM.heavy : SLAM.light, k = spd(), to = spot(hero, 0.42), hit = less(M.hit), pic = card?.querySelector('.pic');
  sfx(heavy ? 'slam_big' : 'slam', { gain: guard ? 0.6 : 1 });
  duck(guard ? 0.5 : 0.25, heavy ? 480 : 300);
  if (pic) {   // 닿은 채로 조금 더 밀어붙이다가 돌아간다
    const time = M.hold + M.home, deep = [hit[0] - 14, hit[1] + 5, hit[2], hit[3]];
    card.classList.add('slam');
    pic.animate([{ transform: css(hit) }, { transform: css(deep), offset: M.hold / time, easing: 'cubic-bezier(.45,0,.2,1)' }, { transform: 'none' }], { duration: time * k })
      .finished.catch(() => {}).then(() => card.classList.remove('slam'));
  }
  // 강림: 막으면 선 채로 밀리고, 맞으면 하얗게 번쩍이며 뒤로 휘청인다
  const push = css(less(guard ? [-46, 0, 1, -2] : [-62, 8, 1, heavy ? -11 : -8])), lit = v => `brightness(${v}) drop-shadow(0 10px 18px rgba(0,0,0,.55))`;
  hero?.animate([{ transform: css(less([-24, 3, 1, -3])) }, { transform: push, offset: 0.09 }, { transform: push, offset: 0.24, easing: 'cubic-bezier(.4,0,.2,1)' }, { transform: 'none' }], { duration: (heavy ? 860 : 700) * k });
  if (!guard && !calm.matches) hero?.animate([{ filter: lit(3) }, { filter: lit(2.2), offset: 0.4 }, { filter: lit(1) }], { duration: 200 * k });
  crash(to, M.big * (guard ? 0.7 : 1), heavy, guard);
  if (!calm.matches) quakeAll((heavy ? 25 : 17) * (guard ? 0.6 : 1), (heavy ? 620 : 480) * k);
  if (heavy && !guard) setTimeout(flash, 80 * k, 'red');   // 하얀 번쩍임이 걷힌 뒤에
  await sleep(M.hold + M.home + 30);
}

// 강공격: 내리꽂는 사이에 번개가 먼저 강림을 때린다 (하늘에서만 치면 강림 뒤에 가려 보이지 않는다)
let hot = null;
function hotBolt() {   // 번개 그림에서 줄기와 가지만 남긴다: 둘레의 옅은 빛까지 인물 앞에 그리면 층이 진 얼룩으로 보인다
  const im = hot ? null : boltPic(); if (!im) return hot;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 3; i < a.length; i += 4) a[i] = Math.max(0, (a[i] - 80) * 1.46);
  g.putImageData(d, 0, 0);
  return (hot = c);
}
function bolt(p, go) {
  const im = hotBolt(); if (!im) return;
  const s = (p.y + 130) / 460;   // 줄기의 끝(그림의 288, 460)이 강림의 가슴에, 머리는 화면 위로 나가게
  add((c, t) => {
    const v = t - go; if (v < 0) return; if (v > 330) return false;
    c.globalAlpha = calm.matches ? 0.5 * (1 - v / 330) : v < 110 ? 1 : v < 135 ? 0.25 : v < 200 ? 0.95 : 0.95 * (1 - (v - 200) / 130);
    c.shadowColor = '#8fa2ff'; c.shadowBlur = 26;
    c.drawImage(im, p.x + 20 - 288 * s, p.y + 40 - 460 * s, im.width * s, im.height * s);
  });
}

// 부딪힌 자리. 그림은 모두 받은 것(fx_splat · fx_shout · fx_mist · fx_spark)이다
const INKS = { fx_splat: { rim: '#8e1f12' }, fx_shout: { ring: '#c8402a', calm: '#cfdcec' }, fx_mist: { dust: '#b9b0a8' } };
function crash(p, big, heavy, guard) {
  // ① 부딪힌 자리에서 한지빛이 번쩍인다: 먹이 검은 그림자로 도드라지는 두세 장면만
  const top = heavy ? 45 : 30, off = heavy ? 100 : 75;
  if (!guard && !calm.matches) add((c, t) => {
    const a = 1 - clamp01((t - top) / off); if (a <= 0) return false;
    const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 1050);
    g.addColorStop(0, `rgba(250,240,214,${0.95 * a})`); g.addColorStop(0.45, `rgba(246,234,206,${(heavy ? 0.72 : 0.5) * a})`); g.addColorStop(1, `rgba(243,232,207,${(heavy ? 0.42 : 0.2) * a})`);
    c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
  });
  glow(p.x, p.y, { r: 330 * big, color: guard ? '150,190,235' : '226,62,34', life: 420, peak: heavy ? 0.6 : 0.7 });
  // ② 충격이 고리로 퍼진다
  const ring = tint('fx_shout', guard ? INKS.fx_shout.calm : INKS.fx_shout.ring);
  if (ring) add((c, t) => {
    const u = t / (heavy ? 340 : 300); if (u >= 1) return false;
    const s = (220 + 1000 * ease(u)) * big; c.globalAlpha = 0.8 * (1 - u) ** 1.5;
    c.drawImage(ring, p.x - s / 2, p.y - s / 2, s, s * ring.height / ring.width);
  });
  // ③ 먹이 터진다: 붉은 테를 두른 검은 얼룩이 단번에 커졌다가 잠깐 멈추고, 흘러내리며 사라진다
  const splat = tex.fx_splat, rim = tint('fx_splat', INKS.fx_splat.rim), rot = rnd(0, 6.28), S = (guard ? 300 : 430) * big, life = heavy ? 640 : 500, X = p.x + 46;   // 두 사람 사이로 조금 당겨서, 밀려나는 강림이 보이게
  if (splat && rim) add((c, t) => {
    const u = clamp01((t - 130) / (life - 130)); if (u >= 1) return false;
    const s = S * (0.55 + 0.45 * ease(clamp01(t / 60))) * (1 + 0.05 * u);
    c.globalAlpha = (1 - u) ** 1.5; c.translate(X, p.y + 26 * u * u); c.rotate(rot);
    c.drawImage(rim, -s * 0.54, -s * 0.54, s * 1.08, s * 1.08); c.drawImage(splat, -s / 2, -s / 2, s, s);
  });
  // ④ 먹 덩이가 때린 방향으로 튀어 올랐다 떨어진다
  const bits = Array.from({ length: Math.round((guard ? 7 : 13) * big) }, () => { const a = rnd(-2.95, -0.35), v = rnd(380, 980) * big; return { vx: Math.cos(a) * v - 160, vy: Math.sin(a) * v, s: rnd(20, 62) * big, r: rnd(0, 6), w: rnd(-9, 9) }; });
  if (splat) add((c, t) => {
    const s = t / 1000; if (s > 0.85) return false;
    c.globalAlpha = 1 - clamp01((s - 0.5) / 0.35);
    for (const b of bits) { c.save(); c.translate(p.x + b.vx * s, p.y + b.vy * s + 1150 * s * s); c.rotate(b.r + b.w * s); c.drawImage(splat, -b.s / 2, -b.s / 2, b.s, b.s); c.restore(); }
  });
  // ⑤ 발밑에서 흙먼지가 양옆으로 밀려난다
  const dust = tint('fx_mist', INKS.fx_mist.dust), puffs = Array.from({ length: heavy ? 12 : 8 }, (_, i) => ({ x: (i % 2 ? 1 : -1) * rnd(90, 380) * big, y: rnd(-46, 10), s: rnd(150, 270) * Math.sqrt(big) }));
  if (dust) add((c, t) => {
    const u = t / (heavy ? 1000 : 780); if (u >= 1) return false;
    for (const d of puffs) { const s = d.s * (0.6 + 0.7 * ease(u)); c.globalAlpha = 0.85 * (1 - u) ** 1.2 * clamp01(t / 90); c.drawImage(dust, p.x + d.x * (0.4 + 0.6 * ease(u)) - s / 2, 596 + d.y - 30 * u - s / 2, s, s * 0.7); }
  });
  // ⑥ 막았을 때: 맞부딪힌 자리에서 금빛이 튄다
  if (guard && tex.fx_spark) add((c, t) => {
    const u = t / 300; if (u >= 1) return false;
    const s = 520 * big * (0.5 + 0.6 * ease(u)); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - u; c.drawImage(tex.fx_spark, p.x + 60 - s / 2, p.y - s / 2, s, s);
  });
}
