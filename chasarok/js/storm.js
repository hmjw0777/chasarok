// 염라대왕의 하늘 (12-22 작성자 요청: "트레일러 장면을 보스전 앞에 · 2페이즈는 어두워지고 천둥이 뒤에서 계속")
//  ① yeomraRise   전투 바로 앞의 등장 연출 (트레일러의 염라대왕 장면과 같은 그림 · 같은 순서). 장면 값 rise
//  ② 대사 줄의 shot  eye(붉은 눈 가까이) · dark(어둠 속 눈만) · awake(본모습). 2페이즈로 넘어가는 대사에서 쓴다
//  ③ stormOn · strike · stormOff  전투 배경 뒤에서 이어지는 번개와 천둥
// 바꿔 끼우기: 번개 그림 assets/fx/fx_bolt1~3.webp · 천둥 assets/sfx/thunder · thunder2 · thunder3 · thunder_far · thunder_far2.mp3 · 곡 assets/bgm/boss2.mp3 (같은 이름으로 넣으면 된다)
import { $, el, loadImage, ready, wait, session, fast, lineHooks } from './ui.js';
import { sfx, sfxReady, preloadSfx } from './fx.js';
import { bgm } from './bgm.js';

const gentle = matchMedia('(prefers-reduced-motion: reduce)');   // 움직임 줄이기: 흔들림 · 번쩍임을 약하게
const between = (a, b) => a + Math.random() * (b - a);
const skipping = () => fast.on && fast.seenScene;                 // 빨리 넘기기로 이미 본 장면을 지나는 중
const small = () => document.body.classList.contains('phone') ? 1.5 : 1;   // 먼 천둥은 낮은 소리라 휴대폰 스피커에서 약하게 들린다: 그만큼 키운다

// ---------- 그림 ----------
const pics = {};
const pic = name => (pics[name] ||= loadImage(name));
export const boltPic = () => (pics.fx_bolt2 && ready(pics.fx_bolt2) ? pics.fx_bolt2 : null);   // 강공격이 강림에게 내리꽂는 번개: 염라 쪽에서 비스듬히 떨어지는 그림 (js/inkfx.js)
export const preloadStorm = () => { ['battle_yeomra_rise', 'battle_yeomra_eyes', 'enemy_yeomra_awake', 'fx_fog', 'fx_bolt1', 'fx_bolt2', 'fx_bolt3'].forEach(pic); preloadSfx(true); };
function put(name, cls) { const p = pic(name), im = ready(p) ? p.cloneNode() : loadImage(name); im.className = cls; im.alt = ''; im.draggable = false; return im; }
async function got(name, ms = 2500) { for (const t = performance.now(); !ready(pic(name)); await wait(40)) if (performance.now() - t > ms) return false; return true; }

