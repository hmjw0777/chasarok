// 턴제 커맨드 전투 (일반 전투 + 포박 보스)
import { initDisguise, applyForm, peel, redisguise, disguiseTip } from './disguise.js';
import { isMax, masteryCutin, firstUseLine, MASTERY_TEXT } from './mastery.js';
import { data, state, save, test, formula, rollDie, maxHp, addFlag, apply, skillPower, skillKi, skillLv, gearSum, karmaTier, markSeen, wasSeen, meta, saveMeta, skillMax } from './state.js';
import { $, el, esc, show, hideDialog, setPortrait, setImage, loadImage, ready, toast, toastAll, renderTop, wait, showRoll, session } from './ui.js';
import { runScene, playLines } from './story.js';
import { sfx, preloadSfx, popAt, shake, flash, titleCard } from './fx.js';
import * as bfx from './battlefx.js';
import { inkStrike, slamIn, slamHit, warmSlam } from './inkfx.js';
import { isIntro, INTRO } from './difficulty.js';
import { coachStep, clearCoach } from './coach.js';
import { holdToRead, readHint } from './hold.js';
import { yeomraRise, preloadStorm, stormOn, stormOff, strike, hush } from './storm.js';
import { bgm, preloadBgm } from './bgm.js';

const CMD = { attack: '공격', skill: '기술', defend: '방어', item: '부적', persuade: '설득' };

// 연출용 위치: 적 카드(그림 칸)와 강림 패널
const cardEl = (b, e) => $('#battle .b-enemies')?.children[b.enemies.indexOf(e)];
const picAt = (b, e) => { const c = cardEl(b, e); return bfx.spot(c?.querySelector('.pic') || c, e.d.giant ? 0.78 : 0.5); };   // 거인(염라)은 얼굴이 아니라 가슴께
const meBox = () => $('#battle .b-hero') || $('#battle .b-player');
// 강림 자세: 대기 · 공격 · 방어 그림을 겹쳐 두고 보일 것만 바꾼다 (다시 그리기 전에도 바로 보이게).
// 그림을 그때그때 새로 끼우면, 서버에 바뀌었는지 다시 묻는 0.1 ~ 0.2초 동안 강림이 사라진다.
const POSE = { idle: 'battle_gangrim_idle', attack: 'battle_gangrim_attack', guard: 'battle_gangrim_guard' };
const poseOf = b => b.pose || (b.defending ? 'guard' : 'idle');
function pose(b, p) { b.pose = p; heroBox(b); }
function heroBox(b, extra = '') {
  if (!b.hero) {
    b.hero = el('div');
    for (const p in POSE) {
      const im = loadImage(POSE[p]);
      im.dataset.pose = p; im.alt = ''; im.decoding = 'sync';
      im.onload = () => heroBox(b);   // 늦게 온 그림: 지금 자세면 바로 보인다
      b.hero.appendChild(im);
    }
  }
  const now = poseOf(b), pics = [...b.hero.children], pic = pics.find(im => im.dataset.pose === now);
  b.hero.className = 'b-hero ' + now + extra;
  if (ready(pic)) pics.forEach(im => im.classList.toggle('on', im === pic));   // 아직 못 받았으면 앞 자세를 그대로 둔다
  return b.hero;
}
const meAt = () => bfx.spot(meBox(), 0.3);

export async function runBattle(id, scene, again = false) {
  stormOff(); bgm(scene.bgm);   // 다시 싸울 때: 하늘과 곡을 1페이즈로 되돌린다
  if (scene.phase2?.bgm) { preloadStorm(); preloadBgm(scene.phase2.bgm); }
  hideDialog(); preloadSfx();   // 녹음 효과음(있으면) 미리 받기
  setPortrait(null);
  const b = setup(scene);
  const cfg = data.config;
  const sid = session.id;
  const boss = b.enemies.find(e => e.boss);
  bfx.preloadFx();
  heroBox(b);
  b.cutins = state.skills.filter(k => k !== 'rope' || isMax(k)).map(k => loadImage('cutin_' + k + (isMax(k) ? '_full' : '')));   // 컷인도 미리 받아 둔다 (오랏줄은 극의만 컷인이 있다)
  bfx.clearFx();
  const risen = scene.rise && !again && await yeomraRise(scene.rise, sid);   // 염라대왕 등장 연출 (storm.js). 보였으면 제목 카드를 대신한다
  if (!risen) await titleCard(boss ? '포박' : '전투',
    boss ? `${(boss.base || boss.d).name}을(를) 사로잡아라` : b.enemies.map(e => e.d.name).join(' · '),
    { ms: 1300, sound: 'drum' });
  if (sid !== session.id) return;
  log(b, '전투 시작!');
  if (b.freeTurn) log(b, '허를 찔렀다! 적은 첫 턴에 움직이지 못한다.');

  while (true) {
    render(b);
    const result = await playerTurn(b);          // 'done' | 'persuaded'
    if (result === 'persuaded') return finish(b, id, scene, 'persuaded');
    if (won(b)) return finish(b, id, scene, 'win');
    if (await phaseTwo(b, scene)) { if (sid !== session.id) return; continue; }   // 염라 각성: 연출 뒤 강림 차례부터 다시

    render(b);
    await wait(450);
    if (sid !== session.id) return;
    await enemyPhase(b);
    if (sid !== session.id) return;
    if (state.hp <= 0) return lose(b, id, scene);

    // 라운드 끝: 상태 시간 감소, 기력 회복
    for (const e of alive(b)) { if (e.weak > 0) e.weak--; if (e.buff > 0) e.buff--; if (e.lockForm > 0) e.lockForm--; }
    if (b.weak > 0) b.weak--;
    b.defending = false;
    b.ki = Math.min(cfg.player.kiMax, b.ki + cfg.player.kiPerTurn);
    b.round++;
    if (b.ember) {   // 불씨 극의: 잔불
      const v = b.ember; b.ember = 0;
      sfx('fire');
      await bfx.wildfire(meAt(), alive(b).map(e => picAt(b, e)));
      for (const e of alive(b)) hurt(b, e, e.d.kind === 'ghost' ? v * 2 : v, '잔불');
      render(b);
      if (won(b)) return finish(b, id, scene, 'win');
    }
  }
}

