// 연출과 효과음: 장 제목, 피해 숫자, 흔들림, 번쩍임, 웹 오디오로 합성한 소리
const MUTE_KEY = 'chasarok_mute';
const $ = s => document.querySelector(s);

// ---------- 소리 ----------
let ctx = null;
export const sound = { muted: localStorage.getItem(MUTE_KEY) === '1' };

export const muteHooks = [];   // 배경음악이 소리 끄기 · 켜기를 듣는다

// ---------- 음량: 전체 · 배경음악 · 효과음 (0~1, 기기에 저장) ----------
// 소리 판마다 전체 → (배경음악 · 효과음) 갈래를 만든다. 효과음은 sfxOut, 배경음악은 musicOut 으로 나간다.
const VOL_KEY = 'chasarok_vol';
export const vol = { master: 1, bgm: 0.8, sfx: 0.9 };
try { Object.assign(vol, JSON.parse(localStorage.getItem(VOL_KEY) || '{}')); } catch { /* 처음 */ }
let buses = null;
const gainOf = v => Math.max(0, Math.min(1, v)) ** 2;   // 귀에 고르게 들리도록 제곱
function busesOf(c) {
  if (buses && buses.c === c) return buses;
  const master = c.createGain(), bgm = c.createGain(), fx = c.createGain();
  master.gain.value = gainOf(vol.master); bgm.gain.value = gainOf(vol.bgm); fx.gain.value = gainOf(vol.sfx);
  bgm.connect(master); fx.connect(master); master.connect(c.destination);
  return (buses = { c, master, bgm, sfx: fx });
}
export const sfxOut = c => busesOf(c).sfx;
export const musicOut = c => busesOf(c).bgm;
export function setVolume(kind, v) {
  vol[kind] = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(VOL_KEY, JSON.stringify(vol)); } catch { /* 저장 막힘 */ }
  if (buses && ctx === buses.c) buses[kind].gain.setTargetAtTime(gainOf(vol[kind]), ctx.currentTime, 0.03);
}
export function setMuted(m) {
  sound.muted = m;
  localStorage.setItem(MUTE_KEY, m ? '1' : '0');
  muteHooks.forEach(h => { try { h(m); } catch { /* 무시 */ } });
}

export function audioCtx() { return ac(); }
export function rawAudioCtx() { return ctx; }
function ac() {
  if (sound.muted) return null;
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch?.(() => {});
  return ctx;
}
// 아이폰: 화면을 나갔다 오거나 세로로 돌렸다 오면 소리 판이 'interrupted' 로 굳어 resume 이 듣지 않을 때가 있다.
//  → 깨워 보고, 그래도 안 깨면 소리 판을 새로 만든다 (음악은 onAudioRevive 로 다시 튼다). 다음 손길에 새 판이 깨어난다.
const reviveHooks = [];
export function onAudioRevive(f) { reviveHooks.push(f); }
let reviving = false;
export function reviveAudio() {
  if (sound.muted || document.hidden || !ctx) return;
  if (ctx.state === 'running') return;
  if (ctx.state !== 'closed') { try { ctx.resume().catch?.(() => {}); } catch { /* 무시 */ } }
  if (reviving) return;
  reviving = true;
  setTimeout(() => {
    reviving = false;
    if (document.hidden || sound.muted || (ctx && ctx.state === 'running')) return;
    const old = ctx; ctx = null;
    try { old?.close(); } catch { /* 이미 닫힘 */ }
    if (ac()) reviveHooks.forEach(h => { try { h(); } catch { /* 무시 */ } });
  }, 600);
}

function tone(c, { freq, type = 'sine', start = 0, dur = 0.3, vol = 0.3, slideTo = null, attack = 0.005 }) {
  const t = c.currentTime + start;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxOut(c));
  o.start(t); o.stop(t + dur + 0.05);
}

function noise(c, { start = 0, dur = 0.15, vol = 0.2, filter = 1200, q = 1 }) {
  const t = c.currentTime + start;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(), bp = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = filter; bp.Q.value = q;
  g.gain.value = vol;
  src.connect(bp).connect(g).connect(sfxOut(c));
  src.start(t);
}

