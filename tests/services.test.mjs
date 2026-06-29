import test from 'node:test';
import assert from 'node:assert/strict';
import { MockFrameExtractor, MockSegmentRecorder, MockTimelineExporter, createIncrementingClock } from '../src/adapters/mockNative.js';
import { ExportService } from '../src/services/exportService.js';
import { HighlightService } from '../src/services/highlightService.js';
import { RecordingService } from '../src/services/recordingService.js';
import { InMemorySessionRepository } from '../src/services/sessionRepository.js';
import { runPocScenario } from '../src/usecases/runPocScenario.js';

function idFactory(prefix) {
  const counters = idFactory.counters ??= new Map();
  const next = (counters.get(prefix) ?? 0) + 1;
  counters.set(prefix, next);
  return `${prefix}_${next}`;
}

test('recording/export/highlight services run a complete PoC flow through isolated core contracts', async () => {
  idFactory.counters = new Map();
  const repository = new InMemorySessionRepository();
  const recorder = new MockSegmentRecorder({ clock: createIncrementingClock({ stepMs: 12_000 }), idFactory });
  const recording = new RecordingService({ repository, recorder, idFactory, now: () => 1_000 });
  const exporter = new ExportService({ repository, exporter: new MockTimelineExporter(), idFactory });
  const highlights = new HighlightService({ repository, frameExtractor: new MockFrameExtractor() });

  const session = recording.createSession({ title: 'Trail demo', preset: 'balanced' });
  await recording.startRecording({ sessionId: session.id, facing: 'rear', preferWide: true });
  await recording.switchCamera({ sessionId: session.id, facing: 'front' });
  await recording.stopRecording(session.id);

  const timeline = recording.getTimeline(session.id);
  assert.equal(timeline.length, 2);
  assert.equal(timeline[0].source.lensZoom, 0.5);
  assert.equal(timeline[1].source.facing, 'front');

  const exportResult = await exporter.exportSession({
    sessionId: session.id,
    outputPath: `app-media/sessions/${session.id}/exports/${session.id}.mp4`
  });
  assert.equal(exportResult.plan.canStreamCopyAll, true);
  assert.equal(repository.getSession(session.id).status, 'complete');

  const candidates = highlights.analyzeSamples({
    sessionId: session.id,
    samples: [
      { segmentId: 'segment_1', timestampMs: 2_000, motion: 0.9, sceneChange: 0.9 },
      { segmentId: 'segment_2', timestampMs: 18_000, faceConfidence: 0.9, manualMark: 1 }
    ],
    options: { minScore: 0.3 }
  });
  assert.equal(candidates.length, 2);

  const photo = await highlights.extractPhoto({
    sessionId: session.id,
    timelineTimestampMs: 3_000,
    outputPath: `app-media/sessions/${session.id}/photos/photo_1.jpg`
  });
  assert.equal(photo.photoPath, `app-media/sessions/${session.id}/photos/photo_1.jpg`);
});

test('runPocScenario emits manufacturer-facing evidence metrics', async () => {
  const result = await runPocScenario();

  assert.equal(result.metrics.segmentCount, 3);
  assert.equal(result.metrics.maxSwitchGapMs, 0);
  assert.equal(result.metrics.canStreamCopyAll, true);
  assert.equal(result.metrics.highlightCount, 3);
  assert.equal(result.segments[0].lensZoom, 0.5);
  assert.equal(result.segments[1].facing, 'front');
  assert.equal(result.extractedPhoto.photoPath, 'app-media/sessions/session_1/photos/photo_1.jpg');
});
