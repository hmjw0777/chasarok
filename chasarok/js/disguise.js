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

// 둔갑 푸는 법 안내 (12-21 작성자 요청: 설명이 모자람) — 전투 명령 위 안내 상자에 차례마다 띄운다
// 까막이가 하는 말이다: 귀여운 반말 + 끝에 '까악!' (12-21 작성자 지적: 여기만 '벗겨라' 말투였다). 두 줄 안으로 쓴다
// next: 적의 다음 행동, seal: 적패지 극의 여부
export function disguiseTip(e, next, sealMax) {
  if (!e?.base) return null;
  const n = e.disguise;
  const nm = e.d.name.replace('둔갑한 ', ''), batchim = (nm.charCodeAt(nm.length - 1) - 0xAC00) % 28 > 0;
  const form = n > 0 ? `둔갑 ${n}겹 · ${nm}${batchim ? '이야' : '야'}` : '본모습이야';
  // 다음 차례에 다시 둔갑하려 하면 그것부터 알린다 (두 줄을 넘으면 적의 '다음 행동' 꼬리표를 가린다)
  if (next?.type === 'redisguise' && !(e.lockForm > 0))
    return { text: n > 0 ? `${form}. 다음 차례에 또 둔갑하려나 봐! [기술]→[사령의 일갈]이면 한 겹 벗기고 둔갑도 막아. 까악!`
      : '본모습인데 다음 차례에 또 둔갑하려나 봐! [기술]→[사령의 일갈]로 막거나, 지금 [적패지]로 묶어. 까악!' };
  const lock = e.lockForm > 0 ? ` (${e.lockForm}차례 둔갑 못 해)` : '';
  const T = {
    3: `${form}. 맞히면 한 겹씩 벗겨져. [공격]은 반쯤 빗나가니 [기술]→[오랏줄 던지기] · [사령의 일갈]이 확실해.`,
    2: `${form}. 도끼를 치켜들면 [방어]로 받아. 다른 차례엔 [공격] · [기술]로 한 겹 더 벗기자.`,
    1: `${form}. [공격]하면 인덕이 깎여. [기술]→[오랏줄 던지기] · [사령의 일갈]${sealMax ? ', [퇴마 부적], 극의 [적패지]를 써.' : '이나 [퇴마 부적]을 써.'}`,
    0: `본모습이 드러났어! 이제 포박이 먹혀 — [기술]→[적패지] · [오랏줄 던지기]로 포박 게이지를 채우자.`
  };
  return { text: (T[n] ?? T[0]) + lock + ' 까악!' };
}
