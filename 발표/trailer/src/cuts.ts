// 트레일러 컷 목록. 시각은 모두 '박'(beat) 단위 — 음악이 바뀌면 BPM 과 at 만 고친다.
// 음악은 Suno trailer_1 (132BPM · 4/4). 자른 자리는 mix.py 의 CUTS 에 있다.
export const FPS = 60;
export const BPM = 132;
export const BEAT = (60 / BPM) * FPS; // 27.27장
export const TOTAL = 66; // 박 (= 1,800장 = 30초)
export const fr = (b: number) => Math.round(b * BEAT);

// cam: [컷 시작 뒤 초, 확대, 가운데 x, 가운데 y]. bar: 위쪽 상태 바를 잘라 낸다. low: 아래 검은 띠를 잘라 낸다.
export type Shot = { at: number; clip: string; from: number; cam: [number, number, number, number][]; bar?: boolean; low?: boolean; hits?: number[]; punch?: number };
export const SHOTS: Shot[] = [
  { at: 0, clip: "bg_road", from: 0.1, cam: [[0, 1.02, 0.53, 0.4], [2.95, 1.16, 0.53, 0.38]] },
  { at: 6, clip: "bg_grave", from: 0.2, cam: [[0, 1.14, 0.5, 0.52], [1.95, 1.24, 0.5, 0.55]] },
  { at: 10, clip: "dice", from: 0.32, bar: true, cam: [[0, 1.32, 0.5, 0.26], [1, 1.36, 0.5, 0.26]], punch: 0.03 },
  { at: 12, clip: "dice", from: 2.0, bar: true, cam: [[0, 1.2, 0.5, 0.5], [0.95, 1.3, 0.5, 0.48]] },
  { at: 14, clip: "dice", from: 4.69, bar: true, cam: [[0, 1.4, 0.5, 0.56], [0.2, 1.54, 0.5, 0.58], [0.8, 1.6, 0.5, 0.58]], hits: [0.06] },
  { at: 16, clip: "trial", from: 0.22, bar: true, cam: [[0, 1.07, 0.5, 0.6], [1.1, 1.18, 0.5, 0.48], [1.42, 1.62, 0.43, 0.27], [2.8, 1.72, 0.43, 0.27]], hits: [1.36] },
  { at: 22, clip: "mini_maid", from: 0.3, low: true, cam: [[0, 1.1, 0.46, 0.5], [0.95, 1.16, 0.46, 0.5]], punch: 0.05 },
  { at: 24, clip: "mini_roof", from: 0.35, low: true, cam: [[0, 1.36, 0.3, 0.56], [0.7, 1.38, 0.33, 0.56]], punch: 0.06 },
  { at: 25.5, clip: "mini_bell", from: 0.6, low: true, cam: [[0, 1.12, 0.5, 0.6], [0.7, 1.16, 0.5, 0.6]], punch: 0.06 },
  { at: 27, clip: "mini_flower", from: 0.3, low: true, cam: [[0, 1.25, 0.6, 0.62], [0.7, 1.28, 0.62, 0.62]], punch: 0.06 },
  { at: 28.5, clip: "mini_tug", from: 1.2, low: true, cam: [[0, 1.36, 0.5, 0.56], [0.7, 1.4, 0.5, 0.57]], punch: 0.06 },
  { at: 30, clip: "fight", from: 0, bar: true, cam: [[0, 1.1, 0.5, 0.5], [0.34, 1.12, 0.48, 0.5], [0.52, 1.3, 0.38, 0.45], [1.25, 1.32, 0.36, 0.45], [1.8, 1.36, 0.3, 0.45]], hits: [0.45, 1.44] },
  { at: 34, clip: "sk_rope", from: 0.42, cam: [[0, 1.02, 0.5, 0.5], [1.2, 1.08, 0.52, 0.52]] },
  { at: 36.5, clip: "sk_rope", from: 2.9, bar: true, cam: [[0, 1.15, 0.55, 0.45], [0.7, 1.24, 0.62, 0.42]], hits: [0.06] },
  { at: 38, clip: "sk_shout", from: 0.4, cam: [[0, 1.02, 0.5, 0.5], [1.2, 1.08, 0.52, 0.52]] },
  { at: 40.5, clip: "sk_shout", from: 2.66, bar: true, cam: [[0, 1.12, 0.3, 0.45], [0.7, 1.2, 0.4, 0.45]], hits: [0.04, 0.3] },
  { at: 42, clip: "sk_redseal", from: 0.38, cam: [[0, 1.02, 0.5, 0.5], [1.2, 1.08, 0.52, 0.52]] },
  { at: 44.5, clip: "sk_redseal", from: 2.76, bar: true, cam: [[0, 1.12, 0.5, 0.45], [0.7, 1.26, 0.6, 0.42]], hits: [0.04] },
  { at: 46, clip: "sk_fire", from: 0.4, cam: [[0, 1.02, 0.5, 0.5], [1.2, 1.08, 0.52, 0.52]] },
  { at: 48.5, clip: "sk_fire", from: 2.72, bar: true, cam: [[0, 1.12, 0.5, 0.5], [0.7, 1.28, 0.62, 0.5]], hits: [0.06, 0.45] },
];
export const YEOMRA = 50; // 염라대왕이 눈을 뜬다
export const STOP = 54; // 뚝 멈춘다 (검은 화면 + 대사)
export const LOGO = 57; // 마지막 한 번 → 로고와 QR

// 붓질로 장면을 바꾸는 자리 (이야기가 넘어갈 때만)
export const WIPES = [6, 16, 22, 30];

export type Cap = { at: number; to: number; text: string; y?: number };
export const CAPS: Cap[] = [
  { at: 6.7, to: 9.9, text: "한날한시에 숨을 거둔 삼형제" },
  { at: 18.95, to: 21.75, text: "거짓말에 증거를 대라", y: 948 },
  { at: 22.45, to: 26.9, text: "손으로 푸는 열한 판" },
  { at: 30.6, to: 33.85, text: "떠도는 넋을 묶어라" },
  { at: 50.6, to: 53.9, text: "저승의 왕, 염라대왕" },
];
