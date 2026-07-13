import { Easing } from "remotion";

// レンダー安定性のため、外部フォント取得（Google Fonts の Noto Sans JP）ではなく
// macOS のシステム日本語フォントを使う。Google Fonts は読込が重く、headless browser の
// セットアップが 30 秒でタイムアウトする原因になっていた（ネットワーク依存）。
export const FONT =
  '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Yu Gothic", sans-serif';

// Agent Guild ブランドカラー（ダークネイビー + Google Cloud 系ブルー/シアン）
export const COLORS = {
  bg: "#0A1020",
  bgAlt: "#0F1830",
  panel: "#131F3A",
  accent: "#4F8CFF",
  accent2: "#22D3EE",
  text: "#FFFFFF",
  textDim: "#9DB2D4",
  good: "#34D399",
  border: "#24365C",
};

export const SITE_URL = "Slack App Mode";
export const GITHUB = "github.com/buddypia/SlackAgentBuilderChallenge";

// なめらかな ease-out（overshoot 無し）— 全シーンで共有
export const EASE = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
  easing: Easing.bezier(0.16, 1, 0.3, 1),
} as const;
