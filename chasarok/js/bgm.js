// 배경음악: 웹 오디오로 그 자리에서 연주하는 국악풍 음악 (음원 파일 없음 · 저작권 걱정 없음)
//  악기: 가야금(뜯는 줄 · Karplus-Strong), 대금(입김 섞인 피리 소리), 해금(활로 켜는 줄), 장구, 징, 꽹과리
//  선법: 평조(솔 라 도 레 미 · 밝다) / 계면조(라 도 레 미 솔 · 슬프다. 미는 떨고 레는 도로 꺾는다)
//  장단: 굿거리(마을) · 휘모리(전투) · 느린 진양조풍(타이틀 · 저승 · 엔딩)
import { audioCtx, rawAudioCtx, sound, muteHooks, reviveAudio, onAudioRevive, musicOut } from './fx.js';

const rnd = () => Math.random();
const pick = a => a[Math.floor(rnd() * a.length)];
const semi = (base, n) => base * Math.pow(2, n / 12);

// 선법: 한 옥타브 안의 반음 위치
const PYEONG = [0, 2, 5, 7, 9];     // 평조 (솔 기준: 솔 라 도 레 미)
const GYEMYEON = [0, 3, 5, 7, 10];  // 계면조 (라 기준: 라 도 레 미 솔)
function scale(base, steps, octaves) {
  const out = [];
  for (let o = 0; o < octaves; o++) for (const s of steps) out.push(semi(base, s + 12 * o));
  out.push(semi(base, 12 * octaves));
  return out;
}

// ---------- 공용 노드: 음악 전용 볼륨 · 잔향 ----------
let master = null, noiseBuf = null;
function out(c) {
  if (master) return master;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18; comp.ratio.value = 3;
  master = c.createGain(); master.gain.value = 0.42;
  const verb = c.createConvolver(), wet = c.createGain();
  const len = Math.floor(c.sampleRate * 2.6), ir = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / len, 3); }
  verb.buffer = ir; wet.gain.value = 0.28;
  master.connect(comp); master.connect(verb).connect(wet).connect(comp);
  comp.connect(musicOut(c));
  return master;
}
function noise(c) {
  if (noiseBuf) return noiseBuf;
  noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
  return noiseBuf;
}
function env(c, dest, t, { a = 0.01, peak = 0.3, hold = 0, rel = 0.3 }) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  if (hold) g.gain.setValueAtTime(peak, t + a + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
  g.connect(dest);
  return g;
}
function vibrato(c, param, t, end, rate, depth, delay = 0.2) {
  const lfo = c.createOscillator(), g = c.createGain();
  lfo.frequency.value = rate;
  g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + delay); g.gain.linearRampToValueAtTime(depth, t + delay + 0.35);
  lfo.connect(g).connect(param); lfo.start(t); lfo.stop(end + 0.1);
}

