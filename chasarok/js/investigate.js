// 수사 허브, 단서 수첩, 대질 심문
import { data, state, save, test, apply, saveCheckpoint } from './state.js';
import { $, el, esc, show, hideDialog, toast, toastAll, setPortrait } from './ui.js';
import { sfx } from './fx.js';
import { runScene, playLines } from './story.js';

// ---------- 수사 허브 ----------
export async function runHub(id, scene) {
  let h = state.hubs[id];
  if (!h) h = state.hubs[id] = { ap: scene.ap, visited: [], intro: false };
  if (!h.intro) { await playLines(scene.lines); h.intro = true; save(); }
  hideDialog();
  setPortrait(null);

  const panel = $('#hub');
  panel.innerHTML = '';
  const head = el('div', 'hub-head',
    h.ap > 0
      ? `남은 행동력 <span class="ap">${'●'.repeat(h.ap)}${'○'.repeat(Math.max(0, scene.ap - h.ap))}</span> &nbsp; 어디를 살필까?`
      : '날이 저물었다. 이제 관아로 돌아가야 한다.');
  const cards = el('div', 'hub-cards');
  for (const loc of scene.locations.filter(l => test(l.if))) {
    // free: 행동력을 쓰지 않는 활동 (limit 번까지)
    const plays = (h.plays ||= {})[loc.id] || 0;
    const visited = loc.free ? plays >= (loc.limit || 1) : h.visited.includes(loc.id);
    const b = el('button', 'hub-card' + (loc.free ? ' free' : ''),
      `<h3>${esc(loc.name)}</h3><p>${esc(loc.desc)}</p>${loc.free ? `<p class="free-tag">행동력을 쓰지 않음 · 남은 판 ${Math.max(0, (loc.limit || 1) - plays)}</p>` : ''}${visited ? `<p class="done">${loc.free ? '오늘은 그만' : '조사 완료'}</p>` : ''}`);
    b.type = 'button';
    b.disabled = visited || (!loc.free && h.ap <= 0);
    b.onclick = () => {
      if (loc.free) h.plays[loc.id] = plays + 1;
      else { h.ap -= 1; h.visited.push(loc.id); }
      save();
      show(panel, false);
      runScene(loc.next);
    };
    cards.appendChild(b);
  }
  const exit = el('button', 'btn btn-red hub-exit', esc(scene.exitText || '떠난다'));
  exit.type = 'button';
  exit.onclick = () => { show(panel, false); runScene(scene.exit); };
  panel.append(head, cards, exit);
  show(panel);
}

// ---------- 단서 수첩 ----------
// select: true 이면 단서를 골라 돌려준다 (심문의 증거 제시). 닫으면 null.
export function openNotebook({ select = false, title } = {}) {
  const o = $('#notebook');
  const all = Object.entries(data.clues);
  const owned = all.filter(([id]) => state.clues.includes(id));
  const unknown = all.length - owned.length;
  o.innerHTML = '';
  const sheet = el('div', 'sheet');
  sheet.appendChild(el('h2', '', esc(title || (select ? '어떤 증거를 내밀까?' : '단서 수첩'))));
  sheet.appendChild(el('p', 'nb-sub', `모은 단서 ${owned.length}개 · 아직 찾지 못한 단서 ${unknown}개`));
  const list = el('div', 'nb-list');
  return new Promise(resolve => {
    const close = v => { show(o, false); resolve(v); };
    for (const [id, c] of owned) {
      const item = el(select ? 'button' : 'div', 'nb-item',
        `<h4>${esc(c.name)}<span class="tag">${c.kind === 'required' ? '핵심' : c.kind === 'side' ? '외전' : ''}</span></h4><p>${esc(c.desc)}</p>`);
      if (select) { item.type = 'button'; item.onclick = () => close(id); }
      list.appendChild(item);
    }
    if (!select) for (let i = 0; i < unknown; i++) list.appendChild(el('div', 'nb-item unknown', '<h4>???</h4><p>아직 찾지 못한 단서</p>'));
    sheet.appendChild(list);
    const foot = el('div', 'nb-foot');
    const btn = el('button', 'btn', select ? '다시 생각한다' : '닫기');
    btn.type = 'button';
    btn.onclick = () => close(null);
    foot.appendChild(btn);
    sheet.appendChild(foot);
    o.appendChild(sheet);
    show(o);
  });
}

