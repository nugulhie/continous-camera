# Planner Report

## Summary

This is a new mobile camera PoC for proving an action-camera-style continuous travel recording algorithm. The product should let a user tap to record short or long moments, accumulate local video segments, preserve continuity across segments and camera switches, merge them into one replayable video, and extract still photos or AI-selected highlights.

## Goal Alignment

- Primary goal: prove the algorithm for continuous first-person travel recording on a mobile app before action-cam hardware.
- User value: record a trip as many natural camera moments, then replay/export it as one continuous experience.
- Differentiator: optimized segment capture, metadata-based continuity, local storage management, stitching, and AI highlight extraction.

## Scope

### Add

- Recording session model with multiple video segments.
- Timeline metadata: segment start/end, camera side, lens zoom, orientation, device motion, GPS if available, and continuity anchors.
- Local segment store with cleanup and storage-pressure policy.
- Merge/export pipeline that concatenates segments and normalizes codec, orientation, audio, and timing.
- Still-photo extraction from a timestamp or selected highlight.
- Highlight scoring pipeline using visual/audio/motion signals.

### Defer

- Dedicated action-camera hardware integration.
- Full AR reconstruction or 3D scene mapping.
- Cloud training pipeline for highlight AI.
- Multi-user shared trip editing.

## Impact Analysis

No existing source modules are present. Expected future domains:

- `camera/`: camera session, lens selection, front/rear switching.
- `recording/`: segment writer, session timeline, state machine.
- `storage/`: local media store, quota, cleanup, indexing.
- `stitching/`: merge/export pipeline.
- `highlights/`: frame sampling, scoring, photo/video extraction.
- `playback/`: continuous preview and export viewer.

## Critical Risks

- Front/rear continuity cannot be visually perfect because camera viewpoints differ. The PoC should hide transitions with metadata-aware cuts, optical-flow similarity, or short crossfade/stabilization rather than promising impossible geometric continuity.
- Mobile thermal and battery limits can break long-running capture.
- Local storage grows quickly; segment duration, bitrate, and cleanup policy must be designed early.
- Merging segments after capture is safer than trying to maintain one open file across camera switches.
- AI highlight detection must be cheap enough for mobile; frame sampling and staged inference are required.

## Recommended MVP

1. Record fixed-duration or user-controlled segments to local storage.
2. Store timeline metadata beside each segment.
3. Allow rear 0.5x capture where available; fallback to widest available lens.
4. Support front/rear switch by closing current segment and starting a new segment with transition metadata.
5. Merge segments into a single exported video.
6. Extract a photo from a selected timestamp.
7. Add lightweight highlight scoring from motion spikes, scene changes, faces, audio peaks, and manual taps.

## Planner Questions

- Which mobile stack should be used first?
- Is export speed or recording stability more important for the first demo?
- Should GPS route/map overlays be part of the PoC or postponed?
