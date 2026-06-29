import { buildTimeline, locateTimelineFrame, scoreHighlights } from '../core/index.js';

export class HighlightService {
  constructor({ repository, frameExtractor = null }) {
    this.repository = repository;
    this.frameExtractor = frameExtractor;
  }

  analyzeSamples({ sessionId, samples, options }) {
    const highlights = scoreHighlights(samples, options);
    return this.repository.saveHighlights(sessionId, highlights);
  }

  async extractPhoto({ sessionId, timelineTimestampMs, outputPath }) {
    if (!this.frameExtractor) throw new Error('Frame extractor is not configured');

    const segments = this.repository.listSegments(sessionId);
    const frameLocation = locateTimelineFrame(
      buildTimeline(segments),
      timelineTimestampMs
    );

    if (!frameLocation) throw new Error(`No frame at timeline timestamp: ${timelineTimestampMs}`);

    const segment = this.repository.listSegments(sessionId).find((item) => item.id === frameLocation.segmentId);
    return this.frameExtractor.extract({
      segmentPath: segment.filePath,
      timestampMs: frameLocation.segmentTimestampMs,
      outputPath
    });
  }
}
