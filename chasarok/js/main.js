// 시작점: 데이터 불러오기, 타이틀 화면, 상단 버튼
import { data, state, loadData, newGame, hasSave, loadSave, gallery, clearCheckpoint, meta, saveMeta, activeRewards, save, maxHp, skillMax } from './state.js';
import { $, el, esc, show, toast, wait, fitStage, setImage, hideAllPanels, session, setPortrait, fast, endTalk, toggleLog, resetLogBadge, initStatTips, askConfirm, screenMode, enterFullscreen, exitFullscreen, fullscreenHelp, lockZoom, loadDiceArt } from './ui.js';
import { runScene, setTitleHandler, resetChapter, CREDIT_FULL } from './story.js';
import { sound, sfx } from './fx.js';
import { bgm } from './bgm.js';
import { openSoundSettings } from './sound-settings.js';
import { resetCycle } from './reset-cycle.js';
import { openSidePicker, openArcade, yeomraArcade } from './title-extra.js';
import { pickLevel, syncLevelClass } from './difficulty.js';
import { openNotebook } from './investigate.js';

// 오류 기록 (12-18): 휴대폰에서 '중간에 멈춤'이 생기면 원인을 알 수 있게 마지막 오류 5개를 기기에 남긴다 (키 chasarok_errlog).
//  한 판에 한 번만 짧게 알린다. 진행은 장면마다 저장되므로 새로고침하면 그 장면부터 다시 한다.
let errShown = false;
function noteError(msg) {
  msg = String(msg || '').slice(0, 300);
  if (!msg || /ResizeObserver|Script error/.test(msg)) return;
  try {
    const log = JSON.parse(localStorage.getItem('chasarok_errlog') || '[]');
    log.push({ at: new Date().toISOString(), scene: state?.scene || '', msg, ua: navigator.userAgent.slice(0, 120) });
    localStorage.setItem('chasarok_errlog', JSON.stringify(log.slice(-5)));
  } catch { /* 저장 막힘 */ }
  if (errShown || !document.querySelector('#toasts')) return;
  errShown = true;
  const t = el('div', 'toast bad', esc('문제가 생겼습니다. 화면이 멈추면 새로고침해 주세요. 이 장면부터 다시 이어집니다.'));
  document.querySelector('#toasts').appendChild(t); setTimeout(() => t.remove(), 7000);
}
window.addEventListener('error', e => noteError(e.message + (e.filename ? ` @${e.filename.split('/').pop()}:${e.lineno}` : '')));
window.addEventListener('unhandledrejection', e => noteError('약속 실패: ' + (e.reason?.message || e.reason) + (e.reason?.stack ? ' @' + String(e.reason.stack).split('\n')[1]?.trim() : '')));

