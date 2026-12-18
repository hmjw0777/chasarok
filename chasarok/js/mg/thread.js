// ⑤ 일흔여덟 갈래 길 (도트 · 위에서 보기 · 마우스): 문전신의 붉은 실을 손으로 따라 안개 낀 저승길을 간다
// - 강림은 실을 따라 저절로 걷는다. 갈림목에서 멈추면 마우스를 댄 곳의 안개가 걷힌다: 표시를 살피고 가닥을 클릭해 고른다.
// - 갈림길에서 실이 세 가닥으로 갈라진다. 맞는 가닥 하나, 나머지는 그럴듯한 헛길:
//   재가 거꾸로 날려 오는 길 · 산 사람 발자국이 이쪽을 향한 길(이승으로) · 우는 넋이 붙은 길 · 휘어 집으로 돌아가는 길.
// - 앞에서 한 일이 도구가 된다: 문전신 → 참 실이 밝게 빛난다 / 조왕할망 → 불씨로 안개를 걷고 넋을 쫓는다 /
//   큰부인 → 옷깃 바늘이 집 쪽을 가리키고, 집 쪽으로 걸으면 떤다.
import { makeCanvas, isTouch } from '../minigame.js';
import { frames } from './market.js';
import { art, artReady, cell, dots } from './pixel.js';
import { makeHud } from './hud.js';
import { paper } from './ink.js';

// 그림 판: 잿빛 들판 배경 · 위에서 본 강림
const ARTS = ['bg_road', 'gangrim_top'];
ARTS.forEach(n => art(n));

