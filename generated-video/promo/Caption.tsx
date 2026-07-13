import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONT } from "./theme";

// ScreenDemo の上に重ねる字幕テロップ（時間割り当ては Promo 側の <Sequence> で行う）
export const Caption: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [0, 12], [0, 1], EASE);
  const rise = interpolate(frame, [0, 12], [24, 0], EASE);

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 96,
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          opacity: fade,
          translate: `0px ${rise}px`,
          maxWidth: 1500,
          background: "rgba(9,15,30,0.82)",
          border: `1px solid ${COLORS.border}`,
          borderLeft: `6px solid ${COLORS.accent2}`,
          borderRadius: 16,
          padding: "22px 44px",
          fontSize: 40,
          fontWeight: 700,
          lineHeight: 1.4,
          color: COLORS.text,
          textAlign: "center",
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};
