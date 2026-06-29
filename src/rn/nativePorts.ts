import {
  MockFrameExtractor,
  MockSegmentRecorder,
  MockTimelineExporter,
  createIncrementingClock
} from '../adapters/mockNative.js';

export function createNativePorts() {
  return {
    recorder: new MockSegmentRecorder({
      clock: createIncrementingClock({ startMs: Date.now(), stepMs: 12_000 })
    }),
    exporter: new MockTimelineExporter(),
    frameExtractor: new MockFrameExtractor()
  };
}
