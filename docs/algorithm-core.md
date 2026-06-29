# Algorithm Core

## Boundary

`src/core` is the algorithm package. It must stay independent from React Native, iOS, Android, camera APIs, filesystem APIs, databases, and UI state. It only accepts plain objects and returns deterministic plans or scores.

Platform code belongs behind ports in `src/adapters`.

```text
React Native UI
  -> app services
    -> src/core pure algorithms
    -> src/adapters native ports
      -> iOS AVFoundation / Android CameraX / MediaCodec
```

## Current Algorithms

- `buildTimeline`: converts finalized segments into a continuous playback timeline.
- `locateTimelineFrame`: maps global timeline time to segment-local time for photo extraction.
- `createMergePlan`: decides stream-copy vs normalization for each segment.
- `evaluateStoragePressure`: classifies local storage state as `ok`, `warning`, or `stop`.
- `scoreHighlights`: ranks sampled motion/audio/visual signals into explainable highlight candidates.

## Change Rules

- Add new algorithm variants as pure functions first.
- Do not import native modules from `src/core`.
- Keep media execution in adapters; core should emit plans, not perform export.
- Store platform-specific data as normalized metadata before passing it into core.
- Cover algorithm changes with `node --test` tests.

## Verification

```bash
npm run check
npm test
```

## Next RN Integration Step

Create the RN app shell and call this core through a thin service layer:

```text
src/services/
  recordingService.js   uses NativeSegmentRecorder + buildTimeline
  exportService.js      uses createMergePlan + NativeTimelineExporter
  highlightService.js   uses NativeHighlightAnalyzer + scoreHighlights
```
