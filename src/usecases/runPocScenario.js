import { MockFrameExtractor, MockSegmentRecorder, MockTimelineExporter, createIncrementingClock } from '../adapters/mockNative.js';
import { ExportService } from '../services/exportService.js';
import { HighlightService } from '../services/highlightService.js';
import { RecordingService } from '../services/recordingService.js';
import { InMemorySessionRepository } from '../services/sessionRepository.js';

/**
 * Runs a deterministic end-to-end PoC scenario against mock native adapters.
 * This is manufacturer-facing evidence plumbing, not production app logic.
 *
 * @param {{title?: string, preset?: 'proof' | 'balanced' | 'quality'}} [input]
 */
export async function runPocScenario(input = {}) {
  const idFactory = createDeterministicIdFactory();
  const repository = new InMemorySessionRepository();
  const recorder = new MockSegmentRecorder({
    clock: createIncrementingClock({ startMs: 0, stepMs: 14_000 }),
    idFactory
  });

  const recording = new RecordingService({
    repository,
    recorder,
    idFactory,
    now: () => 1_000
  });
  const exporter = new ExportService({
    repository,
    exporter: new MockTimelineExporter(),
    idFactory
  });
  const highlights = new HighlightService({
    repository,
    frameExtractor: new MockFrameExtractor()
  });

  const session = recording.createSession({
    title: input.title ?? 'Manufacturer demo trail',
    preset: input.preset ?? 'balanced'
  });

  await recording.startRecording({ sessionId: session.id, facing: 'rear', preferWide: true });
  await recording.switchCamera({ sessionId: session.id, facing: 'front' });
  await recording.switchCamera({ sessionId: session.id, facing: 'rear' });
  await recording.stopRecording(session.id);

  const timeline = recording.getTimeline(session.id);
  const exportOutputPath = `app-media/sessions/${session.id}/exports/${session.id}.mp4`;
  const exportResult = await exporter.exportSession({ sessionId: session.id, outputPath: exportOutputPath });

  const highlightCandidates = highlights.analyzeSamples({
    sessionId: session.id,
    samples: [
      { segmentId: 'segment_1', timestampMs: 3_000, motion: 0.88, sceneChange: 0.91 },
      { segmentId: 'segment_2', timestampMs: 19_000, faceConfidence: 0.86, audio: 0.82 },
      { segmentId: 'segment_3', timestampMs: 35_000, manualMark: 1, viewpoint: 0.9 }
    ],
    options: { minScore: 0.2, diversityWindowMs: 4_000 }
  });

  const extractedPhoto = await highlights.extractPhoto({
    sessionId: session.id,
    timelineTimestampMs: 3_000,
    outputPath: `app-media/sessions/${session.id}/photos/photo_1.jpg`
  });

  return {
    session: repository.getSession(session.id),
    segments: repository.listSegments(session.id),
    timeline,
    export: exportResult,
    highlightCandidates,
    extractedPhoto,
    metrics: buildMetrics({ timeline, exportResult, highlightCandidates })
  };
}

function buildMetrics({ timeline, exportResult, highlightCandidates }) {
  const gaps = timeline.slice(1).map((entry) => entry.gapBeforeMs);
  const maxSwitchGapMs = gaps.length ? Math.max(...gaps) : 0;
  const transitionRecommendations = timeline
    .map((entry) => entry.transitionIn?.recommendation)
    .filter(Boolean);

  return {
    segmentCount: timeline.length,
    maxSwitchGapMs,
    transitionRecommendations,
    canStreamCopyAll: exportResult.plan.canStreamCopyAll,
    mergeStepCount: exportResult.plan.steps.length,
    highlightCount: highlightCandidates.length,
    exportedPath: exportResult.result.outputPath
  };
}

function createDeterministicIdFactory() {
  const counters = new Map();
  return (prefix) => {
    const next = (counters.get(prefix) ?? 0) + 1;
    counters.set(prefix, next);
    return `${prefix}_${next}`;
  };
}
