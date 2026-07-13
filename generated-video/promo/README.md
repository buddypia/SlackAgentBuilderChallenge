# Agent Guild — 30秒プロモ動画（Remotion + supertonic ナレーション）

ハッカソン提出用のデモ動画を **Remotion** で生成する。ナレーション音声と字幕は
**supertonic**（ローカルTTS）で作る。スライドソフトは不要。
あなたの手作業は「サイト操作を録画して1ファイル置く」だけ。

## 構成（1920×1080 / 30fps・尺は音声から自動算出）

| シーン | 内容 | 誰が作る |
|---|---|---|
| Intro | タイトルカード＋ナレーション | Remotion（自動） |
| ScreenDemo | サイトの実操作映像 ＋ 字幕4枚＋ナレーション | **録画はあなた** / 字幕・音声は自動 |
| Outro | 締めスライド（URL・技術・#findy_hackathon）＋ナレーション | Remotion（自動） |

- ナレーション台本 = 字幕テキスト。SSOTは `narration.ts`。
- タイミング（各字幕の表示位置・総尺）は `voiceover-manifest.json`（音声の実測尺）から**自動同期**。
- 録画が未配置の間は ScreenDemo が **Chrome風モック画面** を出すので、録画前でも通しでプレビュー・レンダーできる。

## 前提：supertonic lab を起動しておく

音声生成には supertonic lab の HTTP API（`http://127.0.0.1:8787`）が必要。

```bash
cd /Users/a13973/dev/buddypia/supertonic
npm run dev          # 8787 で API が立つ。provider=sdk / modelReady=true を確認
```

## 手順

### 1. ナレーション音声を生成（台本を変えたら都度）

```bash
cd generated-video
bun promo/generate-voiceover.ts
```

`narration.ts` の各文を supertonic（日本語 voice `M1`）で音声化し、
`public/vo/*.wav` と `promo/voiceover-manifest.json` を作る。

### 2. サイト操作を録画（あなたの唯一の手作業）

- Chromeで `https://agent-guild-nxbw7of6cq-an.a.run.app` を開く
- **macOS標準録画（⌘⇧5）** で「目標入力 → ミッション実行 → エージェント選抜 → 統合レポート」を撮る
- 撮れた動画を **`public/screen.mp4`** という名前で置く
  （`.mov` の場合は `ffmpeg -i 画面収録.mov public/screen.mp4`）
- 録画尺は、字幕（demo区間）の合計に合わせて **20秒前後** 撮ると自然

### 3. レンダー

```bash
# プレビュー（Studioで字幕・音声・タイミングを確認）
npx remotion studio promo/index.ts

# 本番（録画を public/screen.mp4 に置いた後）
npx remotion render promo/index.ts Promo out/promo.mp4 --props='{"screenSrc":"screen.mp4"}'

# 録画なしモック版（レイアウト・音声確認用）
npx remotion render promo/index.ts Promo out/promo-vo.mp4
```

`out/promo.mp4` を YouTube にアップ → URLを ProtoPedia「動画」欄へ。

## 微調整

- **字幕・ナレーション文言**: `narration.ts` を編集 →（手順1を再実行）
- **声を変える**: `narration.ts` の `VOICE`（`F1`..`F5` / `M1`..`M5`）→ 再生成
- **尺を30秒に詰める**: 現状の台本は **約37秒**。`narration.ts` の各文を短くして再生成すると、
  タイミングも総尺も自動で追従する（Remotion側の編集は不要）
- **セグメント間の間**: `timeline.ts` の `GAP`（フレーム。30=1秒）
- **URL・技術チップ・色**: `theme.ts` と `Outro.tsx`

## メモ

- この `promo/` は Recorderテンプレート本体（`remotion/`）とは独立。既存ファイルには未接触。
- `generated-video/` は Git 追跡対象外（`.gitignore` 済み）＝制作の作業場として自由に使える。
- supertonic MCP はこのセッションでは未接続だが、同エンジンの lab HTTP API を直接叩いて生成している。
  MCPツール（`supertonic_synthesize_speech` 等）で生成したい場合は Claude を再起動して MCP を有効化する。