// ---------- 준비 ----------
function setup(scene) {
  const enemies = scene.enemies.map(eid => {
    const d = data.enemies[eid];
    if (!d) throw new Error(`적 데이터 없음: ${eid}`);
    return { id: eid, d, hp: d.hp || 0, maxHp: d.hp || 0, pat: 0, sealed: 0, guard: false, buff: 0, weak: 0,
             boss: d.boss === 'capture', dignity: d.dignity || 0, capture: 0 };
  });
  enemies.forEach(initDisguise);   // 외전 2 동방삭: 둔갑 (js/disguise.js)
  const b = { enemies, ki: data.config.player.kiStart, defending: false, weak: 0, shout: false, log: [], target: 0, freeTurn: false,
              playerPops: [], playerHit: null, shakeAll: false, round: 0, tutorial: scene.tutorial || null };
  for (const m of (scene.mods || []).filter(m => test(m.if))) {
    if (m.playerFirst) b.freeTurn = true;
    if (m.shoutOpen) { b.shout = true; for (const e of enemies) e.weak = data.config.enemy.statusTurns; b.log.push('사령의 일갈로 기선을 잡았다! 적들이 움츠러들어 있다.'); } // 이야기에서 일갈로 시작한 싸움
    for (const e of enemies) {
      if (m.enemyHp) { e.hp = e.maxHp = Math.round(e.maxHp * (1 + m.enemyHp)); }
      if (e.boss && m.dignity) e.dignity = clamp(e.dignity + m.dignity, 0, e.d.dignity);
      if (e.boss && m.capture) e.capture = clamp(e.capture + m.capture, 0, e.d.captureMax);
      if (e.base && m.disguise != null) { e.disguise = m.disguise; applyForm(e); }   // 외전 2: 숯 씻기로 정체가 드러나면 얕은 둔갑에서 시작
    }
  }
  if (!isIntro()) for (const e of enemies) if (e.d.normal?.hp && !e.boss) e.hp = e.maxHp = Math.round(e.maxHp * e.d.normal.hp);   // 보통: 체력 배수 (12-21)
  if (isIntro()) for (const e of enemies) {   // 입문: 적 체력 ×0.75 · 염라 위엄 ×0.8
    if (!e.boss) e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * INTRO.enemyHp));
    else e.dignity = Math.round(e.dignity * INTRO.bossDignity);
  }
  if (scene.hard) {   // 미니게임 탭 '염라대왕 포박': 위엄 배수 · 공격력 배수 (js/title-extra.js)
    b.hardAtk = scene.hard.atk || 1;
    for (const e of enemies) if (e.boss && scene.hard.dignity) { e.d = { ...e.d, dignity: Math.round(e.d.dignity * scene.hard.dignity) }; e.dignity = e.d.dignity; }
  }
  b.phaseTips = scene.phase2?.tips;
  if (!b.tutorial && scene.coach && !wasSeen(scene.coach.id) && test(scene.coach.if)) b.coach = { ...scene.coach };   // 기술 첫 사용 안내 (이 기기에서 처음 한 번)
  b.phase = scene.phase2 ? 1 : 0;   // 염라: 1페이즈(안내) → 포박 게이지가 반을 넘으면 각성(2페이즈, 자유 전투)
  if (b.phase && enemies.some(e => e.boss && e.capture >= e.d.captureMax * (scene.phase2.at ?? 0.5))) b.phase = 2;   // 다시 싸우기 등으로 이미 반을 넘었으면 바로 2페이즈
  for (const e of enemies) if (e.boss) {
    if (e.dignity <= 0) { e.dignity = 0; e.broken = true; }
    b.log.push(e.base ? `${e.base.name}이(가) 둔갑해 있다. 공격과 기술로 둔갑을 벗겨야 포박이 먹힌다.` : `${e.d.name}의 위엄이 남아 있는 동안 포박은 절반만 먹힌다. 공격과 기술로 위엄부터 무너뜨려라.`);
  }
  return b;
}

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// ---------- 염라 1페이즈 안내 · 2페이즈 각성 (장면 값 phase2: { at, dignity, image, lines, tips }) ----------
// 돌려주는 값: 안내 한 단계 { text, point?, skill? } — point 는 명령을 막지 않고 가리키기만 한다
function phaseTip(b) {
  if (b.phase !== 1) return null;
  const e = b.enemies.find(x => x.boss), T = b.phaseTips || {};
  if (!e) return null;
  const seal = state.skills.includes('redseal');   // 적패지: 염라를 잡는 핵심 기술 (12-21 작성자 요청: 1페이즈에서 적극 소개)
  if (e.dignity > 0 && e.broken) return { text: T.restored || '위엄을 되찾았다! 다시 무너뜨려야 포박이 잘 먹힌다.' };
  if (e.dignity > 0) return { text: (seal && T.guardedSeal) || T.guarded || '위엄(금빛 줄)이 남아 있으면 포박이 절반만 먹힌다. [공격] · [기술]로 위엄부터 깎아라.' };
  if (seal && b.ki >= skillKi('redseal') && T.brokenSeal) return { text: T.brokenSeal, point: ['skill'], skill: 'redseal' };
  if (seal && T.sealWait) return { text: T.sealWait };
  return { text: T.broken || '위엄이 무너졌다! 지금이다 — [기술] → [오랏줄 던지기] · [적패지]로 포박 게이지를 채워라.' };
}
// 기술 첫 사용 안내 (장면 값 coach: { id, if, skill, charge, use, done }). 기력이 모자라면 [방어]로 모으게, 차면 그 기술을 가리킨다.
function skillCoach(b) {
  const C = b.coach;
  if (!C) return null;
  if (C.used) return b.round <= C.usedRound + 1 && C.done ? { text: C.done } : null;
  if (b.ki >= skillKi(C.skill)) return { text: C.use, only: ['skill'], skill: C.skill };
  return { text: C.charge, only: ['defend'] };
}
async function phaseTwo(b, scene) {
  const P = scene.phase2, e = b.enemies.find(x => x.boss);
  if (b.phase !== 1 || !P || !e || e.capture < e.d.captureMax * (P.at ?? 0.5)) return false;
  b.phase = 2;
  render(b); warmSlam();
  if (P.bgm) bgm(null);   // 곡이 뚝 멎었다가, 본모습을 드러낼 때 2페이즈 곡이 시작된다 (대사 줄의 bgm)
  await wait(500);
  show($('#battle'), false);
  await playLines(P.lines || []);
  hideDialog(); setPortrait(null);
  if (P.image) e.image = P.image;
  if (isIntro()) {   // 입문: 포박을 introCapture 까지만 풀고, 위엄을 조금 되찾는다
    e.capture = Math.round(e.d.captureMax * (P.introCapture ?? 0.75));
    e.dignity = clamp(Math.max(e.dignity, P.dignity ?? 0), 0, e.d.dignity);
  } else {           // 보통 (12-21 작성자 요청): 위엄 · 포박 두 게이지의 최대치가 grow 배로 늘고, 위엄은 가득 · 포박은 0 으로 다시 시작
    const g = P.grow ?? 1.3;
    e.d = { ...e.d, dignity: Math.round(e.d.dignity * g), captureMax: Math.round(e.d.captureMax * g) };
    e.dignity = e.d.dignity; e.capture = 0;
  }
  e.broken = e.dignity <= 0; e.sealed = 0;
  b.ki = Math.min(data.config.player.kiMax, b.ki + (P.ki ?? 0));
  show($('#battle'));
  if (P.bgm) { bgm(P.bgm); stormOn(() => e.capture / e.d.captureMax); setTimeout(strike, 260); }
  log(b, P.log || `${e.d.name}이(가) 각성했다! 위엄을 되찾았다. 다시 무너뜨리고 묶어라.`);
  return true;
}
const alive = b => b.enemies.filter(e => (e.boss ? true : e.hp > 0));
// 염라 1페이즈: 포박을 다 채워도 끝나지 않는다 (12-21: 다 채우면 2페이즈로)
const won = b => b.phase !== 1 && b.enemies.every(e => (e.boss ? e.capture >= e.d.captureMax : e.hp <= 0));
const intentOf = e => e.d.pattern[e.pat % e.d.pattern.length];
function log(b, text) { b.log.push(text); if (b.log.length > 4) b.log.shift(); }
function target(b) {
  const list = alive(b);
  if (!list.includes(b.enemies[b.target])) b.target = b.enemies.indexOf(list[0]);
  return b.enemies[b.target];
}
// 보스의 위엄: 남아 있는 동안 포박이 덜 먹히고, 0이 되면 무너져 한 차례 멈추고 포박이 더 잘 먹힌다
function captureBonus(e) {
  const bc = data.config.boss;
  return e.dignity <= 0 ? bc.brokenBonus : bc.guardedRate;
}
function addCapture(b, e, amount, quiet = false, noGuard = false) {
  const rate = noGuard && e.dignity > 0 ? 1 : captureBonus(e);   // 적패지 극의: 위엄에 막히지 않는다
  const v = Math.max(1, Math.round(amount * rate * (isIntro() ? INTRO.captureGain : 1)));
  e.capture = clamp(e.capture + v, 0, e.d.captureMax);
  if (!quiet) log(b, `포박 게이지 +${v}${e.dignity <= 0 ? ' (위엄이 무너져 효과 증가!)' : noGuard ? ' (극의: 위엄을 꿰뚫음)' : ' (위엄에 막혀 절반)'}`);
  pop(e, `포박 +${v}`, 'capture');
  sfx('rope');
}
function breakDignity(b, e) {
  if (e.broken) return;
  e.broken = true;
  e.sealed = Math.max(e.sealed, data.config.boss.breakStun);
  log(b, `${e.d.name}의 위엄이 무너졌다! 한 차례 몸을 가누지 못한다. 이제 포박이 잘 먹힌다.`);
  pop(e, '위엄 붕괴!', 'capture');
  sfx('gong'); b.shakeAll = true;
}
// 다음에 그릴 때 카드 위로 띄울 글자
function pop(e, text, cls = '') { (e.pops ||= []).push({ text, cls }); }
// 둔갑 벗기기 (외전 2)
function peelBy(b, e, n, label) {
  const shown = peel(e, n);
  log(b, `${label}! 둔갑이 벗겨진다. (남은 둔갑 ${e.disguise})`);
  pop(e, `둔갑 −${n}`, 'capture');
  if (shown) { log(b, `${e.d.name}의 본모습이 드러났다! 이제 포박이 먹힌다.`); pop(e, '본모습!', 'capture'); sfx('gong'); b.shakeAll = true; }
}

