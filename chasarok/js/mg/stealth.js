// ③ 옥단 미행 (밤 · 도트 · 1인칭): 강림의 눈으로, 등불을 든 옥단의 뒤를 밟는다
// 빛이 판을 만든다: 옥단의 등불과 집집의 창불만 밝고 나머지는 어둠. 옥단이 돌아보기 직전 등불이 먼저 흔들린다.
// 규칙은 '무궁화 꽃이 피었습니다': Space 를 누르면 걷고 떼면 멈춘다. 돌아볼 때 움직이거나 등불 빛 안에 서 있으면 들킨다.
// 짚단·돌하르방 곁에서 멈추면 빛 안이어도 숨는다.
// 거리 띠 하나가 판의 중심이다: 너무 붙으면 들키고, 너무 떨어지면 놓치고, 알맞게 붙으면 혼잣말이 들린다.
import { makeCanvas, banner } from '../minigame.js';
import { PAL, sprite, flipped, checker, paletteLUT, lightPass, snapScale } from './pixel.js';

// ---- 화면 (도트 판 320 × 168 을 4배로 키워 그린다) ----
const BW = 320, BH = 168, CX = 160, HZ = 58;   // 판 크기 · 가운데 · 지평선
const RH = 105, WH = 95, PX = 3;               // 길 반폭 · 담 높이 · 도트 크기 (거리 0 기준)
const f = z => 2 / (z + 2);                    // 원근: 거리 z(걸음 m) → 크기 비율
const yB = z => HZ + 110 * f(z);               // 땅에 닿는 높이

// ---- 거리 띠 (m) ----
const NEAR = 2.6, LIGHT = 4.5, LISTEN = 6.5, SAFE = 13, LOST = 20;   // LIGHT: 돌아볼 때 들어 올린 등불이 닿는 거리

const LINES = [
  '마님은 요새 밤마다 연못 쪽 창을 꼭 닫으라 하셔…',
  '꽃이 우는 소리… 나한테만 들리는 걸까.',
  '구슬 세 알 얘기는… 아무한테도 하면 안 된댔는데.'
];

// 구역: 길이 · 옥단 걸음 · 고개 돌리기 예고 시간 · 물자국 마르는 시간 · 갈림길 방향
// 일(사건)은 옥단이 그 거리에 닿으면 일어난다: look 돌아보기 · fake 돌아보는 척 · pause 물허벅 고쳐 메기 · mutter 혼잣말
const ZONES = [
  { name: '돌담 골목', len: 62, speed: 1.05, tell: 1.25, dry: 16, fork: 1, hint: true, lamps: [[16, -1], [33, 1], [50, -1]],
    covers: [[7, 1, 'straw'], [14, -1, 'stone'], [21, 1, 'jar'], [28, -1, 'straw'], [35, 1, 'stone'], [42, -1, 'straw'], [49, 1, 'jar'], [56, -1, 'straw']],
    dogs: [],
    events: [[10, 'look'], [19, 'mutter', 0], [27, 'look'], [36, 'pause'], [44, 'look'], [53, 'look']] },
  { name: '개 있는 마을', len: 70, speed: 1.1, tell: 0.95, dry: 11, fork: -1, lamps: [[9, 1], [26, -1], [44, 1], [61, -1]],
    covers: [[6, -1, 'straw'], [13, 1, 'jar'], [20, -1, 'stone'], [27, 1, 'straw'], [34, -1, 'jar'], [41, 1, 'straw'], [48, -1, 'stone'], [55, 1, 'straw'], [62, -1, 'jar']],
    dogs: [[11, 1], [31, -1], [52, 1]],
    events: [[9, 'look'], [18, 'pause'], [24, 'mutter', 1], [29, 'fake'], [38, 'look'], [46, 'look'], [58, 'fake'], [63, 'look']] },
  { name: '장터 길', len: 76, speed: 1.2, tell: 0.75, dry: 8, end: true, crowd: true, lamps: [[17, -1], [45, -1]],
    covers: [[6, 1, 'stall'], [13, -1, 'straw'], [20, 1, 'stall'], [27, -1, 'jar'], [34, 1, 'stall'], [41, -1, 'straw'], [48, 1, 'stall'], [55, -1, 'jar'], [62, 1, 'stall'], [69, -1, 'straw']],
    dogs: [[24, -1]],
    events: [[8, 'look'], [15, 'fake'], [22, 'look'], [30, 'pause'], [36, 'mutter', 2], [44, 'fake'], [50, 'look'], [57, 'fake'], [61, 'look'], [70, 'look']] }
];