// ---------- 악기 ----------
// 가야금: 뜯은 줄 소리를 미리 만들어 두고 재생 속도로 음높이를 맞춘다 (농현 · 꺾기도 재생 속도로)
const ksCache = new Map();
function ksBuffer(c, f) {
  const N = Math.max(8, Math.round(c.sampleRate / f));
  if (ksCache.has(N)) return ksCache.get(N);
  const len = Math.floor(c.sampleRate * 2.4), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  const ring = new Float32Array(N); let prev = 0;
  for (let i = 0; i < N; i++) { prev = prev * 0.45 + (rnd() * 2 - 1) * 0.55; ring[i] = prev; }
  for (let i = 0, k = 0; i < len; i++) { const a = ring[k], b = ring[(k + 1) % N]; d[i] = a; ring[k] = (a + b) * 0.4985; k = (k + 1) % N; }
  const r = { buf, f0: c.sampleRate / N }; ksCache.set(N, r); return r;
}
function gayageum(c, dest, t, f, { dur = 1, vol = 0.5, vib = 0, bend = 0 } = {}) {
  const { buf, f0 } = ksBuffer(c, f), src = c.createBufferSource(), lp = c.createBiquadFilter();
  src.buffer = buf; const rate = f / f0; src.playbackRate.setValueAtTime(rate, t);
  if (bend) { src.playbackRate.setValueAtTime(rate, t + dur * 0.45); src.playbackRate.exponentialRampToValueAtTime(rate * bend, t + dur * 0.8); }
  if (vib) vibrato(c, src.playbackRate, t, t + dur, 5.2, rate * vib, 0.25);
  lp.type = 'lowpass'; lp.frequency.value = 2600;
  const g = env(c, dest, t, { a: 0.004, peak: vol, hold: Math.max(0, dur - 0.25), rel: 0.6 });
  src.connect(lp).connect(g); src.start(t); src.stop(t + dur + 0.8);
}
// 대금: 아래에서 밀어 올려 들어가고, 길게 끌면 떤다. 입김 소리가 섞인다
function daegeum(c, dest, t, f, { dur = 1, vol = 0.12, vib = 0.012, bend = 0 } = {}) {
  const o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain();
  o.type = 'sine'; o2.type = 'triangle'; g2.gain.value = 0.18;
  for (const x of [o, o2]) {
    const m = x === o ? 1 : 2;
    x.frequency.setValueAtTime(f * m * 0.965, t); x.frequency.exponentialRampToValueAtTime(f * m, t + 0.14);
    if (bend) { x.frequency.setValueAtTime(f * m, t + dur * 0.55); x.frequency.exponentialRampToValueAtTime(f * m * bend, t + dur * 0.85); }
    if (vib && dur > 0.7) vibrato(c, x.frequency, t, t + dur, 4.6, f * m * vib, 0.35);
  }
  const g = env(c, dest, t, { a: 0.12, peak: vol, hold: Math.max(0, dur - 0.3), rel: 0.35 });
  o.connect(g); o2.connect(g2).connect(g);
  const n = c.createBufferSource(), bp = c.createBiquadFilter();
  n.buffer = noise(c); n.loop = true; bp.type = 'bandpass'; bp.frequency.value = f * 2.2; bp.Q.value = 1.4;
  const ng = env(c, dest, t, { a: 0.05, peak: vol * 0.35, hold: Math.max(0, dur - 0.3), rel: 0.3 });
  n.connect(bp).connect(ng);
  for (const x of [o, o2, n]) { x.start(t); x.stop(t + dur + 0.5); }
}
// 해금: 코맹맹이 같은 활 소리. 음 사이를 미끄러져 간다
function haegeum(c, dest, t, f, { dur = 1, vol = 0.07, from = 0, vib = 0.018, bend = 0 } = {}) {
  const o = c.createOscillator(), lp = c.createBiquadFilter(), pk = c.createBiquadFilter();
  o.type = 'sawtooth';
  if (from) { o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.18); } else o.frequency.setValueAtTime(f, t);
  if (bend) { o.frequency.setValueAtTime(f, t + dur * 0.55); o.frequency.exponentialRampToValueAtTime(f * bend, t + dur * 0.85); }
  if (vib) vibrato(c, o.frequency, t, t + dur, 5.8, f * vib, 0.3);
  lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.8;
  pk.type = 'peaking'; pk.frequency.value = 1100; pk.gain.value = 7; pk.Q.value = 2;
  const g = env(c, dest, t, { a: 0.09, peak: vol, hold: Math.max(0, dur - 0.25), rel: 0.3 });
  o.connect(lp).connect(pk).connect(g); o.start(t); o.stop(t + dur + 0.5);
}
// 장구: 쿵(북편) · 덕(채편) · 덩(같이)
function kung(c, dest, t, v = 1) {
  const o = c.createOscillator(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.22);
  o.connect(env(c, dest, t, { a: 0.003, peak: 0.55 * v, rel: 0.4 })); o.start(t); o.stop(t + 0.5);
}
function deok(c, dest, t, v = 1) {
  const n = c.createBufferSource(), bp = c.createBiquadFilter();
  n.buffer = noise(c); bp.type = 'bandpass'; bp.frequency.value = 3000; bp.Q.value = 1.6;
  n.connect(bp).connect(env(c, dest, t, { a: 0.001, peak: 0.45 * v, rel: 0.06 })); n.start(t, rnd()); n.stop(t + 0.1);
  const o = c.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(820, t); o.frequency.exponentialRampToValueAtTime(560, t + 0.05);
  o.connect(env(c, dest, t, { a: 0.001, peak: 0.12 * v, rel: 0.05 })); o.start(t); o.stop(t + 0.1);
}
// 징: 낮게 오래 울리며 살짝 처진다
function jing(c, dest, t, v = 1) {
  [[1, 0.3], [1.012, 0.22], [2.32, 0.06], [3.1, 0.03]].forEach(([m, a]) => {
    const o = c.createOscillator(); o.frequency.setValueAtTime(112 * m, t); o.frequency.exponentialRampToValueAtTime(107 * m, t + 3.5);
    o.connect(env(c, dest, t, { a: 0.05, peak: a * v, rel: 4.2 })); o.start(t); o.stop(t + 4.5);
  });
}
// 꽹과리: 짧은 쇳소리
function kkwaeng(c, dest, t, v = 1) {
  [1, 1.41, 1.93].forEach(m => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 980 * m; o.connect(env(c, dest, t, { a: 0.002, peak: 0.022 * v, rel: 0.12 })); o.start(t); o.stop(t + 0.2); });
}
// 깔린 소리: 낮은 두 음이 천천히 숨 쉰다 (저승 · 긴장)
function drone(c, dest, freqs, vol) {
  const g = c.createGain(); g.gain.value = 0.0001; g.connect(dest);
  g.gain.setTargetAtTime(vol, c.currentTime, 1.2);
  const nodes = freqs.map((f, i) => {
    const o = c.createOscillator(), og = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
    o.type = i ? 'triangle' : 'sine'; o.frequency.value = f; og.gain.value = i ? 0.35 : 0.6;
    lfo.frequency.value = 0.07 + i * 0.05; lg.gain.value = 0.25;
    lfo.connect(lg).connect(og.gain); o.connect(og).connect(g); o.start(); lfo.start();
    return [o, lfo];
  }).flat();
  return () => { g.gain.setTargetAtTime(0.0001, c.currentTime, 0.4); nodes.forEach(n => n.stop(c.currentTime + 2)); };
}