// 적에게 피해
function hurt(b, e, raw, label) {
  if (e.d.kind === 'ghost') raw *= 1 + gearSum('ghost'); // 붉은 팥 주머니
  let dmg = Math.max(1, Math.round(raw * (e.guard ? data.config.enemy.guardDamageRate : 1)));
  if (e.boss && e.disguise > 0) { e.hitAnim = true; return peelBy(b, e, 1, label); }
  if (e.boss) {
    const before = e.dignity, over = Math.max(0, dmg - before);
    e.dignity = clamp(e.dignity - dmg, 0, e.d.dignity);
    if (before > 0) { log(b, `${label}! ${e.d.name}의 위엄 −${before - e.dignity}${e.guard ? ' (방어 중)' : ''}`); pop(e, `위엄 −${before - e.dignity}`); }
    else log(b, `${label}! ${e.base ? '' : '무너진 '}${e.d.name}을(를) 몰아붙인다.`);
    if (e.dignity <= 0) breakDignity(b, e);
    // 위엄이 무너진 뒤의 타격은 그대로 포박으로 이어진다
    addCapture(b, e, data.config.boss.attackCapture + over * data.config.boss.overflowRate, true);
  } else {
    e.hp = Math.max(0, e.hp - dmg);
    log(b, `${label}! ${e.d.name}에게 ${dmg} 피해${e.guard ? ' (방어 중)' : ''}${e.hp <= 0 ? ' — 쓰러졌다!' : ''}`);
    pop(e, `−${dmg}`);
  }
  sfx('drum');
  e.hitAnim = true;
}

