// supertonic lab (127.0.0.1:8787) で NARRATION を日本語音声化し、
//   - public/vo/<id>.wav       … 音声ファイル
//   - promo/voiceover-manifest.json … 各音声の実測 duration を含むタイムライン素材
// を生成する。録画とは独立。台本を変えたら再実行するだけ。
//
// 実行: cd generated-video && bun promo/generate-voiceover.ts
import { NARRATION } from "./narration";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const LAB = process.env.SUPERTONIC_LAB_URL ?? "http://127.0.0.1:8787";
const FPS = 30;

const here = dirname(fileURLToPath(import.meta.url)); // .../promo
const voDir = join(here, "..", "public", "vo");
mkdirSync(voDir, { recursive: true });

function probeSeconds(file: string): number {
  const out = execFileSync("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=nw=1:nk=1",
    file,
  ])
    .toString()
    .trim();
  return parseFloat(out);
}

const manifest: {
  id: string;
  scene: string;
  text: string;
  voice: string;
  lang: string;
  file: string;
  seconds: number;
  durationInFrames: number;
}[] = [];

for (const seg of NARRATION) {
  const res = await fetch(`${LAB}/v1/tts`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      text: seg.text,
      voice: seg.voice,
      lang: seg.lang,
      responseFormat: "wav",
    }),
  });
  if (!res.ok) {
    throw new Error(`TTS failed for ${seg.id}: HTTP ${res.status} ${await res.text()}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const fileName = `${seg.id}.wav`;
  const absPath = join(voDir, fileName);
  writeFileSync(absPath, buf);

  const seconds = probeSeconds(absPath);
  const durationInFrames = Math.ceil(seconds * FPS);
  manifest.push({
    id: seg.id,
    scene: seg.scene,
    text: seg.text,
    voice: seg.voice,
    lang: seg.lang,
    file: `vo/${fileName}`,
    seconds,
    durationInFrames,
  });
  console.log(`✓ ${seg.id}  ${seconds.toFixed(2)}s  ${durationInFrames}f  ${(buf.length / 1024) | 0}KB`);
}

const manifestPath = join(here, "voiceover-manifest.json");
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

const totalSec = manifest.reduce((a, m) => a + m.seconds, 0);
console.log(`\nmanifest → ${manifestPath}`);
console.log(`合計ナレーション: ${totalSec.toFixed(2)}s (gap 別)`);
