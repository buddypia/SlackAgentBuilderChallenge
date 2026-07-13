---
title: "Generate captions"
source_url: "https://www.remotion.dev/docs/recorder/captions"
---

# Generate captions

The Remotion Recorder utilizes "Whisper.cpp for fast and accurate transcriptions." Captions are generated automatically whenever you record a clip and are stored in the same directory as recordings.

## Installation Process

Upon first recording completion, Whisper.cpp and its 1.5GB model download automatically—a process requiring several minutes. "Captions are only generated for files with the `webcam` prefix."

## Manual Corrections

Should transcription errors occur, the documentation directs users to the captions editing guide for correction methods.

## CLI Caption Generation

External recordings support caption generation via command line. Files must begin with the `webcam` prefix; others are disregarded. Generated JSON caption files are placed in `public/<composition-id>/sub[timestamp].json`.

```
bun sub.ts
```

## Multilingual Support

Non-English recordings require configuration changes in `config/whisper.ts`. Users should adjust the language setting to a supported value and select an appropriate model—preferably larger models for non-English transcription. Model selection should exclude `.en` variants.