// ---------- 대질 심문 ----------
export async function runTrial(id, scene) {
  saveCheckpoint(); // 실패하면 여기서 다시 할 수 있게
  let trust = scene.trust ?? 3;
  const tc = data.config.trial || {};
  const canHint = state.stats.wis >= (tc.hintMinWis ?? 7) || (tc.hintFlag && state.flags.includes(tc.hintFlag));
  const panel = $('#trial');

  for (const rd of scene.rounds) delete rd._objected;
  const wisFrown = state.stats.wis >= (tc.hintMinWis ?? 7);
  let allFirst = true; // 모든 라운드에서 한 번에 짚고 한 번에 증거를 냈는가

  const loseTrust = async (lines) => {
    trust--;
    allFirst = false;
    toast(`신뢰도 −1 (남은 신뢰도 ${trust})`, true);
    sfx('bad');
    show(panel, false);
    await playLines(lines);
    return trust <= 0;
  };

  for (let r = 0; r < scene.rounds.length; ) {
    const round = scene.rounds[r];
    let hintShown = false;
    // 구절이 있는 라운드는 먼저 거짓 구절을 짚어야 증거를 낼 수 있다
    let objected = round.phrases ? null : -1;
    const isLie = ph => ph.lie === true || (ph.lie && typeof ph.lie === 'object' && test(ph.lie));
    const action = await new Promise(resolve => {
      let timer = null, left = round.timer || 0;
      const stop = () => { clearInterval(timer); window.removeEventListener('keydown', onKey); };
      const onKey = e => {
        const n = Number(e.key);
        if (!panel.hidden && round.phrases && objected === null && n >= 1 && n <= round.phrases.length) { stop(); resolve({ phrase: n - 1 }); }
      };
      const render = () => {
        hideDialog();
        setPortrait(round.speaker);
        const stmt = round.phrases && objected === null
          ? `<div class="t-statement t-phrases">${round.phrases.map((ph, i) =>
              `<button type="button" class="t-ph${wisFrown && isLie(ph) ? ' frown' : ''}" data-i="${i}"><span class="num">${i + 1}</span>${esc(ph.text)}</button>`).join(' ')}</div>
             <div class="t-tip">거짓이라고 생각하는 구절을 짚어 ‘이의’를 건다.${wisFrown ? ' (강림의 눈살이 찌푸려지는 곳이 있다)' : ''}</div>`
          : objected >= 0
            ? `<div class="t-statement">“${round.phrases.map((ph, i) => i === objected ? `<mark>${esc(ph.text)}</mark>` : esc(ph.text)).join(' ')}”</div>`
            : `<div class="t-statement">“${esc(round.statement)}”</div>`;
        panel.innerHTML = `
          <div class="sheet t-sheet">
            <div class="t-round"><span>대질 심문 · ${r + 1} / ${scene.rounds.length}</span>
              ${round.timer && objected === null ? `<span class="t-timer">몰아붙인다! <b>${left}</b>초</span>` : ''}
              <span>신뢰도 <span class="t-trust">${'◆'.repeat(trust)}${'◇'.repeat(Math.max(0, scene.trust - trust))}</span></span></div>
            <div class="t-speaker">${esc(round.speaker || '')}</div>
            ${stmt}
            ${hintShown ? `<div class="t-hint">힌트: ${esc(round.hint)}</div>` : ''}
            <div class="t-buttons">
              ${objected !== null ? '<button class="btn btn-red" type="button" data-a="present">증거 제시</button>' : ''}
              ${canHint && round.hint && !hintShown ? `<button class="btn" type="button" data-a="hint">힌트 (${wisFrown ? '지혜' : '전생의 기억'})</button>` : ''}
            </div>
          </div>`;
        panel.querySelectorAll('.t-buttons button').forEach(b => {
          b.onclick = () => {
            if (b.dataset.a === 'hint') { hintShown = true; render(); }
            else { stop(); resolve({ present: true }); }
          };
        });
        panel.querySelectorAll('.t-ph').forEach(b => { b.onclick = () => { stop(); resolve({ phrase: Number(b.dataset.i) }); }; });
        show(panel);
      };
      render();
      window.addEventListener('keydown', onKey);
      if (round.timer && objected === null) {
        timer = setInterval(() => {
          if (!$('#notebook').hidden) return;
          left--;
          const t = panel.querySelector('.t-timer b');
          if (t) t.textContent = left;
          if (left <= 0) { stop(); resolve({ timeout: true }); }
        }, 1000);
      }
    });

    if (action.timeout) {
      if (await loseTrust([{ speaker: '과양생이 처', text: round.timeoutText || '거보시오, 아무 말도 못 하지 않소!' }])) { hideDialog(); return runScene(scene.lose); }
      continue;
    }
    if (action.phrase !== undefined) {
      const ph = round.phrases[action.phrase];
      if (isLie(ph)) {
        sfx('clang');
        show(panel, false);
        await playLines([{ speaker: '강림', text: `이의 있소! “${ph.text}” — 그 말은 거짓이오.` }]);
        objected = action.phrase;
        round._objected = objected;
      } else {
        if (await loseTrust(ph.wrong || round.wrongPhrase || [{ speaker: '과양생이 처', text: '그게 무슨 트집이오? 그 말에 무슨 잘못이 있단 말이오!' }])) { hideDialog(); return runScene(scene.lose); }
        continue;
      }
    }
    if (round._objected !== undefined) objected = round._objected;

    const target = objected >= 0 ? round.phrases[objected].text : null;
    const clue = await openNotebook({ select: true, title: target ? `“${target}” — 이 말에 맞설 증거는?` : undefined });
    if (!clue) continue;
    show(panel, false);
    await playLines([{ speaker: '강림', text: `이것을 보시오. ‘${data.clues[clue].name}’!` }]);
    if (round.correct.includes(clue)) {
      await playLines(round.success);
      delete round._objected;
      r++;
    } else {
      if (await loseTrust(round.fail)) { delete round._objected; hideDialog(); return runScene(scene.lose); }
    }
  }
  hideDialog();
  if (allFirst && scene.sharp) { toastAll(apply(scene.sharp.effects)); await playLines(scene.sharp.lines); hideDialog(); }
  return runScene(scene.win);
}
