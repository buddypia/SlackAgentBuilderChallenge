import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { z } from "zod";
import { COLORS, FONT } from "./theme";
import { Intro } from "./Intro";
import { ScreenDemo } from "./ScreenDemo";
import { Caption } from "./Caption";
import { Outro } from "./Outro";
import { buildTimeline } from "./timeline";

// タイミングは voiceover-manifest.json（supertonic 音声の実測尺）から自動算出。
// 台本を変えて `bun promo/generate-voiceover.ts` を再実行すれば、尺も字幕位置も追従する。
export const promoSchema = z.object({
  // public/ に置いた録画ファイル名（例: "screen.mp4"）。空ならモック画面。
  screenSrc: z.string(),
});

export const Promo: React.FC<z.infer<typeof promoSchema>> = ({ screenSrc }) => {
  const { segs, outro, demos, demoStart, demoEnd } = buildTimeline();

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, fontFamily: FONT }}>
      {/* --- Background Music --- */}
      <Audio
        src={staticFile("sounds/utope-i-woke-up-in-a-dream.mp3")}
        volume={0.06}
        loop
      />

      {/* --- 背景シーン --- */}
      <Sequence name="Intro" durationInFrames={demoStart}>
        <Intro />
      </Sequence>

      <Sequence name="ScreenDemo" from={demoStart} durationInFrames={demoEnd - demoStart}>
        <ScreenDemo screenSrc={screenSrc} />
      </Sequence>

      <Sequence name="Outro" from={outro.from}>
        <Outro />
      </Sequence>

      {/* --- 字幕（demo 区間、各ナレーションと同期） --- */}
      {demos.map((d, i) => (
        <Sequence
          key={d.id}
          name={`Caption ${i + 1}`}
          from={d.from}
          durationInFrames={d.durationInFrames}
          layout="none"
        >
          <Caption text={d.text} />
        </Sequence>
      ))}

      {/* --- ナレーション音声（supertonic 生成） --- */}
      {segs.map((s) => (
        <Sequence
          key={`vo-${s.id}`}
          name={`VO ${s.id}`}
          from={s.from}
          durationInFrames={s.durationInFrames}
          layout="none"
        >
          <Audio src={staticFile(s.file)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
