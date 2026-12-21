// 제작자 추천 (난이도 입문 전용) — 2026-12-21 작성자 지시
//  · 첫 출신: 정성 7 (심방 집안)
//  · 주사위 판정 선택지만 있을 때: 지금 능력치로 가장 붙기 쉬운 것 하나. 다른 종류가 섞여 있으면 고르는 맛을 해치지 않게 추천하지 않는다
//  · 출전 준비 수련치: 정성 8 → 지혜 7 → 힘 5 → 적패지 (하나씩)
//  · 출전 준비 엽전: 무쇠 철편 → 붉은 팥 주머니 → 누비 전복 → 쇠고리 오랏줄 (하나씩)
import { state } from './state.js';
import { isIntro } from './difficulty.js';

export const REC_LABEL = '제작자 추천';

// 선택지 목록(열린 것만, 화면 순서대로)에서 추천할 번호. 없으면 -1
export function recommendChoice(options, checkDc) {
  if (!isIntro() || !options.length) return -1;
  const origin = options.findIndex(c => c.effects?.setStats?.sin === 7);
  if (origin >= 0) return origin;
  const real = options.filter(c => !c.hubBack);
  if (real.length < 2 || !real.every(c => c.check)) return -1;
  let best = -1, bestKey = -Infinity;
  options.forEach((c, i) => {
    if (!c.check) return;
    const st = state.stats[c.check.stat] || 0;
    const key = st - checkDc(c.check).dc + st * 0.001;   // 붙을 여유가 가장 큰 것, 같으면 능력치가 높은 것
    if (key > bestKey) { bestKey = key; best = i; }
  });
  return best;
}

// 출전 준비: 수련치로 올릴 것 ('stat:sin' · 'skill:redseal'), 없으면 null
export function recommendTraining(skillMaxed) {
  if (!isIntro()) return null;
  const s = state.stats;
  if (s.sin < 8) return 'stat:sin';
  if (s.wis < 7) return 'stat:wis';
  if (s.str < 5) return 'stat:str';
  if (state.skills.includes('redseal') && !skillMaxed('redseal')) return 'skill:redseal';
  return null;
}
// 출전 준비: 엽전으로 살 장비 (가진 것은 건너뛴다), 없으면 null
const GEAR_ORDER = ['whip', 'redbean', 'vest', 'ironrope'];
export function recommendGear(onSale) {
  if (!isIntro()) return null;
  return GEAR_ORDER.find(g => onSale.includes(g) && !state.gear.includes(g)) || null;
}