// 첫 실행 연출은 창을 연 뒤 한 번만 (타이틀로 돌아올 때는 바로 메뉴)
let introDone = false;
function showTitle() {
  session.id++; // 진행은 장면마다 이미 저장되어 있다
  endTalk();
  hideAllPanels();
  setPortrait(null);
  show($('#topbar'), false);
  bgm('title');
  const t = $('#title');
  const intro = !introDone;
  const sideOpen = meta().endings.some(e => e !== 'side');
  const side2Open = meta().endings.includes('side');   // 외전 2는 외전 1을 끝낸 뒤 열린다   // 외전은 결말을 하나 본 뒤 열린다 (그 전엔 잠긴 채로 보인다)
  t.className = 'screen' + (intro ? ' intro' + (meta().introSeen ? ' short' : '') : ' ready');
  t.innerHTML = `
    <div class="t-bg img-box"></div><div class="t-ink"></div>
    <div class="t-inner">
      <h1><span class="t-logo">차사록</span></h1>
      <div class="sub">강림, 차사가 되던 날</div>
      ${intro ? '<div class="t-press" role="button" aria-label="시작">아무 곳이나 눌러 시작</div>' : ''}
      <div class="menu">
        <button class="btn btn-red" type="button" data-a="new">새 이야기</button>
        <button class="btn" type="button" data-a="continue" ${hasSave() ? '' : 'disabled'}>이어하기</button>
        ${sideOpen ? '<button class="btn" type="button" data-a="side">외전</button>'
          : '<button class="btn locked" type="button" data-a="side" aria-disabled="true">외전<span class="lock-seal">잠김</span></button>'}
        <button class="btn" type="button" data-a="arcade">미니게임</button>
        <button class="btn" type="button" data-a="gallery">엔딩 도감${newEndings().length ? '<span class="new-seal">새 결말</span>' : ''}</button>
        <button class="btn" type="button" data-a="settings">설정</button>
        <button class="btn" type="button" data-a="credits">만든 이 · 참고 자료</button>
      </div>
      ${meta().plays ? `<div class="cycle">${meta().plays + 1}회차 · 보상 ${activeRewards().length}개 적용</div>` : ''}
    </div>
    <div class="t-corner">
      ${screenMode.touch && !screenMode.app ? '<button class="sound-toggle screen-toggle" type="button" data-a="screen">전체 화면</button>' : ''}
    </div>
    ${screenMode.touch ? '' : `<div class="t-f11">전체 화면 키 <kbd>${/Mac/.test(navigator.platform) ? '⌃ ⌘ F' : 'F11'}</kbd></div>`}
`;
  setImage(t.querySelector('.t-bg'), 'bg_title');
  if (intro) {
    // 연출이 끝나면 '아무 곳이나 눌러 시작'이 깜빡인다. 연출 중에 누르면 그 끝으로 건너뛴다
    const k = meta().introSeen ? 0.5 : 1;
    let ready = false;
    const timers = [setTimeout(() => sfx('brush'), 1150 * k), setTimeout(() => { ready = true; }, 2700 * k)];
    const begin = () => {
      // 처음 누르는 순간 소리도 깨어난다
      introDone = true;
      if (screenMode.touch) enterFullscreen(); // 휴대폰: 시작을 누르는 순간 전체 화면으로 (아이폰은 지원하지 않아 그대로)
      t.onclick = null; window.removeEventListener('keydown', onKey);
      const m = meta(); if (!m.introSeen) { m.introSeen = true; saveMeta(m); }
      sfx('gong'); setTimeout(() => sfx('drum'), 200);
      t.classList.add('opening');
      setTimeout(() => { t.className = 'screen ready opened'; t.querySelector('.t-press')?.remove(); }, 620);
    };
    const press = () => {
      if (t.hidden || t.classList.contains('opening')) return;
      if (ready) return begin();
      t.classList.add('skip'); timers.forEach(clearTimeout);
      setTimeout(() => { ready = true; }, 200);
    };
    const onKey = e => { if (t.hidden) { window.removeEventListener('keydown', onKey); return; } if (['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; e.preventDefault(); press(); };
    t.onclick = e => { if (!e.target.closest('.t-corner')) press(); };
    window.addEventListener('keydown', onKey);
  }
  t.querySelectorAll('button').forEach(b => {
    b.onclick = async () => {
      const a = b.dataset.a;
      if (a === 'screen') {
        if (!screenMode.canFull) return fullscreenHelp();
        if (screenMode.full) exitFullscreen(); else enterFullscreen();
        return;
      }
      if (a === 'new') {
        if (!await pickLevel()) return;   // 난이도 (입문 · 보통) 먼저 고른다
        if (hasSave() && !await askConfirm({ title: '새 이야기를 시작할까요?', body: '이어하던 이야기의 저장이 사라집니다. 엔딩 도감과 회차 보상은 그대로 남습니다.', ok: '새로 시작', cancel: '그만두기', danger: true })) return;
        start(() => { clearCheckpoint(); newGame(); });
      } else if (a === 'continue') {
        start(() => loadSave() || newGame());
      } else if (a === 'side') {   // 12-21: 외전 하나로 합치고, 고르기 창에서 외전 1 · 2 를 고른다
        if (!sideOpen) { sfx('bad'); return toast('결말을 하나 보면 외전이 열립니다'); }
        openSidePicker({ sideOpen, side2Open, onPick: k => { b.dataset.a = k === 'side' ? 'side1' : k; b.onclick(); b.dataset.a = 'side'; } });   // 아래 side1 · side2 처리로 넘긴다
      } else if (a === 'arcade') {
        openArcade();
      } else if (a === 'side1') {
        if (hasSave() && !await askConfirm({ title: '외전을 시작할까요?', body: '이어하던 이야기의 저장이 사라집니다. 엔딩 도감과 회차 보상은 그대로 남습니다.', ok: '외전 시작', cancel: '그만두기', danger: true })) return;
        start(() => { clearCheckpoint(); startSide(); });
      } else if (a === 'side2') {
        if (!side2Open) { sfx('bad'); return toast('외전 1을 끝내면 외전 2가 열립니다'); }
        if (hasSave() && !await askConfirm({ title: '외전 2를 시작할까요?', body: '이어하던 이야기의 저장이 사라집니다. 엔딩 도감과 회차 보상은 그대로 남습니다.', ok: '외전 2 시작', cancel: '그만두기', danger: true })) return;
        start(() => { clearCheckpoint(); startSide('side2'); });
      } else if (a === 'gallery') {
        showGallery();
      } else if (a === 'credits') {
        showCredits();
      } else if (a === 'settings') {
        sfx('brush');
        openSoundSettings(() => { $('#btn-sound').classList.toggle('on', !sound.muted); }, { onReset: async () => { if (await resetCycle()) showTitle(); } });
      }
    };
  });
  show(t);
}

// 외전: 저승차사가 된 강림. 능력치와 기술을 갖춘 채 시작한다
function startSide(key = 'side') {
  newGame();
  const sd = data.config[key];
  Object.assign(state, { scene: sd.start, stats: { ...sd.stats }, skills: [...sd.skills], items: { ...sd.items }, flags: ['side', key] });
  if (sd.xp != null) state.xp = sd.xp;
  if (sd.coin != null) state.coin = sd.coin;
  state.skillLv = Object.fromEntries(sd.skills.map(k => [k, sd.skillLv === 'max' ? skillMax(k) : sd.skillLv]));   // 12-21 작성자 요청: 외전은 모든 기술 진각성(극의)으로 시작
  state.hp = maxHp();
  save();
}

function start(prepare) {
  session.id++;
  resetLogBadge();
  resetChapter();
  prepare();
  show($('#title'), false);
  // 저장된 허브 장면이면 허브로, 아니면 그 장면 처음부터
  runScene(state.scene, { transition: false });
}

// 만든 이 · 참고 자료 (엔딩 크레딧에서 뺀 원전 · 참고 문헌 · 도구 · 글꼴)
function showCredits() {
  const o = $('#ending');
  o.innerHTML = `
    <div class="sheet gal-sheet cred-sheet">
      <h2>만든 이 · 참고 자료</h2>
      <div class="cred-list">${['left', 'right'].map(k => `<div class="cred-col cred-${k}">${CREDIT_FULL[k].map(([h, ...ls]) => `<section>${h ? `<h5>${h}</h5>` : ''}${ls.map(l => `<p>${l}</p>`).join('')}</section>`).join('')}</div>`).join('')}</div>
      <div class="cred-foot"><span>${CREDIT_FULL.foot}</span><button class="btn btn-red g-close" type="button">닫기</button></div>
    </div>`;
  o.querySelector('.g-close').onclick = () => show(o, false);
  show(o);
  sfx('brush');
}

// 도감에서 아직 펼쳐 보이지 않은 엔딩 (meta.shown 에 없는 것)
function newEndings() {
  const m = meta();
  return m.endings.filter(id => data.endings[id] && !(m.shown || []).includes(id));
}

function showGallery() {
  const seen = gallery();
  const fresh = newEndings();
  const o = $('#ending');
  const rw = data.config.rewards || {};
  const ids = Object.keys(data.endings);
  // 본 엔딩은 그림과 제목, 못 본 엔딩은 회색 바탕에 물음표만 (제목·조건·보상 모두 가려 스포일러를 막는다)
  // 새로 얻은 엔딩은 처음에 잠긴 모습으로 두었다가 하나씩 '쾅' 하고 펼친다
  const openCard = (id, cls = '') => `<button class="g open ${cls}" type="button" data-id="${id}"><div class="g-pic"></div><h4>${esc(data.endings[id].title)}</h4></button>`;
  const lockedCard = id => `<div class="g locked" data-id="${id}"><div class="g-pic">?</div><h4>아직 보지 못한 결말</h4></div>`;
  const items = ids.map(id => seen.includes(id) && !fresh.includes(id) ? openCard(id) : lockedCard(id)).join('');
  const shownCount = seen.filter(id => data.endings[id]).length - fresh.length;
  o.innerHTML = `
    <div class="sheet gal-sheet">
      <h2>엔딩 도감 <span class="gal-count">(<b>${shownCount}</b> / ${ids.length})</span></h2>
      <div class="gallery">${items}</div>
      <div class="nb-foot"><button class="btn g-close" type="button">닫기</button></div>
    </div>
    <div class="g-view" hidden></div>`;
  o.querySelectorAll('.g.open').forEach(card => setImage(card.querySelector('.g-pic'), data.endings[card.dataset.id].image));
  const view = o.querySelector('.g-view');
  // 크게 보기: 그림, 제목, 요약, 2회차 보상
  const openView = id => {
    const e = data.endings[id];
    view.innerHTML = `<div class="gv-pic"></div>
      <div class="gv-text"><h3>${esc(e.title)}</h3><p>${esc(e.summary)}</p>${rw[id] ? `<p class="g-reward">보상: <b>${esc(rw[id].name)}</b> — ${esc(rw[id].desc)}</p>` : ''}
      <button class="btn" type="button">돌아가기</button></div>`;
    setImage(view.querySelector('.gv-pic'), e.image);
    view.querySelector('button').onclick = ev => { ev.stopPropagation(); show(view, false); };
    view.onclick = () => show(view, false);
    show(view);
    sfx('brush');
  };
  o.querySelectorAll('.g.open').forEach(card => { card.onclick = () => openView(card.dataset.id); });
  let closed = false;
  o.querySelector('.g-close').onclick = () => { closed = true; show(o, false); if (fresh.length) showTitle(); };
  show(o);
  if (fresh.length) revealNew(o, fresh, shownCount, openCard, openView, () => closed);
}

// 새 결말 펼치기: 잠긴 카드가 떨리다 → 번쩍 → 그림이 드러나고 '새 결말' 낙관이 쾅 찍힌다
async function revealNew(o, fresh, count, openCard, openView, isClosed) {
  const m = meta();
  m.shown = [...new Set([...(m.shown || []), ...fresh])]; // 중간에 닫아도 다시 펼치지 않는다
  saveMeta(m);
  await wait(600);
  for (const id of fresh) {
    if (isClosed()) return;
    const old = o.querySelector(`.g.locked[data-id="${id}"]`);
    old.classList.add('shaking');
    sfx('drum');
    await wait(700);
    const tmp = el('div'); tmp.innerHTML = openCard(id, 'revealed');
    const card = tmp.firstElementChild;
    card.insertAdjacentHTML('beforeend', '<span class="g-seal">새 결말</span>');
    setImage(card.querySelector('.g-pic'), data.endings[id].image);
    card.onclick = () => openView(id);
    old.replaceWith(card);
    sfx('hit'); setTimeout(() => sfx('chime'), 260);
    o.querySelector('.gal-count b').textContent = ++count;
    o.querySelector('.gal-sheet').classList.remove('thud'); void o.offsetWidth; o.querySelector('.gal-sheet').classList.add('thud');
    await wait(1100);
  }
}

async function boot() {
  // 휴대폰 세로 안내: 닫으면 이 기기에서는 다시 띄우지 않는다
  if (localStorage.getItem('chasarok_rotate_off')) document.body.classList.add('rh-off');
  $('#rotate-hint .rh-skip').onclick = () => { document.body.classList.add('rh-off'); localStorage.setItem('chasarok_rotate_off', '1'); };
  fitStage();
  lockZoom();
  window.addEventListener('resize', fitStage);
  try {
    await loadData();
    syncLevelClass();
  } catch (err) {
    document.body.innerHTML = `<pre style="color:#efe6d2;padding:20px;font-size:16px">데이터를 불러오지 못했습니다.\n${esc(err.message)}\n\nindex.html을 더블클릭해서 열었다면, 로컬 서버(node server.js 또는 VS Code Live Server)로 열어 주세요.</pre>`;
    return;
  }
  // 캔버스(미니게임)는 글꼴이 늦게 오면 기본 글꼴로 그리므로 미리 받아 둔다 (최대 2초만 기다림)
  await Promise.race([Promise.all(['500 20px "Noto Serif KR"', '700 20px "Noto Serif KR"', '20px "ChosunGs"', '20px "JejuMyeongjo"', '20px "East Sea Dokdo"'].map(f => document.fonts.load(f, '차사록강림'))).catch(() => {}), wait(2000)]);
  setTitleHandler(showTitle);
  $('#btn-notebook').onclick = () => openNotebook();
  const soundBtn = $('#btn-sound');
  const syncSound = () => { soundBtn.classList.toggle('on', !sound.muted); };
  soundBtn.onclick = () => { sfx('brush'); openSoundSettings(syncSound); };   // 음량 설정 창 (전체 · 배경음악 · 효과음 · 소리 끄기)
  syncSound();
  $('#btn-title').onclick = () => showTitle();
  const skipBtn = $('#btn-skip');
  skipBtn.onclick = () => { fast.on = !fast.on; skipBtn.classList.toggle('on', fast.on); };
  $('#btn-log').onclick = e => { e.stopPropagation(); toggleLog(); sfx('brush'); };
  document.addEventListener('click', e => { if (!e.target.closest('#logpanel, #btn-log')) toggleLog(false); });
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#logpanel').hidden) { toggleLog(false); e.stopImmediatePropagation(); } }, true);
  initStatTips();
  loadDiceArt();   // 판정 주사위 그림을 미리 받아 둔다 (휴대폰에서 첫 판정이 옛 모양으로 나오던 것)
  const trial = new URLSearchParams(location.search).get('mg');
  if (trial) return trialMinigame(trial);
  if (new URLSearchParams(location.search).get('menu') === 'arcade') {   // 미니게임 판에서 돌아왔을 때: 타이틀 연출 없이 고르기 창을 다시 연다
    history.replaceState(null, '', location.pathname);
    introDone = true; showTitle(); openArcade(); return;
  }
  showTitle();
}

// 미니게임 바로 해 보기: index.html?mg=mg_maid
// 이 창에서는 이어하기 저장과 기록을 남기지 않는다 (지금 하던 이야기를 덮어쓰지 않게)
async function trialMinigame(id) {
  const arcade = new URLSearchParams(location.search).has('arcade');   // 타이틀 '미니게임' 탭에서 연 판
  if (id === 'arcade_yeomra' && arcade) data.scenes.arcade_yeomra = { __yeomra: true };
  const scene = data.scenes[id];
  if (!scene) { showTitle(); return; }
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('chasarok')) return; return setItem.call(this, k, v); };
  newGame();
  if (arcade) {
    // 저장이 막힌 창이므로 타이틀로 갈 때는 주소를 깨끗이 해서 새로 연다
    const home = () => { location.href = location.pathname + '?menu=arcade'; };   // 미니게임 고르기 창으로 돌아간다 (12-21 작성자 요청)
    setTitleHandler(home); $('#btn-title').onclick = home;
    data.scenes.__arcade_exit = { __exit: true };
  }
  const endChoices = [{ text: '다시 해 본다', next: '__trial' }, ...(arcade ? [{ text: '미니게임 고르기로', next: '__arcade_exit' }] : [])];
  if (scene.__yeomra) {   // 염라대왕 포박 (미니게임 탭)
    const sc = yeomraArcade(state);
    state.hp = maxHp();
    data.scenes.__trial = { ...sc, win: '__trial_end', lose: '__trial_end' };
    data.scenes.__arcade_again = { __exit: 'again' };   // 다시 할 때는 체력 · 부적까지 처음부터 (새로 연다)
    data.scenes.__trial_end = { chapter: sc.chapter, bg: sc.bg, lines: ['염라대왕 포박이 끝났다.'], choices: [{ text: '다시 해 본다', next: '__arcade_again' }, endChoices[1]] };
    return runScene('__trial');
  }
  if (scene.type === 'trial') {
    // 심문 시험: 단서는 &clues=C07,C11 처럼 고르거나, 없으면 본편 단서 전부를 쥐고 시작한다
    const pick = new URLSearchParams(location.search).get('clues');
    state.clues = pick ? pick.split(',') : Object.keys(data.clues).filter(c => !c.startsWith('S'));
    data.scenes.__trial_end = { chapter: scene.chapter, bg: scene.bg, lines: ['시험 심문이 끝났다.'], choices: [{ text: '다시 해 본다', next: '__trial' }] };
    data.scenes.__trial = { ...scene, win: '__trial_end', lose: '__trial_end' };
    return runScene('__trial');
  }
  // 앞에서 한 일을 흉내 낼 때: &flags=munjeon_guide,jowang_blessed (저장은 여전히 안 됨)
  const flags = new URLSearchParams(location.search).get('flags');
  if (flags) for (const f of flags.split(',')) if (!state.flags.includes(f)) state.flags.push(f);
  // 이야기 장면도 바로 열어 본다: &skills=shout (등급까지: &skills=rope:3)
  const skills = new URLSearchParams(location.search).get('skills');
  if (skills) for (const kv of skills.split(',')) { const [k, lv] = kv.split(':'); if (!state.skills.includes(k)) state.skills.push(k); state.skillLv[k] = +lv || state.skillLv[k] || 1; }
  if (scene.type !== 'minigame') return runScene(id);
  data.scenes.__trial = { ...scene, lines: [], noRetry: false, results: Object.fromEntries(['great', 'good', 'fail'].map(g => [g, { next: '__trial_end' }])) };
  data.scenes.__trial_end = { chapter: scene.chapter, bg: scene.bg, lines: [arcade ? '한 판이 끝났다.' : '시험 플레이가 끝났다.'], choices: endChoices };
  runScene('__trial');
}

boot();