// ---------- 플레이어 차례 ----------
function playerTurn(b) {
  return new Promise(resolve => {
    const cfg = data.config;
    let box = $('#battle .b-cmds');
    const menu = (mode = 'main') => {
      box = $('#battle .b-cmds'); // 대상을 바꾸면 render 가 판 전체를 새로 그리므로 매번 지금 있는 명령 칸을 다시 찾는다 (예전엔 사라진 칸에 그려 메뉴가 없어지고 전투가 멈췄다)
      box.innerHTML = '';
      box.className = 'b-cmds' + (mode === 'main' ? '' : ' sub');
      // desc: 손을 올리면 띠 위 안내 줄에 그 설명만 보인다 (설명을 한꺼번에 띄우면 적 꼬리표를 덮는다)
      const add = (label, fn, disabled = false, cls = 'btn', desc = '') => {
        const btn = el('button', cls, label);
        btn.type = 'button'; btn.disabled = disabled; btn.onclick = fn;
        if (desc) holdToRead(btn, () => { const h = box.querySelector('.hint'); if (h) h.textContent = document.body.classList.contains('phone') ? desc.replace(' / ', '\n') : desc; });   // 마우스는 올리면, 손가락은 꾹 누르면 (js/hold.js). 휴대폰은 두 줄이라 '극의' 앞에서 줄을 바꾼다
        box.appendChild(btn);
        return btn;
      };
      const tgt = target(b);
      // 튜토리얼: 라운드마다 안내문을 띄우고, 정해진 명령만 누를 수 있게 한다
      const step = b.tutorial && b.tutorial[Math.min(b.round, b.tutorial.length - 1)];
      const lock = k => !!(step && step.only && !step.only.includes(k));
      const dgE = alive(b).find(e => e.base);   // 외전 2: 둔갑 푸는 법
      const tip = step ? null : (skillCoach(b) || phaseTip(b) || (dgE && disguiseTip(dgE, intentOf(dgE), skillLv('redseal') >= skillMax('redseal'))));   // 기술 첫 사용 안내 · 염라 1페이즈 안내 · 둔갑 안내
      const lockC = k => !!(tip?.only && !tip.only.includes(k));
      const guide = step || tip, keys = guide?.only || guide?.point;
      if (guide) {
        box.appendChild(el('div', 'tutor' + (keys ? '' : ' soft'), esc(guide.text)));
        b.tipRoom = true; $('#battle .b-enemies')?.classList.add('tip-room');   // 안내가 뜬 전투는 끝까지 자리를 비워 둔다 (차례마다 적 그림이 들썩이지 않게)
      }
      clearCoach();
      if (mode === 'main') {
        const tA = add(CMD.attack, () => act('attack'), lock('attack') || lockC('attack'));
        const tS = add(CMD.skill, () => menu('skill'), lock('skill') || lockC('skill'));
        const tD = add(CMD.defend, () => act('defend'), lock('defend') || lockC('defend'));
        add(CMD.item, () => menu('item'), lock('item') || lockC('item') || Object.values(state.items).every(n => !n));
        const canPersuade = alive(b).some(e => e.d.persuadeDC != null);
        add(CMD.persuade, () => act('persuade'), lock('persuade') || lockC('persuade') || !canPersuade);
        box.appendChild(el('div', 'hint', alive(b).length > 1 ? `대상: <b>${esc(tgt.d.name)}</b> (적을 눌러 대상을 바꾼다)` : ''));
        if (guide) coachStep(box, guide, keys ? [keys.includes('attack') && tA, keys.includes('skill') && tS, keys.includes('defend') && tD] : []);
      } else if (mode === 'skill') {
        for (const sid of state.skills) {
          const s = cfg.skills[sid];
          const lvMark = isMax(sid) ? '<i class="sk-max-mark">極</i>' : '★'.repeat(skillLv(sid));
          const sb = add(`<span>${esc(s.name)} <b>${lvMark}</b></span><small>기력 ${skillKi(sid)}</small>`, () => act('skill', sid), b.ki < skillKi(sid) || !!(tip?.only && tip.skill && sid !== tip.skill), 'btn', `${s.name}: ${s.desc}${isMax(sid) && MASTERY_TEXT[sid] ? ' / ' + MASTERY_TEXT[sid] : ''}`);
          sb.dataset.sid = sid;
        }
        add('← 뒤로', () => menu('main'), false, 'btn back');
        box.appendChild(el('div', 'hint', readHint('기술')));
        if (keys?.includes('skill')) coachStep(box, guide, guide.skill ? [box.querySelector(`[data-sid="${guide.skill}"]`)] : [...box.querySelectorAll('button:not(.back)')].filter(x => !x.disabled).slice(0, 1));
        else if (guide) coachStep(box, guide, []);
      } else if (mode === 'item') {
        for (const [iid, n] of Object.entries(state.items)) {
          if (!n) continue;
          add(`${esc(cfg.items[iid].name)}<small>${n}장</small>`, () => act('item', iid), false, 'btn', `${cfg.items[iid].name}: ${cfg.items[iid].desc}`);
        }
        add('← 뒤로', () => menu('main'), false, 'btn back');
        box.appendChild(el('div', 'hint', readHint('부적')));
        if (guide) coachStep(box, guide, []);
      }
    };
    // 숫자 키로 명령 고르기
    const onKey = e => {
      if (!/^[1-9]$/.test(e.key) || !box.isConnected || document.querySelector('.confirm-ov')) return;
      const bt = [...box.querySelectorAll('button')][+e.key - 1];
      if (bt && !bt.disabled) { e.preventDefault(); bt.click(); }
    };
    window.addEventListener('keydown', onKey);
    let over = false; // 명령을 고른 뒤(내 연출 · 적 차례)에는 적을 눌러도 이 차례의 메뉴를 다시 열지 않는다
    const act = async (cmd, arg) => {
      if (over) return;
      over = true;
      window.removeEventListener('keydown', onKey);
      box.innerHTML = '';
      clearCoach();
      const r = await doAction(b, cmd, arg);
      resolve(r);
    };
    // 대상 고르기 (다시 그릴 때마다 연결)
    const bindTargets = () => {
      $('#battle').querySelectorAll('.b-enemy').forEach((card, i) => {
        card.onclick = () => {
          if (over || !alive(b).includes(b.enemies[i])) return;
          b.target = i;
          render(b);
          bindTargets();
          menu('main');
        };
      });
    };
    bindTargets();
    menu('main');
  });
}