const sounds = {
  // 북: 낮게 떨어지는 울림
  drum: c => { tone(c, { freq: 140, slideTo: 50, dur: 0.35, vol: 0.6 }); noise(c, { dur: 0.06, vol: 0.25, filter: 900 }); },
  // 강한 북 (강림이 맞을 때)
  hit: c => { tone(c, { freq: 90, slideTo: 38, dur: 0.45, vol: 0.7 }); noise(c, { dur: 0.12, vol: 0.35, filter: 500 }); },
  // 징: 배음이 섞인 긴 울림
  gong: c => { [1, 1.48, 2.02, 2.74].forEach((m, i) => tone(c, { freq: 160 * m, dur: 2.6 - i * 0.4, vol: 0.18 / (i + 1), attack: 0.02 })); },
  // 꽹과리: 짧고 높은 쇳소리
  clang: c => { [1, 1.37, 1.92].forEach(m => tone(c, { freq: 820 * m, type: 'square', dur: 0.18, vol: 0.05 })); },
  // 단서 획득: 맑은 두 음
  chime: c => { tone(c, { freq: 880, type: 'triangle', dur: 0.5, vol: 0.18 }); tone(c, { freq: 1320, type: 'triangle', start: 0.09, dur: 0.6, vol: 0.14 }); },
  // 선택: 붓이 지나가는 소리
  brush: c => noise(c, { dur: 0.12, vol: 0.12, filter: 2600, q: 0.6 }),
  // 주사위 굴림
  dice: c => { for (let i = 0; i < 6; i++) noise(c, { start: i * 0.07, dur: 0.04, vol: 0.2, filter: 3000, q: 2 }); },
  success: c => { tone(c, { freq: 523, type: 'triangle', dur: 0.25, vol: 0.18 }); tone(c, { freq: 784, type: 'triangle', start: 0.1, dur: 0.4, vol: 0.18 }); },
  fail: c => { tone(c, { freq: 220, type: 'sawtooth', slideTo: 140, dur: 0.45, vol: 0.08 }); },
  rope: c => { noise(c, { dur: 0.25, vol: 0.18, filter: 1600, q: 0.8 }); tone(c, { freq: 300, slideTo: 600, dur: 0.2, vol: 0.06, type: 'triangle' }); },
  victory: c => { sounds.clang(c); tone(c, { freq: 392, type: 'triangle', start: 0.15, dur: 0.3, vol: 0.18 }); tone(c, { freq: 523, type: 'triangle', start: 0.32, dur: 0.6, vol: 0.18 }); },
  bad: c => tone(c, { freq: 180, slideTo: 120, dur: 0.35, vol: 0.12, type: 'triangle' }),
  // 미니게임용
  bell: c => { [1, 2.01, 2.76].forEach((m, i) => tone(c, { freq: 220 * m, dur: 1.4 - i * 0.3, vol: 0.2 / (i + 1), attack: 0.004 })); },
  mok: c => { tone(c, { freq: 720, slideTo: 520, dur: 0.09, vol: 0.35, type: 'triangle' }); noise(c, { dur: 0.03, vol: 0.15, filter: 1800, q: 3 }); },
  bark: c => { tone(c, { freq: 420, slideTo: 260, dur: 0.12, vol: 0.2, type: 'sawtooth' }); tone(c, { freq: 400, slideTo: 250, start: 0.18, dur: 0.12, vol: 0.2, type: 'sawtooth' }); },
  alert: c => { tone(c, { freq: 660, dur: 0.12, vol: 0.12, type: 'square' }); tone(c, { freq: 990, start: 0.12, dur: 0.2, vol: 0.12, type: 'square' }); },
  whoosh: c => noise(c, { dur: 0.3, vol: 0.18, filter: 700, q: 0.5 }),
  // 조왕의 불씨: 화르륵 붙어 번지는 불 (fire) · 컷인이 뜰 때 불씨가 타닥이는 소리 (ember)
  fire: c => { noise(c, { dur: 0.9, vol: 0.5, filter: 320, q: 0.4 }); noise(c, { dur: 1.3, vol: 0.2, filter: 1500, q: 0.4 }); for (let i = 0; i < 10; i++) noise(c, { start: 0.12 + Math.random() * 1.1, dur: 0.03, vol: 0.3, filter: 2200 + Math.random() * 2400, q: 2 }); },
  ember: c => { noise(c, { dur: 0.5, vol: 0.3, filter: 420, q: 0.4 }); for (let i = 0; i < 7; i++) noise(c, { start: 0.1 + Math.random() * 0.8, dur: 0.03, vol: 0.25, filter: 2200 + Math.random() * 2400, q: 2 }); },
  // 사령의 일갈: 컷인에서 숨을 모으고(shout_in) 파동과 함께 터진다(shout) · 적패지: 소환장이 펼쳐지다 이름이 찍히고(seal_open, 도장 0.335초) 사슬이 감기다 붉은 고리가 0.37초에 조인다(seal).
  //  Suno로 받은 소리를 다듬어 넣었다 (12-22, 음악요청_AI_5차.md ④⑤): 일갈 = 한 사람의 고함 + 뒤에서 번지는 넋들의 고함 + 타격 · 북 / 적패지 = 종이, 쇠사슬, 쇠문이 잠기는 소리 + 북 · 징. 아래는 파일을 받기 전에만 나는 합성 소리다
  shout_in: c => { sounds.drum(c); noise(c, { start: 0.3, dur: 0.9, vol: 0.16, filter: 480, q: 0.6 }); },
  shout: c => { sounds.hit(c); noise(c, { dur: 0.9, vol: 0.5, filter: 460, q: 0.5 }); tone(c, { freq: 150, slideTo: 42, dur: 1, vol: 0.5 }); },
  seal_open: c => { for (let i = 0; i < 14; i++) noise(c, { start: Math.random() * 0.32, dur: 0.03, vol: 0.2, filter: 2600 + Math.random() * 3000, q: 1 }); tone(c, { freq: 140, slideTo: 50, start: 0.34, dur: 0.35, vol: 0.5 }); },
  seal: c => { noise(c, { dur: 0.36, vol: 0.16, filter: 1300, q: 0.5 }); tone(c, { freq: 120, slideTo: 38, start: 0.37, dur: 0.7, vol: 0.6 }); [1, 1.48, 2.02].forEach((m, i) => tone(c, { freq: 110 * m, start: 0.37, dur: 1.6 - i * 0.3, vol: 0.14 / (i + 1) })); },
  // 천둥: 가까운 것은 찢어지고 먼 것은 구른다 (12-22: Suno로 받은 소리 · assets/sfx/thunder*.mp3)
  thunder: c => { noise(c, { dur: 0.25, vol: 0.5, filter: 1400, q: 0.4 }); noise(c, { start: 0.05, dur: 1.8, vol: 0.9, filter: 150, q: 0.5 }); tone(c, { freq: 70, slideTo: 32, dur: 1.4, vol: 0.4 }); },
  thunder2: c => sounds.thunder(c), thunder3: c => sounds.thunder(c),
  thunder_far: c => { noise(c, { dur: 2.4, vol: 0.7, filter: 110, q: 0.5 }); }, thunder_far2: c => sounds.thunder_far(c),
  // 염라대왕 2페이즈의 내리꽂는 타격: 힘을 모으고(slam_in) → 보통 공격(slam) · 강공격(slam_big, 같은 순간에 천둥이 떨어진다)
  slam_in: c => tone(c, { freq: 44, slideTo: 105, dur: 0.6, vol: 0.4 }),
  slam: c => { sounds.hit(c); sounds.drum(c); noise(c, { dur: 0.35, vol: 0.6, filter: 800, q: 0.5 }); tone(c, { freq: 66, slideTo: 38, dur: 0.7, vol: 0.7 }); },
  slam_big: c => { sounds.slam(c); sounds.thunder(c); },
  tick: c => tone(c, { freq: 1500, dur: 0.04, vol: 0.06, type: 'square' }),
  step: c => noise(c, { dur: 0.05, vol: 0.07, filter: 420, q: 1.2 }),
  heart: c => { tone(c, { freq: 62, slideTo: 44, dur: 0.12, vol: 0.5 }); tone(c, { freq: 58, slideTo: 40, start: 0.2, dur: 0.14, vol: 0.38 }); },
  drip: c => tone(c, { freq: 1300, slideTo: 1800, dur: 0.05, vol: 0.04, type: 'triangle' }),
  // 극의 각성 (전체 화면 컷인): 징 + 큰북 + 꽹과리. assets/sfx/awaken.mp3 가 오면 그 소리를 쓴다
  awaken: c => { sounds.hit(c); sounds.gong(c); [0.12, 0.2, 0.28].forEach(s => [1, 1.37].forEach(m => tone(c, { freq: 900 * m, type: 'square', start: s, dur: 0.12, vol: 0.04 }))); },
  sob: c => { tone(c, { freq: 520, slideTo: 380, dur: 0.5, vol: 0.06, type: 'triangle' }); tone(c, { freq: 500, slideTo: 360, start: 0.45, dur: 0.6, vol: 0.05, type: 'triangle' }); }
};

