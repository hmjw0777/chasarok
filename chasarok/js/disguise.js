// 외전 2 동방삭의 '둔갑' (12-21 작성자 결정, 외전2_동방삭_시나리오안.md 4절)
//  · 둔갑 게이지 3 → 까마귀(공격 반쯤 빗나감) · 2 → 나무꾼(강한 일격) · 1 → 아이(때리면 인덕 −1) · 0 → 본모습
//  · 둔갑 중에는 포박이 들어가지 않는다. 공격 · 불씨는 둔갑 −1, 오랏줄 −1(극의 −2), 일갈 −1 + 다시 둔갑 막기
//  · 적패지는 본모습일 때만 (극의면 둔갑 1에서도 통한다)
// 적 데이터: disguise(최대), forms: { "3": {...}, "2": {...}, "1": {...} } — 각 모습이 name · image · kind · pattern 을 덮어쓴다.
export function initDisguise(e) {
  if (!e.d.disguise) return;
  e.base = e.d; e.disguise = e.d.disguise; e.lockForm = 0;
  applyForm(e);
}
export function applyForm(e) {
  const f = e.base?.forms?.[e.disguise];
  e.d = f ? { ...e.base, ...f } : e.base;
  e.image = null; e.pat = 0;
}
// 둔갑 n 벗기기. 돌려주는 값: 본모습이 드러났으면 true
export function peel(e, n) {
  if (!(e.disguise > 0)) return false;
  e.disguise = Math.max(0, e.disguise - n);
  applyForm(e);
  return e.disguise === 0;
}
// 다시 둔갑. 일갈에 눌려 있으면 false
export function redisguise(e, n) {
  if (e.lockForm > 0) return false;
  e.disguise = Math.min(e.base.disguise, (e.disguise || 0) + n);
  applyForm(e);
  return true;
}
