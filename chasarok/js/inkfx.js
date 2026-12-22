// 염라대왕의 공격: 붓을 휘두르지 않고 먹을 다스린다 (12-22 작성자 요청)
//  먹 연기가 손끝으로 모여들고(예비 동작), 한 줄기로 뻗어 나와 강림을 덮친다. 강공격은 붉게 달아오른 세 줄기.
//  먹 연기 그림(fx_ink_surge)은 작성자가 Gemini에서 받은 2페이즈 염라 그림에서 떼어 낸 것이다. 튀는 먹과 안개도 받은 그림(fx_splat · fx_mist)을 쓴다.
//  걸리는 시간은 다른 적의 공격(battlefx.js enemyStrike)과 같다: 모으기 300(강공격 560) → 덮침 90 → 맞은 뒤 60
import { add, tex, tint, spot, splatter, glow, sleep, ease, clamp01, rnd } from './battlefx.js';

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

export async function inkStrike(card, heroBox, heavy) {
  if (!card) return;
  const from = handAt(card), to = spot(heroBox, 0.42), red = heavy || from.awake, wait = heavy ? 560 : 300, fly = 240, go = wait + 90 - fly;
  card.classList.remove('windup', 'lunge', 'heavy');
  void card.offsetWidth;
  card.classList.add('windup');
  if (heavy) card.classList.add('heavy');

  // 모으기: 둘레의 먹 연기가 돌면서 손끝으로 빨려 든다
  const puffs = Array.from({ length: heavy ? 18 : 9 }, (_, i) => ({ a: rnd(0, 6.28), d: rnd(110, heavy ? 260 : 170), s: rnd(70, heavy ? 150 : 110), t0: (i / 18) * wait * 0.7, turn: rnd(1.2, 2.2) }));
  add((c, t) => {
    if (t > wait + 120) return false;
    const m = tint('fx_mist', red ? '#3a1210' : '#1b1714');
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

  // 덮침: 줄기가 손끝에서 강림까지 뻗는다. 머리가 닿는 순간이 맞는 순간
  const lanes = heavy ? [{ bend: -90, d: 0, k: 1, f: 1 }, { bend: 70, d: 45, k: 0.92, f: -1 }, { bend: -10, d: 20, k: 1.15, f: 1 }] : [{ bend: 46, d: 0, k: 0.95, f: 1 }];
  const dx = to.x - from.x, dy = to.y - from.y, L = Math.hypot(dx, dy) || 1;
  add((c, t) => {
    const im = tex.fx_ink_surge && (red ? tex.fx_ink_surge : plain(tex.fx_ink_surge));
    if (!im || t > go + fly + 420) return false;
    for (const q of lanes) {
      const v = t - go - q.d; if (v < 0) continue;
      const u = Math.min(1, (v / (fly - q.d)) ** 1.5), out = clamp01((v - fly) / 300); if (out >= 1) continue;
      const b = Math.sin(u * Math.PI) * q.bend, x = from.x + dx * u - (dy / L) * b - out * 40, y = from.y + dy * u + (dx / L) * b + out * 14;   // 머리의 자리
      const s = Math.max(0.55, (Math.hypot(x - from.x, y - from.y) + 60) / LEN) * q.k;
      const ang = Math.atan2(y - from.y + 1, x - from.x - 30);
      c.save();
      c.globalAlpha = clamp01(v / 50) * (1 - out);
      c.translate(x, y); c.rotate(ang); c.scale(s, s * q.f * (1 + 0.25 * Math.sin(v / 60))); c.rotate(-DIR);
      c.drawImage(im, -HEAD.x, -HEAD.y);
      c.restore();
    }
  });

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
