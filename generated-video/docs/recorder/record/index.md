---
title: "Record using the interface"
source_url: "https://www.remotion.dev/docs/recorder/record/"
---

# Record using the interface

## Overview

The Remotion Recorder includes a built-in recording interface that allows you to capture clips and add them as scenes to your project.

## Setup

Start the Remotion Recorder with:

```tsx
bun run dev
```

A Vite application will launch at `http://localhost:4000`. Open this URL in your browser and grant access to your webcam and microphone.

## Composition Selection

Recordings are stored in a `public` subfolder named after the composition ID. For a composition called `my-video`, recordings go to `public/my-video`.

Use the top-right dropdown to create a new folder matching your composition ID.

## Source Configuration

In the top-left panel, select your webcam and microphone. Optionally select a screen to record from the top-right panel.

## Pre-Recording Checklist

- Test audio with "Test One Two Three" and verify the volume meter stays below red
- Ensure proper framing and enable the crop target overlay if needed
- Keep recordings brief to minimize errors and simplify editing
- The recorder will automatically trim leading silence
- No countdown occurs; recording starts immediately

## Recording Process

Press `R` or click the start button to begin. Click the stop button when finished.

## After Recording

After completing a take you're satisfied with, select "Use this take." The system will:

- Convert WebM videos to MP4 format
- Place files in `public/[composition-id]`
- Generate captions using Whisper.cpp

Unwanted recordings can be discarded via "Discard and retake."

## Hosted Alternative

The hosted version at `record.remotion.dev` downloads recordings to your Downloads folder instead. Use the `copy.ts` and `sub.ts` scripts to transfer files to your project:

```bash
bun copy.ts
bun sub.ts
```
