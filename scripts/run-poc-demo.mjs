import { runPocScenario } from '../src/usecases/runPocScenario.js';

const result = await runPocScenario();

console.log(JSON.stringify({
  session: result.session,
  metrics: result.metrics,
  segments: result.segments.map((segment) => ({
    id: segment.id,
    facing: segment.facing,
    lensZoom: segment.lensZoom,
    durationMs: segment.durationMs,
    filePath: segment.filePath
  })),
  transitions: result.timeline
    .filter((entry) => entry.transitionIn)
    .map((entry) => entry.transitionIn),
  highlights: result.highlightCandidates,
  extractedPhoto: result.extractedPhoto
}, null, 2));
