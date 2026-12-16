// 시작점: 데이터 불러오기, 타이틀 화면, 상단 버튼
import { data, state, loadData, newGame, hasSave, loadSave, gallery, clearCheckpoint, meta, activeRewards, save, maxHp } from './state.js';
import { $, el, esc, show, fitStage, setImage, hideAllPanels, session, setPortrait, fast } from './ui.js';
import { runScene, setTitleHandler, resetChapter } from './story.js';
import { sound, setMuted, sfx } from './fx.js';
import { openNotebook } from './investigate.js';

function showTitle() {
  session.id++; // 진행은 장면마다 이미 저장되어 있다
  hideAllPanels();
  setPortrait(null);
  show($('#topbar'), false);
  const t = $('#title');
  t.innerHTML = `
    <div class="t-bg img-box"></div>
    <div class="t-inner">
      <h1>차사록</h1>
      <div class="sub">강림, 저승을 수사하다</div>
      <div class="menu">
        <button class="btn btn-red" type="button" data-a="new">새 이야기</button>
        <button class="btn" type="button" data-a="continue" ${hasSave() ? '' : 'disabled'}>이어하기</button>
        ${meta().endings.some(e => e !== 'side') ? '<button class="btn" type="button" data-a="side">외전 · 까마귀의 적패지</button>' : ''}
        <button class="btn" type="button" data-a="gallery">엔딩 도감</button>
      </div>
      <button class="btn sound-toggle" type="button" data-a="sound">${sound.muted ? '소리 끔' : '소리 켬'}</button>
      ${meta().plays ? `<div class="cycle">${meta().plays + 1}회차 · 보상 ${activeRewards().length}개 적용</div>` : ''}
      <div class="foot">제주 무속 신화 〈차사본풀이〉를 바탕으로 한 이야기 · 제주 콘텐츠 AI 부트캠프 3기</div>
    </div>`;
  setImage(t.querySelector('.t-bg'), 'bg_title');
  t.querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'new') {
        if (hasSave() && !confirm('저장된 진행이 사라집니다. 새로 시작할까요?')) return;
        start(() => { clearCheckpoint(); newGame(); });
      } else if (a === 'continue') {
        start(() => loadSave() || newGame());
      } else if (a === 'side') {
        if (hasSave() && !confirm('저장된 진행이 사라집니다. 외전을 시작할까요?')) return;
        start(() => { clearCheckpoint(); startSide(); });
      } else if (a === 'gallery') {
        showGallery();
      } else if (a === 'sound') {
        setMuted(!sound.muted);
        b.textContent = sound.muted ? '소리 끔' : '소리 켬';
        $('#btn-sound').textContent = b.textContent;
        sfx('brush');
      }
    };
  });
  show(t);
}

// 외전: 저승차사가 된 강림. 능력치와 기술을 갖춘 채 시작한다
function startSide() {
  newGame();
  const sd = data.config.side;
  Object.assign(state, { scene: sd.start, stats: { ...sd.stats }, skills: [...sd.skills], items: { ...sd.items }, flags: ['side'] });
  state.skillLv = Object.fromEntries(sd.skills.map(k => [k, sd.skillLv]));
  state.hp = maxHp();
  save();
}

function start(prepare) {
  session.id++;
  resetChapter();
  prepare();
  show($('#title'), false);
  // 저장된 허브 장면이면 허브로, 아니면 그 장면 처음부터
  runScene(state.scene, { transition: false });
}

function showGallery() {
  const seen = gallery();
  const o = $('#ending');
  const rw = data.config.rewards || {};
  const ids = Object.keys(data.endings);
  // 본 엔딩은 그림과 제목, 못 본 엔딩은 회색 바탕에 물음표만 (제목·조건·보상 모두 가려 스포일러를 막는다)
  const items = ids.map(id => {
    const e = data.endings[id];
    return seen.includes(id)
      ? `<button class="g open" type="button" data-id="${id}"><div class="g-pic"></div><h4>${esc(e.title)}</h4></button>`
      : `<div class="g locked"><div class="g-pic">?</div><h4>???</h4></div>`;
  }).join('');
  o.innerHTML = `
    <div class="sheet gal-sheet">
      <h2>엔딩 도감 (${seen.filter(id => data.endings[id]).length} / ${ids.length})</h2>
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
  o.querySelector('.g-close').onclick = () => show(o, false);
  show(o);
}

async function boot() {
  // 휴대폰 세로 안내: 닫으면 이 기기에서는 다시 띄우지 않는다
  if (localStorage.getItem('chasarok_rotate_off')) document.body.classList.add('rh-off');
  $('#rotate-hint .rh-skip').onclick = () => { document.body.classList.add('rh-off'); localStorage.setItem('chasarok_rotate_off', '1'); };
  fitStage();
  window.addEventListener('resize', fitStage);
  try {
    await loadData();
  } catch (err) {
    document.body.innerHTML = `<pre style="color:#efe6d2;padding:20px;font-size:16px">데이터를 불러오지 못했습니다.\n${esc(err.message)}\n\nindex.html을 더블클릭해서 열었다면, 로컬 서버(node server.js 또는 VS Code Live Server)로 열어 주세요.</pre>`;
    return;
  }
  setTitleHandler(showTitle);
  $('#btn-notebook').onclick = () => openNotebook();
  const soundBtn = $('#btn-sound');
  const syncSound = () => { soundBtn.textContent = sound.muted ? '소리 끔' : '소리 켬'; };
  soundBtn.onclick = () => { setMuted(!sound.muted); syncSound(); sfx('brush'); };
  syncSound();
  $('#btn-title').onclick = () => showTitle();
  const skipBtn = $('#btn-skip');
  skipBtn.onclick = () => { fast.on = !fast.on; skipBtn.textContent = fast.on ? '빨리 넘기기 켬' : '빨리 넘기기 끔'; skipBtn.classList.toggle('on', fast.on); };
  const trial = new URLSearchParams(location.search).get('mg');
  if (trial) return trialMinigame(trial);
  showTitle();
}

// 미니게임 바로 해 보기: index.html?mg=mg_maid
// 이 창에서는 이어하기 저장과 기록을 남기지 않는다 (지금 하던 이야기를 덮어쓰지 않게)
async function trialMinigame(id) {
  const scene = data.scenes[id];
  if (scene?.type !== 'minigame' && scene?.type !== 'trial') { showTitle(); return; }
  const setItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (String(k).startsWith('chasarok')) return; return setItem.call(this, k, v); };
  newGame();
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
  data.scenes.__trial = { ...scene, lines: [], noRetry: false, results: Object.fromEntries(['great', 'good', 'fail'].map(g => [g, { next: '__trial_end' }])) };
  data.scenes.__trial_end = { chapter: scene.chapter, bg: scene.bg, lines: ['시험 플레이가 끝났다.'], choices: [{ text: '다시 해 본다', next: '__trial' }] };
  runScene('__trial');
}

boot();
