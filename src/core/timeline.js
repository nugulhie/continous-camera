import { DEFAULT_LIMITS } from './models.js';

/**
 * Build a deterministic playback timeline from finalized video segments.
 * The timeline is the source of truth; physical files remain replaceable.
 *
 * @param {import('./models.js').VideoSegment[]} segments
 * @param {{preferredSwitchGapMs?: number}} [options]
 * @returns {import('./models.js').TimelineSegment[]}
 */
export function buildTimeline(segments, options = {}) {
  const preferredSwitchGapMs = options.preferredSwitchGapMs ?? DEFAULT_LIMITS.preferredSwitchGapMs;
  const sorted = [...segments].sort((a, b) => a.startedAtMs - b.startedAtMs || a.id.localeCompare(b.id));
  let cursorMs = 0;

  return sorted.map((segment, index) => {
    const previous = sorted[index - 1];
    const gapBeforeMs = previous ? Math.max(0, segment.startedAtMs - (previous.startedAtMs + previous.durationMs)) : 0;
    const transitionIn = previous ? buildTransition(previous, segment, gapBeforeMs, preferredSwitchGapMs) : null;
    const timelineStartMs = cursorMs + gapBeforeMs;
    const timelineEndMs = timelineStartMs + segment.durationMs;
    cursorMs = timelineEndMs;

    return {
      source: segment,
      timelineStartMs,
      timelineEndMs,
      gapBeforeMs,
      transitionIn
    };
  });
}

/**
 * @param {import('./models.js').TimelineSegment[]} timeline
 * @param {number} timelineTimestampMs
 * @returns {{segmentId: string, segmentTimestampMs: number} | null}
 */
export function locateTimelineFrame(timeline, timelineTimestampMs) {
  const item = timeline.find((entry) => timelineTimestampMs >= entry.timelineStartMs && timelineTimestampMs <= entry.timelineEndMs);
  if (!item) return null;
  return {
    segmentId: item.source.id,
    segmentTimestampMs: Math.max(0, timelineTimestampMs - item.timelineStartMs)
  };
}

function buildTransition(previous, next, gapMs, preferredSwitchGapMs) {
  const orientationDeltaDeg = smallestAngleDelta(previous.orientationEndDeg, next.orientationStartDeg);
  const reasons = [];

  if (previous.facing !== next.facing) reasons.push('camera_facing_changed');
  if (previous.lensZoom !== next.lensZoom) reasons.push('lens_zoom_changed');
  if (gapMs > preferredSwitchGapMs) reasons.push('visible_time_gap');
  if (orientationDeltaDeg > 20) reasons.push('large_orientation_delta');

  let recommendation = 'hard_cut';
  if (gapMs <= preferredSwitchGapMs && orientationDeltaDeg <= 10) recommendation = 'smooth_cut';
  if (gapMs <= preferredSwitchGapMs && orientationDeltaDeg > 10) recommendation = 'stabilize';
  if (gapMs > preferredSwitchGapMs) recommendation = 'crossfade';

  return {
    fromSegmentId: previous.id,
    toSegmentId: next.id,
    gapMs,
    orientationDeltaDeg,
    recommendation,
    reasons
  };
}

function smallestAngleDelta(a, b) {
  const diff = Math.abs(((b - a + 540) % 360) - 180);
  return Number.isFinite(diff) ? diff : 0;
}
