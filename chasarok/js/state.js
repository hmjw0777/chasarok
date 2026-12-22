// 게임 데이터(읽기 전용)와 진행 상태(저장 대상), 조건·효과·수식 처리
const SAVE_KEY = 'chasarok_save_v1';
const GALLERY_KEY = 'chasarok_gallery_v1';

export const data = { config: null, scenes: {}, start: null, clues: {}, enemies: {}, endings: {} };
export let state = null;

// ---------- 데이터 불러오기 ----------
async function getJson(path) {
  const res = await fetch(path, { cache: 'no-store' });
  if (!res.ok) throw new Error(`${path} 을(를) 불러오지 못했습니다 (${res.status})`);
  return res.json();
}

export async function loadData() {
  data.config = await getJson('data/config.json');
  const f = data.config.dataFiles;
  const [scenes, clues, enemies, endings] = await Promise.all([
    getJson(f.scenes), getJson(f.clues), getJson(f.enemies), getJson(f.endings)
  ]);
  data.start = scenes.start;
  Object.assign(data.scenes, scenes.scenes);
  Object.assign(data.clues, clues);
  Object.assign(data.enemies, enemies);
  Object.assign(data.endings, endings);
  // 확장 파일: 본편 위에 덮어쓴다
  for (const path of data.config.extensions || []) {
    const ext = await getJson(path);
    for (const key of ['scenes', 'clues', 'enemies', 'endings']) Object.assign(data[key], ext[key] || {});
  }
  for (const k of Object.keys(data.enemies)) if (k.startsWith('_')) delete data.enemies[k];
}

// ---------- 회차 기록 (게임을 새로 시작해도 남는 것) ----------
const META_KEY = 'chasarok_meta_v1';
export function meta() {
  let m;
  try { m = JSON.parse(localStorage.getItem(META_KEY)); } catch { m = null; }
  m = m || { plays: 0, endings: [], seen: [] };
  // 예전 엔딩 도감 기록 옮기기
  try { for (const e of JSON.parse(localStorage.getItem(GALLERY_KEY)) || []) if (!m.endings.includes(e)) m.endings.push(e); } catch { /* 없음 */ }
  // 예전 회차 초기화가 shown 을 남긴 기록 바로잡기: 지금 가진 결말만 펼친 것으로 친다
  if (Array.isArray(m.shown)) m.shown = m.shown.filter(id => m.endings.includes(id));
  return m;
}
export function saveMeta(m) { localStorage.setItem(META_KEY, JSON.stringify(m)); }
export function markSeen(sceneId) {
  const m = meta();
  if (!m.seen.includes(sceneId)) { m.seen.push(sceneId); saveMeta(m); }
}
export function wasSeen(sceneId) { return meta().seen.includes(sceneId); }

// 엔딩마다 다음 회차에 주는 보상 (config.rewards)
export function activeRewards() {
  const m = meta();
  // 12-17 '보통' 결말은 '산'으로 합쳤다: 예전에 보통을 본 기록도 산의 보상을 받는다
  const seen = m.endings.includes('normal') ? [...m.endings, 'scatter'] : m.endings;
  return Object.entries(data.config.rewards || {}).filter(([id]) => seen.includes(id)).map(([id, r]) => ({ id, ...r }));
}