// ---------- 선율 짓기 ----------
// 한 장단 길이의 가락을 지어, A A' B A 꼴로 되풀이한다 (같은 가락이 돌아와야 음악처럼 들린다)
function phrase(st, m) {
  const notes = []; let at = 0, pos = st.pos;
  while (at < m.cycle) {
    const len = Math.min(pick(m.lens), m.cycle - at);
    if (rnd() < m.rest && at) { at += len; continue; }
    pos = Math.max(m.low ?? 0, Math.min(m.scale.length - 1, pos + pick([-2, -1, -1, 0, 1, 1, 2])));
    notes.push({ at, len, i: pos });
    at += len;
  }
  // 끝음은 으뜸음 쪽으로
  if (notes.length) { const last = notes[notes.length - 1]; last.i = m.home + (last.i > m.home + 2 ? 5 : 0); last.i = Math.min(m.scale.length - 1, last.i); }
  st.pos = notes.length ? notes[notes.length - 1].i : pos;
  return notes;
}
function vary(notes, m) {
  return notes.map((n, k) => (k >= notes.length - 2 ? { ...n, i: Math.max(0, Math.min(m.scale.length - 1, n.i + pick([-1, 1, 2]))) } : n));
}

// ---------- 분위기 ----------
// slot: 한 칸의 길이(초) · cycle: 한 장단의 칸 수 · drums: 칸마다 D 덩 K 쿵 T 덕 t 작은 덕 J 징 G 꽹과리
const A3 = 220, G3 = 196, E3 = 164.8, A2 = 110;
const MOODS = {
  title: { slot: 0.5, cycle: 12, scale: scale(semi(A3, 7), GYEMYEON, 2), home: 0, low: 0, lens: [3, 4, 6, 2], rest: 0.12, inst: 'daegeum', mode: 'g',
    drums: { 0: 'J', 6: 'k' }, jingEvery: 2, pluckRoot: [A2, semi(A2, 7)], vol: 1 },
  village: { slot: 0.27, cycle: 12, scale: scale(G3, PYEONG, 2), home: 5, low: 2, lens: [1, 2, 3, 1, 2], rest: 0.08, inst: 'gayageum', mode: 'p',
    drums: { 0: 'D', 2: 't', 3: 'T', 5: 'K', 7: 'T', 9: 'K', 10: 'T' }, drumVol: 0.45, pluckRoot: [G3 / 2], vol: 1.2 },
  under: { slot: 0.45, cycle: 16, scale: scale(E3, GYEMYEON, 2), home: 5, low: 2, lens: [4, 6, 3, 8], rest: 0.25, inst: 'haegeum', mode: 'g',
    drums: { 0: 'J' }, jingEvery: 2, drone: [55, 82.4], droneVol: 0.07, vol: 1 },
  battle: { slot: 0.13, cycle: 16, scale: scale(A2, GYEMYEON, 2), home: 0, low: 0, lens: [1, 1, 2, 2], rest: 0.05, inst: 'gayageum', mode: 'g',
    drums: { 0: 'D', 2: 'T', 4: 'K', 6: 'T', 8: 'D', 10: 'T', 12: 'K', 13: 'T', 14: 'T' }, drumVol: 0.6, gong: [0, 4, 8, 12], hiEvery: 8, vol: 0.85 },
  tension: { slot: 0.5, cycle: 8, scale: scale(semi(E3, 12), GYEMYEON, 1), home: 0, low: 0, lens: [8], rest: 0.4, inst: 'gayageum', mode: 'g',
    drums: { 0: 'k', 4: 't' }, drumVol: 0.5, drone: [55, 82.4], droneVol: 0.05, vol: 0.7 },
  trial: { slot: 0.6, cycle: 8, scale: scale(G3, PYEONG, 2), home: 0, low: 0, lens: [4, 6, 8, 2], rest: 0.15, inst: 'daegeum', mode: 'p',
    drums: { 0: 'K', 0.5: 'J' }, jingEvery: 2, drumVol: 0.8, drone: [49, 73.4], droneVol: 0.04, vol: 0.9 },
  dawn: { slot: 0.42, cycle: 12, scale: scale(semi(G3, 12), PYEONG, 1), home: 0, low: 0, lens: [2, 3, 4, 6], rest: 0.08, inst: 'daegeum', mode: 'p',
    drums: {}, arp: [0, 3, 6, 9], arpScale: scale(G3, PYEONG, 2), vol: 1 },
  sorrow: { slot: 0.55, cycle: 12, scale: scale(A3, GYEMYEON, 1), home: 0, low: 0, lens: [3, 4, 6], rest: 0.2, inst: 'haegeum', mode: 'g',
    drums: {}, drone: [55], droneVol: 0.05, pluckRoot: [A2], vol: 1.3 },
  tale: { slot: 0.5, cycle: 12, scale: scale(A3, GYEMYEON, 2), home: 0, low: 0, lens: [2, 3, 4, 1], rest: 0.15, inst: 'gayageum', mode: 'g',
    drums: { 0: 'k', 9: 't' }, drumVol: 0.35, pluckRoot: [A2], vol: 1.25 }
};

