// 대질 심문 (🎮⑩): 공초지 위에 증거를 끌어다 댄다
// - 처의 진술이 공초지에 구절로 적힌다. 거짓 구절에 맞는 증거 카드를 대면 붉은 줄이 그어지고, 처가 말을 바꾼다.
// - 마지막 물음에서는 대청 바닥에 붉은 실이 깔리고, 증거를 순서대로 이어 진실을 엮는다 (먹 그림이 번진다).
// - 신뢰도는 향 세 대. 틀린 짝을 대면 향 하나가 꺾인다. 다 꺾이면 실패.
import { data, state, test, apply, saveCheckpoint, rollDie, karmaTier, karmaName } from './state.js';
import { $, esc, show, hideDialog, toast, toastAll, setPortrait, setImage, showRoll } from './ui.js';
import { sfx } from './fx.js';
import { touchText } from './minigame.js';
import { runScene, playLines } from './story.js';

const ROUND_NAMES = ['첫째 물음', '둘째 물음', '셋째 물음', '넷째 물음'];
// 받침에 따라 을/를
const eul = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c <= 11171 && c % 28 ? '을' : '를'); };

// 실 위에 번지는 먹 그림 (작은 SVG)
const INK = {
  flower: `<svg viewBox="0 0 120 80"><path d="M10 70 Q60 60 110 70" class="ink-l"/>${[30, 60, 90].map(x => `<path d="M${x} 68 Q${x - 4} 50 ${x} 36" class="ink-l"/><g transform="translate(${x} 30)">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="5" ry="10" transform="rotate(${a}) translate(0 -8)" class="ink-f"/>`).join('')}<circle r="3" class="ink-r"/></g>`).join('')}</svg>`,
  beads: `<svg viewBox="0 0 120 80"><path d="M14 66 Q60 74 106 66" class="ink-l"/><path d="M40 60 Q48 40 44 22 M60 60 Q64 36 58 16 M80 60 Q76 42 82 24" class="ink-s"/>${[38, 60, 82].map(x => `<circle cx="${x}" cy="56" r="8" class="ink-b"/><circle cx="${x - 3}" cy="53" r="2" class="ink-w"/>`).join('')}</svg>`,
  sons: `<svg viewBox="0 0 120 80">${[34, 60, 86].map(x => `<circle cx="${x}" cy="24" r="7" class="ink-f"/><path d="M${x - 10} 70 L${x - 7} 36 Q${x} 31 ${x + 7} 36 L${x + 10} 70 Z" class="ink-f"/><path d="M${x - 9} 18 L${x + 9} 18 L${x} 9 Z" class="ink-r"/>`).join('')}</svg>`,
  souls: `<svg viewBox="0 0 120 80">${[30, 60, 90].map((x, i) => `<path d="M${x} 72 Q${x - 12} 54 ${x} 40 Q${x + 12} 26 ${x - 2} ${12 + i * 2}" class="ink-s"/><circle cx="${x}" cy="40" r="6" class="ink-g"/>`).join('')}</svg>`
};

export async function runTrial(id, scene) {
  saveCheckpoint(); // 실패하면 여기서 다시 할 수 있게
  const tc = data.config.trial || {};
  const canHint = state.stats.wis >= (tc.hintMinWis ?? 7) || (tc.hintFlag && state.flags.includes(tc.hintFlag));
  const kt = karmaTier();
  const maxTrust = (scene.trust ?? 3) + (kt.trialTrust || 0); // 인덕이 두터우면 향 하나 더 (지켜보는 사람들이 강림 편이다)
  let trust = maxTrust, clean = true, wrongN = 0;
  const panel = $('#trial');
  const cards = state.clues.filter(c => data.clues[c] && !c.startsWith('S')).sort();

  hideDialog(); setPortrait(null);
  panel.innerHTML = `
    <div class="ks-stage">
      <figure class="ks-fig left" data-sp="과양생이 처"><div class="img"></div><figcaption>과양생이 처</figcaption></figure>
      <div class="ks-center">
        <div class="ks-top">
          <span class="ks-round"></span>
          <span class="ks-incwrap" title="신뢰도. 틀린 증거를 대면 향이 하나 꺾인다"><small>신뢰의 향</small><span class="ks-incense"></span></span>
          <button class="btn ks-hintbtn" type="button" hidden>힌트</button>
        </div>
        <div class="ks-hint" hidden></div>
        <div class="ks-paper"><div class="ks-lines"></div></div>
        <div class="ks-thread" hidden></div>
        <div class="ks-do"></div>
      </div>
      <figure class="ks-fig right" data-sp="강림"><div class="img"></div><figcaption>강림</figcaption></figure>
    </div>
    <div class="ks-info"></div>
    <div class="ks-tray"></div>`;
  const q = s => panel.querySelector(s);
  setImage(q('.ks-fig.left .img'), data.config.portraits['과양생이 처']);
  setImage(q('.ks-fig.right .img'), data.config.portraits['강림']);
  const figs = [...panel.querySelectorAll('.ks-fig')];
  const react = (who, cls) => { const f = panel.querySelector(`.ks-fig[data-sp="${who}"]`); if (!f) return; f.classList.remove(cls); void f.offsetWidth; f.classList.add(cls); };
  document.body.classList.add('trial-on');
  const $lines = q('.ks-lines'), $thread = q('.ks-thread'), $do = q('.ks-do'), $tray = q('.ks-tray'), $inc = q('.ks-incense'), $hint = q('.ks-hint'), $hintBtn = q('.ks-hintbtn');

  // ---- 향 ----
  let burn = 1; // 지금 타는 향의 남은 길이 (제한 시간이 있을 때만 줄어든다)
  const drawIncense = () => {
    $inc.innerHTML = Array.from({ length: maxTrust }, (_, i) => {
      const lit = i === trust - 1, alive = i < trust;
      const h = alive ? (lit ? 16 + 40 * burn : 56) : 12;
      return `<i class="stick${alive ? '' : ' broken'}${lit ? ' lit' : ''}" style="height:${h}px"></i>`;
    }).join('');
  };

  // ---- 증거 카드 ----
  let selected = null, onDrop = null;
  $tray.innerHTML = cards.length
    ? cards.map(c => `<button type="button" class="ev" data-c="${c}">${esc(data.clues[c].name)}</button>`).join('')
    : '<p class="ks-empty">내밀 증거가 없다.</p>';
  const $info = q('.ks-info');
  const INFO0 = touchText('증거 카드에 마우스를 올리면 내용이 보인다. 카드를 거짓 진술(또는 실의 빈칸)에 끌어다 댄다.');
  const info = c => { $info.innerHTML = c ? `<b>${esc(data.clues[c].name)}</b> — ${esc(data.clues[c].desc)}` : INFO0; };
  info(selected);
  $tray.querySelectorAll('.ev').forEach(b => { b.onmouseenter = () => info(b.dataset.c); b.onmouseleave = () => info(selected); });
  const selectCard = c => { info(selected === c ? null : c); selected = selected === c ? null : c; $tray.querySelectorAll('.ev').forEach(b => b.classList.toggle('sel', b.dataset.c === selected)); };
  const targetAt = (x, y) => document.elementFromPoint(x, y)?.closest('.ks-target');
  $tray.querySelectorAll('.ev').forEach(card => {
    card.onpointerdown = e => {
      if (panel.classList.contains('talking')) return;
      e.preventDefault();
      const c = card.dataset.c, r = card.getBoundingClientRect();
      const sx = e.clientX, sy = e.clientY;
      let ghost = null, over = null;
      const move = ev => {
        if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) {
          ghost = card.cloneNode(true); ghost.className = 'ev ev-ghost';
          Object.assign(ghost.style, { width: r.width + 'px', height: r.height + 'px' });
          document.body.appendChild(ghost); card.classList.add('lifted');
        }
        if (!ghost) return;
        ghost.style.left = ev.clientX - r.width / 2 + 'px'; ghost.style.top = ev.clientY - r.height / 2 + 'px';
        const t = targetAt(ev.clientX, ev.clientY);
        if (t !== over) { over?.classList.remove('over'); over = t; over?.classList.add('over'); }
      };
      const up = ev => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        card.classList.remove('lifted'); over?.classList.remove('over');
        if (!ghost) { selectCard(c); return; }
        ghost.remove();
        const t = targetAt(ev.clientX, ev.clientY);
        if (t && onDrop) onDrop(c, t);
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    };
  });
  panel.addEventListener('click', e => {
    const t = e.target.closest('.ks-target');
    if (!t || panel.classList.contains('talking')) return;
    if (selected) { const c = selected; selectCard(null); onDrop?.(c, t); }
    else { toast('아래 증거 카드를 이 자리에 끌어다 대시오. (카드를 누른 뒤 여기를 눌러도 된다)'); $tray.classList.remove('pulse'); void $tray.offsetWidth; $tray.classList.add('pulse'); }
  });

  // ---- 대사 (공초지는 뒤에 남겨 둔다) ----
  const talk = async lines => {
    panel.classList.add('talking'); document.body.classList.add('trial-talk');
    for (const l of lines || []) {
      if (l.if && !test(l.if)) continue;
      figs.forEach(f => f.classList.toggle('speaking', f.dataset.sp === l.speaker));
      if (l.react) react('과양생이 처', l.react);   // 장면 데이터에서 처의 몸짓을 정한다 (예: 주저앉기)
      await playLines([l]);
    }
    figs.forEach(f => f.classList.remove('speaking'));
    hideDialog(); setPortrait(null);
    panel.classList.remove('talking'); document.body.classList.remove('trial-talk');
  };
  const byCard = (lines, c) => (lines || []).filter(l => !l.card || [].concat(l.card).includes(c));
  const loseTrust = async lines => {
    trust--; clean = false; burn = 1; drawIncense();
    if (!$hintBtn.hidden) { $hintBtn.classList.remove('nudge'); void $hintBtn.offsetWidth; $hintBtn.classList.add('nudge'); }
    sfx('bad'); toast(`향 하나가 꺾였다 (남은 향 ${trust})`, true);
    panel.classList.add('shake'); setTimeout(() => panel.classList.remove('shake'), 400); react('과양생이 처', 'smug');
    await talk(lines);
    return trust <= 0;
  };
  // ---- 단계별 힌트: 누를 때마다 한 단계씩 (향은 꺾지 않지만 '깔끔한 심문'은 놓친다) ----
  // 지혜 7 이상 · 전생의 기억이면 첫 단계는 공짜로 바로 보인다
  let hintT = null;
  const owns = list => (list || []).filter(c => cards.includes(c));
  const clearGlow = () => $tray.querySelectorAll('.ev').forEach(b => b.classList.remove('hintglow'));
  const glow = list => { clearGlow(); $tray.querySelectorAll('.ev').forEach(b => b.classList.toggle('hintglow', list.includes(b.dataset.c))); };
  const showHint = () => {
    const h = hintT, lv = h.level;
    const parts = [];
    if (h.kind === 'step') {
      if (lv >= 1) {
        h.phEl?.classList.add('suspect');
        parts.push(`수상한 구절: “${h.ph.text}”`);
        parts.push(h.have ? (h.ph.hint || '이 구절을 무너뜨릴 증거가 수첩에 있다.') : '이 진술을 깰 증거를 지니고 있지 않다. 아래 ‘추리로 몰아붙인다’를 써라.');
      }
      if (lv >= 2) { glow(owns(h.ph.correct)); parts.push('빛나는 카드를 대 보라.'); }
    } else {
      if (lv >= 1) parts.push(h.have ? (h.slot.hint || '이 자리에 이어질 증거가 수첩에 있다.') : '이 자리에 이을 증거를 지니고 있지 않다. ‘추리로 잇는다’를 써라.');
      if (lv >= 2) { glow(owns(h.slot.best.concat(h.slot.ok))); parts.push('빛나는 카드를 이어 보라.'); }
    }
    $hint.innerHTML = parts.map(t => `<div>${esc(t)}</div>`).join('');
    $hint.hidden = !parts.length;
    $hintBtn.hidden = lv >= h.max;
    $hintBtn.classList.remove('nudge');
    $hintBtn.textContent = lv ? `힌트 더 보기 (${lv} / ${h.max})` : `힌트 (0 / ${h.max})`;
  };
  const setHint = t => {
    clearGlow(); panel.querySelectorAll('.ks-ph.suspect').forEach(e => e.classList.remove('suspect'));
    hintT = t;
    if (!t) { $hint.hidden = true; $hintBtn.hidden = true; return; }
    t.level = canHint ? 1 : 0; t.free = t.level;
    showHint();
  };
  $hintBtn.onclick = () => {
    if (!hintT || panel.classList.contains('talking')) return;
    hintT.level++; if (hintT.level > hintT.free) clean = false;
    sfx('brush'); showHint();
  };

  // ---- 증거가 없으면 추리로: 지혜 주사위 ----
  const reasonDc = tc.reasonDc ?? 10;
  const reasonRoll = async title => {
    const roll = rollDie(data.config.check.die), v = state.stats.wis;
    const ok = roll + v >= reasonDc;
    await showRoll({ title, statName: data.config.statNames.wis, statKey: 'wis', statValue: v, roll, dc: reasonDc, success: ok });
    return ok;
  };
  const reasonTag = `(주사위를 굴려 성공 시도 · ${data.config.statNames.wis} ${reasonDc})`;

  const wrongLine = () => { const w = scene.wrong || [{ speaker: '과양생이 처', text: '그게 무슨 증거요?' }]; return [w[wrongN++ % w.length]]; };

  // ---- 진술 한 단계: 거짓 구절에 맞는 증거를 댈 때까지 ----
  const runStep = (round, step, lineEl) => new Promise(resolve => {
    $do.textContent = '거짓 진술에, 그 말을 무너뜨릴 증거를 끌어다 댄다.';
    // 문장 전체가 과녁이다. 어느 구절의 거짓이든, 그 구절을 무너뜨리는 증거면 맞는다.
    const fits = c => step.phrases.find(p => p.correct && p.correct.includes(c));
    let left = step.timer || 0, busy = false;
    burn = 1; drawIncense();
    const timer = left ? setInterval(async () => {
      if (busy || panel.classList.contains('talking') || !$('#notebook').hidden || !$('#dice').hidden) return;
      left -= 0.25; burn = Math.max(0, left / step.timer); drawIncense();
      if (left <= 0) {
        busy = true; sfx('alert');
        if (await loseTrust([{ speaker: round.speaker, text: step.timeoutText || '거보시오, 아무 말도 못 하지 않소!' }])) { clearInterval(timer); return resolve(null); }
        left = step.timer; burn = 1; drawIncense(); busy = false;
      }
    }, 250) : null;
    if (left) $do.textContent += ' 향이 빨리 탄다. 서둘러라!';
    const phEls = [...lineEl.querySelectorAll('.ks-ph')];
    const lies = step.phrases.filter(p => p.correct);
    const have = lies.find(p => owns(p.correct).length);
    const target = have || lies[0];
    setHint({ kind: 'step', ph: target, phEl: phEls[step.phrases.indexOf(target)], have: !!have, max: have ? 2 : 1 });
    const breakWith = async (ph, name) => {
      clearInterval(timer); onDrop = null; setHint(null);
      sfx('clang');
      const t = lineEl.querySelector('.ks-say');
      phEls.forEach((el, i) => el.classList.toggle('struck', step.phrases[i] === ph)); t.classList.add('broken'); t.classList.remove('ks-target'); // 무너뜨린 줄은 더 이상 대는 곳이 아니다 (예전엔 여기 대도 지금 진술로 판정돼 향이 꺾였다) t.insertAdjacentHTML('beforeend', `<em class="ks-seal">${esc(name)}</em>`); react('과양생이 처', 'hit');
      lineEl.classList.add('done');
    };
    if (!have) {
      const rb = document.createElement('button');
      rb.type = 'button'; rb.className = 'btn ks-reason ks-reason-step';
      rb.innerHTML = `추리로 몰아붙인다 <span class="check dice">${esc(reasonTag)}</span>`;
      rb.onclick = async () => {
        if (busy || panel.classList.contains('talking')) return;
        busy = true;
        if (await reasonRoll(`증거 없이 추리로 몰아붙인다 — “${target.text}”`)) {
          rb.remove(); await breakWith(target, '강림의 추리');
          await talk([{ speaker: '강림', text: `증거는 없으나 이치는 있소. “${target.text}” — 그 말은 앞뒤가 맞지 않소!` }]);
          return resolve('reason');
        }
        clean = false;
        if (await loseTrust([{ speaker: round.speaker, text: '말만 번지르르하구려! 증거를 대시오, 증거를!' }])) { clearInterval(timer); rb.remove(); return resolve(null); }
        busy = false;
      };
      $do.appendChild(rb);
    }
    onDrop = async (c, t) => {
      if (busy || t.dataset.kind !== 'say') return;
      const ph = fits(c);
      busy = true;
      if (ph) {
        $do.querySelector('.ks-reason-step')?.remove();
        await breakWith(ph, data.clues[c].name);
        await talk([{ speaker: '강림', text: `이의 있소! “${ph.text}” — 이 ‘${data.clues[c].name}’${eul(data.clues[c].name).slice(-1)} 보시오.` }]);
        return resolve(c);
      }
      if (await loseTrust(wrongLine())) { clearInterval(timer); return resolve(null); }
      busy = false;
    };
  });

  // ---- 붉은 실: 증거를 순서대로 이어 진실을 엮는다 ----
  const runThread = th => new Promise(resolve => {
    $thread.hidden = false; q('.ks-paper').classList.add('small');
    let at = 0;
    const render = () => {
      $thread.innerHTML = `<svg class="ks-cord" viewBox="0 0 1000 20" preserveAspectRatio="none"><path d="M0 10 Q250 2 500 10 T1000 10"/></svg>` +
        th.slots.map((s, i) => `
          <div class="ks-slot${i < at ? ' filled' : i === at ? ' active ks-target' : ''}" data-kind="slot" data-i="${i}">
            <div class="ks-ink">${i < at ? INK[s.ink] || '' : ''}</div>
            <div class="ks-ask">${i < at ? esc(s.tell) : esc(s.ask)}</div>
            ${i < at ? `<em class="ks-seal">${esc(s.used)}</em>` : ''}
          </div>`).join('');
      $do.textContent = at < th.slots.length ? `실의 ${at + 1}번째 자리: “${th.slots[at].ask}” 에 맞는 증거를 이어 놓는다.` : '';
      let rb = null;
      if (at < th.slots.length && !th.slots[at].best.concat(th.slots[at].ok).some(c => cards.includes(c))) {
        rb = document.createElement('button');
        rb.type = 'button'; rb.className = 'btn ks-reason ks-reason-step';
        rb.innerHTML = `추리로 잇는다 <span class="check dice">${esc(reasonTag)}</span>`;
        $do.appendChild(rb);
      }
      if (rb) rb.onclick = async e => {
        e.stopPropagation();
        if (busy) return;
        const s = th.slots[at];
        busy = true;
        if (await reasonRoll(`증거 없이 추리로 잇는다 — “${s.ask}”`)) {
          await talk([{ speaker: '강림', text: '증거는 없으나…… 이치로 따지면 이렇게밖에 이어지지 않소.' }]);
          s.used = '강림의 추리'; at++; sfx('brush'); render(); busy = false;
          if (at >= th.slots.length) { onDrop = null; resolve(true); }
          return;
        }
        clean = false;
        if (await loseTrust([{ speaker: '과양생이 처', text: '억지요! 그런 걸 누가 믿겠소!' }])) return resolve(false);
        busy = false;
      };
      if (at < th.slots.length) { const sl = th.slots[at], hv = owns(sl.best.concat(sl.ok)).length > 0; setHint({ kind: 'slot', slot: sl, have: hv, max: hv ? 2 : 1 }); } else setHint(null);
    };
    render();
    let busy = false;
    onDrop = async (c, t) => {
      if (busy || t.dataset.kind !== 'slot' || Number(t.dataset.i) !== at) return;
      const s = th.slots[at];
      busy = true;
      if (s.best.includes(c) || s.ok.includes(c)) {
        if (!s.best.includes(c)) { clean = false; toast('이어지긴 하나, 조금 억지스럽다.'); }
        s.used = data.clues[c].name; at++; sfx('brush'); render();
        if (at >= th.slots.length) { onDrop = null; return resolve(true); }
      } else if (await loseTrust(scene.threadWrong || wrongLine())) return resolve(false);
      busy = false;
    };
  });

  // ---- 진행 ----
  const lose = () => { document.body.classList.remove('trial-on'); onDrop = null; panel.classList.remove('talking'); document.body.classList.remove('trial-talk'); show(panel, false); hideDialog(); return runScene(scene.lose); };
  drawIncense();
  show(panel);
  if (kt.trialTrust) toast(`${karmaName()} ${kt.name} — 마당에 모인 사람들이 강림 편이다. 신뢰의 향이 하나 더 탄다.`);
  for (let r = 0; r < scene.rounds.length; r++) {
    const round = scene.rounds[r];
    q('.ks-round').textContent = `대질 심문 · ${ROUND_NAMES[r] || `${r + 1}번째 물음`} (${r + 1} / ${scene.rounds.length})`;
    $lines.innerHTML = ''; $thread.hidden = true; $thread.innerHTML = ''; q('.ks-paper').classList.remove('small');
    setHint(null);
    sfx('brush');
    for (const step of round.steps) {
      const lineEl = document.createElement('div');
      lineEl.className = 'ks-line';
      lineEl.innerHTML = `<span class="ks-who">${esc(round.speaker)}</span>` +
        `<span class="ks-say ks-target" data-kind="say">${step.phrases.map(p => `<span class="ks-ph">${esc(p.text)}</span>`).join(' ')}</span>`;
      $lines.querySelectorAll('.ks-line').forEach(l => l.classList.add('old'));
      $lines.appendChild(lineEl);
      sfx('brush');
      const c = await runStep(round, step, lineEl);
      if (!c) return lose();
      await talk(byCard(step.success, c));
    }
    if (round.thread) {
      await talk(round.thread.intro);
      $lines.querySelectorAll('.ks-line').forEach(l => l.classList.add('old'));
      if (!(await runThread(round.thread))) return lose();
      $do.textContent = ''; setHint(null);
      sfx('success');
      await talk(round.thread.success);
    }
  }
  onDrop = null; document.body.classList.remove('trial-on');
  show(panel, false); hideDialog();
  if (clean && scene.sharp) { toastAll(apply(scene.sharp.effects)); await playLines(scene.sharp.lines); hideDialog(); }
  return runScene(scene.win);
}
