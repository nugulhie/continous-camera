# React Native Resource Design

## Direction

Build the product as a React Native app with a native media core. React Native owns UI, app state, session timeline, export progress, and highlight review. Native code owns camera capture, segment finalization, video normalization, stitching/export, frame extraction, and performance-sensitive highlight preprocessing.

This is a PoC for algorithm validation, not a polished consumer app. Prioritize measurable proof of video continuity, stitching, local storage optimization, and highlight/photo extraction. The final deliverable should be portable enough to pitch or adapt to camera manufacturers such as Sony or Canon.

## Runtime Stack

- React Native with TypeScript.
- `react-native-vision-camera` for camera preview, lens selection, video capture, and frame processing extension points.
- Native iOS module using AVFoundation for export/stitching and frame extraction.
- Native Android module using CameraX, MediaCodec, MediaMuxer, and MediaMetadataRetriever.
- Local database: SQLite, preferably via a performant RN binding, for session/segment/highlight indexes.
- Local files: app-private media directory for raw segments, thumbnails, extracted photos, and exports.

## App Modules

```text
src/
  app/                  navigation, permissions, app lifecycle
  camera/               camera screen, lens/facing state, recording controls
  timeline/             session timeline, segment list, playback model
  storage/              JS facade for media paths, quota UI, cleanup actions
  export/               export jobs, progress UI, saved video handoff
  highlights/           highlight list, reason labels, photo extraction UI
  settings/             quality preset, storage limits, AI mode
  native/               typed JS interfaces for iOS/Android native modules
```

## Native Modules

### `NativeSegmentRecorder`

- Start, pause, stop, and finalize segment recording.
- Select camera facing and widest available rear lens; target 0.5x when supported.
- Emit segment metadata: file path, duration, codec, fps, resolution, orientation, lens, facing, timestamps.
- Handle interruptions: app backgrounding, camera permission loss, thermal/storage warnings.

### `NativeTimelineExporter`

- Normalize segment orientation, resolution, fps, codec, and audio layout.
- Concatenate compatible segments without transcoding where possible.
- Transcode only mismatched segments or final output when needed.
- Report progress, cancellation, and resumable failure state.

### `NativeFrameExtractor`

- Extract a still image at a timeline timestamp.
- Prefer nearest high-quality frame around the requested time.
- Generate segment thumbnails and transition thumbnails.

### `NativeHighlightAnalyzer`

- Sample frames cheaply.
- Compute candidate scores from motion, scene change, face/person presence, audio peaks, manual marks, and optional GPS/viewpoint signals.
- Return explainable reason codes, not only scores.

## Data Resources

### Tables

```text
recording_sessions(id, title, created_at, status, preset, export_path)
video_segments(id, session_id, file_path, start_ms, duration_ms, facing, lens_zoom,
               codec, width, height, fps, bitrate, orientation_start, orientation_end,
               transition_in, transition_out)
highlight_candidates(id, session_id, segment_id, timestamp_ms, score, reasons_json,
                     photo_path, created_at)
export_jobs(id, session_id, status, progress, output_path, error_message)
```

### File Layout

```text
app-media/
  sessions/{sessionId}/
    segments/{segmentId}.mp4
    thumbnails/{segmentId}.jpg
    photos/{highlightId}.jpg
    exports/{sessionId}.mp4
    timeline.json
```

## Algorithm Resources

### Continuity Algorithm

Use timeline metadata as the source of truth. Every camera switch or interruption closes the current segment and opens a new one. Store transition metadata with previous last-frame thumbnail, next first-frame thumbnail, orientation delta, elapsed gap, and switch reason.

### Merge Algorithm

1. Read ordered segments from SQLite.
2. Probe codec, fps, resolution, audio, duration, and orientation.
3. Fast path: concatenate without transcode when properties match.
4. Slow path: normalize mismatched segments to the selected export preset.
5. Write final export atomically, then mark the session export complete.

### Optimization Algorithm

- Segment length target: 30-120 seconds.
- Quality presets: `proof`, `balanced`, `quality`.
- Background export queue with cancellation.
- Storage quota manager that warns before capture risk.
- Avoid reading full videos into JS memory.
- Keep native work off the JS thread.

### Highlight Algorithm

1. First pass samples frames/audio/motion at low frequency.
2. Candidate windows are ranked by score and diversity.
3. Second pass analyzes only candidate windows.
4. The UI shows timestamp, score, reason codes, and extract-photo action.

## Design Resources

- Fullscreen camera view with compact controls.
- Single large record/stop control.
- Camera flip button and 0.5x/wide-lens indicator.
- Session timeline scrubber.
- Export progress sheet.
- Highlight review strip with extracted-photo action.
- Storage warning banner.

## Device Resources

- iPhone and Android real devices are required; simulator/emulator is insufficient for camera validation.
- Test at least one iPhone with ultra-wide lens and one Android device with CameraX wide-angle support.
- Need long-recording tests for thermal, battery, backgrounding, and storage pressure.

## Permissions

- Camera.
- Microphone.
- Photo/media library save permission if exports need to appear outside app-private storage.
- Location only if route/viewpoint-based highlight scoring is included.

## PoC Milestones

1. RN app shell with VisionCamera preview and permissions.
2. Segment recording and local metadata index.
3. Timeline playback across multiple segments.
4. Rear 0.5x selection and front/rear switching via segment boundary.
5. Native export into one video.
6. Frame/photo extraction from timeline timestamp.
7. Lightweight highlight candidate scoring.
8. Storage quota and export performance profiling.
9. Manufacturer-facing demo package: raw segments, merged output, metrics, known failure cases, and portability notes.

## Main Risks

- VisionCamera may not expose enough control for every target device; keep native module escape hatches from day one.
- Front/rear continuity is perceptual, not physically exact.
- Export performance can dominate UX unless stream-copy fast paths are implemented.
- AI highlight quality depends on real travel footage; synthetic test videos are not enough.
