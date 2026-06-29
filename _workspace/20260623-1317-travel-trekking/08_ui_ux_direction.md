# UI/UX Direction

## Principle

This PoC UI should prove the video algorithm, not compete with consumer camera apps. Keep the first screen as the camera, keep controls minimal, and make algorithm evidence visible without forcing users into developer tooling.

## First Screen

- Fullscreen camera preview.
- One primary record/stop control.
- Camera switch control for front/rear transition tests.
- 0.5x/wide-lens status visible at all times.
- Lightweight HUD for switch gap, storage, and export path type.
- Bottom timeline sheet showing segment boundaries and continuity state.

## Key UX Decisions

- Treat each recording as a segment, but present the session as one continuous timeline.
- Show camera switches as timeline events, not errors.
- Keep photo extraction one tap away from the capture screen.
- Keep export visible but secondary; recording should be the primary action.
- Show highlight reason codes such as `motion`, `scene`, `audio`, `face`, and `viewpoint`.

## Manufacturer Demo Needs

The UI must surface evidence:

- Segment count.
- Switch gap.
- Lens/facing sequence.
- Stream-copy vs transcode export path.
- Highlight count and reason codes.
- Extracted photo timestamp.

## Prototype

Open `docs/ui-prototype.html` in a browser. It is a static interaction prototype with record, camera switch, export state, timeline, metrics, and highlight preview.

## RN Implementation Notes

- Start with this as a single `CameraScreen`.
- Keep the bottom sheet compact; avoid a separate editing screen in the first PoC.
- Use native camera preview as the visual background.
- Use algorithm service state directly for timeline and metrics.
- Avoid decorative UI that does not help capture, export, or evidence review.
