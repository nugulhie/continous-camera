/**
 * Platform adapters implement these contracts in iOS/Android native code.
 * The algorithm core must never import React Native, AVFoundation, CameraX,
 * MediaCodec, filesystem APIs, or database APIs directly.
 */

/**
 * @typedef {Object} SegmentRecorderPort
 * @property {(input: {sessionId: string, facing: 'front' | 'rear', preferWide: boolean}) => Promise<void>} start
 * @property {() => Promise<import('../core/models.js').VideoSegment>} stop
 * @property {(facing: 'front' | 'rear') => Promise<import('../core/models.js').VideoSegment>} switchCamera
 */

/**
 * @typedef {Object} TimelineExporterPort
 * @property {(plan: ReturnType<import('../core/stitching.js').createMergePlan>, outputPath: string) => Promise<{outputPath: string, durationMs: number}>} export
 * @property {() => Promise<void>} cancel
 */

/**
 * @typedef {Object} FrameExtractorPort
 * @property {(input: {segmentPath: string, timestampMs: number, outputPath: string}) => Promise<{photoPath: string}>} extract
 */

export const NATIVE_PORT_NAMES = Object.freeze({
  segmentRecorder: 'NativeSegmentRecorder',
  timelineExporter: 'NativeTimelineExporter',
  frameExtractor: 'NativeFrameExtractor',
  highlightAnalyzer: 'NativeHighlightAnalyzer'
});
