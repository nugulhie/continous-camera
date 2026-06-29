# Algorithm Validation Strategy

## Product Position

This application is a PoC vehicle, not the final product. The final goal is to validate a video continuity, stitching, storage, and highlight extraction algorithm that can later be packaged for camera manufacturers such as Sony or Canon.

The mobile app should prove the algorithm under real capture constraints before investing in action-camera firmware, embedded SDKs, or manufacturer-specific integrations.

## Validation Goal

The PoC must answer one question:

Can segmented mobile capture be transformed into a continuous, replayable, exportable travel video with acceptable visual continuity, storage efficiency, and highlight/photo extraction quality?

## What Must Be Proven

### 1. Capture Continuity

- Multiple recording segments can be captured across one session.
- Front/rear camera switching does not break the timeline.
- 0.5x or widest-lens capture can be selected when hardware supports it.
- Segment boundaries are recoverable after interruption, crash, or storage pressure.

### 2. Timeline Reconstruction

- The app can replay the user's viewed sequence in correct order.
- Metadata is sufficient to explain each transition.
- Segment gaps, camera switches, and orientation changes are visible in the timeline model.

### 3. Stitching Quality

- Compatible segments can be merged without unnecessary transcoding.
- Mismatched segments can be normalized into one export.
- Audio/video sync remains acceptable.
- Export output is playable outside the app.

### 4. Optimization

- Local storage usage is predictable.
- Segment indexing avoids expensive full-folder scans.
- Export and highlight analysis do not block the UI.
- The design can later move from mobile hardware to camera hardware.

### 5. Highlight and Photo Extraction

- The algorithm can identify candidate highlight moments.
- Each candidate has explainable reason codes.
- A user can extract a still image from any selected moment.
- Extracted photos match the timeline frame closely enough for user trust.

## Manufacturer-Facing Evidence

The PoC should produce evidence suitable for a technical pitch:

- Before/after examples: raw segments vs merged output.
- Metrics: switch gap, export time, storage usage, sync drift, highlight processing time.
- Failure cases: unsupported lens, camera switch gap, thermal pressure, low storage.
- Architecture: portable media-core boundary that can be adapted to embedded camera SDKs.
- Demo script: record travel sequence, switch cameras, export video, extract highlight photos.

## Non-Goals

- Building a polished consumer app.
- Supporting every Android device perfectly in the first pass.
- Training a proprietary AI model.
- Implementing firmware-level camera integration.
- Guaranteeing geometrically perfect continuity between front and rear cameras.

## Acceptance Metrics

| Area | PoC Target |
|------|------------|
| Segment loss | 0 lost finalized segments in manual test runs |
| Camera switch timeline gap | Under 500 ms target where hardware permits |
| Export success | 95%+ on supported test devices |
| AV sync drift | Under 100 ms in exported video |
| Highlight processing | No slower than 1x video duration for first PoC |
| Storage warning | Triggered before capture failure risk |
| Photo extraction | Frame visually matches selected timestamp |

## Recommended Build Bias

Favor measurable algorithm correctness over UI breadth. Every feature should either validate capture continuity, stitching, optimization, or highlight extraction. UI should remain minimal unless it directly supports demonstrating the algorithm.

## Future Packaging

Keep the algorithm boundaries separable:

- `TimelineModel`: portable metadata format.
- `SegmentRecorder`: platform-specific capture adapter.
- `TimelineStitcher`: media pipeline, replaceable per target platform.
- `HighlightAnalyzer`: model/scoring layer, replaceable for embedded or cloud variants.
- `ExportProfile`: output configuration for mobile, action-cam firmware, or manufacturer SDK.

This separation is the bridge from React Native PoC to a camera-company deliverable.
