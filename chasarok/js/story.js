// 장면 실행기: story / hub / battle / trial / router / ending
import { GAMES } from './mg/index.js';
import { data, state, save, test, apply, rollDie, unlockEnding, clearSave, markSeen, wasSeen, hasCheckpoint, loadCheckpoint, clearCheckpoint, karmaTier, karmaName, meta } from './state.js';
import { $, show, say, choose, toastAll, showRoll, renderTop, setBg, hideDialog, hideAllPanels, fade, esc, setImage, setPortrait, fast } from './ui.js';
import { runPrep } from './prep.js';
import { runMinigame } from './minigame.js';
import { runHub } from './investigate.js';
import { runTrial } from './trial.js';
import { runBattle } from './battle.js';
import { titleCard, sfx } from './fx.js';

let goTitle = () => {};
export function setTitleHandler(fn) { goTitle = fn; }

// 대사 배열 재생 (if 조건에 맞는 줄만)
export async function playLines(lines) {
  for (const raw of lines || []) {
    const line = typeof raw === 'string' ? { text: raw } : raw;
    if (!test(line.if)) continue;
    await say(line);
  }
}

let running = 0; // 장면 전환이 겹치지 않도록 하는 번호
let lastChapter = null;
export function resetChapter() { lastChapter = null; }

export async function runScene(id, { transition = true } = {}) {
  const scene = data.scenes[id];
  if (!scene) { alert(`장면을 찾을 수 없습니다: ${id}`); return; }
  const my = ++running;
  // 빨리 넘기기: 전 회차까지 포함해 이미 본 장면이면 대사를 빠르게 넘긴다
  fast.seenScene = wasSeen(id);
  markSeen(id);
  const enter = async () => {
    hideAllPanels();
    state.scene = id;
    const notes = apply(scene.onEnter);
    save();
    if (scene.bg) setBg(scene.bg);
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
  if (!options.length) {
    hideDialog();
    if (scene.next) return runScene(scene.next);
    return;
  }
  // 고르는 사람이 강림이 아닐 때 (서장의 맏이): 초상 · 이름표를 그 사람으로, 대화창에는 속말 한 줄
  if (scene.chooser) { setPortrait(scene.chooser); $('#speaker').textContent = scene.chooser; $('#text').classList.remove('narration'); $('#text').textContent = '(어떻게 할까……)'; }
  const idx = await choose(options.map(c => ({ label: c.text, ...choiceTag(c) })));
  return resolveChoice(options[idx]);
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
    return { tag: `주사위를 굴려 성공 시도 · ${n} ${dc < c.check.dc ? `${c.check.dc} → ${dc}, ${why.join(' · ')}` : dc}`, tagKind: 'dice' };
  }
  const k = sceneKind(c.next);
  return k ? { tag: k.text, tagKind: k.kind } : {};
}

export async function resolveChoice(c) {
  let branch = c; // 판정이 없으면 선택지 자체가 결과
  if (c.check) {
    const statValue = state.stats[c.check.stat];
    const roll = rollDie(data.config.check.die);
    const { dc, why } = checkDc(c.check);
    const success = roll + statValue >= dc;
    await showRoll({ title: c.text + (why.length ? ` (${why.join(' · ')})` : ''), statName: data.config.statNames[c.check.stat], statValue, roll, dc, success });
    branch = success ? c.success : (c.fail || c.success);
    if (success) toastAll(apply({ xp: data.config.growth?.checkSuccessXp || 0 }));
  }
  toastAll(apply(branch.effects));
  renderTop();
  save();
  hideDialog();
  if (branch.next) return runScene(branch.next);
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
        <div class="credits">
          원전: 제주 무속 신화 〈차사본풀이〉 (강림도령 이야기) · 판본마다 내용이 조금씩 다르며, 이 게임은 원전을 바탕으로 각색했습니다.<br>
          참고: 한국민족문화대백과사전, 한국민속대백과사전, 진성기 『제주도 무가 본풀이 사전』<br>
          일러스트: AI 생성 (ChatGPT / Gemini) · 도트 그림 · 효과음: 코드로 직접 그리고 합성<br>
          글꼴: 나눔명조 · 나눔손글씨 붓 (네이버, SIL Open Font License) · 제작: 제주 콘텐츠 AI 부트캠프 3기
        </div>
        <div class="end-btns">
          <button class="btn" type="button" data-a="pic">그림 보기</button>
          ${canRetry ? '<button class="btn" type="button" data-a="retry">심문 다시 하기</button>' : ''}
          <button class="btn btn-red" type="button" data-a="title">타이틀로</button>
        </div>
      </div>
    </div>`;
  const full = o.querySelector('.end-full');
  setImage(o.querySelector('.end-bg'), end.image);
  show(o);
  sfx('gong');
  let timer = setTimeout(() => reveal(), 4500);
  function reveal() { clearTimeout(timer); full.classList.add('show-panel'); }
  full.onclick = e => { if (!full.classList.contains('show-panel')) reveal(); else if (full.classList.contains('pic-only')) full.classList.remove('pic-only'); };
  o.querySelector('[data-a=pic]').onclick = e => { e.stopPropagation(); full.classList.add('pic-only'); };
  o.querySelector('[data-a=title]').onclick = e => { e.stopPropagation(); clearTimeout(timer); show(o, false); clearCheckpoint(); goTitle(); };
  const rb = o.querySelector('[data-a=retry]');
  if (rb) rb.onclick = e => { e.stopPropagation(); clearTimeout(timer); show(o, false); loadCheckpoint(); save(); runScene(state.scene); };
}