// ---- 도트 그림 ----
const HEAD = {
  back: [
    '......kkkkkk........',
    '.....khhhhhhk.......',
    '....khhhhhhhhk.kk...',
    '....khhhhhhhhkkjjk..',
    '....khhhhhhhhkjJjk..',
    '....khhhhhhhhkjjk...',
    '.....khhhhhhkkjjk...',
    '......krrhhkkjjjk...',
    '......kssssk.kjjk...'],
  tell: [
    '......kkkkkk........',
    '.....khhhhhhk.......',
    '....kshhhhhhhk.kk...',
    '....ksshhhhhhkkjjk..',
    '....kskhhhhhhkjJjk..',
    '....ksshhhhhhkjjk...',
    '.....kshhhhhkkjjk...',
    '......krrhhkkjjjk...',
    '......kssssk.kjjk...'],
  look: [
    '......kkkkkk........',
    '.....khhhhhhk.......',
    '....khhhhhhhhk.kk...',
    '....khsssssshkkjjk..',
    '....ksksssskskjJjk..',
    '....kssssrsssk.jjk..',
    '.....kssssssk.kjjk..',
    '......ksssskkjjjk...',
    '......kssssk.kjjk...']
};
const BODY = [
  '...kkkkbbbbbbbbbkk..',
  '..kgkbBbbbBbbbBbbk..',
  '..kgkbbbbbbbbbbbbk..',
  '..kgkbjjjjjjjjjjbk..',
  '..kgkbjJjjjjjjjjbk..',
  '..kgkbjjjjjjjjjjbk..',
  '..kgkbjjjjjjjjjjbk..',
  '..kgkbBbbbBbbbBbbk..',
  '..kskbbbbbbbbbbbbk..',
  '..kkkbbbbbbbbbbbbk..',
  '....kkkkkkkkkkkkk...',
  '....kggggggggggggk..',
  '....kgggGgggggGggk..',
  '...kggggGggggggGggk.',
  '...kggggGggggggGggk.',
  '...kgggGggggggggGgk.',
  '..kggggGggggggggGggk',
  '..kggggGggggggggGggk',
  '..kgggGggggggggggGgk',
  '..kkkkkkkkkkkkkkkkkk'];
const LEGS = {
  a: ['.....kwwk...kwwk....', '.....kwwk...kwwk....', '.....kwwk...kwwk....', '.....kkkk...kkkk....'],
  b: ['.....kwwk...kwwk....', '.....kkkk...kwwk....', '............kwwk....', '............kkkk....'],
  c: ['.....kwwk...kwwk....', '.....kwwk...kkkk....', '.....kwwk...........', '.....kkkk...........']
};
const okSprite = (head, legs) => sprite([...HEAD[head], ...BODY, ...LEGS[legs]]);

const DOG = [
  '.kk...........',
  'kyyk..........',
  'kykyk.......k.',
  '.kyyykkkkkkkyk',
  '..kyyyyyyyyyk.',
  '..kyYyyyyyyyk.',
  '..kyyyyyyyyk..',
  '..kyk.kyk.kyk.',
  '..kk..kk..kk..'];
const DOG_DOWN = [   // 엎드려 자는 개
  '..............',
  '..............',
  '..............',
  '..............',
  '.kk..kkkkkkk..',
  'kyykkyyyyyyyk.',
  'kkkyyyyyyyyykk',
  'kyyyyyyyyyyyyk',
  '.kkkkkkkkkkkk.'];
const COVER = {
  straw: { s: 2.2, rows: [
    '......tttttt......',
    '....ttTttTtttt....',
    '...tttTttTttTtt...',
    '..ttTttTttTttTttt.',
    '..tTttTttTttTttTt.',
    '.TTTTTTTTTTTTTTTT.',
    '.ttTttTttTttTttTt.',
    '.tTttTttTttTttTtt.',
    'ttTttTttTttTttTttt',
    'tTttTttTttTttTttTt',
    'TTTTTTTTTTTTTTTTTT',
    'tTttTttTttTttTttTt',
    'ttTttTttTttTttTttt',
    'kkkkkkkkkkkkkkkkkk'] },
  stone: { s: 1.7, rows: [   // 돌하르방
    '..kkkkkk..',
    '.kOOOOOOk.',
    'kkkkkkkkkk',
    '.koOooOok.',
    '.kooooook.',
    '.kooOOook.',
    '.kooooook.',
    '.kokkkkok.',
    '..kooook..',
    '.kooooook.',
    'kOooooooOk',
    'kOOoooooOk',
    '.kooooook.',
    '.kooooook.',
    '.kooooook.',
    'kkkkkkkkkk'] },
  jar: { s: 2.2, rows: [
    '...kk......kk.....',
    '..kjjk....kjjk....',
    '.kjjjjk..kjjjjk...',
    'kjJjjjjkkjJjjjjk..',
    'kjJjjjjkkjJjjjjk..',
    'kjjjjjjkkjjjjjjk..',
    '.kjjjjk..kjjjjk...',
    '..kkkk....kkkk....'] },
  stall: { s: 2.4, rows: [   // 장터 천막
    'k' + 'k'.repeat(18) + 'k',
    'knnnNnnnNnnnNnnnNnnk',
    'knnnNnnnNnnnNnnnNnnk',
    '.nwn.nwn.nwn.nwn.nw.',
    '.K' + '.'.repeat(16) + 'K.',
    '.K..jj....bbb.....K.',
    '.K.kjjk..kbbbk....K.',
    '.K' + 'k'.repeat(16) + 'K.',
    '.Kk' + 'J'.repeat(14) + 'kK.',
    '.K' + '.'.repeat(16) + 'K.',
    '.K' + '.'.repeat(16) + 'K.'] }
};
const FAR_WINDOWS = [[56, 58], [118, 60], [256, 58]];   // 먼 집 창불 (배경에 박힌 빛)
const LANTERN = sprite(['.kk.', 'kffk', 'kFFk', 'kffk', '.kk.'], { k: '#2a2838', f: '#f0b358', F: '#fbe7a5' });
const PERSON = [
  '...kkkk...', '..kxxxxk..', '..kxxxxk..', '...kxxk...', '.kkxxxxkk.',
  ...Array(10).fill('kxxxxxxxxk'), '.kxxxxxxk.', ...Array(6).fill('.kxk..kxk.'), '.kk....kk.'];

