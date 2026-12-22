// 장면 실행기: story / hub / battle / trial / router / ending
import { statIntro } from './stat-intro.js';
import { GAMES } from './mg/index.js';
import { data, state, save, test, apply, rollDie, unlockEnding, clearSave, markSeen, wasSeen, hasCheckpoint, retryTrial, clearCheckpoint, karmaTier, karmaName, meta } from './state.js';
import { $, show, say, endTalk, choose, toastAll, showRoll, renderTop, setBg, hideDialog, hideAllPanels, fade, esc, setImage, setPortrait, fast } from './ui.js';
import { runPrep } from './prep.js';
import { runMinigame, isTouch, touchEsc } from './minigame.js';
import { runHub, hubBackHere, takeHubBack, passHubBack } from './investigate.js';
import { runTrial } from './trial.js';
import { runBattle } from './battle.js';
import { titleCard, sfx } from './fx.js';
import { bgm, moodOf } from './bgm.js';
import { recommendChoice } from './recommend.js';

let goTitle = () => {};
export function setTitleHandler(fn) { goTitle = fn; }

// 대사 배열 재생 (if 조건에 맞는 줄만)
export async function playLines(lines) {
  for (const raw of lines || []) {
    const line = typeof raw === 'string' ? { text: raw } : raw;
    if (!test(line.if)) continue;
    const t = touchEsc(line.text);
    await say(t === line.text ? line : { ...line, text: t });
  }
}

let running = 0; // 장면 전환이 겹치지 않도록 하는 번호
let lastChapter = null;
export function resetChapter() { lastChapter = null; }

export async function runScene(id, { transition = true } = {}) {
  const scene = data.scenes[id];
  if (!scene) { alert(`장면을 찾을 수 없습니다: ${id}`); return; }
  if (scene.__exit) return scene.__exit === 'again' ? location.reload() : goTitle();   // 미니게임 탭의 '타이틀로' · 염라 '다시 해 본다' (main.js trialMinigame)
  const my = ++running;
  passHubBack(id);
  // 빨리 넘기기: 전 회차까지 포함해 이미 본 장면이면 대사를 빠르게 넘긴다
  fast.seenScene = wasSeen(id);
  markSeen(id);
  const enter = async () => {
    hideAllPanels();
    state.scene = id;
    const notes = apply(scene.onEnter);
    save();
    if (scene.bg) setBg(scene.bg);
    bgm(moodOf(scene, id));
    renderTop(scene.chapter);
    toastAll(notes);
  };
  const changingBg = scene.bg && $('#bg').dataset.name !== scene.bg;
  if (transition && changingBg) await fade(enter); else await enter();
  if (my !== running) return;

  // 새 장(章)에 들어서면 장 제목 카드
  const [main, ...rest] = (scene.chapter || '').split(' · ');
  if (scene.type !== 'router' && main && main !== lastChapter) {
    lastChapter = main;
    hideDialog();
    setPortrait(null);
    await titleCard(main, rest.join(' · '));
    if (my !== running) return;
  }

  if (!['story', 'router', undefined].includes(scene.type)) endTalk();   // 조사 지도 · 전투 · 심문 · 미니게임 · 결말: 앞 대화는 끝났다
  switch (scene.type || 'story') {
    case 'story': return runStory(scene);
    case 'hub': return runHub(id, scene);
    case 'battle': return runBattle(id, scene);
    case 'trial': return runTrial(id, scene);
    case 'prep': return runPrep(id, scene);
    case 'minigame': return runMinigame(id, scene);
    case 'router': return runRouter(scene);
    case 'ending': return runEnding(scene);
    default: alert(`알 수 없는 장면 종류: ${scene.type}`);
  }
}

