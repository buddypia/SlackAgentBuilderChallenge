---
title: "Exporting subtitles"
source_url: "https://www.remotion.dev/docs/recorder/exporting-subtitles"
---

# Exporting subtitles

## Non-landscape layout

When exporting video in `square` layout, subtitles are embedded directly into the video. This approach suits platforms like X and LinkedIn, where videos play muted by default in feeds. "It is important that the subtitles are always visible and have a large font size."

## Landscape layout

For `landscape` layout exports, subtitles are generated separately as ".srt file, located in `out/[composition-id]/captions.srt`." This uses the Artifact API within the EmitSrtFile component. When uploading to YouTube, users should include the SRT file so viewers can toggle subtitles and adjust font sizes through YouTube's native controls.

## Burn subtitles

To embed subtitles directly into landscape videos, locate the SrtPreviewAndEditor.tsx file and remove these lines:

```diff
-  // During rendering, you will get the actual .srt file instead of the preview.
-  if (useRemotionEnvironment().isRendering) {
-    return null;
-  }
```

After this modification, exported videos will display subtitles as an overlay.