export const stealth = {
  info: () => ({
    title: '옥단 미행',
    desc: '물허벅을 진 옥단의 뒤를, 강림의 눈으로 밟는다.',
    how: [
      '무궁화 꽃이 피었습니다: Space 를 누르고 있으면 걷고, 떼면 멈춘다.',
      '옥단의 등불이 흔들리면 곧 돌아본다. 그때 움직이고 있거나 등불 빛 안에 서 있으면 들킨다. 짚단·돌하르방 곁에서 멈추면 빛 안이어도 숨는다.',
      '가까이 붙을수록 혼잣말이 들린다. 개는 고개를 들었을 때 지나가면 짖는다. 갈림길에서는 물자국을 보라.'
    ],
    keys: [['Space (누르고 있기)', '걷기 · 떼면 멈춤'], ['← →', '갈림길']],
    grade: '혼잣말을 두 번 이상 엿듣고 크게 의심받지 않으면 대성공 · 들키지 않고 연못에 닿으면 성공'
  }),

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const buf = document.createElement('canvas');
    buf.width = BW; buf.height = BH;
    const b = buf.getContext('2d');
    b.imageSmoothingEnabled = false;
    const dither = checker(b, PAL.k);
    const lut = paletteLUT();
    const lights = [];   // 이번 장면의 불빛 (그릴 때마다 다시 모은다)
    const glow = [];     // 빛을 입힌 뒤 위에 덧그리는 것 (불꽃 · 창불 · 물방울 반짝임)

    const OK = { walk: [okSprite('back', 'a'), okSprite('back', 'b'), okSprite('back', 'a'), okSprite('back', 'c')],
      tell: okSprite('tell', 'a'), look: okSprite('look', 'a'), pause: okSprite('back', 'a') };
    const dogL = sprite(DOG), dogR = flipped(dogL), dogDL = sprite(DOG_DOWN), dogDR = flipped(dogDL);
    const covers = Object.fromEntries(Object.entries(COVER).map(([k, v]) => [k, { img: sprite(v.rows), s: v.s }]));
    const person = sprite(PERSON);
    const bg = paintBackdrop();

    const heard = ctx.persist.heard ||= [false, false, false];
    let zi = ctx.persist.zone || 0, Z;
    let p, q, ok, drops, dogs, crowd, evI, mutter, fork, hidden = false, moving = false, lostT, sus = 0, peak = ctx.persist.peak || 0, lightHint = false;
    let zoneT, stepT = 0, heartT = 0, shake = 0, msg = '', msgT = 0, wipe = 0, ending = null, hintShown = !ZONES[zi].hint;
    const tellTime = () => (Z.tell + 0.04 * ctx.stat('wis')) * ctx.ease;

    function setupZone(i, keepD) {
      Z = ZONES[i]; zi = i; ctx.persist.zone = i;
      const d = keepD ?? 6;
      p = 0; q = d;
      ok = { st: 'walk', t: 0, lat: 0, walked: 0, gone: false };
      drops = (drops || []).filter(dr => dr.next).map(dr => ({ ...dr, s: dr.s - dr.next, next: 0 }));
      dogs = Z.dogs.map(([s, side], i) => ({ s, side, barked: false, up: false, t: 2 + i * 1.3 }));
      crowd = [];
      evI = Z.events.findIndex(e => e[0] > q + 3); if (evI < 0) evI = Z.events.length;   // 구역에 들어서자마자 돌아보지는 않는다
      mutter = null; hidden = false; lostT = 0; zoneT = 0; msgT = 0;
      fork = Z.fork ? { s: Z.len, side: Z.fork, pending: false, lock: 0 } : null;
      banner(ctx.root, `${i + 1} / 3 · ${Z.name}`, 1400);
    }
    setupZone(zi);

    const say = (t, s = 2) => { msg = t; msgT = s; };
    const nearCover = () => Z.covers.find(([s]) => s - p > -0.9 && s - p < 1.3);   // 곁에서 멈추면 숨는 자리

    ctx.onKey(k => {
      if (ending) return;
      if (fork?.pending && !fork.lock && (k === 'left' || k === 'right')) return chooseFork(k === 'left' ? -1 : 1);
    });

    function chooseFork(side) {
      wipe = 1;
      ctx.sfx('whoosh');
      if (side === fork.side) return nextZone();
      fork.lock = 1.6;
      say('막다른 골목이다! 되돌아 나온다…', 1.6);
      fork.wrong = true;
    }
    function nextZone() {
      const d = q - p + (fork.wrong ? 3 : 0);
      drops.forEach(dr => { if (dr.s > fork.s - 0.2) dr.next = p; });
      setupZone(zi + 1, d);
    }

    ctx.expose({ get p() { return p; }, get q() { return q; }, get ok() { return ok; }, get sus() { return sus; }, get zone() { return zi; },
      get fork() { return fork; }, get hidden() { return hidden; }, heard, setD(v) { q = p + v; }, follow(v) { p = q - v; }, jump(v) { p = v; q = v + 5; evI = Z.events.findIndex(e => e[0] > q); if (evI < 0) evI = Z.events.length; }, setSus(v) { sus = v; } });

    return ctx.loop(dt => {
      if (ending) { ending.t -= dt; draw(); return ending.t <= 0 ? ending.res : undefined; }
      zoneT += dt; msgT -= dt; wipe = Math.max(0, wipe - dt * 2.2); shake = Math.max(0, shake - dt * 8);

      // ---- 강림 ----
      const k = ctx.keys;
      moving = false;
      if (fork?.pending) {
        if (fork.lock) { fork.lock = Math.max(0, fork.lock - dt); if (!fork.lock) nextZone(); }
      } else if (k.has('space') || k.has('up')) {
        moving = true;
        p += Z.speed * 1.55 * dt;
        if (q - p < 0.9) p = q - 0.9;
        stepT -= dt;
        if (stepT <= 0) { stepT = 0.42; ctx.sfx('step'); }
      }
      const wasHidden = hidden;
      hidden = !moving && !fork?.pending && !!nearCover();   // 짚단 곁에서 멈추면 숨는다
      if (hidden && !wasHidden) ctx.sfx('brush');
      if (fork && !fork.pending && p >= fork.s - 1.3) { fork.pending = true; say('어느 쪽으로 갔을까?  ← 왼쪽 · 오른쪽 →', 30); }

      // ---- 옥단 ----
      ok.t -= dt;
      const atEnd = Z.end && q >= Z.len - 0.5;
      if (ok.st === 'walk' || ok.st === 'turn' || ok.st === 'gone') {
        if (!atEnd) { const v = Z.speed * dt; q += v; ok.walked += v; }
        else if (ok.st !== 'arrive') { ok.st = 'arrive'; ok.t = 1.4; }
      } else if (ok.st === 'tell') {
        q += Z.speed * 0.3 * dt;
        if (ok.t <= 0) {
          if (ok.fake) { ok.st = 'walk'; }
          else { ok.st = 'look'; ok.t = 1.8; ctx.sfx('alert'); shake = 0.6; }
        }
      } else if ((ok.st === 'look' || ok.st === 'pause') && ok.t <= 0) ok.st = 'walk';

      // 일이 일어나는 자리
      while (evI < Z.events.length && q >= Z.events[evI][0] && ok.st === 'walk') {
        const [, type, li] = Z.events[evI++];
        if (type === 'look' || type === 'fake') {
          ok.st = 'tell'; ok.t = tellTime(); ok.fake = type === 'fake';
          if (!hintShown) { hintShown = true; say('등불이 흔들린다! Space 를 떼고 멈춰라!', 2.2); }
        } else if (type === 'pause') { ok.st = 'pause'; ok.t = 1.6; }
        else if (type === 'mutter') mutter = { i: li, t: 4.6, acc: 0 };
      }
      // 갈림길로 꺾어 사라진다
      if (fork && ok.st === 'walk' && q >= fork.s - 0.6) { ok.st = 'turn'; ok.t = 1.2; }
      if (ok.st === 'turn') { ok.lat = fork.side * (1 - Math.max(0, ok.t) / 1.2) * 1.7; if (ok.t <= 0) ok.st = 'gone'; }

      // 물허벅에서 떨어지는 물자국
      if (ok.st !== 'gone' && ok.st !== 'arrive' && ok.walked > (ok.st === 'turn' ? 0.22 : 0.55)) {
        ok.walked = 0;
        drops.push({ s: q, lat: ok.lat * 0.8 + (Math.random() - 0.5) * 0.18, born: ctx.elapsed });
      }
      if (ok.st === 'gone' && ok.walked > 0.55) { ok.walked = 0; drops.push({ s: q, lat: (Math.random() - 0.5) * 0.18, born: ctx.elapsed }); }
      drops = drops.filter(dr => ctx.elapsed - dr.born < Z.dry && dr.s - p > -1);

      // 개: 살금 걷지 않고 지나가면 짖는다
      // 개: 엎드려 자다가 가끔 고개를 든다. 고개를 든 동안 곁을 지나가면 짖는다
      for (const dg of dogs) {
        const z = dg.s - p;
        dg.t -= dt;
        if (dg.t <= 0) { dg.up = !dg.up; dg.t = dg.up ? 1.6 * ctx.ease : 2.4 + Math.random() * 1.6; }
        if (!dg.barked && dg.up && z < 2.4 && z > -0.6 && moving) {
          dg.barked = true; ctx.sfx('bark'); shake = 1; say('멍! 멍! 개가 짖는다!', 1.4);
          if (ok.st === 'walk') { ok.st = 'tell'; ok.t = 0.45 * ctx.ease; ok.fake = false; }
        }
        if (!dg.barked && z < 6 && z > 2.4 && msgT <= 0 && zi === 1 && dg === dogs[0]) say('개가 고개를 들면 멈춰라. 엎드렸을 때 지나간다.', 1.6);
      }
      // 장터 사람들
      if (Z.crowd) {
        if (Math.random() < dt * 0.9) { const dir = Math.random() < 0.5 ? -1 : 1; crowd.push({ s: p + 1.5 + Math.random() * 14, lat: -dir * 1.5, v: dir * (0.35 + Math.random() * 0.3), tone: Math.random() }); }
        crowd.forEach(c => (c.lat += c.v * dt));
        crowd = crowd.filter(c => Math.abs(c.lat) < 1.7 && c.s - p > 0.2);
      }

      // ---- 의심 ----
      const d = q - p;
      // 돌아볼 때: 움직이면 들킨다 · 멈춰도 등불 빛 안이면 들킨다 · 짚단 곁에서 멈추면 안전
      const inLight = d < LIGHT && !hidden;
      const seen = ok.st === 'look' && (moving || inLight);
      let gain = 0;
      if (seen) gain += moving ? (d < LISTEN ? 110 : d < SAFE ? 75 : 45) : 90;
      if (zi === 0 && !lightHint && ok.st === 'look' && inLight && !moving) { lightHint = true; say('등불 빛 안에서는 멈춰도 보인다! 그늘에 남거나 짚단 곁에서 멈춰라.', 2.6); }
      if (!Z.crowd) { if (d < NEAR) gain += moving ? 40 : 14; }   // 너무 붙으면 숨소리까지 들린다
      else if (d < 1.6) gain += 35;
      if (zoneT < 3 && !seen) gain = 0;
      gain /= ctx.easy ? 1.6 : 1;
      sus = gain ? Math.min(100, sus + gain * dt) : Math.max(0, sus - 10 * dt);
      peak = Math.max(peak, sus); ctx.persist.peak = peak;
      if (sus > 45) { heartT -= dt; if (heartT <= 0) { heartT = 1.15 - sus / 160; ctx.sfx('heart'); } }
      if (sus >= 100) return end('fail', '옥단: 나, 나리…? 왜 저를 따라오십니까!', 1.8);

      // ---- 혼잣말 ----
      if (mutter) {
        mutter.t -= dt;
        if (d <= LISTEN) mutter.acc += dt;
        if (!heard[mutter.i] && mutter.acc >= 2.6) { heard[mutter.i] = true; ctx.sfx('chime'); }
        if (mutter.t <= 0) mutter = null;
      }

      // ---- 놓침 ----
      if (d > SAFE) { lostT += dt; if (msgT <= 0 && !fork?.pending) say('옥단이 멀어진다! 서두르자.', 1.2); } else lostT = 0;
      if (d > LOST) return end('fail', '옥단을 놓쳤다… 골목엔 마른 돌담뿐이다.', 1.8);

      if (ok.st === 'arrive' && ok.t <= 0 && d < SAFE + 1) {
        ctx.persist.zone = 0; ctx.persist.peak = 0;
        const n = heard.filter(Boolean).length;
        return end(n >= 2 && peak < 70 ? 'great' : 'good', `연못가에 닿았다. 엿들은 말 ${n} / 3`, 1.8);
      }
      draw();
    });

    function end(res, text, t) {
      if (res === 'fail') { ctx.sfx('bad'); shake = 1.2; }
      say(text, t + 1);
      ending = { res, t };
      draw();
    }

    // ================= 그리기 =================
    function paintBackdrop() {
      const c = document.createElement('canvas');
      c.width = BW; c.height = BH;
      const x = c.getContext('2d');
      const sky = ['#100f19', '#151420', '#1c1a28', '#24223a', '#2a2838'];
      sky.forEach((col, i) => { x.fillStyle = col; x.fillRect(0, i * 12, BW, 12); });
      for (let i = 1; i < sky.length; i++) { x.fillStyle = checker(x, sky[i]); x.fillRect(0, i * 12 - 2, BW, 2); }
      // 별
      for (let i = 0; i < 46; i++) { x.fillStyle = i % 5 ? '#3f3d52' : '#c8c1c4'; x.fillRect((i * 97) % BW, (i * 53) % 44, 1, 1); }
      x.fillStyle = '#1e151b'; x.fillRect(0, 60, BW, BH - 60);
      // 먼 오름
      x.fillStyle = '#1c1a28';
      for (let i = 0; i < BW; i++) { const h = 10 + Math.sin(i / 37) * 5 + Math.sin(i / 13) * 2; x.fillRect(i, 58 - h, 1, h + 2); }
      // 초가지붕
      const roofs = [[18, 64], [62, 60], [110, 62], [214, 62], [262, 60], [302, 64]];
      for (const [rx, ry] of roofs) {
        x.fillStyle = '#5c4a3a'; x.beginPath(); x.ellipse(rx, ry, 22, 11, 0, Math.PI, 0); x.fill();
        x.fillStyle = '#3a2e26';
        for (let j = -18; j <= 18; j += 6) x.fillRect(rx + j, ry - 9 + Math.abs(j) / 3, 1, 9 - Math.abs(j) / 3);
        x.fillRect(rx - 22, ry - 4, 44, 1);
      }
      return c;
    }

    function wallSlice(z1, z2, side, color) {
      const x1 = CX + side * RH * f(z1), x2 = CX + side * RH * f(z2);
      const t1 = yB(z1) - WH * f(z1), t2 = yB(z2) - WH * f(z2);
      b.fillStyle = color;
      b.beginPath(); b.moveTo(x2, t2); b.lineTo(x1, t1); b.lineTo(x1, yB(z1)); b.lineTo(x2, yB(z2)); b.closePath(); b.fill();
      return { x1, x2, t1, t2 };
    }

    function draw() {
      const d = q - p;
      b.drawImage(bg, 0, 0);
      const far = fork ? fork.s - p : Z.end ? Z.len - p : 30;
      // 길 (가로줄마다)
      for (let y = HZ + 1; y < BH; y++) {
        const z = 220 / (y - HZ) - 2;
        const hw = RH * f(z);
        if (z > far) {
          if (Z.end) { b.fillStyle = ((y + Math.floor(ctx.elapsed * 3)) % 4) ? '#2f3a5c' : '#4f5f8a'; b.fillRect(0, y, BW, 1); }
          continue;
        }
        b.fillStyle = Math.floor((p + z) / 0.8) % 2 ? '#a89070' : '#9c8466';
        if (fork && z > far - 1.5) { b.fillRect(0, y, BW, 1); continue; }   // 갈림길: 길이 양옆으로 꺾인다
        b.fillRect(CX - hw, y, hw * 2, 1);
        b.fillStyle = '#b49c7a'; b.fillRect(CX - hw * 0.18, y, hw * 0.36, 1);
      }
      lights.length = 0; glow.length = 0;
      // 물자국: 빛을 입힌 뒤 반짝임으로 덧그린다 (마를수록 옅어진다)
      for (const dr of drops) {
        const z = dr.s - p;
        if (z < 0.2 || z > far) continue;
        const a = 1 - (ctx.elapsed - dr.born) / Z.dry;
        const sz = Math.max(1, Math.round(3 * f(z)));
        glow.push(() => { b.globalAlpha = Math.max(0, a) * 0.85; b.fillStyle = '#c8c1c4'; b.fillRect(Math.round(CX + dr.lat * RH * f(z)), Math.round(yB(z)) - sz, sz * 2, sz); b.globalAlpha = 1; });
      }
      // 갈림길: 앞을 가로막은 담이 양옆으로 길게 뻗는다 (T자 골목)
      if (fork && far > -1.4) {
        const zf = Math.max(far, -0.5), top = yB(zf) - WH * f(zf), bot = yB(zf);
        b.fillStyle = '#6a625a'; b.fillRect(0, top, BW, bot - top);
        b.fillStyle = '#948a80'; b.fillRect(0, top, BW, 1);
        b.fillStyle = '#3e3832'; b.fillRect(0, top + (bot - top) * 0.36, BW, 1); b.fillRect(0, top + (bot - top) * 0.7, BW, 1);
        for (let x = (Math.floor(p * 9) % 23); x < BW; x += 23) b.fillRect(x, top + 2, 1, (bot - top) * 0.34);
      }
      // 돌담 (먼 데서 가까운 데로)
      const step = 0.7, base = Math.floor(p / step) * step;
      const wallFar = fork ? far - 1.5 : far;
      for (let s = base + 30; s >= base - 1.4; s -= step) {
        let z2 = s + step - p, z1 = s - p;
        if (z1 >= wallFar) continue;
        z2 = Math.min(z2, wallFar); z1 = Math.max(z1, -1.4);
        if (z2 <= z1) continue;
        const n = Math.floor(s / step);
        for (const side of [-1, 1]) {
          const col = ['#948a80', '#766d64', '#857b71'][(n * 7 + (side > 0 ? 3 : 0)) % 3];
          const w = wallSlice(z1, z2, side, col);
          b.fillStyle = '#2a2622';
          for (const fr of [0.36, 0.7]) {
            const ya = w.t1 + (yB(z1) - w.t1) * fr, yb2 = w.t2 + (yB(z2) - w.t2) * fr;
            b.beginPath(); b.moveTo(w.x1, ya); b.lineTo(w.x2, yb2); b.lineTo(w.x2, yb2 + 1); b.lineTo(w.x1, ya + 1); b.fill();
          }
          b.fillStyle = '#948a80'; b.beginPath(); b.moveTo(w.x1, w.t1); b.lineTo(w.x2, w.t2); b.lineTo(w.x2, w.t2 + 1.5); b.lineTo(w.x1, w.t1 + 1.5); b.fill();
          if ((n * 13 + side) % 5 === 0) { b.fillStyle = '#5b6b3a'; b.fillRect(Math.round((w.x1 + w.x2) / 2), Math.round(yB(z1) - 2), 2, 1); }
        }
      }
      // 담 너머 집 창불: 담 윗부분에 작은 창, 둘레를 비춘다
      const lampAt = (s, side, up = 0.66) => {
        const z = s - p;
        if (z < 0.3 || z > far - (fork ? 1.5 : 0)) return;
        const x = CX + side * RH * f(z), y = yB(z) - WH * f(z) * up, k = snapScale(PX * f(z));
        const w = Math.max(1, Math.round(3 * k)), h = Math.max(1, Math.round(4 * k));
        lights.push({ x, y, r: 60 * f(z) + 8, i: 0.9, warm: 0.9, sq: 1.1 });
        glow.push(() => { b.fillStyle = '#7f361b'; b.fillRect(Math.round(x - w / 2) - 1, Math.round(y - h / 2) - 1, w + 2, h + 2); b.fillStyle = '#fcd47c'; b.fillRect(Math.round(x - w / 2), Math.round(y - h / 2), w, h); });
      };
      for (const [s, side] of Z.lamps || []) lampAt(s, side);
      for (const [s, side, type] of Z.covers) if (type === 'stall') lampAt(s, side * 0.62, 0.9);   // 장터 천막 등롱
      for (const [wx, wy] of FAR_WINDOWS) glow.push(() => { b.fillStyle = '#d7722c'; b.fillRect(wx, wy, 2, 2); });
      if (fork && wallFar > -1.4) for (const side of [-1, 1]) {   // 모퉁이 모서리
          const xc = CX + side * RH * f(wallFar);
          b.fillStyle = '#1c1916'; b.fillRect(Math.round(xc) - (side > 0 ? 0 : 1), yB(wallFar) - WH * f(wallFar), 1, WH * f(wallFar));
        }

      // 먼 데일수록 어둠에 잠긴다 (소실점 둘레를 먹빛으로)
      const fog = b.createRadialGradient(CX, HZ + 8, 3, CX, HZ + 8, 200);
      fog.addColorStop(0, 'rgba(7,6,10,.94)'); fog.addColorStop(0.3, 'rgba(7,6,10,.72)');
      fog.addColorStop(0.65, 'rgba(7,6,10,.3)'); fog.addColorStop(1, 'rgba(7,6,10,0)');
      b.fillStyle = fog; b.fillRect(0, 0, BW, BH);

      // 물건 · 개 · 사람 · 옥단: 먼 것부터
      const things = [];
      for (const [s, side, type] of Z.covers) things.push({ z: s - p, draw: z => spr(covers[type].img, z, side * 0.86, covers[type].s, 0, 1, true) });
      for (const dg of dogs) things.push({ z: dg.s - p, draw: z => spr(dg.up || dg.barked ? (dg.side > 0 ? dogL : dogR) : (dg.side > 0 ? dogDL : dogDR), z, dg.side * 0.62, 1.2, dg.barked && Math.sin(ctx.elapsed * 30) > 0 ? -1 : 0, 1, true) });
      for (const c of crowd) things.push({ z: c.s - p, draw: z => spr(person, z, c.lat, 1, 0, 0.55 + c.tone * 0.3, true) });
      if (ok.st !== 'gone' && !(fork && d > far + 0.1)) {
        const fr = ok.st === 'tell' ? OK.tell : ok.st === 'look' ? OK.look : ok.st === 'pause' || ok.st === 'arrive' ? OK.pause
          : OK.walk[Math.floor(q / 0.35) % 4];
        const bob = ok.st === 'pause' ? Math.round(Math.sin(ctx.elapsed * 9)) : 0;
        const lat = ok.lat + Math.sin(q * 2.2) * 0.04;
        things.push({ z: d, ok: true, draw: z => spr(fr, z, lat, 1, bob, 1, true) });
        // 옥단의 등불: 오른손에 든다. 돌아보기 직전(tell)에는 흔들리고, 돌아볼 때(look)는 높이 들어 빛이 멀리 닿는다
        if (d > 0.25) {
          const k = snapScale(PX * f(d));
          const swing = ok.st === 'tell' ? Math.sin(ctx.elapsed * 17) * 3.5 : Math.sin(q * 4.4) * 0.6;
          const raise = ok.st === 'look' ? 9 : 0;
          const lx = CX + lat * RH * f(d) + (8 + swing) * k, ly = yB(d) - (13 + raise) * k;
          const flick = 0.94 + Math.sin(ctx.elapsed * 23) * 0.04 + Math.sin(ctx.elapsed * 7.3) * 0.03;
          const reach = Math.min(300, (BH + 8 - (ly + 6 * k)) * 1.35 * (LIGHT / Math.max(0.5, d)));   // LIGHT 거리에서 딱 화면 아래에 닿는다
          lights.push({ x: lx, y: ly + 6 * k, r: ok.st === 'look' ? Math.max(reach, 124 * f(d) + 26) : 124 * f(d) + 26, i: 1.25 * flick, warm: 1, sq: 1.35 });
          glow.push(() => { const w = Math.max(2, Math.round(4 * k)), h = Math.max(2, Math.round(5 * k)); b.drawImage(LANTERN, Math.round(lx - w / 2), Math.round(ly - h / 2), w, h); });
        }
      }
      things.filter(t => t.z > 0.25 && t.z < far + 0.5).sort((a, c) => c.z - a.z).forEach(t => t.draw(t.z));

      // 숨은 동안: 짚단이 눈앞을 가린다
      if (hidden) {
        const nc = nearCover(), cv = covers[nc[2]], s = 7, w = cv.img.width * s, h = cv.img.height * s;
        b.drawImage(cv.img, nc[1] < 0 ? -w * 0.5 : BW - w * 0.5, BH - h + 30, w, h);
      }
      // ---- 빛 입히기: 어둠을 깔고 불빛만 밝힌 뒤 24색으로 맞춘다 ----
      lightPass(b, BW, BH, lights, lut, 0.3 + (ctx.easy ? 0.05 : 0));
      glow.forEach(fn => fn());
      // 첫 구역: 고개 돌리기 직전 머리 위 말줄임표
      if (Z.hint && ok.st === 'tell' && d > 0.25) {
        const y = yB(d) - 34 * PX * f(d) - 6;
        b.fillStyle = '#b23a26'; for (let i = 0; i < 3; i++) b.fillRect(CX + ok.lat * RH * f(d) - 5 + i * 4, y, 2, 2);
      }


      // 갓 차양 (강림의 눈)
      b.fillStyle = '#07060a'; b.beginPath(); b.ellipse(CX, -34, 230, 40, 0, 0, Math.PI * 2); b.fill();
      // 의심이 오를수록 가장자리가 먹빛으로 조여 든다
      const v = Math.round(sus * 0.34);
      if (v > 0) {
        b.fillStyle = dither;
        b.fillRect(0, 0, v, BH); b.fillRect(BW - v, 0, v, BH); b.fillRect(0, BH - v / 2, BW, v / 2);
        b.fillStyle = PAL.k; const w2 = Math.floor(v / 2);
        b.fillRect(0, 0, w2, BH); b.fillRect(BW - w2, 0, w2, BH);
      }
      // 장면 넘김 (먹 쓸기)
      if (wipe > 0) { b.fillStyle = PAL.k; const w = BW * Math.sin(wipe * Math.PI); b.fillRect(BW - w, 0, w, BH); }

      // ---- 크게 키워 옮긴다 ----
      const sx = shake ? (Math.random() - 0.5) * 10 * shake : 0, sy = shake ? (Math.random() - 0.5) * 8 * shake : 0;
      const walkBob = ctx.keys.has('space') && !hidden ? Math.round(Math.sin(ctx.elapsed * 11)) * 4 : 0;
      g.fillStyle = PAL.k; g.fillRect(0, 0, 1280, 674);
      g.drawImage(buf, Math.round(sx), Math.round(sy + walkBob - 2), 1280, 676);
      hud(d);
    }

    // 도트 그림 하나를 원근에 맞춰 놓는다
    function spr(img, z, lat, scale = 1, yOff = 0, alpha = 1, shadow = false) {
      const k = snapScale(PX * f(z) * scale);
      const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
      const x = Math.round(CX + lat * RH * f(z) - w / 2), y = Math.round(yB(z) - h + yOff * k);
      if (shadow) {   // 발밑 그림자: 바닥에 붙여 떠 보이지 않게
        b.fillStyle = 'rgba(7,6,10,.6)';
        b.beginPath(); b.ellipse(Math.round(CX + lat * RH * f(z)), Math.round(yB(z)), Math.max(2, w * 0.4), Math.max(1, Math.round(k * 1.3)), 0, 0, Math.PI * 2); b.fill();
      }
      b.globalAlpha = alpha;
      b.drawImage(img, x, y, w, h);
      b.globalAlpha = 1;
    }

    function hud(d) {
      const font = s => `700 ${s}px "Nanum Myeongjo", serif`;
      // 구역 · 엿들은 말
      g.fillStyle = 'rgba(7,6,10,.82)'; g.fillRect(24, 22, 330, 74);
      g.fillStyle = '#ece4d0'; g.font = font(20); g.fillText(`${zi + 1} / 3 · ${Z.name}`, 40, 52);
      g.font = font(16); g.fillText('엿들은 말', 40, 82);
      heard.forEach((h, i) => { g.fillStyle = h ? '#f0b358' : '#2a2838'; g.fillRect(132 + i * 26, 69, 18, 18); });
      // 의심
      g.fillStyle = 'rgba(7,6,10,.82)'; g.fillRect(926, 22, 330, 54);
      g.fillStyle = '#ece4d0'; g.font = font(18); g.fillText('의심', 942, 56);
      g.fillStyle = '#2a2838'; g.fillRect(996, 38, 244, 20);
      g.fillStyle = sus > 60 ? '#b23a26' : '#f0b358'; g.fillRect(996, 38, 2.44 * sus, 20);
      for (let i = 1; i < 10; i++) { g.fillStyle = 'rgba(20,17,14,.6)'; g.fillRect(996 + i * 24.4, 38, 2, 20); }

      // 거리 띠
      const L = 160, Wd = 960, Y = 616, at = x => L + (x / LOST) * Wd;
      const bands = [[0, NEAR, '#6b1f24', '너무 가깝다'], [NEAR, LIGHT, '#b9511f', '등불 빛'], [LIGHT, LISTEN, '#7f361b', '엿듣기'], [LISTEN, SAFE, '#2f3a5c', '안전'], [SAFE, LOST, '#3f1d22', '놓친다']];
      g.fillStyle = 'rgba(7,6,10,.85)'; g.fillRect(L - 14, Y - 14, Wd + 28, 50);
      for (const [a, c, col, name] of bands) {
        g.fillStyle = col; g.fillRect(at(a) + 1, Y, at(c) - at(a) - 2, 22);
        g.fillStyle = '#ece4d0'; g.font = font(15); g.textAlign = 'center'; g.fillText(name, (at(a) + at(c)) / 2, Y + 17);
      }
      g.textAlign = 'left';
      if (ok.st === 'gone') {
        g.fillStyle = '#ece4d0'; g.font = font(18); g.textAlign = 'center';
        g.fillText('옥단이 모퉁이를 돌았다', L + Wd / 2, Y - 22); g.textAlign = 'left';
      } else {
        const mx = at(Math.min(LOST, Math.max(0, d)));
        g.fillStyle = '#ece4d0'; g.beginPath(); g.moveTo(mx - 9, Y - 12); g.lineTo(mx + 9, Y - 12); g.lineTo(mx, Y - 1); g.fill();
      }

      // 혼잣말 자막
      if (mutter) {
        const line = LINES[mutter.i];
        const text = d <= LISTEN ? `옥단: “${line}”` : d <= 10 ? `옥단: “${garble(line)}”` : '(옥단이 뭐라고 중얼거린다… 더 가까이 가야 들린다)';
        g.font = font(21); const w = g.measureText(text).width + 48;
        g.fillStyle = 'rgba(7,6,10,.88)'; g.fillRect(640 - w / 2, 520, w, 46);
        g.fillStyle = d <= LISTEN ? '#f3d99a' : '#b9ad94'; g.textAlign = 'center'; g.fillText(text, 640, 551); g.textAlign = 'left';
      }
      // 알림 · 단추 안내
      if (msgT > 0) {
        g.font = font(22); const w = g.measureText(msg).width + 56;
        g.fillStyle = 'rgba(178,58,38,.92)'; g.fillRect(640 - w / 2, 120, w, 50);
        g.fillStyle = '#ece4d0'; g.textAlign = 'center'; g.fillText(msg, 640, 153); g.textAlign = 'left';
      }
      const tip = hidden ? '숨어 있다 — 빛 안이어도 들키지 않는다' : nearCover() && !fork?.pending ? '짚단 곁 — 여기서 멈추면 숨는다' : '';
      if (tip && !ending) { g.font = font(17); g.fillStyle = 'rgba(7,6,10,.82)'; const w = g.measureText(tip).width + 30; g.fillRect(24, 548, w, 40); g.fillStyle = '#ece4d0'; g.fillText(tip, 39, 574); }
    }

    function garble(s) {
      let i = 0;
      return [...s].map(ch => (ch === ' ' || (i++ * 7 + mutter.i) % 3 === 0 ? ch : '…')).join('').replace(/…+/g, '…');
    }
  }
};