async function runStory(scene) {
  await playLines(scene.lines);
  const options = (scene.choices || []).filter(c => test(c.if));
  // 조건이 모자라 못 고르는 선택지도 잠긴 채 보여 준다 (다음 회차에 무엇을 맞추면 열리는지 알 수 있게)
  const locked = (scene.choices || []).filter(c => !test(c.if) && lockReason(c));
  if (!options.length) {
    hideDialog();
    if (scene.next) return runScene(scene.next);
    return;
  }
  // 고르는 사람이 강림이 아닐 때 (서장의 맏이): 초상 · 이름표를 그 사람으로, 대화창에는 속말 한 줄
  if (scene.chooser) { setPortrait(scene.chooser); $('#speaker').textContent = scene.chooser; $('#text').classList.remove('narration'); $('#text').textContent = '(어떻게 할까……)'; }
  // 수사 허브에서 막 들어온 곳: 행동력을 돌려받고 되돌아가는 선택지 (이미 '돌아선다'가 있으면 그것이 행동력을 돌려준다)
  const hb = hubBackHere(state.scene);
  if (hb && !options.some(c => c.next === hb.hub)) options.push({ text: '여기는 나중에 살핀다. 되돌아간다', next: hb.hub, hubBack: true });
  if (scene.statIntro) await statIntro();   // 출신 고르기 전 능력치 설명 (js/stat-intro.js)
  const rec = recommendChoice(options, checkDc);   // 입문: 제작자 추천 하나
  const idx = await choose([...options.map((c, i) => ({ label: c.text, rec: i === rec, ...(c.next === hb?.hub && hb ? { tag: '행동력을 쓰지 않음', tagKind: 'free' } : choiceTag(c)) })), ...locked.map(c => ({ label: c.text, locked: lockReason(c) }))]);
  const picked = options[idx];
  if (hb && picked.next === hb.hub) { hideDialog(); return runScene(takeHubBack()); }
  // 말로 하는 선택지(“…”)는 고른 사람이 그 말을 하는 대사로 한 번 보여 준 뒤 넘어간다 (선택 → 바로 상대 대답이 나와 어색하던 것)
  const spoken = [...picked.text.matchAll(/“([^”]+)”/g)].map(m => m[1]);
  if (spoken.length) await say({ speaker: scene.chooser || '강림', text: spoken.join(' ') });
  // 주사위 선택지: 굴리기 전에 강림이 먼저 말하거나 움직인다 (선택 → 주사위 → 상대 대답이 바로 나와 어색하던 것). 장면 값 act
  else if (picked.act) await say(picked.act);
  return resolveChoice(picked);
}

// 잠긴 선택지의 안내: 장면 값 lockHint 가 있으면 그것을, 없으면 조건에서 만든다.
// '하지 않았으면'(notFlag · not · karmaMax 등) 같은 조건으로 막힌 것은 잠금으로 보이지 않고 숨긴다 (갈림길의 다른 쪽이라서)
const POSITIVE = ['flag', 'clue', 'karmaMin', 'skill', 'stat', 'clueCount', 'cycle', 'ending', 'coinMin', 'gear'];
export function lockReason(c) {
  const cond = c.if || {};
  const failing = Object.entries(cond).filter(([k, v]) => !test({ [k]: v }));
  if (!failing.length || !failing.every(([k]) => POSITIVE.includes(k))) return null;
  if (c.lockHint) return c.lockHint;
  const cfg = data.config;
  return failing.map(([k, v]) => {
    switch (k) {
      case 'cycle': return `${v + 1}회차부터`;
      case 'ending': return '어떤 결말을 본 뒤에 열린다';
      case 'coinMin': return `엽전 ${v}냥 필요`;
      case 'karmaMin': return `${karmaName()} +${v} 이상`;
      case 'stat': return Object.entries(v).map(([st, n]) => `${cfg.statNames[st]} ${n} 이상`).join(' · ');
      case 'skill': return `기술 '${cfg.skills[v]?.name || v}' 필요`;
      case 'clue': return `단서 '${data.clues[v]?.name || v}' 필요`;
      case 'clueCount': return `단서 ${v.min}개 이상`;
      case 'gear': return `장비 '${cfg.gear?.[v]?.name || v}' 필요`;
      default: return '앞에서 무언가를 해 두어야 열린다';
    }
  }).join(' · ');
}