// 선법에 맞는 꾸밈: 계면조는 미(3번째)를 떨고, 레(2번째)를 길게 끌면 도로 꺾는다. 평조는 긴 음만 살짝 떤다.
function ornament(m, i, len) {
  const deg = i % 5;
  if (m.mode === 'g') {
    if (deg === 3) return { vib: 0.03 };
    if (deg === 2 && len >= 3 && rnd() < 0.6) return { bend: Math.pow(2, -2 / 12) };
    return { vib: len >= 3 ? 0.008 : 0 };
  }
  return { vib: len >= 3 ? 0.01 : 0 };
}

function playNote(c, bus, m, n, t, prevF) {
  const f = m.scale[n.i], dur = n.len * m.slot, o = ornament(m, n.i, n.len);
  if (m.inst === 'gayageum') gayageum(c, bus, t, f, { dur, vol: 0.42, ...o });
  else if (m.inst === 'daegeum') daegeum(c, bus, t, f, { dur, vol: 0.11, vib: o.vib || 0.008, bend: o.bend });
  else haegeum(c, bus, t, f, { dur, vol: 0.06, from: prevF && rnd() < 0.5 ? prevF : 0, vib: Math.max(0.012, o.vib || 0), bend: o.bend });
  return f;
}

// ---------- 재생 관리 ----------
let cur = null, wanted = null, timer = null;

