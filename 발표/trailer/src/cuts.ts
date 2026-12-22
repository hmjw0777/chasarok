// 트레일러 컷 목록. 시각은 모두 '박'(beat) 단위 — 음악이 바뀌면 BPM 과 at 만 고친다.
export const FPS = 60;
export const BPM = 96;
export const BEAT = (60 / BPM) * FPS; // 37.5장
export const TOTAL = 48; // 박 (12마디 = 30초)
export const fr = (b: number) => Math.round(b * BEAT);

// cam: [컷 시작 뒤 초, 확대, 가운데 x, 가운데 y]. bar: 위쪽 상태 바를 잘라 낸다. low: 아래 검은 띠를 잘라 낸다.
export type Shot = { at: number; clip: string; from: number; cam: [number, number, number, number][]; bar?: boolean; low?: boolean; hits?: number[]; punch?: number };
export const SHOTS: Shot[] = [
  { at: 0, clip: "bg_road", from: 0.1, cam: [[0, 1.02, 0.53, 0.4], [2.7, 1.16, 0.53, 0.38]] },
  { at: 4, clip: "bg_grave", from: 0.2, cam: [[0, 1.14, 0.5, 0.52], [1.7, 1.24, 0.5, 0.55]] },
  { at: 6.5, clip: "dice", from: 0.32, bar: true, cam: [[0, 1.32, 0.5, 0.26], [1, 1.36, 0.5, 0.26]], punch: 0.03 },
  { at: 8, clip: "dice", from: 2.02, bar: true, cam: [[0, 1.2, 0.5, 0.5], [1.3, 1.3, 0.5, 0.48]] },
  { at: 10, clip: "dice", from: 4.34, bar: true, cam: [[0, 1.3, 0.5, 0.52], [0.35, 1.5, 0.5, 0.58], [1.3, 1.56, 0.5, 0.58]], hits: [0.34] },
  { at: 12, clip: "trial", from: 0.62, bar: true, cam: [[0, 1.09, 0.5, 0.6], [0.75, 1.16, 0.5, 0.5], [1.05, 1.62, 0.43, 0.27], [2.6, 1.7, 0.43, 0.27]], hits: [0.98] },
  { at: 16, clip: "mini_maid", from: 0.3, low: true, cam: [[0, 1.1, 0.46, 0.5], [1.3, 1.16, 0.46, 0.5]], punch: 0.05 },
  { at: 18, clip: "mini_roof", from: 0.35, low: true, cam: [[0, 1.36, 0.3, 0.56], [0.7, 1.38, 0.33, 0.56]], punch: 0.06 },
  { at: 19, clip: "mini_bell", from: 0.5, low: true, cam: [[0, 1.12, 0.5, 0.6], [0.7, 1.16, 0.5, 0.6]], punch: 0.06 },
  { at: 20, clip: "mini_flower", from: 0.3, low: true, cam: [[0, 1.25, 0.6, 0.62], [0.7, 1.28, 0.62, 0.62]], punch: 0.06 },
  { at: 21, clip: "mini_tug", from: 1.2, low: true, cam: [[0, 1.36, 0.5, 0.56], [0.7, 1.4, 0.5, 0.57]], punch: 0.06 },
  { at: 22, clip: "fight", from: 0.36, bar: true, cam: [[0, 1.12, 0.45, 0.5], [0.25, 1.34, 0.36, 0.45], [1.3, 1.38, 0.36, 0.45]], hits: [0.24], punch: 0.05 },
  { at: 24, clip: "sk_rope", from: 0.335, cam: [[0, 1.02, 0.5, 0.5], [1.5, 1.08, 0.52, 0.52]] },
  { at: 26.25, clip: "sk_rope", from: 2.9, bar: true, cam: [[0, 1.15, 0.55, 0.45], [1.1, 1.24, 0.62, 0.42]], hits: [0.16] },
  { at: 28, clip: "sk_shout", from: 0.285, cam: [[0, 1.02, 0.5, 0.5], [1.5, 1.08, 0.52, 0.52]] },
  { at: 30.25, clip: "sk_shout", from: 2.84, bar: true, cam: [[0, 1.12, 0.3, 0.45], [1.1, 1.22, 0.42, 0.45]], hits: [0.1, 0.35] },
  { at: 32, clip: "sk_redseal", from: 0.255, cam: [[0, 1.02, 0.5, 0.5], [1.5, 1.08, 0.52, 0.52]] },
  { at: 34.25, clip: "sk_redseal", from: 2.84, bar: true, cam: [[0, 1.12, 0.5, 0.45], [1.1, 1.26, 0.6, 0.42]], hits: [0.12] },
  { at: 36, clip: "sk_fire", from: 0.285, cam: [[0, 1.02, 0.5, 0.5], [1.5, 1.08, 0.52, 0.52]] },
  { at: 38.5, clip: "sk_fire", from: 2.82, bar: true, cam: [[0, 1.12, 0.5, 0.5], [1.1, 1.3, 0.62, 0.5]], hits: [0.12, 0.45] },
];
export const YEOMRA = 40; // 염라대왕이 눈을 뜬다
export const STOP = 42; // 뚝 멈춘다 (검은 화면 + 대사)
export const LOGO = 44; // 징 한 번 → 로고

// 붓질로 장면을 바꾸는 자리 (이야기가 넘어갈 때만)
export const WIPES = [4, 12, 16, 22];

export type Cap = { at: number; to: number; text: string; y?: number };
export const CAPS: Cap[] = [
  { at: 4.55, to: 6.42, text: "한날한시에 숨을 거둔 삼형제" },
  { at: 13.7, to: 15.75, text: "거짓말에 증거를 대라", y: 948 },
  { at: 16.35, to: 17.95, text: "손으로 푸는 열한 판" },
  { at: 22.35, to: 23.95, text: "떠도는 넋을 묶어라" },
  { at: 40.35, to: 41.95, text: "저승의 왕, 염라대왕" },
];
