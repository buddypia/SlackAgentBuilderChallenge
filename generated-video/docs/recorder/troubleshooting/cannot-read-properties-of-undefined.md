---
title: "Cannot read properties of undefined (reading 'decode')"
source_url: "https://www.remotion.dev/docs/recorder/troubleshooting/cannot-read-properties-of-undefined"
---

# Cannot read properties of undefined (reading 'decode')

## Issue Description

If you encounter the following error when launching the Studio:

```
Cannot read properties of undefined (reading 'decode')
  at new URLStateMachine
  at module.exports.basic
```

This indicates a Bun-related problem occurring after a Remotion upgrade.

## Solution

Resolve the issue by executing these commands:

```
rm -rf node_modules
bun i
```

## Status

The development team is actively working to address this problem in a future release.
