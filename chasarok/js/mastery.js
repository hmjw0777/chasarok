// 기술 극의(極意) — 3등급이 되면 기술마다 성질이 한 번 바뀐다 (12-21 작성자 결정, 기술극의_계획안.md)
//  · 오랏줄: 적 전체의 다음 행동을 막는다 (보스는 포박 그대로)
//  · 일갈: 위축 1턴 더 + 강림 기력 +1
//  · 불씨: 불이 남아 다음 턴에 적 전체에 잔불 피해
//  · 적패지: 보스 포박이 더 크게 들어간다 (12-22 작성자 요청으로 '위엄이 남아 있어도 깎이지 않는다'를 뺐다)
// 연출: 극의 컷인(그림 cutin_<기술>_max, 없으면 원래 컷인 그림) + 금빛 띠 + '極' 도장.
// 안내: 출전 준비에서 기술이 처음 2등급이 되면 까막이가 극의를 알려 준다.
import { data, skillLv, skillMax, markSeen, wasSeen } from './state.js';
import { el, esc, resolveAny, fast } from './ui.js';
import { sfx } from './fx.js';

export const MASTERY_TEXT = {
  rope: '극의: 적 전체의 다음 행동을 막는다',
  shout: '극의: 위축이 1턴 더 가고 기력 +1',
  fire: '극의: 다음 턴에 잔불이 적 전체를 한 번 더 태운다',
  get redseal() { const v = data.config.skills.redseal.effect.bossCapture; return `극의: 보스 포박이 ${v}에서 ${Math.round(v * (1 + 2 * data.config.growth.skillPowerPerLv))}로 커진다`; },
};
const CUT = {
  rope: { sub: '붉은 오랏줄이 저승바람을 타고 모두를 옭아맨다', pic: ['cutin_rope_max', 'battle_gangrim_attack', 'char_gangrim'], tone: 'rope' },
  shout: { sub: '차사의 호령이 땅을 울려 잡것들의 넋이 얼어붙는다', pic: ['cutin_shout_max', 'cutin_shout', 'char_gangrim'], tone: 'shout' },
  fire: { sub: '조왕할망의 불이 꺼지지 않고 바닥에 남는다', pic: ['cutin_fire_max', 'cutin_fire', 'char_gangrim'], tone: 'fire' },
  redseal: { sub: '붉은 글씨로 이름이 적힌 자는 달아나지 못한다', pic: ['cutin_redseal_max', 'cutin_redseal', 'char_gangrim'], tone: 'seal' },
};

export function isMax(sid) { return skillLv(sid) >= skillMax(sid); }

// 극의 컷인 값 (battlefx.skillCutin 에 그대로 넘긴다)
export function masteryCut(sid) {
  const s = data.config.skills[sid] || {};
  return { name: s.name || sid, max: true, ...CUT[sid] };
}

// 처음 극의를 전투에서 썼을 때 한 줄 안내 (이 기기에서 한 번)
export function firstUseLine(sid) {
  const key = 'mastery_used_' + sid;
  if (wasSeen(key)) return null;
  try { markSeen(key); } catch { /* 저장 막힘(시험) */ }
  return MASTERY_TEXT[sid];
}

// 출전 준비: 기술 카드마다 극의 줄 + 처음 2등급이 된 기술에 까막이 안내
export function decorateSkillCard(card, sid, lv) {
  const max = skillMax(sid);
  if (!MASTERY_TEXT[sid]) return;
  card.classList.toggle('mastered', lv >= max);
  const p = el('p', 'pp-mastery' + (lv >= max ? ' on' : ''), `<i>極</i>${esc(MASTERY_TEXT[sid].replace('극의: ', ''))}`);
  card.querySelector('.pp-next, p')?.after(p);
}
export function masteryCoach(sheet, skills) {
  if (wasSeen('coach_mastery')) return;
  const sid = skills.find(k => skillLv(k) === skillMax(k) - 1 && MASTERY_TEXT[k]);
  if (!sid) return;
  const name = data.config.skills[sid]?.name || sid;
  const box = el('div', 'pp-mastery-coach', `<span class="coach-crow" aria-hidden="true"></span><span><b>까막이</b>한 번만 더 올리면 ‘극의’야! ${esc(name)} — ${esc(MASTERY_TEXT[sid].replace('극의: ', ''))}. 까악!</span>`);
  sheet.querySelector('.pp-skills h3')?.after(box);
}
export function onMastered(sid) {
  try { markSeen('coach_mastery'); } catch { /* 저장 막힘(시험) */ }
  const st = document.querySelector('#stage');
  const s = el('div', 'mastery-stamp', `<b>極</b><span>${esc(data.config.skills[sid]?.name || '')} 극의</span>`);
  st.appendChild(s);
  setTimeout(() => s.remove(), 1700);
}

// 극의 전체 화면 컷인 (12-21 작성자: "각성기처럼 멋진 일러스트 연출")
// 순서: 섬광 → 위아래 검은 띠가 닫힘 → 가로 전체 그림(cutin_<기술>_full)이 확대된 채 밀려 들어와 천천히 당겨짐
//       → 기술 이름이 내리찍힘 → '極' 도장 → 먹이 번지며 사라짐. 누르면 바로 넘어간다.
// 그림이 아직 없으면 띠 컷인(battlefx.skillCutin, max)으로 대신한다.
export async function masteryCutin(sid, bandCutin) {
  const r = await resolveAny('cutin_' + sid + '_full');
  if (!r) return bandCutin(masteryCut(sid));
  const s = data.config.skills[sid] || {};
  const st = document.querySelector('#stage');
  const box = el('div', `mx-full ${CUT[sid]?.tone || ''}`, `<div class="mx-flash"></div><div class="mx-art"></div>
    <div class="mx-bar top"></div><div class="mx-bar bot"></div>
    <div class="mx-name">${esc(s.name || sid)}</div><div class="mx-sub">${esc(CUT[sid]?.sub || '')}</div><div class="mx-seal">極</div>`);
  box.querySelector('.mx-art').style.backgroundImage = `url("${r.url}")`;
  st.appendChild(box);
  sfx('awaken');
  return new Promise(resolve => {
    let over = false;
    const done = () => { if (over) return; over = true; box.classList.add('out'); setTimeout(() => box.remove(), 380); resolve(); };
    box.onclick = done;
    setTimeout(done, fast.on ? 1100 : 2400);
  });
}