const BW = 320, BH = 168, S = 4;
const F = [160, 96];                     // 갈림목
const C = {
  ground: '#3f3d52', groundD: '#2a2838', groundL: '#625352', stone: '#7f6f68', grass: '#4a3a22',
  fog: [98, 88, 92], fogD: [63, 61, 82],
  red: '#b23a26', redL: '#d7722c', redD: '#7f361b', dull: '#5c3533',
  ash: '#c8c1c4', ashD: '#7f6f68', foot: '#1c1a28', wisp: '#c8c1c4', wispD: '#4f5f8a',
  ink: '#07060a', gold: '#f0b358', flame: '#fcd47c', paper: '#ece4d0'
};
const WHY = {
  ash: '재가 거꾸로 날려 오던 길 — 저승 쪽이 아니었다.',
  feet: '산 사람 발자국을 따라갔다 — 이승으로 되돌아가는 길이었다.',
  cry: '우는 넋이 붙은 길이었다. 잡귀가 들러붙었다!',
  home: '길이 휘어 집 쪽으로 돌아가고 있었다.'
};
const rnd = (a, b) => a + Math.random() * (b - a);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// 베지어 곡선을 1도트 간격 점 목록으로
function curve(p0, p1, p2, p3) {
  const raw = [];
  for (let i = 0; i <= 200; i++) {
    const t = i / 200, u = 1 - t;
    raw.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
              u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  const out = [raw[0]];
  for (const p of raw) { const q = out[out.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 1.4) out.push(p); }
  return out;
}

export const thread = {
  info: () => ({
    title: '일흔여덟 갈래 길',
    goal: '갈림길마다 안개를 걷어, 재가 저승 쪽으로 날려 가는 가닥을 골라라.',
    desc: '해도 달도 없는 잿빛 들판. 문전신이 걸어 둔 붉은 실 한 가닥이 안개 속으로 이어진다.',
    how: [
      '강림은 붉은 실을 따라 저절로 걷는다. 갈림길에 오면 멈춘다.',
      isTouch() ? '갈림길에서 화면을 손가락으로 끌어 보라. 손이 닿는 곳만 안개가 걷힌다. 갈 가닥을 눌러 고르고, 한 번 더 누르면 간다.'
        : '갈림길에서 마우스를 이리저리 대 보라. 손이 닿는 곳만 안개가 걷힌다. 표시를 살피고 갈 가닥을 클릭한다.',
      '재가 날려 가는 쪽이 저승이다. 산 사람 발자국 · 우는 넋이 붙은 길 · 집 쪽으로 휘는 길은 헛길이다.',
      '틀린 가닥은 해지다 끊기고 잡귀가 달라붙는다(체력이 깎이고 갈림목으로 돌아온다).',
      '신들께 받은 것이 있다면 쓰라: 밝은 실(문전신), Space 로 피우는 불씨(조왕할망), 집을 가리키는 옷깃 바늘(큰부인).'
    ],
    keys: isTouch() ? [['손가락 끌기', '안개 걷기'], ['같은 가닥 두 번 누르기', '가닥 고르기'], ['Space', '조왕의 불씨 (있으면)']] : [['마우스 대기', '안개 걷기'], ['클릭', '가닥 고르기'], ['Space', '조왕의 불씨 (있으면)']],
    grade: '헤맨 횟수 0~1번 대성공 · 2~3번 성공 · 4번 이상 실패 (그래도 길은 지난다)'
  }),

  // 예시 영상: 갈림길에서 가닥마다 마우스를 대 보고, 표시를 읽어 참 가닥을 클릭한다
  demo: {
    max: 28,
    async script(api) {
      const D = api.D, P = (br, k) => [br.pts[Math.min(k, br.pts.length - 1)][0] * S, br.pts[Math.min(k, br.pts.length - 1)][1] * S];
      api.move(640, 200);
      api.say('강림은 붉은 실을 따라 저절로 걷는다. 갈림길에 오면 멈춘다.');
      api.focus(() => [D.me.x * S, (D.me.y - 12) * S], 2.2);
      await api.until(() => D.mode === 'choose', 8);
      api.say('갈림길! 마우스를 가닥에 대면 그 자리 안개가 걷힌다.');
      api.focus([F[0] * S, (F[1] - 22) * S], 2.1);
      await api.wait(1.2);
      const SAY = { feet: '발끝이 이쪽을 향한 산 사람 발자국 → 이승 가는 헛길', cry: '우는 넋이 붙은 길 → 헛길', home: '집 쪽으로 휘어 내려가는 길 → 헛길', ash: '재가 이쪽으로 날려 온다 → 저승 쪽이 아니다' };
      const brs = D.fork.branches, tr = brs.find(b => b.kind === 'true');
      for (const br of brs.filter(b => b !== tr)) {
        await api.glide(...P(br, 30), 0.8);
        api.say(SAY[br.kind]);
        await api.wait(1.8);
      }
      await api.glide(...P(tr, 30), 0.8);
      api.say('재가 저 앞(저승 쪽)으로 날려 간다 → 이 길이다. 클릭!');
      await api.wait(1.4);
      await api.click();
      api.say('고른 가닥을 따라 걷는다. 갈림길 다섯을 지나면 끝.');
      api.focus(() => [D.me.x * S, (D.me.y - 12) * S], 2.2);
      await api.until(() => D.n >= 1, 8);
      await api.wait(1.5);
    }
  },

  play(ctx) {
    const g = makeCanvas(ctx.root);
    g.imageSmoothingEnabled = false;
    const cv = g.canvas; cv.style.cursor = 'none';
    const buf = document.createElement('canvas'); buf.width = BW; buf.height = BH;
    const b = buf.getContext('2d', { willReadFrequently: true }); b.imageSmoothingEnabled = false;
    const font = s => `700 ${Math.round(s * (document.body.classList.contains('phone') ? 1.2 : 1))}px "Noto Serif KR", serif`;
    const A = artReady(...ARTS);
    const board = A ? makeHud(ctx.root, { hint: '' }) : null;
    if (board) ctx.cleanups.push(() => board.remove());

    // ---- 앞에서 한 일 ----
    const munjeon = ctx.has({ flag: 'munjeon_guide' });
    const jowang = ctx.has({ flag: 'jowang_blessed' });
    const needle = ctx.has({ flag: 'wife_bond' });
    const wis = ctx.stat('wis');
    const total = ctx.p.forks || 5, damage = ctx.p.damage ?? 6;
    const SEE = (30 + (munjeon ? 12 : 0) + Math.max(0, wis - 5) * 1.5) * (ctx.easy ? 1.3 : 1);

    let n = 0, wrong = 0, t = 0, ending = null, msg = '', msgT = 0;
    let fires = jowang ? 2 : 0, flare = 0;
    let hand = [230, 150], press = 0;
    let fork = null, on = null, idx = 0, pos = 0, mode = 'walk', hover = null, snap = null, shake = 0, quiver = 0, warned = false, chosenOnce = false, armed = null;
    const WALK = 50;   // 강림이 걷는 빠르기 (도트/초)
    const me = { x: 160, y: 166, face: 'r', anim: 0, fr: frames({ robe: 'ink', head: 'gat', ribbon: 'none', carry: 'none' }) };
    const say = (s, d = 2.6) => { msg = s; msgT = d; };

    // ---- 갈림길 하나 만들기 ----
    function makeFork() {
      const stem = curve([160 + rnd(-6, 6), 160], [160 + rnd(-14, 14), 144], [160 + rnd(-10, 10), 116], F);
      const exits = shuffle([[44, -6], [160, -6], [276, -6]]);
      const falses = shuffle(['feet', 'cry', 'home', 'ash']).slice(0, 2);
      const kinds = shuffle(['true', ...falses]);
      // 집으로 휘는 길은 양옆 가닥이어야 자연스럽다
      const hi = kinds.indexOf('home');
      if (hi >= 0 && exits[hi][0] === 160) { const k = exits.findIndex(e => e[0] !== 160); [exits[hi], exits[k]] = [exits[k], exits[hi]]; }
      const branches = kinds.map((kind, i) => {
        const [ex] = exits[i], dir = Math.sign(ex - 160);
        const first = [F[0] + (ex - 160) * 0.28, F[1] - 22];
        const pts = kind === 'home'
          ? curve(F, first, [ex + dir * 10, 8], [dir > 0 ? 312 : 8, 150])
          : curve(F, first, [ex + rnd(-14, 14), 40], [ex, -6]);
        return { kind, pts, ex, dir };
      });
      // 재: 참 길에선 저승 쪽(가닥 끝)으로, 헛길에선 이쪽으로 날려 온다. 셋째 갈림부터는 헛길 하나에 회오리(앞으로 날리는 재)를 섞는다
      const decoy = n >= 2 ? branches.find(x => x.kind !== 'true' && x.kind !== 'ash') : null;
      for (const br of branches) {
        br.ashDir = br.kind === 'true' || br === decoy ? 1 : -1;
        br.ash = Array.from({ length: 14 }, () => ({ s: Math.random() * 0.55, o: rnd(-3, 3) }));
        br.feet = br.kind === 'feet' ? [0.12, 0.2, 0.28, 0.36, 0.44].map((s, k) => ({ s, side: k % 2 ? 1 : -1 })) : [];
        br.wisp = br.kind === 'cry' ? { s: rnd(0.22, 0.34), side: Math.random() < 0.5 ? -1 : 1, flee: 0 } : null;
      }
      return { stem, branches, gust: n < 2 || ctx.easy };
    }
    function startFork() { armed = null; fork = makeFork(); on = fork.stem; idx = 0; pos = 0; mode = 'walk'; hover = null; snap = null; warned = false; me.x = fork.stem[0][0]; me.y = 164; }
    startFork();
    say('강림이 붉은 실을 따라 걷는다…', 2);

    // ---- 손 ----
    const toBuf = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BW, (e.clientY - r.top) / r.height * BH]; };
    // 휴대폰: 손가락으로 끌며 안개를 걷다가 손을 대는 순간 길이 골라지던 문제 → 끌기는 살피기만,
    //  손을 뗀 가닥이 '고를 가닥'으로 표시되고, 그 가닥을 한 번 더 짧게 누르면 간다
    let downAt = null;
    cv.addEventListener('pointermove', e => { hand = toBuf(e); });
    cv.addEventListener('pointerdown', e => {
      hand = toBuf(e);
      if (!ctx.touch) { click(); return; }
      downAt = [e.clientX, e.clientY, performance.now()];
    });
    cv.addEventListener('pointerup', e => {
      if (!ctx.touch || !downAt) return;
      hand = toBuf(e);
      const tap = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 12 && performance.now() - downAt[2] < 400;
      downAt = null;
      if (ending || snap || mode !== 'choose') return;
      const br = pick();
      if (!br) { armed = null; return; }
      if (tap && br === armed) { armed = null; click(); return; }
      armed = br; ctx.sfx('tick'); say('이 가닥으로 갈까? 한 번 더 누르면 간다.', 1.8);
    });
    // 갈림목에서: 손이 가 있는 가닥을 고른다
    function pick() {
      if (Math.hypot(hand[0] - F[0], hand[1] - F[1]) < 6) return null;
      const ds = fork.branches.map(br => Math.min(...br.pts.slice(4, 46).map(p => Math.hypot(p[0] - hand[0], p[1] - hand[1]))));
      const k = ds.indexOf(Math.min(...ds));
      return ds[k] < 12 ? fork.branches[k] : null;
    }
    function click() {
      press = 0.15;
      if (ending || snap || mode !== 'choose') return;
      hover = pick();
      if (!hover) { say('갈 가닥 위를 클릭하라.', 1.2); return; }
      on = hover.pts; pos = 4; idx = 4; on.br = hover; mode = 'walk'; hover = null; chosenOnce = true; ctx.sfx('brush');
    }
    ctx.onKey(k => {
      if (k !== 'space' || ending) return;
      if (fires <= 0) { say(jowang ? '불씨를 다 썼다.' : '불씨가 없다. (조왕할망께 정성을 들였다면…)', 1.6); return; }
      fires--; flare = 2.4; ctx.sfx('chime'); say('조왕의 불씨가 타오른다! 안개가 걷히고 넋이 달아난다.', 2.2);
      ctx.cutin({ who: '조왕할망', tag: '불씨', line: fires ? '옳지, 아끼지 말라 했다. 잡것들은 부엌 불을 못 견디느니라.' : '마지막 불씨다. 이제부터는 네 눈으로 가거라.' });
      for (const br of fork.branches) if (br.wisp) br.wisp.flee = 1;
    });

    const head = () => on[Math.min(idx, on.length - 1)];
    // (아래 그리기 함수들이 쓰는 값: return 앞에 두어야 한다)
    const at = (br, s) => br.pts[Math.min(br.pts.length - 1, Math.floor(s * br.pts.length))];
    const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

    // 처음 따라 하기
    ctx.tip('강림이 실을 따라 갈림길까지 걸어간다', { at: () => [me.x * S, (me.y - 20) * S], until: () => mode === 'choose' });
    ctx.tip({ pc: '마우스를 갈라진 가닥 위에 대 보라 — 안개가 걷힌다', m: '갈라진 가닥 위를 손가락으로 짚어 보라 — 안개가 걷힌다' }, { at: [F[0] * S, (F[1] - 24) * S], until: () => hover });
    ctx.expose({
      get n() { return n; }, get wrong() { return wrong; }, get on() { return on; }, get idx() { return idx; }, get fork() { return fork; },
      get snap() { return snap; }, get fires() { return fires; }, get quiver() { return quiver; }, get mode() { return mode; }, get hover() { return hover; }, get hand() { return hand; }, me,
      setHand(x, y, d = false) { hand = [x, y]; if (d) click(); }
    });

    return ctx.loop(dt => {
      t += dt; msgT -= dt; flare = Math.max(0, flare - dt); shake = Math.max(0, shake - dt); quiver = Math.max(0, quiver - dt);
      if (ending) { ending.t -= dt; draw(); return ending.t <= 0 ? ending.res : undefined; }

      press = Math.max(0, press - dt);
      if (snap) {
        // 끊어진 실: 잠깐 보여 주고 갈림목으로 되돌아간다
        snap.t -= dt;
        if (snap.t <= 0) { on = fork.stem; pos = idx = fork.stem.length - 1; snap = null; mode = 'choose'; }
      } else if (mode === 'walk') {
        pos = Math.min(on.length - 1, pos + WALK * dt / 1.4); idx = Math.floor(pos);
        const br = on.br;
        if (!br && pos >= on.length - 1) {
          mode = 'choose';
          say(ctx.touch ? (chosenOnce ? '갈림길이다. 표시를 살피고 가닥을 골라라.' : '갈림길이다! 손가락으로 안개를 걷고, 갈 가닥을 두 번 눌러라.') : chosenOnce ? '갈림길이다. 표시를 살피고 가닥을 클릭하라.' : '갈림길이다! 마우스를 대어 안개를 걷고, 갈 가닥을 클릭하라.', 2.6);
        }
        if (br) {
          if (needle && br.kind === 'home' && idx > 8) {
            const a = on[idx], p = on[Math.max(0, idx - 8)];
            if (a[1] - p[1] > 2.5) quiver = 0.4;
          }
          if (br.kind === 'true' && pos >= on.length - 1) {
            n++; ctx.sfx('chime');
            if (n >= total) { ending = { t: 1.6, res: wrong <= 1 ? 'great' : wrong <= 3 ? 'good' : 'fail' }; say('안개가 걷히고, 저승 문이 보인다.', 2); }
            else { startFork(); say(`갈림길 ${n + 1} / ${total}`, 1.6); }
          } else if (br.kind !== 'true' && idx >= on.length * 0.55) {
            wrong++; snap = { t: 1.5, at: on[idx] }; shake = 0.5; ctx.sfx('hit');
            ctx.give({ hp: -damage });
            say(WHY[br.kind], 2.8);
          }
        }
      } else {
        hover = pick();
        // 옷깃 바늘: 집 쪽으로 휘는 가닥에 손을 대면 떤다
        if (needle && hover && hover.kind === 'home') { quiver = 0.3; if (!warned) { warned = true; say('옷깃 바늘이 파르르 떤다 — 그 길은 집 쪽이다.', 2.4); ctx.sfx('heart'); ctx.cutin({ who: '큰부인', tag: '옷깃 바늘', line: '그쪽은 집으로 돌아오는 길이오. 일을 다 마치기 전에는 돌아보지 마시오.' }); } }
      }
      // 강림은 실 끝에 선다
      const [hx, hy] = head(), dx = hx - me.x, dy = hy + 4 - me.y, dd = Math.hypot(dx, dy);
      if (dd > 0.3) { me.x = hx; me.y = hy + 4; me.anim += dt * 7; if (Math.abs(dx) > 0.2) me.face = dx > 0 ? 'r' : 'l'; }
      // 재: 바람이 불 때 날린다 (셋째 갈림부터는 이따금 부는 돌풍)
      const gusting = fork.gust || (t % 3.4) < 1.6;
      for (const br of fork.branches) for (const a of br.ash) {
        a.s += br.ashDir * dt * 0.16;
        if (a.s > 0.6) a.s = 0.02; if (a.s < 0.02) a.s = 0.58;
        a.vis = gusting;
      }
      for (const br of fork.branches) if (br.wisp && br.wisp.flee) br.wisp.flee += dt;
      draw();
    });

    // ================= 그림 판 =================
    // 배경(잿빛 들판)은 갈림길마다 뒤집어 다른 들판처럼 보인다. 안개는 판 좌표 해상도로 따로 그려 덮는다
    var hb, h, fogC, fogQ, fogImg, SPR;   // return 뒤에 있어도 쓰이도록 var
    function buildArt() {
      hb = document.createElement('canvas'); hb.width = 640; hb.height = 336;
      h = hb.getContext('2d'); h.imageSmoothingEnabled = false;
      fogC = document.createElement('canvas'); fogC.width = BW / 2; fogC.height = BH / 2; fogQ = fogC.getContext('2d'); fogImg = fogQ.createImageData(BW / 2, BH / 2);
      SPR = {
        // 산 사람 발자국 (짚신): 발끝이 위 / 아래
        footU: dots(['.oo.', 'oxxo', 'oxxo', '.xx.', '.oo.', 'oxxo', '.oo.'], { o: 'rgba(40,36,40,.55)', x: 'rgba(28,24,30,.85)' }),
        footD: dots(['.oo.', 'oxxo', '.oo.', '.xx.', 'oxxo', 'oxxo', '.oo.'], { o: 'rgba(40,36,40,.55)', x: 'rgba(28,24,30,.85)' }),
        // 우는 넋: 희뿌연 몸 · 꼬리 · 우는 눈
        wisp: dots(['...wwwww...', '..wllllllw..'.slice(0, 11), '.wlleleellw', 'wllttlttllw', 'wlllllllllw', 'wllllmlllw.', '.wlllllllw.', '..wlllllw..', '..wl.wll...', '...w..wl...', '.......w...'],
          { w: 'rgba(160,175,205,.55)', l: 'rgba(214,222,236,.92)', e: '#1c1a28', t: '#7f9ccf', m: '#3f3d52' }),
        // 가리키는 손 (집게손가락)
        hand: dots(['...oo....', '..oso....', '..oso....', '..osoooo.', '.oossssso', 'ossssssso', 'osssssddo', 'ossssssdo', '.osssssdo', '..osssso.', '...oooo..'],
          { o: '#2a1e16', s: '#e6bd92', d: '#b98a62' }),
        handP: null
      };
    }
    function ART_ROAD() { return art('bg_road'); }
    function drawArt() {
      if (!hb) buildArt();
      // 들판 (갈림길마다 뒤집기)
      const fx = n % 2, fy = (n >> 1) % 2;
      h.save(); h.translate(fx ? 640 : 0, fy ? 336 : 0); h.scale(fx ? -1 : 1, fy ? -1 : 1);
      h.drawImage(ART_ROAD(), 0, fy ? 24 : 12, 640, 336, 0, 0, 640, 336); h.restore();
      h.fillStyle = 'rgba(30,28,40,.28)'; h.fillRect(0, 0, 640, 336);   // 해도 달도 없는 들판
      const fl = flare > 0;
      // 실 가닥 (그림 점 3 × 2 + 아래 그늘)
      const strand = (pts, col, from = 0, to = pts.length) => {
        h.fillStyle = 'rgba(7,6,10,.75)'; for (let k = from; k < to; k++) h.fillRect(Math.round(pts[k][0] * 2), Math.round(pts[k][1] * 2) + 2, 3, 1);
        h.fillStyle = col; for (let k = from; k < to; k++) h.fillRect(Math.round(pts[k][0] * 2), Math.round(pts[k][1] * 2), 3, 2);
      };
      strand(fork.stem, munjeon ? C.red : C.redD);
      for (const br of fork.branches) {
        const col = br.kind === 'true' ? (munjeon ? C.red : C.redD) : (munjeon ? C.dull : C.redD);
        const cut = snap && on.br === br ? idx : br.pts.length;
        strand(br.pts, col, 0, cut);
        if (munjeon && br.kind === 'true' && Math.sin(t * 6) > 0) strand(br.pts, C.redL, 0, Math.min(br.pts.length, 40));
        for (const f of br.feet) {
          const p = at(br, f.s), q = at(br, f.s + 0.03), ax = q[0] - p[0], ay = q[1] - p[1], L = Math.hypot(ax, ay) || 1;
          const nx = -ay / L * 4 * f.side, ny = ax / L * 4 * f.side;
          h.drawImage(ay < 0 ? SPR.footD : SPR.footU, Math.round((p[0] + nx) * 2) - 2, Math.round((p[1] + ny) * 2) - 3);   // 발끝이 갈림목 쪽
        }
        if (br.wisp) {
          const w = br.wisp, p = at(br, w.s), up = w.flee ? w.flee * 40 : 0;
          if (!w.flee || w.flee < 1.4) {
            const x = (p[0] + w.side * 9 + (w.flee ? w.side * up : 0)) * 2, y = (p[1] - 3 + Math.sin(t * 3) * 1.5 - up * 0.3) * 2;
            h.globalAlpha = w.flee ? Math.max(0, 1 - w.flee / 1.4) : 1;
            h.drawImage(SPR.wisp, Math.round(x) - 5, Math.round(y) - 6);
            h.globalAlpha = 1;
          }
        }
        for (const a of br.ash) if (a.vis) { const p = at(br, a.s); h.fillStyle = a.o > 0 ? '#d8d2d4' : '#9a9096'; h.fillRect(Math.round((p[0] + a.o) * 2), Math.round((p[1] + a.o * 0.6) * 2), 2, 1); }
      }
      if (hover) {
        h.fillStyle = C.gold;
        for (let k = 4; k < Math.min(hover.pts.length, 46); k += 2) { const [x, y] = hover.pts[k]; h.fillRect(Math.round(x * 2) - 4, Math.round(y * 2) - 1, 1, 2); h.fillRect(Math.round(x * 2) + 6, Math.round(y * 2) + 1, 1, 2); }
      }
      if (snap) { const [x, y] = snap.at; h.fillStyle = C.redL; for (let k = 0; k < 8; k++) h.fillRect(Math.round((x + rnd(-3, 3)) * 2), Math.round((y + rnd(-3, 3)) * 2), 2, 1); }
      // 강림 (위에서 본 모습: 걷는 쪽에 따라 등 · 옆)
      const [hx0, hy0] = head(), nx0 = on[Math.min(idx + 3, on.length - 1)];
      const dir = mode === 'walk' && !snap ? (Math.abs(nx0[0] - hx0) > Math.abs(nx0[1] - hy0) * 1.2 ? (nx0[0] > hx0 ? 3 : 2) : 1) : 1;
      const bob = mode === 'walk' && !snap ? Math.floor(me.anim) % 2 : 0;
      h.fillStyle = 'rgba(7,6,10,.45)'; h.fillRect(Math.round(me.x * 2) - 9, Math.round(me.y * 2) - 2, 18, 3);
      cell(h, 'gangrim_top', 4, dir, Math.round(me.x * 2) - 17, Math.round(me.y * 2) - bob);
      // 안개
      fogArt();
      h.imageSmoothingEnabled = true; h.drawImage(fogC, 0, 0, 640, 336); h.imageSmoothingEnabled = false;
      if (mode === 'choose' && !snap) { const p = 0.5 + 0.5 * Math.sin(t * 8); h.strokeStyle = p > 0.5 ? C.gold : C.redL; h.lineWidth = 2; h.beginPath(); h.arc(hx0 * 2 + 1, hy0 * 2 + 1, 4 + p * 2, 0, 7); h.stroke(); }
      // 손 (휴대폰은 손가락이 곧 손이라 그리지 않는다)
      if (!ctx.touch) h.drawImage(SPR.hand, Math.round(hand[0] * 2) - 4, Math.round(hand[1] * 2) - (press > 0 ? 0 : 1));
      const ox = shake > 0 ? (Math.random() - 0.5) * 12 : 0;
      g.fillStyle = '#07060a'; g.fillRect(0, 0, BW * S, BH * S);
      g.drawImage(hb, ox, 0, BW * S, BH * S);
      if (shake > 0) { g.fillStyle = `rgba(107,31,36,${shake * 0.6})`; g.fillRect(0, 0, BW * S, BH * S); }
      hudArt();
    }
    // 안개: 점무늬 대신 부드러운 구름 (성긴 값 잡음으로 짙고 옅은 데를 섞고, 늘릴 때 매끈하게 번지게 한다)
    // 프레임 드랍 대책: 안개는 반 해상도(160×84)로 계산하고 부드럽게 늘린다. 매 프레임 새 배열 · 함수를 만들지 않는다
    var NOISE;
    function noise(x, y) {
      const gx = x / 14 + t * 0.12, gy = y / 14, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
      const r0 = (y0 & 31) * 64, r1 = ((y0 + 1) & 31) * 64, a0 = x0 & 63, a1 = (x0 + 1) & 63;
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return (NOISE[r0 + a0] * (1 - sx) + NOISE[r0 + a1] * sx) * (1 - sy) + (NOISE[r1 + a0] * (1 - sx) + NOISE[r1 + a1] * sx) * sy;
    }
    function fogArt() {
      NOISE ||= Float32Array.from({ length: 64 * 40 }, (_, i) => ((Math.imul(i, 2654435761) >>> 0) % 1000) / 1000);
      const FW = BW / 2, FH = BH / 2, px = fogImg.data;
      const R1 = flare > 0 ? 240 : SEE, R0 = R1 * 0.55, R2 = 18, iR = 1 / (R1 - R0);
      const [hx, hy] = hand, my = me.y - 8;
      for (let yy = 0; yy < FH; yy++) for (let xx = 0; xx < FW; xx++) {
        const x = xx * 2 + 1, y = yy * 2 + 1, i = (yy * FW + xx) * 4;
        const ax = x - hx, ay = y - hy, bx = x - me.x, by = y - my;
        let f = Math.min((Math.sqrt(ax * ax + ay * ay) - R0) * iR, (Math.sqrt(bx * bx + by * by) - R2 * 0.4) / R2);
        if (f <= 0) { px[i + 3] = 0; continue; }
        const nz = noise(x, y);
        f = Math.min(1, f) * (0.84 + nz * 0.14);
        const l = 0.86 + nz * 0.22;
        px[i] = C.fog[0] * l; px[i + 1] = C.fog[1] * l; px[i + 2] = C.fog[2] * l + 6; px[i + 3] = f * 255;
      }
      fogQ.putImageData(fogImg, 0, 0);
    }
    function hudArt() {
      const ids = new Set();
      board.set({
        status: [`갈림길 ${Math.min(n + 1, total)} / ${total}  ·  헤맨 횟수 ${wrong}`, wrong >= 4 ? 'warn' : wrong >= 2 ? 'hot' : ''],
        hint: '재가 날려 가는 쪽이 저승 · 산 사람 발자국은 이승을 향한다 · 우는 넋이 붙은 길은 피하라\n'
          + [munjeon ? '● 붉은 실 밝음(문전신)' : '○ 붉은 실 흐림', jowang ? `● 불씨 ${fires}/2 (${ctx.touch ? '‘불씨’ 단추' : 'Space'})` : '○ 불씨 없음', needle ? '● 옷깃 바늘(오른쪽 아래)' : '○ 바늘 없음'].join('  ·  '),
        say: msgT > 0 && msg && !ctx.demo ? msg : ''
      });
      // 손 옆 이름표: 지금 무엇을 하면 되는지
      if (mode === 'choose' && !snap && !ending && !ctx.demo && hover) {
        const tip = hover ? (ctx.touch ? (armed && armed === hover ? '한 번 더 누르면 이 길로 간다' : '이 가닥을 고른다') : '이 길로 간다 — 클릭') : (ctx.touch ? '손가락으로 끌어 안개를 걷는다' : '마우스를 대어 안개를 걷는다');
        ids.add('tip'); board.tag('tip', { x: Math.min(1120, Math.max(160, hand[0] * S + 40)), y: Math.max(140, hand[1] * S - 46), text: tip, cls: hover ? 'warn' : '' });
      }
      board.tagsOnly(ids);
      if (needle) {
        const cx = 1180, cy = 574, r = 46;
        g.save(); g.beginPath(); g.arc(cx, cy, r + 10, 0, Math.PI * 2); g.clip(); paper(g, cx - r - 10, cy - r - 10, r * 2 + 20, r * 2 + 20, 0.08); g.restore();
        g.strokeStyle = '#1d1a16'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r + 9, 0, Math.PI * 2); g.stroke();
        g.strokeStyle = 'rgba(29,26,22,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, r - 4, 0, Math.PI * 2); g.stroke();
        const [hx, hy] = head(), home = Math.atan2(172 - hy, 160 - hx) + (quiver > 0 ? Math.sin(t * 60) * 0.25 : Math.sin(t * 2) * 0.04);
        const ex = Math.cos(home), ey = Math.sin(home);
        g.strokeStyle = quiver > 0 ? '#9a4d10' : '#3a3640'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - ex * 32, cy - ey * 32); g.lineTo(cx + ex * 36, cy + ey * 36); g.stroke();
        g.strokeStyle = '#b23a26'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - ex * 30, cy - ey * 30); g.quadraticCurveTo(cx - ex * 40 + ey * 10, cy - ey * 40 - ex * 10, cx - ex * 44 + ey * 2, cy - ey * 44 - ex * 2); g.stroke();
        g.lineCap = 'butt';
        g.font = font(14); g.fillStyle = '#1d1a16'; g.textAlign = 'center'; g.fillText('집 쪽', cx, cy + r + 30); g.textAlign = 'left';
      }
    }

    // ---------- 그리기 ----------
    function draw() {
      if (A) return drawArt();
      // 잿빛 들판
      b.fillStyle = C.ground; b.fillRect(0, 0, BW, BH);
      for (let i = 0; i < 90; i++) { const x = (i * 97 + n * 31) % BW, y = (i * 53 + n * 17) % BH; b.fillStyle = i % 3 ? C.groundD : C.groundL; b.fillRect(x, y, 2 + (i % 3), 1); }
      for (let i = 0; i < 16; i++) { const x = (i * 71 + n * 13) % BW, y = (i * 41 + 7) % BH; b.fillStyle = C.grass; b.fillRect(x, y, 1, 2); b.fillRect(x + 2, y + 1, 1, 2); }
      // 실 가닥
      const fl = flare > 0;
      const strand = (pts, col, from = 0, to = pts.length) => {
        // 두 도트 굵기 + 아래 그늘 한 줄 (잿빛 땅에서 또렷하게)
        b.fillStyle = C.ink; for (let k = from; k < to; k++) b.fillRect(Math.round(pts[k][0]), Math.round(pts[k][1]) + 1, 2, 1);
        b.fillStyle = col; for (let k = from; k < to; k++) b.fillRect(Math.round(pts[k][0]), Math.round(pts[k][1]), 2, 1);
      };
      strand(fork.stem, munjeon ? C.red : C.redD);
      for (const br of fork.branches) {
        const col = br.kind === 'true' ? (munjeon ? C.red : C.redD) : (munjeon ? C.dull : C.redD);
        const cut = snap && on.br === br ? idx : br.pts.length;
        strand(br.pts, col, 0, cut);
        if (munjeon && br.kind === 'true' && Math.sin(t * 6) > 0) strand(br.pts, C.redL, 0, Math.min(br.pts.length, 40));
        // 발자국 (산 사람: 발끝이 이쪽 — 갈림목 쪽을 향한다)
        for (const f of br.feet) {
          const p = at(br, f.s), q = at(br, f.s + 0.03), ax = q[0] - p[0], ay = q[1] - p[1], L = Math.hypot(ax, ay) || 1;
          const nx = -ay / L * 4 * f.side, ny = ax / L * 4 * f.side;
          const x = Math.round(p[0] + nx), y = Math.round(p[1] + ny);
          b.fillStyle = C.foot; b.fillRect(x, y, 2, 3); b.fillRect(x + Math.round(-ax / L * 2), y + Math.round(-ay / L * 2) , 2, 1);   // 뒤꿈치 → 발끝(갈림목 쪽)
        }
        // 우는 넋
        if (br.wisp) {
          const w = br.wisp, p = at(br, w.s), up = w.flee ? w.flee * 40 : 0;
          if (!w.flee || w.flee < 1.4) {
            const x = Math.round(p[0] + w.side * 9 + (w.flee ? w.side * up : 0)), y = Math.round(p[1] - 3 + Math.sin(t * 3) * 1.5 - up * 0.3);
            b.fillStyle = C.wispD; b.fillRect(x - 3, y - 2, 7, 6); b.fillStyle = C.wisp; b.fillRect(x - 2, y - 3, 5, 6); b.fillRect(x - 1, y + 3, 1, 2); b.fillRect(x + 1, y + 3, 1, 3);
            b.fillStyle = C.ink; b.fillRect(x - 1, y - 1, 1, 1); b.fillRect(x + 1, y - 1, 1, 1); b.fillRect(x, y + 1, 1, 1);
          }
        }
        // 재
        for (const a of br.ash) if (a.vis) { const p = at(br, a.s); b.fillStyle = a.o > 0 ? C.ash : C.ashD; b.fillRect(Math.round(p[0] + a.o), Math.round(p[1] + a.o * 0.6), 1, 1); }
      }
      // 손을 댄 가닥: 금빛 점으로 테를 두른다
      if (hover) {
        b.fillStyle = C.gold;
        for (let k = 4; k < Math.min(hover.pts.length, 46); k += 3) { const [x, y] = hover.pts[k]; b.fillRect(Math.round(x) - 2, Math.round(y) - 1, 1, 1); b.fillRect(Math.round(x) + 3, Math.round(y) + 1, 1, 1); }
      }
      // 끊어진 실 끝 (해진 올)
      if (snap) { const [x, y] = snap.at; b.fillStyle = C.redL; for (let k = 0; k < 5; k++) b.fillRect(Math.round(x + rnd(-3, 3)), Math.round(y + rnd(-3, 3)), 1, 1); }
      // 강림 · 쥔 실
      b.fillStyle = C.ink; b.fillRect(Math.round(me.x - 4), Math.round(me.y), 8, 1);
      b.drawImage(me.fr[me.face][Math.floor(me.anim) % 2], Math.round(me.x - 6), Math.round(me.y - 19));
      fogPass();
      // 실 끝 (지금 이어 갈 자리) · 손
      const [hx, hy] = head();
      if (mode === 'choose' && !snap) { b.fillStyle = Math.sin(t * 8) > 0 ? C.gold : C.redL; b.fillRect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3); }
      drawHand();
      const ox = shake > 0 ? (Math.random() - 0.5) * 12 : 0;
      g.fillStyle = '#07060a'; g.fillRect(0, 0, BW * S, BH * S);
      g.drawImage(buf, ox, 0, BW * S, BH * S);
      if (shake > 0) { g.fillStyle = `rgba(107,31,36,${shake * 0.6})`; g.fillRect(0, 0, BW * S, BH * S); }
      hud();
    }

    // 안개: 손과 강림 둘레만 맑고, 멀어질수록 점무늬로 뿌옇게 덮인다
    function fogPass() {
      const img = b.getImageData(0, 0, BW, BH), px = img.data;
      const R1 = flare > 0 ? 240 : SEE, R0 = R1 * 0.55, R2 = 18;
      const [hx, hy] = hand;
      for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
        const d1 = Math.hypot(x - hx, y - hy), d2 = Math.hypot(x - me.x, y - me.y + 8);
        let f = Math.min((d1 - R0) / (R1 - R0), (d2 - R2 * 0.4) / R2);
        if (f <= 0) continue;
        f = Math.min(1, f) * 0.86;   // 아주 먼 데도 희미한 윤곽은 남는다
        const th = BAY[(y & 3) * 4 + (x & 3)] / 16;
        const i = (y * BW + x) * 4;
        if (f > th + 0.06) { const c = (x + y) % 7 ? C.fog : C.fogD; const m = Math.min(1, f * 0.95); px[i] = px[i] * (1 - m) + c[0] * m; px[i + 1] = px[i + 1] * (1 - m) + c[1] * m; px[i + 2] = px[i + 2] * (1 - m) + c[2] * m; }
      }
      b.putImageData(img, 0, 0);
    }

    function drawHand() {
      const [x, y] = hand.map(Math.round);
      const H = (c, xx, yy, w, h) => { b.fillStyle = c; b.fillRect(x + xx, y + yy, w, h); };
      H(C.ink, -1, -1, 7, 8); H('#e0b48a', 0, 0, 5, 6);
      // 집게손가락으로 가리킨다 (누르는 순간 살짝 내려간다)
      const dy = press > 0 ? 1 : 0;
      H('#e0b48a', 1, -4 + dy, 2, 4);
      H(C.ink, -1, 6, 7, 3);
    }

    function hud() {
      g.fillStyle = 'rgba(7,6,10,.8)'; g.fillRect(20, 16, 430, 112);
      g.font = font(18); g.fillStyle = '#f0b358'; g.fillText(`갈림길 ${Math.min(n + 1, total)} / ${total}   ·   헤맨 횟수 ${wrong}`, 36, 44);
      g.font = font(15);
      const chips = [
        [munjeon, '붉은 실이 밝다 — 문전신', '실이 흐리다 — 문전신께 정성이 모자랐다'],
        [jowang, `조왕의 불씨 ${fires} / 2 (Space)`, '불씨가 없다 — 조왕할망께 정성이 모자랐다'],
        [needle, '옷깃 바늘 — 큰부인 (오른쪽 아래)', '바늘이 없다 — 큰부인과 마음을 나누지 못했다']
      ];
      chips.forEach(([ok, a, z], i) => { g.fillStyle = ok ? '#ece4d0' : '#625352'; g.fillText((ok ? '● ' : '○ ') + (ok ? a : z), 36, 70 + i * 22); });
      // 아는 것 (화면 아래)
      g.fillStyle = 'rgba(7,6,10,.8)'; g.fillRect(20, 612, 860, 44);
      g.fillStyle = '#c8c1c4'; g.font = font(15);
      g.fillText('재가 날려 가는 쪽이 저승  ·  산 사람 발자국은 이승을 향한다  ·  우는 넋이 붙은 길은 피하라', 36, 640);
      // 옷깃 바늘 (집 쪽 = 지나온 쪽을 가리킨다)
      if (needle) {
        const cx = 1180, cy = 580, r = 46;
        g.fillStyle = 'rgba(7,6,10,.85)'; g.beginPath(); g.arc(cx, cy, r + 10, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#7f6f68'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
        const [hx, hy] = head(), home = Math.atan2(172 - hy, 160 - hx) + (quiver > 0 ? Math.sin(t * 60) * 0.25 : Math.sin(t * 2) * 0.04);
        g.strokeStyle = quiver > 0 ? '#f0b358' : '#c8c1c4'; g.lineWidth = 3; g.beginPath();
        g.moveTo(cx - Math.cos(home) * 30, cy - Math.sin(home) * 30); g.lineTo(cx + Math.cos(home) * 36, cy + Math.sin(home) * 36); g.stroke();
        g.fillStyle = '#b23a26'; g.beginPath(); g.arc(cx + Math.cos(home) * 36, cy + Math.sin(home) * 36, 5, 0, Math.PI * 2); g.fill();
        g.font = font(13); g.fillStyle = '#c8c1c4'; g.textAlign = 'center'; g.fillText('집 쪽', cx, cy + r + 26); g.textAlign = 'left';
      }
      if (mode === 'choose' && !snap && !ending && !ctx.demo) {
        const [x, y] = hand.map(v => v * S);
        const tip = hover ? '이 길로 간다 — 클릭' : '마우스를 대어 안개를 걷는다';
        g.font = font(16); const w = g.measureText(tip).width + 20, tx = Math.min(1260 - w, x + 28), ty = Math.max(50, y - 34);
        g.fillStyle = hover ? 'rgba(107,31,36,.92)' : 'rgba(7,6,10,.8)'; g.fillRect(tx, ty, w, 30);
        g.fillStyle = '#ece4d0'; g.fillText(tip, tx + 10, ty + 21);
      }
      if (msgT > 0 && msg && !ctx.demo) {   // 예시 영상에서는 자막이 대신한다
        g.font = font(19); const w = g.measureText(msg).width + 50;
        g.fillStyle = 'rgba(107,31,36,.92)'; g.fillRect(640 - w / 2, 144, w, 44);
        g.fillStyle = '#ece4d0'; g.textAlign = 'center'; g.fillText(msg, 640, 173); g.textAlign = 'left';
      }
    }
  }
};