async function doAction(b, cmd, arg) {
  const cfg = data.config;
  const tgt = target(b);
  const powerRate = b.weak > 0 ? cfg.enemy.weakenRate : 1;
  if (cmd === 'attack' || cmd === 'skill') pose(b, 'attack');
  if (cmd === 'attack') {
    sfx('brush');
    await bfx.slash(picAt(b, tgt));
    if (tgt.d.dodge && Math.random() < tgt.d.dodge) { log(b, `${tgt.d.name}이(가) 훌쩍 날아올라 피했다!`); pop(tgt, '빗나감', 'small'); }
    else {
      if (tgt.d.innocent && !b.hitKid) { b.hitKid = true; apply({ karma: -1 }); renderTop(); log(b, '아이의 모습을 한 것을 때렸다…… (인덕 −1)'); }
      hurt(b, tgt, (formula(cfg.player.attack) + gearSum('atk')) * powerRate, '공격');
    }
  } else if (cmd === 'defend') {
    b.defending = true;
    pose(b, null);
    sfx('clang');
    b.ki = Math.min(cfg.player.kiMax, b.ki + cfg.player.defendKi);
    log(b, `몸을 낮추어 방어한다. 기력 +${cfg.player.defendKi}`);
  } else if (cmd === 'skill') {
    const s = cfg.skills[arg];
    b.ki -= skillKi(arg);
    const ef = s.effect;
    const pw = skillPower(arg); // 기술 등급 배율
    if (b.coach && !b.coach.used && arg === b.coach.skill) { b.coach.used = true; b.coach.usedRound = b.round; try { markSeen(b.coach.id); } catch { /* 저장 막힘(시험) */ } }
    // 연출을 먼저 보여 주고, 맞는 순간에 효과를 적용한다
    const mx = isMax(arg);   // 극의(3등급)
    if (mx) { await masteryCutin(arg, bfx.skillCutin); const t = firstUseLine(arg); if (t) log(b, t); }
    if (arg === 'rope') { sfx('whoosh'); await (mx ? Promise.all(alive(b).map(e => bfx.rope(meAt(), picAt(b, e)))) : bfx.rope(meAt(), picAt(b, tgt))); }
    else if (arg === 'shout') { if (!mx) { const hush = sfx('shout_in'); await bfx.skillCutin({ name: s.name || '사령의 일갈', sub: '저승 차사의 호령에 잡것들이 움츠러든다', pic: ['cutin_shout', 'char_gangrim'], tone: 'shout' }); hush?.(); } sfx('shout', mx ? { gain: 1.15, rate: 0.92 } : {}); await bfx.shout(meAt()); }
    else if (arg === 'fire') { if (!mx) { sfx('ember'); await bfx.skillCutin({ name: s.name || '조왕의 불씨', sub: '부뚜막을 지키는 조왕할망의 불이 번진다', pic: ['cutin_fire', 'char_gangrim'] }); } sfx('fire'); shake(); await bfx.wildfire(meAt(), (ef.all ? alive(b) : [tgt]).map(e => picAt(b, e))); }
    else if (arg === 'redseal') { if (!mx) { const hush = sfx('seal_open'); await bfx.skillCutin({ name: s.name || '적패지', sub: '붉은 글씨로 내린 저승 소환장이 펼쳐진다', pic: ['cutin_redseal', 'char_gangrim'], tone: 'seal' }); hush?.(); } sfx('seal', mx ? { gain: 1.12 } : {}); await bfx.redseal(meAt(), (tgt.boss ? [tgt] : alive(b)).map(e => picAt(b, e))); }
    if (arg === 'rope') {
      if (mx) {   // 극의: 적 전체를 묶는다 (보스는 포박)
        for (const e of alive(b)) {
          if (e.boss && e.disguise > 0) peelBy(b, e, 2, '극의 오랏줄');
          else if (e.boss) addCapture(b, e, ef.bossCapture * pw + gearSum('capture'));
          else { if (gearSum('ropeDamage')) hurt(b, e, gearSum('ropeDamage'), '쇠고리 오랏줄'); e.sealed = Math.max(e.sealed, ef.seal); pop(e, '묶였다!', 'capture small'); }
        }
        log(b, '극의! 오랏줄이 적 전체를 옭아맸다. 다음 행동을 막는다.'); sfx('rope');
      } else if (tgt.boss && tgt.disguise > 0) peelBy(b, tgt, 1, '오랏줄');
      else if (tgt.boss) addCapture(b, tgt, ef.bossCapture * pw + gearSum('capture'));
      else { if (gearSum('ropeDamage')) hurt(b, tgt, gearSum('ropeDamage'), '쇠고리 오랏줄'); tgt.sealed = Math.max(tgt.sealed, ef.seal); log(b, `오랏줄이 ${tgt.d.name}을(를) 묶었다! 다음 행동을 막는다.`); pop(tgt, '묶였다!', 'capture small'); sfx('rope'); }
    } else if (arg === 'shout') {
      for (const e of alive(b)) { e.weak = cfg.enemy.statusTurns + (mx ? 3 : skillLv('shout') - 1); pop(e, '위축!', 'small'); }
      b.shout = true;
      for (const e of alive(b)) if (e.boss && e.base) { if (e.disguise > 0) peelBy(b, e, 1, '사령의 일갈'); e.lockForm = mx ? 2 : 1; log(b, `호령에 눌려 ${mx ? '두' : '한'} 차례 다시 둔갑하지 못한다.`); }
      if (mx) { b.ki = Math.min(cfg.player.kiMax, b.ki + 1); b.playerPops.push({ text: '기력 +1', cls: 'heal small' }); log(b, '극의! 호령이 오래 남고 기력이 차오른다. (기력 +1)'); }
      log(b, '사령의 일갈! 적들이 움츠러든다. (적 공격력 감소)');
      b.shakeAll = true;
    } else if (arg === 'fire') {
      // 불길 하나가 적 전체를 덮는다 (피해 굴림은 한 번)
      const base = formula(ef.damage) * pw * powerRate;
      for (const e of (ef.all ? alive(b) : [tgt])) {
        const mult = e.d.kind === 'ghost' ? ef.ghostMultiplier : 1;
        hurt(b, e, base * mult, `조왕의 불씨${mult > 1 ? ' (귀신에게 2배)' : ''}`);
      }
      if (mx) { b.ember = Math.max(1, Math.round(base * 0.35)); log(b, '극의! 불씨가 바닥에 남았다. 다음 턴에 한 번 더 태운다.'); }
    } else if (arg === 'redseal') {
      if (tgt.boss && tgt.disguise > 0 && !(mx && tgt.disguise === 1)) { log(b, '적패지를 내밀었지만 둔갑한 몸에는 이름이 닿지 않는다. 이름만 불러서는 오지 않는 자다 — 둔갑부터 벗겨라.'); pop(tgt, '통하지 않음', 'small'); }
      else if (tgt.boss) { if (tgt.disguise > 0) peelBy(b, tgt, 1, '극의 적패지'); log(b, `적패지를 펼쳤다! 붉은 글씨가 ${tgt.d.name}을(를) 휘감는다.`); addCapture(b, tgt, ef.bossCapture * pw, false, mx); }
      else { for (const e of alive(b)) { e.sealed = Math.max(e.sealed, ef.sealAll); pop(e, '봉인!', 'capture small'); } log(b, '적패지! 적 전체가 다음 행동을 하지 못한다.'); sfx('rope'); }
    }
  } else if (cmd === 'item') {
    const it = cfg.items[arg];
    state.items[arg]--;
    if (arg === 'heal') await bfx.heal(bfx.spot(meBox(), 0.5));
    else if (arg === 'ward') await bfx.ward(meAt(), picAt(b, tgt));
    if (arg === 'heal') {
      const v = formula(it.effect.heal);
      state.hp = Math.min(maxHp(), state.hp + v);
      log(b, `회복 부적을 태웠다. 체력 +${v}`);
      b.playerPops.push({ text: `+${v}`, cls: 'heal' });
      sfx('chime');
    } else if (arg === 'ward') {
      if (tgt.boss && tgt.disguise > 0) peelBy(b, tgt, 1, '퇴마 부적');
      else if (tgt.boss) { tgt.dignity = clamp(tgt.dignity + it.effect.bossDignity, 0, tgt.d.dignity); log(b, `퇴마 부적! ${tgt.d.name}의 위엄 ${it.effect.bossDignity}`); pop(tgt, `위엄 ${it.effect.bossDignity}`); sfx('clang'); }
      else hurt(b, tgt, tgt.d.kind === 'ghost' ? it.effect.ghostDamage : it.effect.otherDamage, '퇴마 부적');
    }
    renderTop();
  } else if (cmd === 'persuade') {
    const who = tgt.d.persuadeDC != null ? tgt : alive(b).find(e => e.d.persuadeDC != null);
    let dc = who.d.persuadeDC;
    if (b.shout && who.d.kind === 'human') dc -= cfg.skills.shout.effect.humanPersuadeBonus;
    const roll = rollDie(cfg.check.die);
    const ok = roll + state.stats.wis >= dc;
    await showRoll({ title: `${who.d.name} 설득`, statName: cfg.statNames.wis, statKey: 'wis', statValue: state.stats.wis, roll, dc, baseDc: b.shout && who.d.kind === 'human' ? who.d.persuadeDC : undefined, success: ok });
    if (ok && who.boss) { log(b, '말이 염라의 마음을 움직였다.'); addCapture(b, who, cfg.boss.persuadeCapture); }
    else if (ok) { log(b, '설득에 성공했다! 적이 물러선다.'); return 'persuaded'; }
    else log(b, '설득이 통하지 않았다.');
  }
  return 'done';
}

