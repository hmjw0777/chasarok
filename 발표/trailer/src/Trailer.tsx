import { loadFont } from "@remotion/fonts";
import { AbsoluteFill, Easing, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CAPS, Cap, fr, FPS, LOGO, Shot, SHOTS, STOP, TOTAL, WIPES, YEOMRA } from "./cuts";

loadFont({ family: "ChosunGs", url: staticFile("font/ChosunGs.woff") });
for (const w of ["500", "700", "900"]) loadFont({ family: "NotoSerifKR", url: staticFile(`font/NotoSerifKR-${w}.woff2`), weight: w });

const W = 1920, H = 1080, HANJI = "#efe6d2", GOLD = "#d9b45c", INK = "#0d0b09";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out3 = Easing.bezier(0.16, 1, 0.3, 1);

const View: React.FC<{ shot: Shot; len: number }> = ({ shot, len }) => {
  const f = useCurrentFrame(), t = f / FPS, ts = shot.cam.map((c) => c[0]);
  const pick = (i: number) => interpolate(t, ts, shot.cam.map((c) => c[i]), { ...clamp, easing: Easing.inOut(Easing.quad) });
  let z = pick(1) * (1 + (shot.punch ?? 0) * Math.exp(-f / 5));
  z = Math.max(z, shot.bar || shot.low ? 1.075 : 1);
  let tx = Math.min(0, Math.max(1 - z, 0.5 - pick(2) * z)), ty = Math.min(0, Math.max(1 - z, 0.5 - pick(3) * z));
  if (shot.bar) ty = Math.min(ty, -0.064 * z);
  if (shot.low) ty = Math.max(ty, 1 - 0.933 * z), (ty = Math.min(ty, 0));
  let sx = 0, sy = 0;
  for (const h of shot.hits ?? []) { const d = f - Math.round(h * FPS); if (d >= 0 && d < 26) { const a = 15 * Math.exp(-d / 6); sx += a * Math.sin(d * 2.1 + h * 9); sy += a * Math.cos(d * 2.7 + h * 5); } }
  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor: "#000" }}>
      <div style={{ position: "absolute", width: W, height: H, transformOrigin: "0 0", transform: `translate(${tx * W + sx}px, ${ty * H + sy}px) scale(${z})` }}>
        <OffthreadVideo src={staticFile(`clip/${shot.clip}.mp4`)} trimBefore={Math.round(shot.from * FPS)} muted style={{ width: W, height: H }} />
      </div>
    </AbsoluteFill>
  );
};

// 붓 자국 위의 글자
const Caption: React.FC<{ cap: Cap; len: number }> = ({ cap, len }) => {
  const f = useCurrentFrame(), w = cap.text.length * 78 + 330;
  const wipe = interpolate(f, [0, 13], [100, 0], { ...clamp, easing: out3 }), text = interpolate(f, [5, 17], [0, 1], { ...clamp, easing: out3 }), bye = interpolate(f, [len - 9, len], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: bye }}>
      <div style={{ position: "absolute", left: (W - w) / 2, top: (cap.y ?? 872) - 118, width: w, height: 236, clipPath: `inset(-20% ${wipe}% -20% 0)` }}>
        <Img src={staticFile("img/tc_stroke.webp")} style={{ width: "100%", height: "100%", objectFit: "fill", opacity: 0.93 }} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: (cap.y ?? 872) - 62, textAlign: "center", font: "78px/1.3 ChosunGs", color: HANJI, letterSpacing: "0.04em", opacity: text, transform: `translateX(${(1 - text) * -26}px)`, textShadow: "0 2px 10px rgba(0,0,0,.7)" }}>{cap.text}</div>
    </AbsoluteFill>
  );
};