// 녹음 효과음 (12-21: Suno로 받은 소리를 잘라 넣는다). assets/sfx/<이름>.mp3 가 있으면 그 소리, 없으면 위의 합성 소리.
//  처음 부를 때 받아 두고(그동안은 합성 소리), 없는 파일은 다시 찾지 않는다.
const SFX_FILES = new Set(['awaken', 'victory', 'gong', 'drum', 'hit', 'clang', 'fire', 'ember', 'rope', 'thunder', 'thunder2', 'thunder3', 'thunder_far', 'thunder_far2', 'shout_in', 'shout', 'seal_open', 'seal']);
// 파일 효과음 음량 (12-21 측정: 100ms 세기가 합성 소리보다 drum +5 · hit +3 · gong +10 · clang +18 · awaken +3 · victory +15 dB)
//  → 합성 소리보다 2~4dB 크게 들리도록 줄인다. 귀로 듣고 다시 맞출 값
// 12-22 불씨(fire · ember)와 오랏줄(rope): 북소리와 같거나 조금 작게. 앞서 쓰던 바람 소리는 북보다 18dB 작아 거의 들리지 않았다
const SFX_GAIN = { awaken: 1, victory: 0.3, gong: 0.45, drum: 0.75, hit: 0.95, clang: 0.18, fire: 1.1, ember: 0.7, rope: 0.5, thunder: 0.74, thunder2: 0.8, thunder3: 0.7, thunder_far: 0.7, thunder_far2: 0.8, shout_in: 0.5, shout: 0.5, seal_open: 0.7, seal: 0.76 };   // 천둥 · 일갈 · 적패지(12-22)는 북 · 타격보다 조금 크게
// 염라 2페이즈의 타격음(12-22)은 받은 타격 · 북 · 징 · 천둥을 늦춰 겹쳐 만든 것이라 wav 로 둔다. 견주어 듣기 · 다시 만들기: tools/slam-sound.html. 염라대왕전에서만 받는다 (js/storm.js)
//  크기는 맞는 소리(hit)보다 보통 공격 6dB · 강공격 7dB 크다
const SLAMS = ['slam_in', 'slam', 'slam_big'];
Object.assign(SFX_GAIN, { slam_in: 0.7, slam: 0.95, slam_big: 1 });
const sfxBuf = new Map();   // 이름 → AudioBuffer | null(없음) | 'loading'
function sfxFile(c, name) {
  const b = sfxBuf.get(name);
  if (b && b !== 'loading' && b.ctx === c) return b.buf;
  if (b === undefined || (b && b !== 'loading' && b.ctx !== c)) {
    sfxBuf.set(name, 'loading');
    fetch(`assets/sfx/${name}.${SLAMS.includes(name) ? 'wav' : 'mp3'}`).then(r => (r.ok ? r.arrayBuffer() : null))
      .then(a => (a ? new Promise((ok, no) => c.decodeAudioData(a, ok, no)) : null)).catch(() => null)
      .then(buf => sfxBuf.set(name, buf ? { buf, ctx: c } : null));
  }
  return null;
}
export function preloadSfx(boss = false) { const c = ac(); if (c) [...SFX_FILES, ...(boss ? SLAMS : [])].forEach(n => sfxFile(c, n)); }
// gain · rate: 같은 소리를 크기와 높낮이만 달리 낸다 (이어지는 천둥). 돌려주는 함수를 부르면 소리를 짧게 걷는다 (컷인을 눌러 넘겼을 때)
export function sfx(name, { gain = 1, rate = 1 } = {}) {
  const c = ac();
  if (!c || !sounds[name]) return;
  const buf = SFX_FILES.has(name) || SLAMS.includes(name) ? sfxFile(c, name) : null;
  if (buf) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buf; g.gain.value = (SFX_GAIN[name] ?? 1) * gain; s.playbackRate.value = rate; s.connect(g).connect(sfxOut(c)); s.start(); return () => { g.gain.setTargetAtTime(0, c.currentTime, 0.05); s.stop(c.currentTime + 0.3); }; }
  try { sounds[name](c); } catch { /* 소리 실패는 무시 */ }
}