// ---------- 적 차례 ----------
async function enemyPhase(b) {
  const cfg = data.config;
  pose(b, null);
  if (b.freeTurn) {
    b.freeTurn = false;
    for (const e of alive(b)) e.pat++;
    render(b);
    return;
  }
  for (const e of alive(b)) {
    const a = intentOf(e);
    e.pat++;
    e.guard = false;
    // 예비 동작·공격 연출을 먼저 보여 주고 피해를 적용한다
    const card = cardEl(b, e);
    const slam = e.d.giant && b.phase === 2 && !(e.sealed > 0) && (a.type === 'attack' || a.type === 'heavy') && { heavy: a.type === 'heavy', guard: b.defending };   // 염라 2페이즈: 온몸으로 내리꽂는다 (js/inkfx.js)
    if (e.sealed > 0) await bfx.struggle(card);
    else if (slam) { hush(); await slamIn(card, meBox(), slam.heavy); if (slam.heavy) strike('near', true, bfx.spot(meBox()).x); }   // 강공격은 닿는 순간 번개가 강림에게 떨어진다 (천둥은 타격음에 들어 있다)
    else if (a.type === 'attack' || a.type === 'heavy') await (e.d.giant ? inkStrike(card, meBox(), a.type === 'heavy' && !b.defending) : bfx.enemyStrike(card, meBox(), e.d.kind, a.type === 'heavy' && !b.defending));
    else if (a.type === 'weaken') await bfx.enemyHex(card, meBox());
    if (e.sealed > 0) {
      e.sealed--;
      log(b, `${e.d.name}은(는) 묶여서 ‘${a.name}’을(를) 하지 못했다.`);
    } else if (a.type === 'attack' || a.type === 'heavy') {
      let dmg = formula(cfg.enemy.damage, { power: a.power });
      if (e.buff > 0) dmg *= cfg.enemy.buffRate;
      if (e.weak > 0) dmg *= cfg.enemy.weakenRate;
      if (b.defending) dmg *= cfg.player.defendDamageRate;
      if (isIntro()) dmg *= INTRO.enemyDmg;   // 입문: 적 피해 ×0.7
      else dmg *= e.d.normal?.atk ?? 1;       // 보통: 적마다 공격력 배수 (12-21 · 소머리 귀졸 · 염라)
      if (b.hardAtk) dmg *= b.hardAtk;
      dmg = Math.max(1, Math.round(dmg - gearSum('def'))); // 누비 전복
      state.hp = Math.max(0, state.hp - dmg);
      log(b, `${e.d.name}의 ${a.name}! 체력 −${dmg}${b.defending ? ' (방어)' : ''}`);
      b.playerPops.push({ text: `−${dmg}`, cls: 'player' + (slam && !b.defending ? slam.heavy ? ' slam heavy' : ' slam' : '') });
      if (b.defending) { b.playerPops.unshift({ text: '막았다!', cls: 'block small' }); b.blocked = true; }
      if (!slam) b.playerHit = a.type === 'heavy' && !b.defending ? 'heavy' : 'light';   // 내리꽂는 타격의 소리 · 흔들림은 slamHit 가 맡는다
    } else if (a.type === 'guard') {
      e.guard = true;
      log(b, `${e.d.name}이(가) 방어 자세를 취했다.`);
      pop(e, '방어', 'small');
    } else if (a.type === 'buff') {
      e.buff = cfg.enemy.statusTurns + 1;
      log(b, `${e.d.name}의 ${a.name}! 공격력이 오른다.`);
      pop(e, '공격력 ↑', 'small');
    } else if (a.type === 'weaken') {
      b.weak = cfg.enemy.statusTurns + 1;
      log(b, `${e.d.name}의 ${a.name}! 강림의 공격력이 떨어진다.`);
      b.playerPops.push({ text: '공격력 ↓', cls: 'player small' });
      sfx('bad');
    } else if (a.type === 'redisguise') {
      const was = e.d.name;
      if (redisguise(e, a.power)) { log(b, `${was}의 몸이 먹물처럼 흐려지더니 ${e.d.name}(으)로 바뀌었다! (둔갑 ${e.disguise})`); pop(e, `둔갑 +${a.power}`, 'small'); sfx('whoosh'); }
      else { log(b, `${was}이(가) 다시 둔갑하려 했지만 호령에 눌려 실패했다.`); pop(e, '둔갑 실패', 'small'); }
    } else if (a.type === 'restore') {
      e.dignity = clamp(e.dignity + a.power, 0, e.d.dignity);
      if (e.broken) { e.broken = false; log(b, `${e.d.name}의 ${a.name}! 위엄 +${a.power} — 다시 무너뜨려야 포박이 잘 먹힌다.`); }
      else log(b, `${e.d.name}의 ${a.name}! 위엄 +${a.power}`);
      pop(e, `위엄 +${a.power}`, 'small');
      sfx('gong');
    }
    renderTop();
    render(b);
    if (slam) await slamHit(cardEl(b, e), meBox(), slam); else await wait(380);
    if (state.hp <= 0) return;
  }
}