// 한 글자씩 배어 나오는 대사 (게임의 대사처럼 말하는 이를 금빛으로 적는다)
const Say: React.FC<{ who: string; lines: { text: string; at: number }[]; y: number; size?: number; step?: number; len: number; hard?: boolean }> = ({ who, lines, y, size = 84, step = 2.4, len, hard }) => {
  const f = useCurrentFrame(), bye = interpolate(f, [len - 12, len], [1, hard ? 1 : 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: bye }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", color: HANJI }}>
        <div style={{ font: "46px/1.2 ChosunGs", color: GOLD, letterSpacing: "0.2em", marginBottom: 26, opacity: interpolate(f, [0, 12], [0, 1], clamp), textShadow: "0 2px 12px #000" }}>{who}</div>
        {lines.map((l) => (
          <div key={l.text} style={{ font: `${size}px/1.5 ChosunGs`, letterSpacing: "0.03em", whiteSpace: "pre", textShadow: "0 3px 18px rgba(0,0,0,.95), 0 0 46px rgba(0,0,0,.8)" }}>
            {[...l.text].map((c, i) => { const p = hard ? 1 : interpolate(f - l.at - i * step, [0, 14], [0, 1], clamp); return <span key={i} style={{ opacity: p, filter: p < 1 ? `blur(${(1 - p) * 9}px)` : undefined }}>{c}</span>; })}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// 대사 뒤를 어둡게 눌러 글자가 읽히게 한다
const Shade: React.FC<{ len: number }> = ({ len }) => { const f = useCurrentFrame(); return <AbsoluteFill style={{ opacity: interpolate(f, [0, 16, len - 12, len], [0, 1, 1, 0], clamp), background: "radial-gradient(58% 40% at 50% 49%, rgba(8,6,5,.78), rgba(8,6,5,.5) 55%, rgba(8,6,5,0))" }} />; };

const Yeomra: React.FC = () => {
  const f = useCurrentFrame(), len = fr(STOP) - fr(YEOMRA);
  const z = interpolate(f, [0, 20, len], [3.5, 2.02, 1.86], { ...clamp, easing: out3 }), y = interpolate(f, [0, 20, len], [0.21, 0.31, 0.335], { ...clamp, easing: out3 });
  const flash = interpolate(f, [0, 5, 9, 12, 20, 34, 37, 48], [1, 0.12, 0.05, 0.62, 0, 0, 0.36, 0], clamp), glow = 0.55 + 0.45 * Math.sin(f / 3.1);
  const w = 1000, h = w * 781 / 723, a = 14 * Math.exp(-f / 9), X = 960 - w * z * 0.462 / 1 * 1 + a * Math.sin(f * 2.3), Y = 430 - h * z * y + a * Math.cos(f * 2.9);
  return (
    <AbsoluteFill style={{ backgroundColor: "#050404", overflow: "hidden" }}>
      <Img src={staticFile("img/bg_procession.webp")} style={{ position: "absolute", inset: 0, width: W, height: H, transform: `scale(${1.25 + f * 0.0012})`, filter: "blur(7px) brightness(.42) saturate(1.2)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(60% 70% at 50% 40%, rgba(168,42,30,.55), rgba(10,4,3,.0) 60%, rgba(0,0,0,.75))" }} />
      <Img src={staticFile("img/enemy_yeomra_awake.webp")} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0", transform: `translate(${X}px, ${Y}px) scale(${z})`, filter: "contrast(1.08)" }} />
      <div style={{ position: "absolute", left: 960 - 520, top: 330, width: 1040, height: 190, background: "radial-gradient(50% 50% at 50% 50%, rgba(255,44,30,.75), rgba(255,30,20,0))", mixBlendMode: "screen", opacity: glow * 0.55 * interpolate(f, [0, 30], [1, 0.45], clamp) }} />
      <AbsoluteFill style={{ background: "linear-gradient(rgba(0,0,0,.25), rgba(0,0,0,0) 30%, rgba(0,0,0,0) 55%, rgba(0,0,0,.82))" }} />
      <AbsoluteFill style={{ backgroundColor: "#f3ecff", opacity: flash }} />
    </AbsoluteFill>
  );
};

const Logo: React.FC = () => {
  const f = useCurrentFrame();
  const wipe = interpolate(f, [2, 34], [100, 0], { ...clamp, easing: Easing.bezier(0.3, 0.1, 0.2, 1) }), z = interpolate(f, [0, 150], [1.1, 1.0], { ...clamp, easing: out3 });
  const p = (a: number) => interpolate(f, [a, a + 18], [0, 1], { ...clamp, easing: out3 });
  return (
    <AbsoluteFill style={{ backgroundColor: INK, overflow: "hidden" }}>
      <Img src={staticFile("img/bg_title.webp")} style={{ position: "absolute", inset: 0, width: W, height: H, transform: `scale(${z * 1.04})`, filter: "brightness(.72) contrast(1.05)", opacity: interpolate(f, [0, 24], [0, 1], clamp) }} />
      <AbsoluteFill style={{ background: "radial-gradient(62% 58% at 50% 44%, rgba(9,7,5,.66), rgba(9,7,5,.42) 60%, rgba(9,7,5,.72))" }} />
      <div style={{ position: "absolute", left: 960 - 520, top: 196, width: 1040, clipPath: `inset(-10% ${wipe}% -10% 0)` }}><Img src={staticFile("img/ui_logo.webp")} style={{ width: "100%", filter: "drop-shadow(0 6px 26px rgba(0,0,0,.75))" }} /></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 706, textAlign: "center", font: "62px/1.3 ChosunGs", letterSpacing: "0.12em", color: HANJI, opacity: p(24), transform: `translateY(${(1 - p(24)) * 14}px)`, textShadow: "0 2px 14px #000" }}>강림, 차사가 되던 날</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 852, textAlign: "center", opacity: p(40), transform: `translateY(${(1 - p(40)) * 12}px)` }}>
        <span style={{ display: "inline-block", font: "700 38px/1 NotoSerifKR", color: "#fff7ea", background: "#a8382a", padding: "19px 36px 21px", borderRadius: 8, letterSpacing: "0.02em", boxShadow: "0 8px 26px rgba(0,0,0,.45)" }}>chasarok.vercel.app</span>
        <div style={{ font: "500 30px/1 NotoSerifKR", color: "#dccfb4", marginTop: 26, letterSpacing: "0.05em" }}>설치 없이 웹에서 바로 플레이</div>
      </div>
    </AbsoluteFill>
  );
};

// 붓질: 앞 장면을 먹으로 덮고(11장) 다음 장면에서 걷는다(14장)
const Wipe: React.FC = () => {
  const f = useCurrentFrame(), n = f < 11 ? `cover_${String(f).padStart(2, "0")}` : `open_${String(Math.min(13, f - 11)).padStart(2, "0")}`;
  return <Img src={staticFile(`ink/${n}.png`)} style={{ position: "absolute", inset: 0, width: W, height: H }} />;
};
const Bloom: React.FC = () => { const f = useCurrentFrame(); return <Img src={staticFile(`ink/bloom_${String(Math.min(53, f)).padStart(2, "0")}.png`)} style={{ position: "absolute", inset: 0, width: W, height: H }} />; };

export const Trailer: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    {SHOTS.map((s, i) => { const a = fr(s.at), b = fr(SHOTS[i + 1]?.at ?? YEOMRA); return <Sequence key={i} from={a} durationInFrames={b - a} name={`${s.at}박 ${s.clip}`}><View shot={s} len={b - a} /></Sequence>; })}
    <Sequence from={fr(YEOMRA)} durationInFrames={fr(STOP) - fr(YEOMRA)} name="염라대왕"><Yeomra /></Sequence>
    <AbsoluteFill style={{ background: "radial-gradient(75% 75% at 50% 48%, rgba(0,0,0,0) 62%, rgba(0,0,0,.42))" }} />
    <Sequence from={fr(0.5)} durationInFrames={fr(3.75) - fr(0.5)} name="원님의 명"><Shade len={fr(3.75) - fr(0.5)} /><Say who="원님" y={372} lines={[{ text: "강림아.", at: 4 }, { text: "저승에 가서 염라대왕을 잡아 오너라.", at: 34 }]} len={fr(3.75) - fr(0.5)} /></Sequence>
    {CAPS.map((c) => <Sequence key={c.text} from={fr(c.at)} durationInFrames={fr(c.to) - fr(c.at)} name={c.text}><Caption cap={c} len={fr(c.to) - fr(c.at)} /></Sequence>)}
    {WIPES.map((b) => <Sequence key={b} from={fr(b) - 11} durationInFrames={25} name="붓질"><Wipe /></Sequence>)}
    <Sequence from={0} durationInFrames={54} name="먹 번짐"><Bloom /></Sequence>
    <Sequence from={fr(STOP)} durationInFrames={fr(LOGO) - fr(STOP)} name="뚝"><AbsoluteFill style={{ backgroundColor: "#000" }}><Say who="염라대왕" y={414} lines={[{ text: "장난은 여기까지다.", at: 0 }]} size={104} len={fr(LOGO) - fr(STOP)} hard /></AbsoluteFill></Sequence>
    <Sequence from={fr(LOGO)} durationInFrames={fr(TOTAL) - fr(LOGO)} name="로고"><Logo /></Sequence>
  </AbsoluteFill>
);