// 선택지 꼬리표: 고르면 무엇이 시작되는지 미리 알려 준다 (주사위 · 미니게임 · 전투 · 심문)
// 바로 이어지는 장면(선택지 없이 next 로 넘어가는 장면)을 몇 개 따라가 본다
export function sceneKind(next) {
  for (let id = next, hop = 0; id && hop < 4; hop++) {
    const sc = data.scenes[id];
    if (!sc) return null;
    if (sc.type === 'minigame') {
      const g = GAMES[sc.game];
      let title = '';
      try { title = sc.title || g?.info(sc).title || ''; } catch { /* 제목 없음 */ }
      return { kind: 'mg', text: `미니게임${title ? ' · ' + title : ''}` };
    }
    if (sc.type === 'battle') return { kind: 'battle', text: '전투' };
    if (sc.type === 'trial') return { kind: 'trial', text: '대질 심문' };
    if ((sc.type && sc.type !== 'story') || (sc.choices && sc.choices.length)) return null;
    id = sc.next;
  }
  return null;
}
// 판정 목표 수: 귀띔(ease) 같은 조건이 맞으면 낮아진다. ease: [{ flag, by, why }]
export function checkDc(ch) {
  const on = [].concat(ch.ease || []).filter(e => test(e.if || { flag: e.flag }));
  // 인덕이 두터우면 사람 · 넋을 상대하는 판정(정성 · 지혜)이 쉬워진다
  const kt = karmaTier();
  if (kt.checkEase && (kt.checkStats || []).includes(ch.stat)) on.push({ by: kt.checkEase, why: `${karmaName()} ${kt.name}` });
  return { dc: ch.dc - on.reduce((a, e) => a + (e.by ?? 2), 0), why: on.map(e => e.why || '귀띔') };
}
export function choiceTag(c) {
  if (c.check) {
    const { dc, why } = checkDc(c.check);
    const n = data.config.statNames[c.check.stat];
    return { tag: `주사위 판정 · ${n} · 목표 ${dc < c.check.dc ? `${c.check.dc} → ${dc} (${why.join(' · ')})` : dc}`, tagKind: 'dice' };
  }
  const k = sceneKind(c.next);
  return k ? { tag: k.text, tagKind: k.kind } : {};
}

export async function resolveChoice(c) {
  let branch = c; // 판정이 없으면 선택지 자체가 결과
  if (c.check) {
    const statValue = state.stats[c.check.stat];
    const { dc, why } = checkDc(c.check);
    let roll, success, again = false;
    for (;;) {
      roll = rollDie(data.config.check.die);
      success = roll + statValue >= dc;
      // 인덕이 두터우면: 실패한 판정을 장마다 한 번 다시 굴린다
      const kt = karmaTier(), chap = chapterKey();
      const canReroll = !success && !again && kt.reroll && state.rerollUsed !== chap;
      const pick = await showRoll({ title: (again ? '다시 굴리기 · ' : '') + c.text + (why.length ? ` (${why.join(' · ')})` : ''), statName: data.config.statNames[c.check.stat], statKey: c.check.stat, statValue, roll, dc, baseDc: c.check.dc, success,
        reroll: canReroll ? `${karmaName()}으로 다시 굴리기` : null });
      if (pick !== 'reroll') break;
      state.rerollUsed = chap; again = true; save();
    }
    branch = success ? c.success : (c.fail || c.success);
    if (success) toastAll(apply({ xp: data.config.growth?.checkSuccessXp || 0 }));
  }
  toastAll(apply(branch.effects));
  renderTop();
  save();
  hideDialog();
  if (branch.next) return runScene(branch.next);
}

// 지금 장 (예: '1장 · 과양 마을' → '1장'): 인덕의 다시 굴리기는 장마다 한 번
function chapterKey() {
  const ch = data.scenes[state.scene]?.chapter || '';
  return ch.split(' · ')[0] || ch;
}

function runRouter(scene) {
  const route = scene.routes.find(r => test(r.if));
  return runScene(route.next, { transition: false });
}

