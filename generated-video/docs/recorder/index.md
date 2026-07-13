---
title: "Remotion Recorder"
source_url: "https://www.remotion.dev/docs/recorder/"
---

# Remotion Recorder

## Introduction

The Remotion Recorder is a video production tool **built entirely in JavaScript**.

## Recording

Record your facecam and screen in sync but independently. This allows you to create a dynamic layout later.

Record webcam and display as separate streams. Up to 4 sources can be recorded at the same time!

Ensure you are in the center of the video and you are not too close to the microphone.

## Different platforms require different formats

Each platform has its own conventions for how videos should look.

| Platform | Aspect Ratio | Audio | Captions |
|----------|--------------|-------|----------|
| **Twitter, LinkedIn** | 1:1 | Muted by default | Captions burned in |
| **YouTube** | 16:9 | Audio by default | Captions as .srt file, Endcard with related videos |
| **TikTok, Reels, Shorts** | 9:16 | Safe space at bottom required | Word-by-word captions |

The goal of the Recorder: Edit once **and feel native on each platform**.

This has measurable impact on performance. For instance, "a 1:1 video on X results in 30-35% higher video views and a 80-100% higher engagement rate".

## Captions are essential

Generate captions locally using Whisper.cpp. The Recorder will automatically install it for you.

AI will make mistakes - so we make it easy to correct them.

Features include:
- Captions have word-level timings
- Orphan words are avoided by balancing text layout
- Use `backticks` to highlight technical terms
- Fix captions quickly by clicking on a word
- Write a JavaScript function to fix common misspellings
- Captions are stored as editable JSON

## Agnostic endcards

Your viewer watched the entire video! Now don't make them forget about you.

If you post on Twitter, the call-to-action is "Follow" and your other platforms are linked.

If you post on YouTube, the call to action is "Subscribe" and cutouts for related videos are made.

The endcard is written with React and CSS, so can be easily customized.

## Customization

Having access to the entire source code, you can use CSS to customize the look of the Recorder.

The Recorder is built with TypeScript and React, and you can fully customize its behavior. It's a hackable video editor.

## Additional Features

- **Silence removal** - Automatically remove silence at the start and end of your take.
- **Music** - Add background music to your video and automatically fade between sections. Three exclusive tracks included.
- **Layouting** - The Recorder finds the ideal layout, even if mixing landscape and portrait videos.
- **Transitions** - Enable clean transitions between scenes.
- **Chapters** - Mark scenes as new chapters and automatically generate animated chapters.
- **B-Roll** - Add images and videos on top of your facecam or display.
- **Exporting** - Export with control over encoding options. Render via button click, CLI, Node.JS APIs, GitHub Actions, or AWS Lambda.

## See also

- Editor Starter

---

*Note: 9:16 format is not yet implemented.*
