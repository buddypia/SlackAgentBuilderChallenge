import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONT } from "./theme";

// 0-4秒: タイトルカード（スライド不要・全てコード生成）
export const Intro: React.FC = () => {
  const frame = useCurrentFrame();

  const titleFade = interpolate(frame, [0, 30], [0, 1], EASE);
  const titleRise = interpolate(frame, [0, 30], [40, 0], EASE);
  const subFade = interpolate(frame, [14, 44], [0, 1], EASE);
  const subRise = interpolate(frame, [14, 44], [20, 0], EASE);
  const tagFade = interpolate(frame, [28, 58], [0, 1], EASE);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(130% 130% at 50% 0%, ${COLORS.bgAlt} 0%, ${COLORS.bg} 60%)`,
        justifyContent: "center",
        alignItems: "center",
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 28,
          opacity: titleFade,
          translate: `0px ${titleRise}px`,
        }}
      >
        <div
          style={{
            width: 104,
            height: 104,
            borderRadius: 26,
            background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.accent2})`,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            fontSize: 54,
            fontWeight: 800,
            color: "#04101f",
            boxShadow: `0 20px 60px rgba(79,140,255,0.35)`,
          }}
        >
          知
        </div>
        <div style={{ fontSize: 88, fontWeight: 800, color: COLORS.text, letterSpacing: -2 }}>
          Chiebukuro Agent
        </div>
      </div>

      <div
        style={{
          marginTop: 24,
          fontSize: 36,
          color: COLORS.textDim,
          opacity: subFade,
          translate: `0px ${subRise}px`,
        }}
      >
        Slack Search / ContextGraph MCP / LLM Wiki
      </div>

      <div
        style={{
          marginTop: 44,
          fontSize: 32,
          fontWeight: 700,
          color: COLORS.accent2,
          opacity: tagFade,
        }}
      >
        흩어진 사내 지식을 연결하고 자율적으로 구축합니다.
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 52,
          fontSize: 26,
          color: COLORS.textDim,
          opacity: tagFade,
        }}
      >
        #SlackAgentBuilder
      </div>
    </AbsoluteFill>
  );
};