// ---------- 끝 ----------
function finish(b, id, scene, how) {
  if (how === 'persuaded') {
    addFlag(`persuaded_${id}`);
    toastAll(apply({ karma: data.config.player.persuadeKarma }));
  }
  state.hp = Math.max(1, state.hp);
  if (scene.practice) addFlag('drill_won');
  if (how === 'win' && (id === 'battle_04' || id === 'battle_04r')) { const m = meta(); m.mg = { ...m.mg, yeomra: 'good' }; saveMeta(m); }   // 미니게임 탭 '염라대왕 포박' 열림
  // 보상: 수련치·엽전 (설득으로 끝내면 엽전은 없다)
  const xp = b.enemies.reduce((s, e) => s + (e.d.xp || 0), 0);
  // 인덕이 박하면 을러서 엽전을 더 거둔다
  const coin = how === 'persuaded' ? 0 : Math.round(b.enemies.reduce((s, e) => s + (e.d.coin || 0), 0) * (karmaTier().coinMul || 1));
  const rewardNotes = apply({ xp, coin });
  save();
  renderTop();
  toast(how === 'persuaded' ? '싸우지 않고 이겼다' : '승리!');
  setTimeout(() => toastAll(rewardNotes), 300);
  sfx('victory');
  flash('white');
  stormOff(true);
  show($('#battle'), false);
  return runScene(scene.win);
}

function lose(b, id, scene) {
  render(b);
  sfx('fail');
  flash('red');
  const box = $('#battle .b-cmds');
  box.innerHTML = '<div class="hint" style="font-size:17px;color:#a8382a;font-weight:700">강림이 쓰러졌다……</div>';
  if (scene.practice) box.innerHTML += '<div class="hint">대련이다. 다시 겨뤄도 되고, 그대로 마쳐도 이야기는 이어진다.</div>';
  const retry = el('button', 'btn btn-red', '다시 싸운다 (체력 회복)');
  retry.type = 'button';
  retry.onclick = () => { state.hp = maxHp(); save(); renderTop(); runBattle(id, scene, true); };
  box.appendChild(retry);
  if (scene.lose && scene.lose !== 'retry') {
    const give = el('button', 'btn', scene.practice ? '대련을 마친다' : '받아들인다');
    give.type = 'button';
    give.onclick = () => { state.hp = maxHp(); stormOff(); show($('#battle'), false); runScene(scene.lose); };
    box.appendChild(give);
  }
}