// ---------- ① 등장 연출 ----------
// 검은 화면과 먼 천둥 → 어둠 속 붉은 눈 → 멀리서 번개가 비춰 얼굴이 드러남 → 번쩍! 가까운 천둥과 함께 전체 모습(곡 시작) → 붓글씨 이름 → 눈만 남기고 어두워져 전투로
// 누르거나 Space · Enter · Esc 로 바로 넘어간다. 보여 줬으면 true
const NEAR = 1500, WIDE = 3500;
export async function yeomraRise(R, sid) {
  if (skipping() || replayed()) return false;
  const o = el('div', 'yr', `<div class="yr-near"><i class="yr-vig"></i><i class="yr-shade"></i><i class="yr-eye"></i></div>
    <div class="yr-wide"><div class="yr-cam"></div><i class="yr-fog a"></i><i class="yr-fog b"></i><i class="yr-floor"></i><div class="yr-embers">${embers(18)}</div></div>
    <div class="yr-cap"><i></i><b></b></div><i class="yr-black"></i><i class="yr-eye last"></i><i class="yr-white"></i>`);
  o.querySelector('.yr-cap b').textContent = R.title || '';
  $('#stage').appendChild(o);
  bgm(null); preloadStorm();
  const t0 = performance.now(), late = [];
  let done = false, struck = false, out;
  const over = new Promise(r => { out = r; });
  const at = (ms, f) => late.push(setTimeout(() => { if (!done && sid === session.id) f(); }, ms));
  const hit = () => { struck = true; bgm(R.bgm || 'boss'); };
  const end = quick => {
    if (done) return;
    done = true; late.forEach(clearTimeout); window.removeEventListener('keydown', onKey, true);
    if (!struck && sid === session.id) hit();
    o.classList.add('end');
    setTimeout(() => {   // 검은 화면 밑에서 전투를 그린 뒤 걷는다
      out(true); if (sid === session.id) sfx('drum');
      setTimeout(() => o.classList.add('out'), 60); setTimeout(() => o.remove(), 760);
    }, quick ? 260 : 620);
  };
  const onKey = e => { if (![' ', 'Enter', 'Escape'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); if (performance.now() - t0 > 450) end(true); };
  window.addEventListener('keydown', onKey, true);
  o.addEventListener('click', () => { if (performance.now() - t0 > 450) end(true); });   // 앞 화면에서 누르던 손이 이어져 바로 넘어가지 않게
  setTimeout(() => { if (!done) sfxReady('thunder_far', { gain: .5 * small() }); }, 120);
  const ok = await got('battle_yeomra_rise') && await got('battle_yeomra_eyes', 800);
  if (done) return over;
  if (!ok || sid !== session.id) {   // 그림을 못 받았으면 연출 없이 그대로 싸운다
    done = true; window.removeEventListener('keydown', onKey, true); o.remove();
    if (sid === session.id) bgm(R.bgm || 'boss');
    return false;
  }
  o.querySelector('.yr-near').prepend(put('battle_yeomra_eyes', 'yr-face'));
  const cam = o.querySelector('.yr-cam'); cam.append(put('battle_yeomra_rise', 'yr-full'), el('i', 'yr-eye'));
  await wait(Math.max(0, 620 - (performance.now() - t0)));
  if (done) return over;
  o.classList.add('near');
  at(NEAR, () => {
    o.classList.remove('near'); o.classList.add('wide');
    cam.animate(camera(WIDE + 700), { duration: WIDE + 700, fill: 'both' });
    sfx('thunder'); hit();
  });
  at(NEAR + 980, () => { o.classList.add('named'); sfx('brush'); });
  at(NEAR + WIDE, () => end(false));
  return over;
}
// 트레일러와 같은 카메라: 눈을 축으로 확 당겼다 놓고, 흔들림이 잦아들며 천천히 다가간다 (60분의 1초마다 한 자리)
function camera(ms) {
  const K = [], N = Math.round(ms * 0.06);
  for (let d = 0; d <= N; d++) {
    const a = gentle.matches ? 0 : 11.3 * Math.exp(-d / 7), z = 1.012 + 0.054 * d / N + (gentle.matches ? 0 : 0.3 * Math.exp(-d / 4.2));
    K.push({ transform: `translate(${(a * Math.sin(d * 2.3)).toFixed(2)}px, ${(a * Math.cos(d * 2.9)).toFixed(2)}px) scale(${z.toFixed(4)})` });
  }
  return K;
}
const embers = n => Array.from({ length: n }, () => `<i style="--x:${between(-20, 1390) | 0}px;--d:${between(2.4, 4.6).toFixed(2)}s;--w:-${between(0, 4).toFixed(2)}s;--s:${between(2.4, 5.6).toFixed(1)}px;--o:${between(.5, 1).toFixed(2)}"></i>`).join('');
// 미니게임 탭에서 '다시 해 본다'로 화면을 새로 연 판: 방금 본 연출을 또 보이지 않는다
const replayed = () => performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload' && new URLSearchParams(location.search).has('arcade');

// ---------- ② 대사와 함께 보이는 장면 ----------
let shot = null;
function closeShot() { if (!shot) return; const s = shot; shot = null; $('#portrait').style.visibility = ''; s.classList.add('out'); setTimeout(() => s.remove(), 380); }
function openShot(kind) {
  const s = el('div', 'yr-shot ' + kind);
  if (kind === 'awake') { s.append(el('i', 'yr-back'), put('enemy_yeomra_awake', 'yr-awake')); setTimeout(() => { if (shot === s) strike('near', true, Math.random() < .5 ? 140 : 1140); }, 1300); }   // 다 드러난 뒤 등 뒤에서 한 번 더
  else s.append(put('battle_yeomra_eyes', 'yr-face'), el('i', 'yr-vig'), el('i', 'yr-eye'));
  $('#portrait').after(s); shot = s;
  $('#portrait').style.visibility = 'hidden';   // 사라지는 중인 앞 인물이 번쩍일 때 겹쳐 비치지 않게
}
lineHooks.push(line => {
  if (line.preload) { preloadStorm(); stormOff(); }   // 이긴 뒤의 어두운 하늘에서 나갔다가 앞의 저장으로 돌아온 경우까지 맑은 하늘에서 시작한다
  closeShot();
  if ('bgm' in line) bgm(line.bgm);
  if (line.storm) stormOn();
  if (line.fx === 'thunder' && !skipping()) strike('near', true);   // 소리와 번쩍임은 대사 연출(ui.js lineFx)이 낸다
  if (line.fx === 'calm') stormOff();
  if (line.shot && !skipping()) openShot(line.shot);
});

// ---------- ③ 이어지는 번개 ----------
// 하늘(배경 바로 위, 인물 뒤)에 층 하나: 어둠 + 구름 속에서 번지는 빛 + 번개 줄기.
// 빛은 번개가 칠 때마다 작은 캔버스에 한 번만 그리고, 움직이는 것은 투명도뿐이다 (휴대폰에서도 가볍게)
// 번개 그림: w 무대에서의 너비 · top 위 자리 · at 줄기가 지나는 자리(0~1). 빛의 한가운데와 맞추고, 뒤집어도 그 자리는 움직이지 않는다
const BOLTS = [{ n: 'fx_bolt1', w: 400, top: 0, at: .5 }, { n: 'fx_bolt2', w: 460, top: 0, at: .74 }, { n: 'fx_bolt3', w: 1000, top: -10, at: .5 }];
const THUNDER = { near: ['thunder', 'thunder2', 'thunder3'], far: ['thunder_far', 'thunder_far2'] };   // 돌아가며 낸다: 같은 소리가 이어지지 않게
let S = null; const told = { near: 0, far: 0 };
export function stormOn(heat) {
  if (S) { if (heat) { S.heat = heat; closeShot(); clearTimeout(S.timer); plan(between(3400, 4800)); } return; }   // 전투가 시작될 때: 첫 번개(battle.js)와 겹치지 않게 다시 잰다
  const bg = $('#bg'), box = el('div', 'layer storm-sky', '<i class="ss-dark"></i><canvas class="ss-lit" width="640" height="360"></canvas>');
  bg.after(box); bg.classList.add('storm');
  S = { sid: session.id, bg: bg.dataset.name, box, heat: heat || (() => 0), n: 0, sky: loadImage(bg.dataset.name) };
  preloadStorm();
  S.watch = setInterval(() => { if (S && (S.sid !== session.id || bg.dataset.name !== S.bg)) stormOff(); }, 300);   // 타이틀로 나갔거나 다른 곳으로 옮겼다
  plan(between(2600, 3800));
}
// keepDark: 이긴 뒤에는 하늘이 개는 대사(fx: calm)가 나올 때까지 어두운 채로 둔다
export function stormOff(keepDark = false) {
  if (S) { clearTimeout(S.timer); clearInterval(S.watch); S.box.remove(); S = null; closeShot(); }
  if (!keepDark) $('#bg').classList.remove('storm');
}
// 다음 번개까지: 처음에는 5초 안팎, 포박 게이지가 찰수록 잦아져 끝에는 3초 안팎 (끝으로 갈수록 몰아치게)
function plan(ms) {
  S.timer = setTimeout(() => {
    if (!S) return;
    if (!document.hidden && !$('#battle').hidden) strike(++S.n % 2 ? 'far' : 'near');
    plan((5200 - 2400 * Math.min(1, S.heat() || 0)) * between(.65, 1.35));
  }, ms);
}
// 내리꽂는 타격의 앞뒤에는 다른 천둥이 끼어들지 않는다: 울리던 것도 걷는다. 때리기 직전이 고요해야 타격이 커 보인다 (battle.js)
export function hush() { if (!S) return; clearTimeout(S.timer); clearTimeout(S.boom); S.fade?.(); S.fade = null; plan(between(3200, 4800)); }
export function strike(kind = 'near', silent = false, where = null) {
  if (!S) return;
  const near = kind === 'near', B = near ? BOLTS[Math.floor(Math.random() * 3)] : null, bolt = B && pic(B.n);
  const x = where ?? (!near ? between(180, 1180) : Math.random() < .72 ? between(450, 690) : between(1080, 1200)), y = near ? 110 : between(40, 130);   // 가까운 번개는 두 사람 사이, 가끔 염라 뒤에 떨어진다
  light(x, y, near);
  const lit = S.box.querySelector('.ss-lit'), soft = gentle.matches;
  lit.getAnimations?.().forEach(a => a.cancel());
  lit.animate(soft ? [{ opacity: 0 }, { opacity: near ? .5 : .35, offset: .3 }, { opacity: 0 }]
    : near ? [{ opacity: 0 }, { opacity: 1, offset: .03 }, { opacity: .3, offset: .13 }, { opacity: .95, offset: .18 }, { opacity: .35, offset: .34 }, { opacity: .5, offset: .4 }, { opacity: 0 }]
      : [{ opacity: 0 }, { opacity: .8, offset: .08 }, { opacity: .35, offset: .2 }, { opacity: .7, offset: .32 }, { opacity: 0 }], { duration: near ? 1000 : 1300 });
  if (near && ready(bolt)) {   // 줄기는 빛보다 먼저 사라진다
    const im = bolt.cloneNode(); im.className = 'ss-bolt'; im.alt = '';
    im.style.cssText = `width:${B.w}px;left:${x - B.at * B.w}px;top:${B.top}px;transform-origin:${B.at * 100}% 0;transform:scaleX(${Math.random() < .5 ? -1 : 1})`;
    S.box.appendChild(im);
    im.animate(soft ? [{ opacity: 0 }, { opacity: .6, offset: .2 }, { opacity: 0 }] : [{ opacity: 1 }, { opacity: .35, offset: .2 }, { opacity: 1, offset: .3 }, { opacity: .5, offset: .6 }, { opacity: 0 }], { duration: soft ? 900 : 560, fill: 'forwards' })
      .finished.catch(() => {}).then(() => im.remove());
  }
  if (silent) return;
  const me = S;   // 빛이 먼저, 소리는 조금 뒤에
  S.boom = setTimeout(() => {
    if (S !== me || S.sid !== session.id || document.hidden) return;
    const kin = near ? 'near' : 'far', list = THUNDER[kin]; S.fade = sfx(list[told[kin]++ % list.length], { gain: near ? between(.65, .9) : between(.45, .75) * small(), rate: between(.88, 1.08) });   // 먼 천둥은 곡과 비슷하게, 가까운 천둥은 그보다 크게
  }, near ? between(70, 190) : between(380, 950));
}
// 배경 그림을 번개 둘레만 차갑게 밝혀, 구름 뒤에서 번진 빛처럼 보이게 한다 (멀어질수록 어두운 채로 둬야 번개 줄기가 산다)
function light(x, y, near) {
  const c = S.box.querySelector('.ss-lit'), g = c.getContext('2d'), W = c.width, H = c.height, k = W / 1280;
  const spot = (r, stops) => { const q = g.createRadialGradient(x * k, y * k, 0, x * k, y * k, r * k); stops.forEach(([o, v]) => q.addColorStop(o, v)); return q; };
  const fill = (how, style, a = 1) => { g.globalCompositeOperation = how; g.globalAlpha = a; if (style === S.sky) g.drawImage(S.sky, 0, 0, W, H); else { g.fillStyle = style; g.fillRect(0, 0, W, H); } g.globalAlpha = 1; };
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
  if (!ready(S.sky)) return;
  fill('source-over', S.sky); fill('lighter', S.sky, near ? .34 : .28);
  fill('color', 'rgba(140,150,178,.66)');
  fill('color-dodge', spot(near ? 300 : 260, [[0, 'rgba(176,184,206,.5)'], [1, 'rgba(176,184,206,0)']]));
  fill('destination-in', spot(near ? 760 : 520, [[0, 'rgba(0,0,0,.96)'], [.3, 'rgba(0,0,0,.8)'], [.55, 'rgba(0,0,0,.46)'], [.8, 'rgba(0,0,0,.2)'], [1, near ? 'rgba(0,0,0,.12)' : 'rgba(0,0,0,0)']]));
}
