import { AbsoluteFill, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Video } from "@remotion/media";
import { COLORS, FONT, SITE_URL } from "./theme";
import { buildTimeline } from "./timeline";

export const ScreenDemo: React.FC<{ screenSrc: string }> = ({ screenSrc }) => {
  if (screenSrc) {
    return (
      <AbsoluteFill style={{ backgroundColor: "#000" }}>
        <Video
          src={staticFile(screenSrc)}
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <AbsoluteFill style={{ boxShadow: "inset 0 0 220px rgba(0,0,0,0.4)" }} />
      </AbsoluteFill>
    );
  }
  return <MockSlackUI />;
};

const MockSlackUI: React.FC = () => {
  const frame = useCurrentFrame();

  // Calculate segment boundaries
  const { demos } = buildTimeline();
  const t1 = demos[0].durationInFrames + 12; // End of Seg 1 (approx 234)
  const t2 = t1 + demos[1].durationInFrames + 12; // End of Seg 2 (approx 470)
  const t3 = t2 + demos[2].durationInFrames + 12; // End of Seg 3 (approx 727)

  // Typing animation for Phase 1
  const userText = "@Chiebukuro Where is the discussion about the Q3 report with Jason?";
  const typedLength = Math.min(
    userText.length,
    Math.floor(interpolate(frame, [10, 100], [0, userText.length], { extrapolateRight: "clamp" }))
  );
  const currentTypedText = userText.substring(0, typedLength);

  // Countdown timer for Zero-Data Copy Alert (Phase 2, 3, 4)
  const totalFrames = frame - t1;
  const remainingSeconds = Math.max(0, 300 - Math.floor(totalFrames / 30));
  const min = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const sec = String(remainingSeconds % 60).padStart(2, "0");
  const countdownStr = `${min}:${sec}`;

  // Interactive mouse cursor coordinates
  // Move from bottom right, click "Save to Wiki" button at t3 + 50, then disappear
  const cursorX = interpolate(frame, [t3 + 10, t3 + 50], [1300, 1020], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const cursorY = interpolate(frame, [t3 + 10, t3 + 50], [900, 770], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const isClicked = frame >= t3 + 50;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        justifyContent: "center",
        alignItems: "center",
        fontFamily: FONT,
      }}
    >
      {/* Slack Window Frame */}
      <div
        style={{
          width: 1720,
          height: 940,
          borderRadius: 20,
          overflow: "hidden",
          border: `1px solid ${COLORS.border}`,
          boxShadow: "0 40px 120px rgba(0,0,0,0.6)",
          background: COLORS.bgAlt,
          display: "flex",
          position: "relative",
        }}
      >
        {/* Left Sidebar (Slack Style) */}
        <div
          style={{
            width: 320,
            background: COLORS.bg,
            borderRight: `1px solid ${COLORS.border}`,
            display: "flex",
            flexDirection: "column",
            padding: "24px 20px",
          }}
        >
          {/* Workspace Title */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 32 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 8,
                background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.accent2})`,
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                fontWeight: 900,
                fontSize: 20,
                color: "#04101f",
              }}
            >
              B
            </div>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: COLORS.text }}>BuddyPia</div>
              <div style={{ fontSize: 14, color: COLORS.textDim }}>Hackathon 2026</div>
            </div>
          </div>

          {/* Channels Section */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 32 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.textDim, textTransform: "uppercase", letterSpacing: 1.5 }}>
              Channels
            </div>
            {["#general", "#dev", "#proj-marketing"].map((ch) => (
              <div
                key={ch}
                style={{
                  fontSize: 18,
                  fontWeight: ch === "#proj-marketing" ? 700 : 500,
                  color: ch === "#proj-marketing" ? COLORS.accent2 : COLORS.textDim,
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  paddingLeft: 8,
                }}
              >
                <span>#</span> {ch.replace("#", "")}
              </div>
            ))}
          </div>

          {/* Apps Section */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.textDim, textTransform: "uppercase", letterSpacing: 1.5 }}>
              Apps
            </div>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                color: COLORS.text,
                display: "flex",
                alignItems: "center",
                gap: 10,
                background: COLORS.panel,
                borderRadius: 8,
                padding: "8px 12px",
                border: `1px solid ${COLORS.border}`,
              }}
            >
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 6,
                  background: COLORS.accent,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  fontSize: 12,
                  fontWeight: 800,
                  color: "#fff",
                }}
              >
                知
              </div>
              <span>Chiebukuro Agent</span>
              <div style={{ width: 8, height: 8, borderRadius: 4, background: COLORS.good, marginLeft: "auto" }} />
            </div>
          </div>
        </div>

        {/* Chat Area */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", background: COLORS.bgAlt }}>
          {/* Header */}
          <div
            style={{
              height: 72,
              borderBottom: `1px solid ${COLORS.border}`,
              display: "flex",
              alignItems: "center",
              padding: "0 32px",
              background: COLORS.bg,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 22, fontWeight: 800, color: COLORS.text }}>Chiebukuro Agent</span>
              <span
                style={{
                  fontSize: 12,
                  background: COLORS.panel,
                  border: `1px solid ${COLORS.border}`,
                  color: COLORS.textDim,
                  borderRadius: 4,
                  padding: "2px 6px",
                  fontWeight: 600,
                }}
              >
                APP
              </span>
            </div>
          </div>

          {/* Messages Stream */}
          <div style={{ flex: 1, padding: "32px", display: "flex", flexDirection: "column", gap: 28, overflow: "hidden" }}>
            {/* User Message */}
            <div style={{ display: "flex", gap: 18 }}>
              <div
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  backgroundColor: COLORS.panel,
                  border: `1px solid ${COLORS.border}`,
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  fontSize: 20,
                  fontWeight: 700,
                  color: COLORS.accent,
                }}
              >
                U
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 6 }}>
                  <span style={{ fontSize: 18, fontWeight: 800, color: COLORS.text }}>User</span>
                  <span style={{ fontSize: 14, color: COLORS.textDim }}>16:22</span>
                </div>
                <div style={{ fontSize: 18, color: COLORS.text, lineHeight: 1.5 }}>
                  {currentTypedText}
                  {frame < 100 && (
                    <span style={{ color: COLORS.accent2, animation: "pulse 0.8s infinite" }}>|</span>
                  )}
                </div>
              </div>
            </div>

            {/* Agent Reply (Phase 2 onwards) */}
            {frame >= t1 && (
              <div style={{ display: "flex", gap: 18 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    background: `linear-gradient(135deg, ${COLORS.accent}, ${COLORS.accent2})`,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    fontSize: 22,
                    fontWeight: 900,
                    color: "#04101f",
                    boxShadow: "0 4px 12px rgba(79, 140, 255, 0.2)",
                  }}
                >
                  知
                </div>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
                  {/* Name & Time */}
                  <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                    <span style={{ fontSize: 18, fontWeight: 800, color: COLORS.text }}>Chiebukuro Agent</span>
                    <span style={{ fontSize: 14, color: COLORS.textDim }}>16:22</span>
                  </div>

                  {/* 1. Zero-Data Copy Alert Card */}
                  <div
                    style={{
                      border: `1px solid rgba(239, 68, 68, 0.4)`,
                      background: "rgba(239, 68, 68, 0.05)",
                      borderRadius: 12,
                      padding: "16px 20px",
                      display: "flex",
                      alignItems: "center",
                      gap: 14,
                      width: "85%",
                    }}
                  >
                    <span style={{ fontSize: 24 }}>🔒</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 16, fontWeight: 700, color: "#FCA5A5" }}>
                        Zero-Data Copy Active
                      </div>
                      <div style={{ fontSize: 14, color: "#FECACA", marginTop: 2 }}>
                        대화 맥락은 휘발성 메모리에만 보존되며, 5분 후 자동 파기됩니다.
                      </div>
                    </div>
                    <div
                      style={{
                        fontFamily: "monospace",
                        fontSize: 20,
                        fontWeight: 700,
                        color: "#FCA5A5",
                        background: "rgba(0,0,0,0.3)",
                        padding: "6px 12px",
                        borderRadius: 6,
                        border: "1px solid rgba(239, 68, 68, 0.2)",
                      }}
                    >
                      {countdownStr}
                    </div>
                  </div>

                  {/* 2. Text Search Result */}
                  <div style={{ fontSize: 18, color: COLORS.text, lineHeight: 1.6 }}>
                    실시간 검색 API(RTS) 분석 결과, <span style={{ color: COLORS.accent2, fontWeight: 700 }}>#proj-marketing</span> 채널에서 Jason님이 업로드한 Q3 리포트 초안 토론을 발견했습니다.
                  </div>

                  {/* 3. Neo4j Graph Path (Phase 3 onwards) */}
                  {frame >= t2 && (
                    <div
                      style={{
                        background: COLORS.panel,
                        border: `1px solid ${COLORS.border}`,
                        borderRadius: 12,
                        padding: "20px 24px",
                        width: "85%",
                        display: "flex",
                        flexDirection: "column",
                        gap: 14,
                      }}
                    >
                      <div style={{ fontSize: 14, fontWeight: 700, color: COLORS.textDim, textTransform: "uppercase", letterSpacing: 1 }}>
                        ContextGraph Path (MCP Neo4j)
                      </div>
                      {/* Diagram nodes */}
                      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "8px 0" }}>
                        {[
                          { label: "You", color: COLORS.accent },
                          { label: "Jason", color: COLORS.accent2 },
                          { label: "#proj-marketing", color: COLORS.accent2 },
                          { label: "Q3 Draft", color: COLORS.good },
                          { label: "Approved", color: COLORS.good },
                        ].map((node, idx, arr) => {
                          // Node entry animation
                          const nodeStart = t2 + idx * 25;
                          const opacity = interpolate(frame, [nodeStart, nodeStart + 15], [0, 1], {
                            extrapolateLeft: "clamp",
                            extrapolateRight: "clamp",
                          });
                          const translate = interpolate(frame, [nodeStart, nodeStart + 15], [10, 0], {
                            extrapolateLeft: "clamp",
                            extrapolateRight: "clamp",
                          });

                          return (
                            <div key={idx} style={{ display: "flex", alignItems: "center", gap: 14, opacity, transform: `translateX(${translate}px)` }}>
                              <div
                                style={{
                                  background: "rgba(0,0,0,0.25)",
                                  border: `2px solid ${node.color}`,
                                  borderRadius: 8,
                                  padding: "8px 16px",
                                  fontSize: 15,
                                  fontWeight: 700,
                                  color: "#fff",
                                  boxShadow: `0 0 10px ${node.color}33`,
                                }}
                              >
                                {node.label}
                              </div>
                              {idx < arr.length - 1 && (
                                <span style={{ color: COLORS.textDim, fontSize: 18, fontWeight: 800 }}>➔</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 4. Block Kit Buttons (Phase 4 onwards) */}
                  {frame >= t3 && (
                    <div style={{ display: "flex", gap: 16, marginTop: 8, alignItems: "center" }}>
                      {/* Save to Wiki Button */}
                      <div
                        id="save-to-wiki-btn"
                        style={{
                          background: isClicked ? COLORS.good : COLORS.accent,
                          color: isClicked ? "#04101f" : "#fff",
                          fontWeight: 700,
                          fontSize: 16,
                          borderRadius: 8,
                          padding: "12px 24px",
                          border: "none",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          boxShadow: isClicked ? `0 0 15px ${COLORS.good}44` : "0 4px 12px rgba(79, 140, 255, 0.3)",
                          transform: isClicked ? "scale(0.97)" : "scale(1)",
                          transition: "all 0.1s ease",
                        }}
                      >
                        <span>{isClicked ? "✓ Saved to LLM Wiki" : "Save to Wiki"}</span>
                      </div>

                      {/* Ingest to Graph Button */}
                      <div
                        style={{
                          background: "transparent",
                          color: COLORS.text,
                          border: `1px solid ${COLORS.border}`,
                          fontWeight: 600,
                          fontSize: 16,
                          borderRadius: 8,
                          padding: "12px 24px",
                        }}
                      >
                        Ingest to Graph
                      </div>

                      {/* Compilation success message */}
                      {isClicked && (
                        <div
                          style={{
                            fontSize: 14,
                            color: COLORS.good,
                            fontFamily: "monospace",
                            background: "rgba(52, 211, 153, 0.05)",
                            border: `1px solid rgba(52, 211, 153, 0.2)`,
                            padding: "8px 16px",
                            borderRadius: 6,
                          }}
                        >
                          wiki/concepts/q3-report-jason.md compiled successfully
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Animated Mouse Cursor (Phase 4 only) */}
        {frame >= t3 + 10 && frame < t3 + 70 && (
          <div
            style={{
              position: "absolute",
              left: cursorX,
              top: cursorY,
              zIndex: 999,
              pointerEvents: "none",
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              style={{
                transform: "rotate(-15deg)",
                filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))",
              }}
            >
              <path
                d="M4.5 3V17.25L9.375 12.375H16.875L4.5 3Z"
                fill={isClicked ? COLORS.accent2 : "#ffffff"}
                stroke="#000000"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