// ---------- 그리기 ----------
// 무대: 왼쪽에 강림 전신, 오른쪽에 적들이 배경 위에 선다. 아래 먹 띠에 강림 상태 · 기록 · 명령.
function render(b) {
  const panel = $('#battle');
  const cfg = data.config;
  panel.innerHTML = '';
  const hero = heroBox(b, b.blocked ? ' blocked' : '');
  b.blocked = false;
  const row = el('div', 'b-enemies' + (b.enemies.length > 2 ? ' many' : '') + (b.tipRoom ? ' tip-room' : ''));
  b.enemies.forEach((e, i) => {
    const dead = !e.boss && e.hp <= 0;
    const card = el('div', 'b-enemy' + (dead ? ' dead' : '') + (i === b.target && !dead && alive(b).length > 1 ? ' target' : '') + (e.hitAnim ? ' hit' : '') + (e.boss ? ' boss' : '') + (e.base ? ' disguise' : '') + (e.d.giant ? ' giant' : ''));
    e.hitAnim = false;
    const head = el('div', 'b-head');
    head.appendChild(el('h4', '', esc(e.d.name)));
    if (e.boss) {
      if (e.base) head.appendChild(bar('gold' + (e.disguise <= 0 ? ' broken' : ''), e.disguise, e.base.disguise, e.disguise > 0 ? `둔갑 ${e.disguise} · 벗겨야 포박이 먹힌다` : '본모습 · 포박 1.5배'));
      else head.appendChild(bar('gold' + (e.dignity <= 0 ? ' broken' : ''), e.dignity, e.d.dignity, e.dignity > 0 ? `위엄 ${e.dignity} · 남아 있으면 포박 절반` : '위엄 무너짐 · 포박 1.5배'));
      head.appendChild(bar('blue', e.capture, e.d.captureMax, `포박 ${e.capture} / ${e.d.captureMax}`));
    } else {
      head.appendChild(bar('', e.hp, e.maxHp, `${e.hp} / ${e.maxHp}`));
    }
    card.appendChild(head);
    const pic = el('div', 'pic');
    setImage(pic, e.image || e.d.image);
    card.appendChild(pic);
    card.appendChild(el('div', 'b-mark', '<i>的</i>'));
    if (!dead) {
      const a = intentOf(e);
      const heavy = a.type === 'heavy';
      const sealedNow = e.sealed > 0 || b.freeTurn;
      const st = [];
      if (e.guard) st.push('방어 중');
      if (e.weak > 0) st.push('위축');
      if (e.buff > 0) st.push('공격력 상승');
      if (e.d.kind === 'ghost') st.push('귀신');
      if (e.d.note) st.push(esc(e.d.note));
      if (e.lockForm > 0) st.push('둔갑 막힘');
      card.appendChild(el('div', 'intent' + (heavy && !sealedNow ? ' heavy' : '') + (sealedNow ? ' sealed' : ''),
        (sealedNow ? '묶여 있다 (다음 행동 불가)' : `${heavy ? '⚠ ' : ''}${esc(a.telegraph)}<small>다음: ${esc(a.name)}</small>`)
        + (st.length ? `<em>${st.join(' · ')}</em>` : '')));
    }
    row.appendChild(card);
  });

  const bottom = el('div', 'b-bottom');
  const p = el('div', 'b-player');
  p.innerHTML = `<h4>강림</h4>`;
  p.appendChild(bar('', state.hp, maxHp(), `${state.hp} / ${maxHp()}`));
  const kiRow = el('div', 'ki-row', '<small>기력</small>');
  const ki = el('div', 'ki');
  for (let i = 0; i < cfg.player.kiMax; i++) ki.appendChild(el('i', i < b.ki ? 'on' : ''));
  kiRow.appendChild(ki);
  p.appendChild(kiRow);
  const st = [];
  if (b.defending) st.push('방어 중');
  if (b.weak > 0) st.push('공격력 감소');
  p.appendChild(el('div', 'status', st.join(' · ')));

  const right = el('div', 'b-right');
  const lg = el('div', 'b-log', b.log.slice(-2).map(t => `<p>${esc(t)}</p>`).join(''));
  const cmds = el('div', 'b-cmds');
  right.append(lg, cmds);
  bottom.append(p, right);
  panel.append(hero, row, bottom);
  show(panel);

  // 연출: 쌓여 있던 피해 숫자, 흔들림, 번쩍임
  b.enemies.forEach((e, i) => {
    if (!e.pops?.length) return;
    const card = row.children[i];
    e.pops.forEach((pp, j) => setTimeout(() => popAt(card.querySelector(e.d.giant ? (j % 2 ? '.b-mark i' : '.b-mark') : '.pic') || card, pp.text, pp.cls), j * 200));   // 거인은 숫자가 얼굴을 가리지 않게 이름표 아래에
    e.pops = [];
  });
  b.playerPops.forEach((pp, j) => setTimeout(() => popAt(hero, pp.text, pp.cls), j * 200));
  b.playerPops = [];
  if (b.playerHit) {
    sfx('hit');
    shake('#battle');
    if (b.playerHit === 'heavy') flash('red');
    b.playerHit = null;
  }
  if (b.shakeAll) { shake('#battle'); b.shakeAll = false; }
}

function bar(color, v, max, label) {
  const w = max > 0 ? Math.max(0, Math.min(100, (v / max) * 100)) : 0;
  const d = el('div', 'meter');
  d.innerHTML = `<div class="bar${color ? ' ' + color : ''}"><i style="width:${w}%"></i></div><span>${esc(label)}</span>`;
  return d;
}
