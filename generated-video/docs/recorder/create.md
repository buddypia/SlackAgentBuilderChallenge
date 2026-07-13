---
title: "Create a new video"
source_url: "https://www.remotion.dev/docs/recorder/create"
---

# Create a new video

## 開始方法

最初に、Recorderを起動します:

```bash
bun run dev
```

Remotionでは、各出力ビデオを「Composition」と呼びます。新しいCompositionを生成するには、2つの方法があります:

## 1. ビジュアル方式

`http://localhost:3000` を開き、左サイドバーの「empty」Compositionを右クリックします。「Duplicate」を選択してComposition IDを入力し、確認します。

## 2. 手動方式

コードエディタでプロジェクトを開きます。`remotion/Root.tsx` 内に空の `<Composition>` が見つかります:

```tsx
<Composition
  component={Main}
  id="empty"
  schema={videoConf}
  defaultProps={{
    theme: 'light' as const,
    canvasLayout: 'square' as const,
    scenes: [],
    scenesAndMetadata: [],
    platform: 'x' as const,
  }}
  calculateMetadata={calcMetadata}
/>
```

`<Composition />` コンポーネントをコピー・ペーストして複製し、`"empty"` と異なる `id` を指定します:

```tsx title="remotion/Root.tsx"
<Composition
  component={Main}
  id="empty"
  schema={videoConf}
  defaultProps={{
    theme: "light" as const,
    canvasLayout: "square" as const,
    scenes: [],
    scenesAndMetadata: [],
  }}
  calculateMetadata={calcMetadata}
/>
<Composition
  component={Main}
  id="my-video"
  schema={videoConf}
  defaultProps={{
    theme: "light" as const,
    canvasLayout: "square" as const,
    scenes: [],
    scenesAndMetadata: [],
  }}
  calculateMetadata={calcMetadata}
/>
```

保存すると、新しいCompositionが `http://localhost:3000` のRemotionStudioに表示されます。