// 녹음 소리를 막 받는 중이면 잠깐 기다렸다 낸다 (합성 소리로 대신하지 않게)
export async function sfxReady(name, opt, ms = 600) {
  const c = ac(), t = performance.now();
  while (c && !sfxFile(c, name) && sfxBuf.get(name) === 'loading' && performance.now() - t < ms) await new Promise(r => setTimeout(r, 40));
  sfx(name, opt);
}

// ---------- 화면 연출 ----------
function stageScale() {
  const st = $('#stage');
  return st.getBoundingClientRect().width / 1280;
}

// 요소 위로 떠오르는 숫자/글자
export function popAt(target, text, cls = '') {
  if (!target) return;
  const st = $('#stage'), sr = st.getBoundingClientRect(), tr = target.getBoundingClientRect(), k = stageScale();
  const p = document.createElement('div');
  p.className = 'pop ' + cls;
  p.textContent = text;
  p.style.left = `${(tr.left - sr.left + tr.width / 2) / k}px`;
  p.style.top = `${(tr.top - sr.top + tr.height * 0.35) / k}px`;
  st.appendChild(p);
  setTimeout(() => p.remove(), 1100);
}

export function shake(sel = '#battle') {
  const n = $(sel);
  if (!n) return;
  n.classList.remove('shake');
  void n.offsetWidth;
  n.classList.add('shake');
}

