// 출전 준비: 수련(수련치로 능력치·기술 강화) + 장터(엽전으로 부적·장비 구입)
import { data, state, save, formula, maxHp, skillLv, skillKi, priceOf, karmaTier, karmaName } from './state.js';
import { $, el, esc, show, hideDialog, setPortrait, renderTop, toast } from './ui.js';
import { runScene, playLines } from './story.js';
import { sfx } from './fx.js';

export async function runPrep(id, scene) {
  await playLines(scene.lines);
  hideDialog();
  setPortrait(null);
  const panel = $('#prep');
  const cfg = data.config;
  const g = cfg.growth;

  const statCost = v => formula(g.statCost, { stat: v });
  const skillCost = sid => g.skillCost[skillLv(sid)] ?? null;

  const spend = (kind, amount) => {
    state[kind] -= amount;
    save(); renderTop();
  };

  const render = () => {
    panel.innerHTML = '';
    const sheet = el('div', 'sheet prep-sheet');
    sheet.appendChild(el('div', 'prep-head', `
      <h2>출전 준비</h2>
      <div class="purse"><span>수련치 <b>${state.xp}</b></span><span>엽전 <b>${state.coin}</b>냥</span></div>`));

    const cols = el('div', 'prep-cols' + (scene.market ? '' : ' single'));

    // ----- 수련 -----
    const train = el('div', 'prep-col');
    train.appendChild(el('h3', '', '수련 <small>수련치로 몸과 기술을 다듬는다</small>'));
    for (const s of ['str', 'wis', 'sin']) {
      const v = state.stats[s];
      const cost = statCost(v);
      const maxed = v >= g.statMax;
      const row = el('div', 'prep-row');
      const effect = { str: `공격·체력 (최대 체력 ${maxHp()})`, wis: '수사·설득 판정, 심문 힌트(7 이상)', sin: '의례 판정, 불씨·부적 효과' }[s];
      row.innerHTML = `<div><b>${cfg.statNames[s]} ${v}</b><small>${effect}</small></div>`;
      const b = el('button', 'btn', maxed ? '최고' : `+1 (수련치 ${cost})`);
      b.type = 'button';
      b.disabled = maxed || state.xp < cost;
      b.onclick = () => {
        spend('xp', cost);
        const before = maxHp();
        state.stats[s] += 1;
        state.hp += maxHp() - before; // 최대 체력이 늘어난 만큼 현재 체력도
        save(); renderTop(); sfx('clang');
        toast(`${cfg.statNames[s]} ${state.stats[s]}`);
        render();
      };
      row.appendChild(b);
      train.appendChild(row);
    }
    for (const sid of state.skills) {
      const sk = cfg.skills[sid];
      const lv = skillLv(sid);
      const cost = skillCost(sid);
      const maxed = lv >= g.skillMaxLv || cost == null;
      const row = el('div', 'prep-row');
      const next = lv + 1 >= g.skillMaxLv ? ` → 3등급: 효과 +${Math.round(g.skillPowerPerLv * 200)}%, 기력 −${g.skillKiDiscountAtMax}` : ` → ${lv + 1}등급: 효과 +${Math.round(g.skillPowerPerLv * lv * 100)}%`;
      row.innerHTML = `<div><b>${esc(sk.name)} ${'★'.repeat(lv)}${'☆'.repeat(g.skillMaxLv - lv)}</b><small>기력 ${skillKi(sid)} · ${esc(sk.desc)}${maxed ? '' : esc(next)}</small></div>`;
      const b = el('button', 'btn', maxed ? '최고' : `강화 (수련치 ${cost})`);
      b.type = 'button';
      b.disabled = maxed || state.xp < cost;
      b.onclick = () => {
        spend('xp', cost);
        state.skillLv[sid] = lv + 1;
        save(); sfx('clang');
        toast(`${sk.name} ${lv + 1}등급`);
        render();
      };
      row.appendChild(b);
      train.appendChild(row);
    }
    cols.appendChild(train);

    // ----- 장터 -----
    if (scene.market) {
      const shop = el('div', 'prep-col');
      shop.appendChild(el('h3', '', '장터 <small>엽전으로 부적과 장비를 산다</small>'));
      // 인덕에 따라 값이 달라진다 (두터우면 깎아 주고, 박하면 더 받는다)
      const kt = karmaTier();
      if (kt.priceMul && kt.priceMul !== 1) shop.appendChild(el('p', 'prep-karma ' + kt.id, esc(kt.priceMul < 1
        ? `${karmaName()} ${kt.name} — 장사꾼이 값을 깎아 준다.`
        : `${karmaName()} ${kt.name} — 장사꾼이 눈치를 보며 값을 더 부른다.`)));
      for (const { item, price: base } of cfg.market.items) {
        const price = priceOf(base);
        const it = cfg.items[item];
        const row = el('div', 'prep-row');
        row.innerHTML = `<div><b>${esc(it.name)}</b> <span class="own">가진 것 ${state.items[item] || 0}</span><small>${esc(it.desc)}</small></div>`;
        const b = el('button', 'btn', `사기 (${price}냥)` + (price !== base ? ` <s>${base}</s>` : ''));
        b.type = 'button';
        b.disabled = state.coin < price;
        b.onclick = () => {
          spend('coin', price);
          state.items[item] = (state.items[item] || 0) + 1;
          save(); renderTop(); sfx('brush');
          render();
        };
        row.appendChild(b);
        shop.appendChild(row);
      }
      for (const gid of cfg.market.gear) {
        const gr = cfg.gear[gid];
        const owned = state.gear.includes(gid);
        const gp = priceOf(gr.price);
        const row = el('div', 'prep-row' + (owned ? ' owned' : ''));
        row.innerHTML = `<div><b>${esc(gr.name)}</b> <span class="own">장비</span><small>${esc(gr.desc)}</small></div>`;
        const b = el('button', 'btn', owned ? '갖춤' : `사기 (${gp}냥)` + (gp !== gr.price ? ` <s>${gr.price}</s>` : ''));
        b.type = 'button';
        b.disabled = owned || state.coin < gp;
        b.onclick = () => {
          spend('coin', gp);
          state.gear.push(gid);
          save(); sfx('clang');
          toast(`장비: ${gr.name}`);
          render();
        };
        row.appendChild(b);
        shop.appendChild(row);
      }
      cols.appendChild(shop);
    }
    sheet.appendChild(cols);

    const foot = el('div', 'prep-foot');
    const gearNames = state.gear.map(x => cfg.gear[x].name).join(', ') || '없음';
    foot.appendChild(el('div', 'prep-bag', `장비: ${esc(gearNames)} · 부적: ${Object.entries(state.items).filter(([, n]) => n).map(([k, n]) => `${esc(cfg.items[k].name)} ${n}`).join(', ') || '없음'}`));
    const done = el('button', 'btn btn-red', '준비를 마친다');
    done.type = 'button';
    done.onclick = () => { sfx('brush'); show(panel, false); runScene(scene.next); };
    foot.appendChild(done);
    sheet.appendChild(foot);
    panel.appendChild(sheet);
    show(panel);
  };
  render();
}
