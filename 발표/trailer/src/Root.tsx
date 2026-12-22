import { Composition } from "remotion";
import { FPS, fr, TOTAL } from "./cuts";
import { Trailer } from "./Trailer";
export const RemotionRoot: React.FC = () => <Composition id="Trailer" component={Trailer} durationInFrames={fr(TOTAL)} fps={FPS} width={1920} height={1080} />;