async function runEnding(scene) {
  await playLines(scene.lines);
  hideDialog();
  const end = data.endings[scene.endingId] || { title: '끝', summary: '' };
  const firstTime = !meta().endings.includes(scene.endingId);
  unlockEnding(scene.endingId);
  clearSave();
  const canRetry = scene.retryTrial && hasCheckpoint();
  if (!canRetry) clearCheckpoint();
  const reward = data.config.rewards?.[scene.endingId];
  const o = $('#ending');
  // 1단계: 그림만 화면 가득 (잘리지 않게) → 누르거나 잠시 뒤 2단계: 그림이 어두워지고 제목 · 크레딧 · 단추
  o.innerHTML = `
    <div class="end-full">
      <div class="end-bg"></div>
      <div class="end-hint">누르면 계속</div>
      <div class="end-panel">
        <p class="end-title">${esc(end.title)}</p>
        <p class="end-sum">${esc(end.summary)}</p>
        <div class="end-note">${firstTime ? '<b>새 결말</b> — 엔딩 도감에 기록되었습니다.' : '엔딩 도감에 이미 있는 결말입니다.'}</div>
        ${reward ? `<div class="end-reward">다음 회차 보상 해금: <b>${esc(reward.name)}</b> — ${esc(reward.desc)}</div>` : ''}
        <div class="credits">기획 · 시나리오 · 개발 ${esc(AUTHOR)} · ${esc(PROJECT)}</div>
        <div class="end-btns">
          <button class="btn" type="button" data-a="pic">그림 보기</button>
          <button class="btn" type="button" data-a="roll">크레딧</button>
          ${canRetry ? '<button class="btn" type="button" data-a="retry">심문 다시 하기</button>' : ''}
          <button class="btn btn-red" type="button" data-a="title">타이틀로</button>
        </div>
      </div>
    </div>`;
  const full = o.querySelector('.end-full');
  setImage(o.querySelector('.end-bg'), end.image);
  show(o);
  sfx('gong');
  let timer = setTimeout(() => reveal(), 4500), rolled = false;
  // 처음 본 결말이면 그림 다음에 크레딧이 영화처럼 올라간 뒤 요약 판이 나온다 (다시 본 결말은 '크레딧' 단추로)
  async function reveal() {
    clearTimeout(timer);
    if (full.classList.contains('show-panel') || full.classList.contains('rolling')) return;
    if (firstTime && !rolled) { rolled = true; await rollCredits(full); }
    full.classList.add('show-panel');
  }
  full.onclick = e => { if (full.classList.contains('rolling')) return; if (!full.classList.contains('show-panel')) reveal(); else if (full.classList.contains('pic-only')) full.classList.remove('pic-only'); };
  o.querySelector('[data-a=roll]').onclick = async e => { e.stopPropagation(); full.classList.remove('show-panel'); await rollCredits(full); full.classList.add('show-panel'); };
  o.querySelector('[data-a=pic]').onclick = e => { e.stopPropagation(); full.classList.add('pic-only'); };
  o.querySelector('[data-a=title]').onclick = e => { e.stopPropagation(); clearTimeout(timer); show(o, false); clearCheckpoint(); goTitle(); };
  const rb = o.querySelector('[data-a=retry]');
  if (rb) rb.onclick = e => { e.stopPropagation(); clearTimeout(timer); show(o, false); retryTrial(); runScene(state.scene); };
}

