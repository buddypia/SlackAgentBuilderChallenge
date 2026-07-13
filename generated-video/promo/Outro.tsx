import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE, FONT, GITHUB, SITE_URL } from "./theme";

const CHIPS = ["Slack Bolt SDK", "Neo4j GraphDB", "Model Context Protocol", "LLM Wiki CLI"];

// 25-30秒: 締めスライド（URL・技術・タグ）
export const Outro: React.FC = () => {
  const frame = useCurrentFrame();

  const at = (start: number) => ({
    opacity: interpolate(frame, [start, start + 20], [0, 1], EASE),
    translate: `0px ${interpolate(frame, [start, start + 20], [24, 0], EASE)}px`,
  });

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(130% 130% at 50% 100%, ${COLORS.bgAlt} 0%, ${COLORS.bg} 60%)`,
        justifyContent: "center",
        alignItems: "center",
        fontFamily: FONT,
        color: COLORS.text,
      }}
    >
      <div style={{ fontSize: 96, fontWeight: 800, letterSpacing: -2, ...at(0) }}>Chiebukuro Agent</div>

      <div style={{ marginTop: 16, fontSize: 32, color: COLORS.textDim, ...at(8) }}>
        Slack Search · Neo4j Graph · LLM Wiki
      </div>

      <div style={{ display: "flex", gap: 16, marginTop: 44, ...at(16) }}>
        {CHIPS.map((c) => (
          <div
            key={c}
            style={{
              fontSize: 26,
              fontWeight: 700,
              color: COLORS.accent2,
              background: COLORS.panel,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 999,
              padding: "12px 26px",
            }}
          >
            {c}
          </div>
        ))}
      </div>

      <div
        style={{
          marginTop: 52,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          fontSize: 34,
          ...at(26),
        }}
      >
        <div>
          🌐 <span style={{ color: COLORS.accent, fontWeight: 700 }}>{SITE_URL}</span>
        </div>
        <div style={{ fontSize: 28, color: COLORS.textDim }}>GitHub: {GITHUB}</div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 56,
          fontSize: 30,
          fontWeight: 700,
          color: COLORS.accent2,
          ...at(34),
        }}
      >
        #SlackAgentBuilder
      </div>
    </AbsoluteFill>
  );
};
