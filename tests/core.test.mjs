import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTimeline,
  createMergePlan,
  estimateSegmentBytes,
  evaluateStoragePressure,
  locateTimelineFrame,
  scoreHighlights
} from '../src/core/index.js';

const baseSegment = {
  sessionId: 's1',
  codec: 'h264',
  width: 1920,
  height: 1080,
  fps: 30,
  bitrate: 8_000_000,
  audioChannels: 2,
  lensZoom: 0.5,
  facing: 'rear',
  orientationStartDeg: 0,
  orientationEndDeg: 0
};

test('buildTimeline preserves ordered segment continuity and transition metadata', () => {
  const timeline = buildTimeline([
    { ...baseSegment, id: 'b', filePath: 'b.mp4', startedAtMs: 11_000, durationMs: 5_000, facing: 'front', orientationStartDeg: 25 },
    { ...baseSegment, id: 'a', filePath: 'a.mp4', startedAtMs: 0, durationMs: 10_000 }
  ]);

  assert.equal(timeline.length, 2);
  assert.equal(timeline[0].source.id, 'a');
  assert.equal(timeline[1].gapBeforeMs, 1_000);
  assert.equal(timeline[1].transitionIn.recommendation, 'crossfade');
  assert.deepEqual(timeline[1].transitionIn.reasons, ['camera_facing_changed', 'visible_time_gap', 'large_orientation_delta']);
});

test('locateTimelineFrame maps global timeline time to segment time', () => {
  const timeline = buildTimeline([
    { ...baseSegment, id: 'a', filePath: 'a.mp4', startedAtMs: 0, durationMs: 10_000 },
    { ...baseSegment, id: 'b', filePath: 'b.mp4', startedAtMs: 10_200, durationMs: 5_000 }
  ]);

  assert.deepEqual(locateTimelineFrame(timeline, 12_000), {
    segmentId: 'b',
    segmentTimestampMs: 1_800
  });
});

test('createMergePlan stream-copies compatible segments and normalizes mismatches', () => {
  const plan = createMergePlan([
    { ...baseSegment, id: 'a', filePath: 'a.mp4', startedAtMs: 0, durationMs: 10_000 },
    { ...baseSegment, id: 'b', filePath: 'b.mp4', startedAtMs: 10_000, durationMs: 10_000, width: 1280, height: 720 }
  ], 'balanced');

  assert.equal(plan.steps[0].action, 'copy');
  assert.equal(plan.steps[1].action, 'normalize');
  assert.deepEqual(plan.steps[1].reasons, ['resolution']);
});

test('storage pressure detects warning and stop thresholds', () => {
  const pendingCaptureBytes = estimateSegmentBytes(8_000_000, 60_000);
  const gb = 1_000_000_000;

  assert.equal(evaluateStoragePressure({ usedBytes: 1 * gb, availableBytes: 9 * gb }).level, 'ok');
  assert.equal(evaluateStoragePressure({ usedBytes: 8.45 * gb, availableBytes: 1.55 * gb, pendingCaptureBytes }).level, 'warning');
  assert.equal(evaluateStoragePressure({ usedBytes: 9.45 * gb, availableBytes: 0.55 * gb, pendingCaptureBytes }).level, 'stop');
});

test('scoreHighlights ranks explainable candidates with diversity', () => {
  const highlights = scoreHighlights([
    { segmentId: 'a', timestampMs: 1_000, motion: 0.9, sceneChange: 0.9, faceConfidence: 0.1 },
    { segmentId: 'a', timestampMs: 2_000, motion: 1, sceneChange: 0.95, faceConfidence: 0.1 },
    { segmentId: 'a', timestampMs: 9_000, audio: 0.9, faceConfidence: 0.9, manualMark: 1 }
  ], { minScore: 0.3, diversityWindowMs: 5_000 });

  assert.equal(highlights.length, 2);
  assert.deepEqual(highlights[0].reasons, ['motion', 'scene_change']);
  assert.deepEqual(highlights[1].reasons, ['audio', 'face', 'manual_mark']);
});
