# Architect Design

## Planner Additions

The planner scope is directionally correct, but "continue perfectly from previous video" needs a technical constraint: front/rear cameras and segment boundaries cannot guarantee true physical continuity. The architecture should preserve timeline continuity and perceptual continuity, using transition metadata and post-processing to make discontinuities acceptable.

## Domain Overview

Use a segmented capture architecture:

1. The app records each uninterrupted camera stream as a segment file.
2. A timeline database stores metadata for every segment.
3. Preview uses the timeline to replay segments continuously.
4. Export uses a stitching pipeline to produce one video file.
5. Highlight extraction reads the same timeline and sampled frames.

## Module Structure

```text
src/
  camera/
    CameraController
    LensSelector
    CameraSwitchCoordinator
  recording/
    RecordingSession
    SegmentRecorder
    TimelineBuilder
  storage/
    MediaStore
    SegmentIndex
    StorageQuotaManager
  stitching/
    VideoNormalizer
    TimelineStitcher
    ExportJob
  highlights/
    FrameSampler
    HighlightScorer
    PhotoExtractor
  playback/
    TimelinePlayer
    ExportPreview
```

## Data Model

```text
RecordingSession
- id
- title
- createdAt
- status: recording | paused | exporting | complete
- targetPreset: proof | balanced | quality

VideoSegment
- id
- sessionId
- filePath
- startedAt / endedAt
- durationMs
- cameraFacing: front | rear
- lensZoom: 0.5 | 1.0 | other
- codec / resolution / fps / bitrate
- orientationStart / orientationEnd
- motionSummary
- gpsSummary optional
- transitionIn / transitionOut

HighlightCandidate
- id
- sessionId
- segmentId
- timestampMs
- score
- reasons: motion | face | audio | scene_change | manual_mark
- extractedPhotoPath optional
```

## Core Algorithms

### Segment Capture

- Start a new segment on touch start, camera switch, lens switch, app interruption, or thermal/storage warning.
- Keep segment durations bounded, for example 30-120 seconds, to reduce corruption risk and make background processing cheap.
- Persist metadata immediately after each segment finalizes.

### Continuity

- Treat the timeline, not a single video file, as the source of truth.
- For camera switch continuity, close the current segment, start the next, and save transition metadata: reason, previous frame thumbnail, next first frame thumbnail, orientation delta, and time gap.
- For "AR-like" replay, preserve camera orientation/device motion and optionally render subtle transition stabilization during preview/export.

### Stitching

- Normalize segment codec, resolution, fps, orientation, and audio layout before concatenation.
- Prefer stream copy only when all media properties match; otherwise transcode to a shared export preset.
- Run export as a resumable background job with progress and cancellation.

### Storage Optimization

- Keep original segments until export succeeds.
- Maintain a local index instead of scanning media files repeatedly.
- Use presets:
  - `proof`: lower bitrate, faster export, small storage.
  - `balanced`: default PoC.
  - `quality`: higher bitrate for visual inspection.
- Trigger warnings and pause recommendations before storage exhaustion.

### AI Highlight Extraction

- First pass: cheap sampling every N frames or every 0.5-1.0 seconds.
- Score candidates using motion peaks, scene changes, face/person presence, audio peaks, GPS stops/viewpoints, and manual taps.
- Second pass: run heavier model only on candidate windows.
- Photo extraction should use the nearest high-quality frame around the selected timestamp, not necessarily the sampled frame.

## External Dependencies

- Native media APIs: AVFoundation on iOS or CameraX/MediaCodec/MediaMuxer on Android.
- Optional ML APIs: Core ML/Vision on iOS, ML Kit/TFLite on Android.
- Optional FFmpeg-like library only if native stitching is insufficient for PoC export needs.

## Migration Strategy

No existing app exists. Start with a single-platform prototype and keep the domain boundary portable. Implement Android first if CameraX + MediaCodec control is preferred; implement iOS first if AVFoundation export quality and device motion integration are preferred.

## Acceptance Criteria

- User can tap to start/stop recording.
- Multiple segments are stored locally under one session.
- Rear wide-angle capture uses 0.5x when available.
- Front/rear switch creates continuous timeline playback without losing previous footage.
- App exports a single merged video.
- User can extract a still photo from any timeline timestamp.
- AI highlight list appears after recording or export with explainable reasons.