// 화면이 통째로 흔들린다: 닿는 순간 때린 쪽(왼쪽 아래)으로 튀었다가 잦아든다 (염라 2페이즈의 타격)
//  배경은 흔들리는 만큼 다가와 있어 가장자리가 비지 않는다. #stage 를 움직이면 검은 띠가 비치고,
//  전투판까지 키우면 휴대폰이 글씨를 전부 다시 그리느라 0.15초쯤 끊긴다 (재어 봄)
export function quakeAll(amp = 16, ms = 460) {
  if (!window.CSS?.supports?.('translate', '1px')) return shake('#battle');
  const n = 12, near = [], far = [];
  for (let i = 0; i <= n; i++) {
    const a = amp * (1 - i / n) ** 2, d = i % 2 ? a : -a, translate = `${d}px ${-d * 0.55}px`;
    near.push({ translate }); far.push({ translate, scale: `${1 + a / 340}` });
  }
  $('#battle')?.animate(near, { duration: ms });
  document.querySelectorAll('#bg, .storm-sky').forEach(e => e.animate(far, { duration: ms }));
}

// 큰 소리가 또렷하게: 배경음악을 잠깐 낮췄다 되돌린다
export function duck(to = 0.3, hold = 300) {
  const c = ctx, g = buses?.c === c && buses?.bgm.gain;
  if (!c || !g) return;
  g.cancelScheduledValues(c.currentTime); g.setTargetAtTime(gainOf(vol.bgm) * to, c.currentTime, 0.015);
  setTimeout(() => g.setTargetAtTime(gainOf(vol.bgm), c.currentTime, 0.3), hold);
}

export function flash(color = 'red') {
  const f = document.createElement('div');
  f.className = 'flash ' + color;
  $('#stage').appendChild(f);
  setTimeout(() => f.remove(), 450);
}

// 장 제목 카드: 클릭하거나 잠시 기다리면 사라진다
export function titleCard(main, sub = '', { ms = 2000, sound: s = 'gong' } = {}) {
  return new Promise(resolve => {
    const o = document.createElement('div');
    o.className = 'title-card';
    o.innerHTML = `<div class="tc-ink"></div><div class="tc-seal"></div><div class="tc-main"></div><div class="tc-sub"></div>`;
    o.querySelector('.tc-main').textContent = main;
    o.querySelector('.tc-sub').textContent = sub;
    $('#stage').appendChild(o);
    if (s) sfx(s);
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      o.classList.add('out');
      setTimeout(() => { o.remove(); resolve(); }, 400);
    };
    o.addEventListener('click', end);
    setTimeout(end, ms);
  });
}