// ---------- 크레딧 (영화처럼 아래에서 위로) ----------
// 엔딩에서 올라가는 크레딧은 짧게: 만든 이 · 바탕 이야기만. 참고 자료 · 도구 · 글꼴은 타이틀의 '만든 이 · 참고 자료' 창(CREDIT_FULL)에서 본다
// 만든 이 이름: 제출 · 배포용으로 실명을 숨기려면 AUTHOR_SHOW 를 false 로 (그러면 AUTHOR_ANON 으로 보인다)
const AUTHOR_SHOW = true, AUTHOR_NAME = '이현민', AUTHOR_ANON = '차사록 제작팀';
export const AUTHOR = AUTHOR_SHOW ? AUTHOR_NAME : AUTHOR_ANON;
export const PROJECT = '제주 콘텐츠 AI 부트캠프 3기 과제 · 2026';
const CREDITS = [
  ['logo'],
  ['기획 · 시나리오 · 개발', AUTHOR],
  ['바탕 이야기', '제주 무속 신화 〈차사본풀이〉'],
  ['', PROJECT],
];
// 타이틀 '만든 이 · 참고 자료' 창: 왼쪽 = 만든 이 · 원전 · 참고 문헌, 오른쪽 = 그림 · 소리 · 글꼴 · 도구, 아래 = 과제 정보
export const CREDIT_FULL = {
  left: [
    ['기획 · 시나리오 · 개발', AUTHOR],
    ['원전', '제주 무속 신화 〈차사본풀이〉 (강림도령 이야기)', '<small>판본마다 내용이 조금씩 다르며, 이 게임은 원전을 바탕으로 각색했습니다.</small>'],
    ['참고 문헌', '한국민족문화대백과사전', '한국민속대백과사전', '진성기 『제주도 무가 본풀이 사전』'],
  ],
  right: [
    ['일러스트', 'AI 생성 (Gemini)'],
    ['도트 그림', 'AI 생성 (Gemini) · 도트로 변환해 코드로 합성'],
    ['효과음', '코드로 직접 합성 (Web Audio) · 일부 AI 생성 (Suno)'],
    ['배경음악', 'AI 생성 (Suno)'],
    ['까막이의 답', 'AI 생성 (Gemini)'],
    ['개발 도움', 'Claude Code (Anthropic)'],
    ['글꼴', '본명조 Noto Serif KR · 동해독도 <small>(SIL OFL)</small>', '제주명조 <small>(제주특별자치도)</small>', '조선궁서 <small>(조선일보)</small>'],
  ],
  foot: PROJECT,
};
function rollCredits(host) {
  return new Promise(done => {
    host.classList.add('rolling');
    const ov = document.createElement('div');
    ov.className = 'credit-roll';
    ov.innerHTML = `<div class="cr-col">${CREDITS.map(([h, ...ls]) => h === 'logo'
      ? '<div class="cr-logo"></div><p class="cr-sub">강림, 차사가 되던 날</p>'
      : `<section>${h ? `<h5>${h}</h5>` : ''}${ls.map(l => `<p>${l}</p>`).join('')}</section>`).join('')}</div>
      <div class="cr-end"><div class="cr-logo"></div><p>플레이해 주셔서 감사합니다</p></div>
      <div class="cr-help">${isTouch() ? '누르면 빠르게 · <button type="button" class="cr-skip">건너뛰기</button>' : '누르면 빠르게 · Esc 건너뛰기'}</div>`;
    host.appendChild(ov);
    const col = ov.querySelector('.cr-col');
    const H = ov.clientHeight, ch = col.scrollHeight;
    const anim = col.animate([{ transform: `translateY(${H}px)` }, { transform: `translateY(${-ch}px)` }], { duration: (H + ch) / 46 * 1000, easing: 'linear', fill: 'forwards' });
    let ended = false;
    const finish = () => {
      if (ended) return; ended = true;
      window.removeEventListener('keydown', onKey, true);
      anim.cancel(); col.remove(); ov.querySelector('.cr-help').remove();
      ov.classList.add('at-end');
      setTimeout(() => { ov.classList.add('out'); setTimeout(() => { ov.remove(); host.classList.remove('rolling'); done(); }, 700); }, 2600);
    };
    const onKey = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); finish(); } };
    window.addEventListener('keydown', onKey, true);
    const skipBtn = ov.querySelector('.cr-skip');
    if (skipBtn) skipBtn.onclick = e => { e.stopPropagation(); finish(); };
    ov.onclick = e => { e.stopPropagation(); if (ended) return; anim.playbackRate = anim.playbackRate > 1 ? 1 : 5; ov.classList.toggle('fast', anim.playbackRate > 1); };
    anim.onfinish = finish;
  });
}