// ---------- 상태 ----------
export function newGame() {
  let old; try { old = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { /* 없음 */ }
  if (old?.retried) addPlays(1);   // 결말을 보고 '심문 다시 하기'로 잇던 이야기를 접고 새로 시작한다: 그 이야기를 이때 한 회차로 센다
  const s = data.config.start;
  state = {
    scene: data.start,
    stats: { ...s.stats },
    karma: s.karma,
    hp: 0,
    skills: [...s.skills],
    skillLv: Object.fromEntries(s.skills.map(k => [k, 1])),
    items: { ...s.items },
    coin: s.coin || 0,
    xp: s.xp || 0,
    gear: [],
    clues: [],
    flags: [],
    hubs: {},
    cycle: meta().plays          // 몇 번째 회차인가 (0 = 첫 회차)
  };
  for (const r of activeRewards()) apply(r.start);
  state.hp = maxHp();
  save();
  return state;
}

export function save() { if (state) localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
export function hasSave() { return !!localStorage.getItem(SAVE_KEY); }
export function loadSave() {
  try { state = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { state = null; }
  if (state && !data.scenes[state.scene]) state = null; // 장면 ID가 바뀐 옛 저장은 버린다
  if (state) { // 예전 저장에 없던 항목 채우기
    state.skillLv ||= Object.fromEntries(state.skills.map(k => [k, 1]));
    state.coin ??= 0; state.xp ??= 0; state.gear ||= []; state.cycle ??= 0;
  }
  return state;
}
export function clearSave() { localStorage.removeItem(SAVE_KEY); }

// 체크포인트: 심문 직전 상태를 따로 보관해, 심문에 실패하면 그 자리에서 다시 할 수 있게 한다
const CHECK_KEY = 'chasarok_checkpoint_v1';
export function saveCheckpoint() { if (state) localStorage.setItem(CHECK_KEY, JSON.stringify(state)); }
export function hasCheckpoint() { return !!localStorage.getItem(CHECK_KEY); }
export function loadCheckpoint() {
  try { state = JSON.parse(localStorage.getItem(CHECK_KEY)); } catch { state = null; }
  return state;
}
export function clearCheckpoint() { localStorage.removeItem(CHECK_KEY); }

export function gallery() { return meta().endings; }
export function unlockEnding(id) {
  const m = meta();
  if (!m.endings.includes(id)) m.endings.push(id);
  m.plays += 1;
  saveMeta(m);
}
// 한 이야기는 결말을 몇 번 보아도 한 회차다 (12-22 작성자 요청). '심문 다시 하기'는 같은 이야기를 잇는 것이니 결말에서 올린 회차를 되돌린다 (본 결말과 보상은 남는다)
const addPlays = n => { const m = meta(); m.plays = Math.max(0, m.plays + n); saveMeta(m); };
export function retryTrial() { loadCheckpoint(); state.retried = true; save(); addPlays(-1); }

// ---------- 수식: "30 + str * 3", "sin * 3 + d6" ----------
export function rollDie(n) { return 1 + Math.floor(Math.random() * n); }

export function formula(expr, extra = {}) {
  if (typeof expr === 'number') return expr;
  const vars = { ...state.stats, karma: state.karma, ...extra };
  const tokens = String(expr).match(/d\d+|\d+(?:\.\d+)?|[a-zA-Z_]+|[+\-*/()]/g) || [];
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];
  function factor() {
    const t = next();
    if (t === '(') { const v = sum(); next(); return v; }
    if (t === '-') return -factor();
    if (/^d\d+$/.test(t)) return rollDie(Number(t.slice(1)));
    if (/^\d/.test(t)) return Number(t);
    if (t in vars) return Number(vars[t]);
    console.warn('알 수 없는 수식 항목:', t, 'in', expr);
    return 0;
  }
  function product() {
    let v = factor();
    while (peek() === '*' || peek() === '/') { const op = next(); const r = factor(); v = op === '*' ? v * r : v / r; }
    return v;
  }
  function sum() {
    let v = product();
    while (peek() === '+' || peek() === '-') { const op = next(); const r = product(); v = op === '+' ? v + r : v - r; }
    return v;
  }
  return Math.round(sum());
}

export function maxHp() { return formula(data.config.player.maxHp); }

// ---------- 조건 ----------
export function test(cond) {
  if (!cond) return true;
  for (const [k, v] of Object.entries(cond)) {
    let ok = true;
    switch (k) {
      case 'flag': ok = state.flags.includes(v); break;
      case 'notFlag': ok = !state.flags.includes(v); break;
      case 'clue': ok = state.clues.includes(v); break;
      case 'notClue': ok = !state.clues.includes(v); break;
      case 'karmaMin': ok = state.karma >= v; break;
      case 'karmaMax': ok = state.karma <= v; break;
      case 'skill': ok = state.skills.includes(v); break;
      case 'stat': ok = Object.entries(v).every(([s, n]) => state.stats[s] >= n); break;
      case 'clueCount': ok = v.of.filter(c => state.clues.includes(c)).length >= v.min; break;
      case 'cycle': ok = (state.cycle || 0) >= v; break;           // 2회차 이상이면 { "cycle": 1 }
      case 'ending': ok = meta().endings.includes(v); break;        // 그 엔딩을 본 적이 있다
      case 'coinMin': ok = (state.coin || 0) >= v; break;
      case 'gear': ok = (state.gear || []).includes(v); break;
      case 'any': ok = v.some(test); break;
      case 'all': ok = v.every(test); break;
      case 'not': ok = !test(v); break;                             // 조건을 뒤집는다
      default: console.warn('알 수 없는 조건:', k);
    }
    if (!ok) return false;
  }
  return true;
}

// ---------- 효과 ----------
const clamp = (n, [lo, hi]) => Math.max(lo, Math.min(hi, n));
const asList = v => (Array.isArray(v) ? v : [v]);

// 효과를 적용하고 화면에 띄울 알림 목록을 돌려준다
export function apply(effects) {
  const notes = [];
  if (!effects) return notes;
  const cfg = data.config;
  if (effects.setStats) Object.assign(state.stats, effects.setStats);
  for (const s of ['str', 'wis', 'sin']) {
    if (effects[s]) {
      state.stats[s] = clamp(state.stats[s] + effects[s], cfg.statRange);
      notes.push({ text: `${cfg.statNames[s]} ${effects[s] > 0 ? '+' : ''}${effects[s]}`, bad: effects[s] < 0 });
    }
  }
  if (effects.karma) {
    const before = karmaTier();
    state.karma = clamp(state.karma + effects.karma, cfg.karmaRange);
    notes.push({ text: `${karmaName()} ${effects.karma > 0 ? '+' : ''}${effects.karma}`, bad: effects.karma < 0 });
    const after = karmaTier();
    if (after.id !== before.id) {
      // 등급이 바뀌면 무엇이 달라지는지 알린다 (보통으로 돌아오면 붙던 것이 사라진다)
      const msg = after.id === 'mid' ? `${karmaName()} 보통 — ${before.name}에 붙던 것이 사라졌다` : `${karmaName()} ${after.name} — ${after.desc}`;
      const flavor = after.up || after.down || '';
      notes.push({ text: flavor ? `${flavor} ${msg}` : msg, bad: after.id === 'low' || before.id === 'high' });
    }
  }
  if (effects.heal === 'full') state.hp = maxHp();
  if (effects.hp) {
    state.hp = Math.max(1, Math.min(maxHp(), state.hp + effects.hp));
    notes.push({ text: `체력 ${effects.hp > 0 ? '+' : ''}${effects.hp}`, bad: effects.hp < 0 });
  }
  state.hp = Math.min(state.hp, maxHp());
  if (effects.clue) {
    for (const c of asList(effects.clue)) {
      if (!state.clues.includes(c)) { state.clues.push(c); notes.push({ text: `단서 획득: ${data.clues[c]?.name ?? c}` }); }
    }
  }
  if (effects.flag) for (const f of asList(effects.flag)) if (!state.flags.includes(f)) state.flags.push(f);
  if (effects.coin) {
    state.coin = Math.max(0, (state.coin || 0) + effects.coin);
    notes.push({ text: `엽전 ${effects.coin > 0 ? '+' : ''}${effects.coin}냥`, bad: effects.coin < 0 });
  }
  if (effects.xp) {
    state.xp = Math.max(0, (state.xp || 0) + effects.xp);
    notes.push({ text: `수련치 +${effects.xp}` });
  }
  if (effects.gear && !state.gear.includes(effects.gear)) {
    state.gear.push(effects.gear);
    notes.push({ text: `장비: ${cfg.gear?.[effects.gear]?.name ?? effects.gear}` });
  }
  if (effects.skill && !state.skills.includes(effects.skill)) {
    state.skillLv ||= {};
    state.skillLv[effects.skill] = 1;
    state.skills.push(effects.skill);
    notes.push({ text: `기술 습득: ${cfg.skills[effects.skill]?.name ?? effects.skill}` });
  }
  if (effects.items) {
    for (const [id, n] of Object.entries(effects.items)) {
      state.items[id] = Math.max(0, (state.items[id] || 0) + n);
      notes.push({ text: `${cfg.items[id]?.name ?? id} ${n > 0 ? '+' : ''}${n}`, bad: n < 0 });
    }
  }
  return notes;
}

// ---------- 인덕 (내부 이름 karma): 등급에 따라 이득 · 손해 ----------
export function karmaName() { return data.config.karmaSystem?.name || '인덕'; }
export function karmaTier(k = state?.karma ?? 0) {
  const tiers = data.config.karmaSystem?.tiers || [];
  return tiers.find(t => (t.min != null && k >= t.min) || (t.max != null && k <= t.max)) || tiers.find(t => t.id === 'mid') || { id: 'mid', name: '보통', desc: '' };
}
// 장터 값: 두터우면 깎아 주고, 박하면 더 받는다
export function priceOf(base) { return Math.max(1, Math.round(base * (karmaTier().priceMul || 1))); }

// ---------- 강화: 기술 등급, 장비 ----------
// 기술마다 최고 등급이 다르다 (12-21 작성자 요청: 오랏줄 · 일갈은 2등급이 극의)
export function skillMax(sid) { const g = data.config.growth || {}; return g.skillMaxLvBy?.[sid] ?? g.skillMaxLv ?? 3; }
export function skillLv(sid) { return Math.min(state.skillLv?.[sid] || 1, skillMax(sid)); }
// 기술 효과 배율: 1등급 1.0 → 극의 1.7 (3등급 기술은 2등급 1.35)
export function skillPower(sid) { const m = skillMax(sid); return 1 + (skillLv(sid) - 1) / Math.max(1, m - 1) * 2 * (data.config.growth?.skillPowerPerLv ?? 0.35); }
export function skillKi(sid) {
  const g = data.config.growth || {};
  const base = data.config.skills[sid].ki;
  return skillLv(sid) >= skillMax(sid) ? Math.max(1, base - (g.skillKiDiscountAtMax ?? 1)) : base;
}
// 가진 장비들의 수치 합 (atk, def, ghost, capture, ropeDamage)
export function gearSum(key) {
  return (state.gear || []).reduce((sum, id) => sum + (data.config.gear?.[id]?.[key] || 0), 0);
}

export function addFlag(f) { if (!state.flags.includes(f)) state.flags.push(f); }
