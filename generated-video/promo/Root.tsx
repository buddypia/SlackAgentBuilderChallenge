import { Composition } from "remotion";
import { Promo, promoSchema } from "./Promo";
import { buildTimeline } from "./timeline";

// 総尺は supertonic 音声の実測尺（voiceover-manifest.json）から自動算出
export const RemotionRoot: React.FC = () => {
  const { total } = buildTimeline();

  return (
    <Composition
      id="Promo"
      component={Promo}
      durationInFrames={total}
      fps={30}
      width={1920}
      height={1080}
      schema={promoSchema}
      defaultProps={{ screenSrc: "" }}
    />
  );
};
