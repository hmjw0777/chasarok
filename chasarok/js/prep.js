// 출전 준비: 수련(수련치로 능력치·기술 강화) + 장터(엽전으로 부적·장비 구입)
import { data, state, save, formula, maxHp, skillLv, skillMax, skillKi, priceOf, karmaTier, karmaName } from './state.js';
import { $, el, esc, show, hideDialog, setPortrait, setImage, renderTop, toast } from './ui.js';
import { runScene, playLines } from './story.js';
import { sfx } from './fx.js';
import { recommendTraining, recommendGear } from './recommend.js';
import { decorateSkillCard, masteryCoach, onMastered } from './mastery.js';

export async function runPrep(id, scene) {
  await playLines(scene.lines);
  hideDialog();
  setPortrait(null);
  const panel = $('#prep');
  const cfg = data.config;
  const g = cfg.growth;

  // 12-21 작성자 요청: 값 인하. statCost 가 배열이면 지금 능력치 값을 번호로 쓴다
  const statCost = v => Array.isArray(g.statCost) ? g.statCost[Math.min(v, g.statCost.length - 1)] : formula(g.statCost, { stat: v });
  const skillCost = sid => (g.skillCostBy?.[sid] || g.skillCost)[skillLv(sid)] ?? null;

  // 초기화 (12-21 작성자 요청 2차): 첫 출전 준비부터 이번까지 수련 · 장터에 쓴 것을 모두 되돌린다.
  // 산 것마다 state.prepLog 에 적어 두고 거꾸로 되돌린다. 부적은 아직 가진 장수만 돌려받는다 (전투에서 쓴 것은 못 돌려받는다)
  const log = e => { (state.prepLog ||= []).push(e); };
  const restore = () => {
    let xp = 0, coin = 0;
    for (const e of (state.prepLog || []).slice().reverse()) {
      if (e.t === 'stat' && state.stats[e.s] > 0) { const before = maxHp(); state.stats[e.s] -= 1; state.hp = Math.max(1, Math.min(state.hp - (before - maxHp()), maxHp())); xp += e.cost; }
      else if (e.t === 'skill' && (state.skillLv[e.sid] || 1) > 1) { state.skillLv[e.sid] -= 1; xp += e.cost; }
      else if (e.t === 'item' && state.items[e.id] > 0) { state.items[e.id] -= 1; coin += e.cost; }
      else if (e.t === 'gear' && state.gear.includes(e.id)) { state.gear = state.gear.filter(x => x !== e.id); coin += e.cost; }
    }
    state.xp += xp; state.coin += coin; state.prepLog = [];
    save(); renderTop();
    return { xp, coin };
  };

  const spend = (kind, amount) => {
    state[kind] -= amount;
    save(); renderTop();
  };

  const MARK = { heal: '回', ward: '退', whip: '鞭', vest: '衣', redbean: '豆', ironrope: '索', wife_robe: '襦' };
  const btn = (label, cls, disabled, onclick) => {
    const b = el('button', 'pp-btn ' + cls, label);
    b.type = 'button'; b.disabled = disabled;
    b.onclick = e => { if (e.detail) e.currentTarget.blur(); onclick(); };   // 단추가 그대로 남으므로, 누른 뒤 스페이스 · 엔터가 한 번 더 사지 않게 한다
    return b;
  };

  // 살 때마다 창을 새로 끼우면 열리는 움직임이 다시 돌아 화면이 깜빡이고 목록도 맨 위로 튄다 (12-22 작성자 지적).
  // 창은 처음 한 번만 끼운다. 그다음은 새로 그린 창(next)과 달라진 글 · 단추만 지금 창(now)에 옮겨 적는다
  const patch = (now, next) => {
    if (now.nodeName !== next.nodeName) return now.replaceWith(next);
    if (now.nodeType === Node.TEXT_NODE) { if (now.data !== next.data) now.data = next.data; return; }
    for (const k of new Set([...now.getAttributeNames(), ...next.getAttributeNames()])) {
      if (!next.hasAttribute(k)) now.removeAttribute(k);
      else if (now.getAttribute(k) !== next.getAttribute(k)) now.setAttribute(k, next.getAttribute(k));
    }
    now.onclick = next.onclick;
    const a = [...now.childNodes], b = [...next.childNodes];
    b.forEach((c, i) => (a[i] ? patch(a[i], c) : now.appendChild(c)));
    a.slice(b.length).forEach(c => c.remove());
  };
  let opened = null;   // 지금 떠 있는 창

  const render = () => {
    // 입문: 제작자 추천 하나씩 (수련치 · 엽전)
    const recT = recommendTraining(sid => skillLv(sid) >= skillMax(sid) || skillCost(sid) == null);
    const recG = scene.market ? recommendGear(cfg.market.gear) : null;
    const recMark = on => (on ? '<span class="rec-badge">제작자 추천</span>' : '');
    const sheet = el('div', 'pp' + (scene.market ? '' : ' no-market'));

    // ----- 머리: 제목과 주머니 -----
    sheet.appendChild(el('header', 'pp-head', `
      <h2>출전 준비</h2><p>떠나기 전에 몸을 다듬고 행장을 꾸린다</p>
      <div class="pp-purse"><span><i>修</i>수련치 <b>${state.xp}</b></span><span><i>錢</i>엽전 <b>${state.coin}</b>냥</span></div>`));

    // ----- 왼쪽: 강림과 호패(능력치) -----
    const left = el('div', 'pp-left');
    const fig = opened ? opened.querySelector('.pp-fig').cloneNode() : el('div', 'pp-fig');   // 강림 그림은 처음 한 번만 읽고 이어 쓴다
    if (!opened) setImage(fig, 'char_gangrim');
    left.appendChild(fig);
    const tag = el('div', 'pp-hopae');
    tag.appendChild(el('div', 'pp-hopae-name', `강림 <small>체력 ${state.hp} / ${maxHp()}</small>`));
    for (const s of ['str', 'wis', 'sin']) {
      const v = state.stats[s];
      const cost = statCost(v);
      const maxed = v >= g.statMax;
      const effect = { str: '공격 · 최대 체력', wis: '수사 · 설득 · 심문 힌트(7↑)', sin: '의례 · 불씨 · 부적' }[s];
      const row = el('div', 'pp-stat');
      row.innerHTML = `<span class="pp-stat-k">${cfg.statNames[s]}</span><b>${v}</b><small>${effect}${recMark(recT === 'stat:' + s)}</small>`;
      if (recT === 'stat:' + s) row.classList.add('rec');
      row.appendChild(btn(maxed ? '최고' : `+1<em>수련치 ${cost}</em>`, 'up', maxed || state.xp < cost, () => {
        spend('xp', cost); log({ t: 'stat', s, cost });
        const before = maxHp();
        state.stats[s] += 1;
        state.hp += maxHp() - before; // 최대 체력이 늘어난 만큼 현재 체력도
        save(); renderTop(); sfx('clang');
        toast(`${cfg.statNames[s]} ${state.stats[s]}`);
        render();
      }));
      tag.appendChild(row);
    }
    left.appendChild(tag);
    sheet.appendChild(left);

    // ----- 가운데: 기술 수련 -----
    const mid = el('section', 'pp-col pp-skills');
    mid.appendChild(el('h3', '', '기술 수련 <small>수련치로 등급을 올린다</small>'));
    for (const sid of state.skills) {
      const sk = cfg.skills[sid];
      const lv = skillLv(sid);
      const cost = skillCost(sid);
      const top = skillMax(sid);
      const maxed = lv >= top || cost == null;
      const next = lv + 1 >= top ? `다음 ${top}등급(극의): 효과 +${Math.round(g.skillPowerPerLv * 200)}%, 기력 −${g.skillKiDiscountAtMax}` : `다음 ${lv + 1}등급: 효과 +${Math.round(g.skillPowerPerLv * lv * 100)}%`;
      const card = el('div', 'pp-skill' + (maxed ? ' maxed' : '') + (recT === 'skill:' + sid ? ' rec' : ''));
      card.innerHTML = `<div class="pp-skill-top"><b>${esc(sk.name)}</b><span class="pp-lv">${'<i class="on"></i>'.repeat(lv)}${'<i></i>'.repeat(top - lv)}</span><span class="pp-ki">기력 ${skillKi(sid)}</span></div>${recMark(recT === 'skill:' + sid)}
        <p>${esc(sk.desc)}</p>${maxed ? '' : `<p class="pp-next">${esc(next)}</p>`}`;
      decorateSkillCard(card, sid, lv);   // 3등급 극의 한 줄
      card.appendChild(btn(maxed ? '최고 등급' : `강화<em>수련치 ${cost}</em>`, 'up', maxed || state.xp < cost, () => {
        spend('xp', cost); log({ t: 'skill', sid, cost });
        state.skillLv[sid] = lv + 1;
        save(); sfx('clang');
        toast(`${sk.name} ${lv + 1}등급`);
        render();
        if (lv + 1 >= top) onMastered(sid);
      }));
      mid.appendChild(card);
    }
    if (!state.skills.length) mid.appendChild(el('p', 'pp-empty', '아직 익힌 기술이 없다.'));
    sheet.appendChild(mid);
    masteryCoach(sheet, state.skills);   // 처음 2등급: 까막이가 극의를 알려 줌

    // ----- 오른쪽: 장터 -----
    if (scene.market) {
      const shop = el('section', 'pp-col pp-shop');
      shop.appendChild(el('h3', '', '장터 <small>엽전으로 부적과 장비를 산다</small>'));
      // 인덕에 따라 값이 달라진다 (두터우면 깎아 주고, 박하면 더 받는다)
      const kt = karmaTier();
      if (kt.priceMul && kt.priceMul !== 1) shop.appendChild(el('p', 'pp-karma ' + kt.id, esc(kt.priceMul < 1
        ? `${karmaName()} ${kt.name} — 장사꾼이 값을 깎아 준다.`
        : `${karmaName()} ${kt.name} — 장사꾼이 눈치를 보며 값을 더 부른다.`)));
      const grid = el('div', 'pp-goods');
      const good = ({ id, name, desc, kind, own, price, base, owned, buy }) => {
        const card = el('div', 'pp-good' + (owned ? ' owned' : '') + (id === recG ? ' rec' : ''));
        card.innerHTML = `<span class="pp-mark">${MARK[id] || name[0]}</span>
          <div class="pp-good-body"><b>${esc(name)}</b>${recMark(id === recG)}<span class="pp-kind">${kind}${own ? ` · ${own}` : ''}</span><p>${esc(desc)}</p></div>`;
        card.appendChild(btn(owned ? '갖춤' : `${price}냥${price !== base ? `<s>${base}</s>` : ''}`, 'buy', owned || state.coin < price, buy));
        grid.appendChild(card);
      };
      for (const { item, price: base } of cfg.market.items) {
        const price = priceOf(base), it = cfg.items[item];
        good({ id: item, name: it.name, desc: it.desc, kind: '부적', own: `${state.items[item] || 0}장`, price, base, buy: () => {
          spend('coin', price); log({ t: 'item', id: item, cost: price });
          state.items[item] = (state.items[item] || 0) + 1;
          save(); renderTop(); sfx('brush');
          render();
        } });
      }
      for (const gid of cfg.market.gear) {
        const gr = cfg.gear[gid], owned = state.gear.includes(gid), price = priceOf(gr.price);
        good({ id: gid, name: gr.name, desc: gr.desc, kind: '장비', price, base: gr.price, owned, buy: () => {
          spend('coin', price); log({ t: 'gear', id: gid, cost: price });
          state.gear.push(gid);
          save(); sfx('clang');
          toast(`장비: ${gr.name}`);
          render();
        } });
      }
      shop.appendChild(grid);
      sheet.appendChild(shop);
    }

    // ----- 아래: 행장과 출정 -----
    const foot = el('footer', 'pp-foot');
    const chips = [...state.gear.map(x => `<span class="pp-chip gear">${esc(cfg.gear[x].name)}</span>`),
      ...Object.entries(state.items).filter(([, n]) => n).map(([k, n]) => `<span class="pp-chip">${esc(cfg.items[k].name)} ${n}</span>`)];
    foot.appendChild(el('div', 'pp-bag', `<span class="pp-bag-k">행장</span>${chips.join('') || '<span class="pp-none">아무것도 챙기지 않았다</span>'}`));
    foot.appendChild(btn('초기화', 'reset', !(state.prepLog || []).length, () => { const r = restore(); sfx('brush'); toast(`첫 출전 준비부터 쓴 것을 되돌렸다 · 수련치 ${r.xp} · 엽전 ${r.coin}냥`); render(); }));
    foot.appendChild(btn('출정한다', 'go', false, () => { sfx('drum'); show(panel, false); runScene(scene.next); }));
    sheet.appendChild(foot);
    if (opened) patch(opened, sheet); else { panel.replaceChildren(sheet); opened = sheet; }
    show(panel);
  };
  render();
}