function stopCurrent(c) {
  if (!cur) return;
  const old = cur; cur = null;
  old.stopDrone?.();
  if (c) { old.bus.gain.cancelScheduledValues(c.currentTime); old.bus.gain.setTargetAtTime(0.0001, c.currentTime, 0.45); }
  setTimeout(() => { try { old.bus.disconnect(); } catch { /* 이미 끊김 */ } }, 3500);
}
// ---------- 음원 파일 ----------
// assets/bgm/<분위기>.mp3 가 있으면 그 파일을 끝없이 되풀이해 튼다. 없으면 아래 합성 연주로 대신한다.
// 그 분위기의 곡이 없으면 FALLBACK 순서대로 다른 곡을 찾는다. 하나도 없을 때만 합성 연주로 대신한다.
//  (2026-12-17: Suno로 받은 곡은 village · under · battle · title 넷. 나머지는 받는 대로 assets/bgm/에 넣으면 그 곡이 우선한다)
// 12-21: boss(염라 전투) · trickster(외전 2 동방삭) 추가. 곡이 오기 전에는 battle · village 로 대신한다
// 12-22: boss2(염라 2페이즈) 추가
const FALLBACK = { boss: ['battle'], boss2: ['boss', 'battle'], trickster: ['village'], tale: ['sorrow', 'under'], sorrow: ['under'], tension: ['under'], trial: ['title'], dawn: ['title'] };
const FILE_VOL = 0.55;
const RISE = { boss: 0.25, boss2: 0.015 };   // 커지는 속도(초). 염라전은 번개와 함께 확 치고 들어온다 · 나머지는 0.8
const files = new Map();   // 이름 → Promise<AudioBuffer|null>
function edges(buf) {
  const d = buf.getChannelData(0), sr = buf.sampleRate, lim = Math.min(d.length >> 1, Math.floor(sr * 0.2)), th = 1e-4;
  let i = 0, j = d.length - 1;
  while (i < lim && Math.abs(d[i]) < th) i++;
  while (d.length - 1 - j < lim && Math.abs(d[j]) < th) j--;
  return [i / sr, (j + 1) / sr];
}
// 푼 음원은 아주 크다(48kHz 스테레오 1분 = 약 23MB, 8곡을 다 두면 약 400MB). 휴대폰 사파리는 메모리가 넘치면 탭을 닫는다.
//  → 최근에 튼 곡 몇 개만(휴대폰 3 · PC 4: 전투 · 긴장 · 저승 세 곡이 자주 번갈아 나온다) 남기고 오래된 것은 버린다(다시 틀면 새로 받아 푼다. 브라우저 캐시가 있어 받기는 빠르다).
//  휴대폰은 모노 80kbps 가벼운 음원(assets/bgm/m/)을 쓴다: 받는 양 16MB → 10MB, 푼 크기는 절반.
const lite = () => document.body.classList.contains('phone') || new URLSearchParams(location.search).has('mobile');
const missing = new Set();   // 파일이 없는 분위기 (다시 받지 않는다 · 남길 곡 수에 치지 않는다)
function loadOne(c, f) {
  if (missing.has(f)) return Promise.resolve(null);
  if (files.has(f)) { const p = files.get(f); files.delete(f); files.set(f, p); return p; }   // 맨 뒤로 (최근에 쓴 것)
  const dir = lite() ? 'assets/bgm/m' : 'assets/bgm';
  const p = fetch(`${dir}/${f}.mp3`).then(r => (r.ok ? r.arrayBuffer() : null))
    .then(b => (b ? new Promise((ok, no) => c.decodeAudioData(b, ok, no)) : null)).catch(() => null)
    .then(buf => { if (!buf) { missing.add(f); files.delete(f); } return buf; });
  files.set(f, p);
  while (files.size > (lite() ? 3 : 4)) files.delete(files.keys().next().value);
  return p;
}
async function loadFile(c, name) {
  for (const f of [name, ...(FALLBACK[name] || [])]) { const buf = await loadOne(c, f); if (buf) return buf; }
  return null;
}
function start(name) {
  const c = audioCtx();
  stopCurrent(c);
  const synth = MOODS[name] ? name : (FALLBACK[name] || []).find(n => MOODS[n]);   // 합성 연주가 없는 분위기는 대신할 곡의 합성으로
  if (!c || !name || !synth) return;
  const bus = c.createGain(); bus.gain.value = 0.0001; bus.connect(musicOut(c));
  const me = { name, bus, file: true }; cur = me;
  loadFile(c, name).then(buf => {
    if (cur !== me) return;
    if (!buf) { cur = null; bus.disconnect(); return startSynth(c, synth); }
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    // mp3는 앞뒤에 아주 짧은 무음이 붙는다: 소리가 있는 구간만 되풀이해 이음매가 끊기지 않게 한다
    const [a, b] = edges(buf); src.loopStart = a; src.loopEnd = b;
    src.connect(bus); src.start(c.currentTime, a);
    bus.gain.setTargetAtTime(FILE_VOL, c.currentTime, RISE[name] ?? 0.8);
    me.stopDrone = () => src.stop(c.currentTime + 2.5);
  });
}
function startSynth(c, name) {
  const m = MOODS[name], bus = c.createGain();
  bus.gain.value = 0.0001; bus.gain.setTargetAtTime(m.vol, c.currentTime + 0.2, 0.7); bus.connect(out(c));
  cur = { name, m, bus, t: c.currentTime + 0.3, slot: 0, cycleNo: 0, st: { pos: m.home }, motifs: null, prevF: 0 };
  if (m.drone) cur.stopDrone = drone(c, bus, m.drone, m.droneVol);
  if (!timer) timer = setInterval(tick, 120);
}
function beat(c, bus, m, s, t, cyc) {
  const v = m.drumVol ?? 0.5;
  for (const [k, hit] of Object.entries(m.drums)) {
    if (Math.floor(Number(k)) !== s) continue;
    const tt = t + (Number(k) - s) * m.slot;
    if (hit === 'D') { kung(c, bus, tt, v); deok(c, bus, tt, v); }
    else if (hit === 'K') kung(c, bus, tt, v);
    else if (hit === 'k') kung(c, bus, tt, v * 0.5);
    else if (hit === 'T') deok(c, bus, tt, v);
    else if (hit === 't') deok(c, bus, tt, v * 0.45);
    else if (hit === 'J' && cyc % (m.jingEvery || 1) === 0) jing(c, bus, tt, 0.8);
  }
  if (m.gong?.includes(s)) kkwaeng(c, bus, t, s ? 0.6 : 1);
}
function tick() {
  if (!cur) return;
  const c = audioCtx();
  if (!c || c.state !== 'running') return;
  if (cur.t < c.currentTime - 0.2) cur.t = c.currentTime + 0.05;   // 탭이 잠들었다 깨면 밀린 소리를 한꺼번에 내지 않는다
  if (cur.file) return;
  const { m, bus } = cur;
  while (cur.t < c.currentTime + 0.6) {
    const s = cur.slot, t = cur.t;
    if (s === 0) {
      // 장단 첫 칸: 이번 장단의 가락을 고른다 (A A' B A)
      if (!cur.motifs || cur.cycleNo % 4 === 0) { const A = phrase(cur.st, m); cur.motifs = [A, vary(A, m), phrase(cur.st, m), A]; }
      cur.notes = cur.motifs[cur.cycleNo % 4];
      for (const f of m.pluckRoot || []) gayageum(c, bus, t, f, { dur: m.slot * 4, vol: 0.28 });
    }
    beat(c, bus, m, s, t, cur.cycleNo);
    for (const n of cur.notes || []) if (n.at === s) cur.prevF = playNote(c, bus, m, n, t, cur.prevF);
    if (m.arp?.includes(s)) { const r = m.arpScale; [0, 2, 5].forEach((i, k) => gayageum(c, bus, t + k * 0.09, r[i + (cur.cycleNo % 2)], { dur: 1.2, vol: 0.22 })); }
    if (m.hiEvery && s % m.hiEvery === 0 && cur.cycleNo % 2) haegeum(c, bus, t, m.scale[m.scale.length - 1 - (s ? 2 : 0)], { dur: m.slot * m.hiEvery, vol: 0.035, vib: 0.02 });
    cur.t += m.slot;
    if (++cur.slot >= m.cycle) { cur.slot = 0; cur.cycleNo++; }
  }
}

