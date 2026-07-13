import manifest from "./voiceover-manifest.json";

// 音声（manifest）の実測 duration からタイムラインを組み立てる。
// 各ナレーションを順に並べ、間に GAP フレームの無音を挟む。
export const FPS = 30;
export const GAP = 12; // セグメント間の間（0.4秒）

export type TimelineSeg = (typeof manifest)[number] & { from: number };

export function buildTimeline() {
  let cursor = 0;
  const segs: TimelineSeg[] = manifest.map((m) => {
    const seg: TimelineSeg = { ...m, from: cursor };
    cursor += m.durationInFrames + GAP;
    return seg;
  });

  const intro = segs.find((s) => s.scene === "intro")!;
  const outro = segs.find((s) => s.scene === "outro")!;
  const demos = segs.filter((s) => s.scene === "demo");

  return {
    segs,
    total: cursor,
    intro,
    outro,
    demos,
    demoStart: demos[0].from,
    demoEnd: outro.from, // demo 区間は outro 開始まで
  };
}