// 바깥에서 부르는 곳: 같은 분위기면 그대로 이어서 튼다
export function bgm(name) {
  if (name === undefined) return;
  wanted = name;
  if (sound.muted) return;
  if (cur?.name === name) return;
  start(name);
}
export const bgmNow = () => cur?.name || null;
// 곧 틀 곡을 미리 받아 둔다 (염라 2페이즈: 번개와 동시에 시작해야 한다)
export function preloadBgm(name) { const c = sound.muted ? null : audioCtx(); if (c && name) loadOne(c, name); }

// 장면에 맞는 분위기
const UNDER_BG = new Set(['bg_underworld_gate', 'bg_underworld_road', 'bg_haenggi', 'bg_flowerfield', 'bg_procession']);
export function moodOf(scene, id) {
  if (scene.bgm) return scene.bgm;   // 장면이 곡을 정해 두었으면 그 곡 (12-21)
  const bg = scene.bg || document.querySelector('#bg')?.dataset.name || '';
  const ch = scene.chapter || '';
  if (scene.type === 'battle') return 'battle';
  if (scene.type === 'minigame') return scene.game === 'temple' ? null : 'tension';   // 종치기는 박자를 들어야 하니 음악을 끈다
  if (scene.type === 'trial') return 'trial';
  if (scene.type === 'router') return undefined;
  if (scene.type === 'ending' || bg.startsWith('end_')) return id === 'ending_true' || bg === 'end_true' ? 'dawn' : 'sorrow';
  if (ch.startsWith('옛이야기')) return 'tale';
  if (bg === 'bg_trial') return 'trial';
  if (UNDER_BG.has(bg)) return 'under';
  return 'village';
}

// 소리 끄기 · 켜기에 따라 멈추고 다시 튼다
muteHooks.push(m => { if (m) stopCurrent(rawAudioCtx()); else if (wanted) start(wanted); });
// 화면을 내리면 소리를 재우고, 돌아오면 깨운다 (휴대폰)
document.addEventListener('visibilitychange', () => {
  const c = rawAudioCtx(); if (!c || sound.muted) return;
  if (document.hidden) c.suspend?.().catch?.(() => {}); else reviveAudio();
});
window.addEventListener('pageshow', () => reviveAudio());
// 소리 판을 새로 만들었으면: 옛 판의 노드는 못 쓰니 버리고 듣던 음악을 새 판에서 다시 튼다
onAudioRevive(() => { master = null; cur = null; if (wanted && !sound.muted) start(wanted); });
// 휴대폰 브라우저는 손을 대야 소리가 난다: 손길마다 깨운다 (잠들었거나 'interrupted' 로 굳은 판)
const wake = () => { if (sound.muted || document.hidden) return; const c = audioCtx(); if (c && c.state !== 'running') reviveAudio(); if (wanted && !cur) start(wanted); };
window.addEventListener('pointerdown', wake, true);
window.addEventListener('keydown', wake, true);
