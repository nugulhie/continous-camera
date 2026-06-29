/**
 * @typedef {'front' | 'rear'} CameraFacing
 * @typedef {'proof' | 'balanced' | 'quality'} QualityPreset
 * @typedef {'motion' | 'face' | 'audio' | 'scene_change' | 'manual_mark' | 'viewpoint'} HighlightReason
 *
 * @typedef {Object} RecordingSession
 * @property {string} id
 * @property {string} title
 * @property {number} createdAtMs
 * @property {'recording' | 'paused' | 'exporting' | 'complete'} status
 * @property {QualityPreset} preset
 *
 * @typedef {Object} VideoSegment
 * @property {string} id
 * @property {string} sessionId
 * @property {string} filePath
 * @property {number} startedAtMs
 * @property {number} durationMs
 * @property {CameraFacing} facing
 * @property {number} lensZoom
 * @property {string} codec
 * @property {number} width
 * @property {number} height
 * @property {number} fps
 * @property {number} bitrate
 * @property {number} orientationStartDeg
 * @property {number} orientationEndDeg
 * @property {number} [audioChannels]
 * @property {string} [transitionIn]
 * @property {string} [transitionOut]
 *
 * @typedef {Object} TimelineSegment
 * @property {VideoSegment} source
 * @property {number} timelineStartMs
 * @property {number} timelineEndMs
 * @property {number} gapBeforeMs
 * @property {Transition | null} transitionIn
 *
 * @typedef {Object} Transition
 * @property {string} fromSegmentId
 * @property {string} toSegmentId
 * @property {number} gapMs
 * @property {number} orientationDeltaDeg
 * @property {'hard_cut' | 'smooth_cut' | 'crossfade' | 'stabilize'} recommendation
 * @property {string[]} reasons
 *
 * @typedef {Object} MediaProfile
 * @property {string} codec
 * @property {number} width
 * @property {number} height
 * @property {number} fps
 * @property {number} bitrate
 * @property {number} audioChannels
 *
 * @typedef {Object} MergeStep
 * @property {'copy' | 'normalize'} action
 * @property {string} segmentId
 * @property {string} inputPath
 * @property {MediaProfile} outputProfile
 * @property {string[]} reasons
 *
 * @typedef {Object} SensorSample
 * @property {string} segmentId
 * @property {number} timestampMs
 * @property {number} [motion]
 * @property {number} [audio]
 * @property {number} [sceneChange]
 * @property {number} [faceConfidence]
 * @property {number} [manualMark]
 * @property {number} [viewpoint]
 */

export const QUALITY_PROFILES = Object.freeze({
  proof: Object.freeze({ codec: 'h264', width: 1280, height: 720, fps: 30, bitrate: 4_000_000, audioChannels: 2 }),
  balanced: Object.freeze({ codec: 'h264', width: 1920, height: 1080, fps: 30, bitrate: 8_000_000, audioChannels: 2 }),
  quality: Object.freeze({ codec: 'h264', width: 3840, height: 2160, fps: 30, bitrate: 20_000_000, audioChannels: 2 })
});

export const DEFAULT_LIMITS = Object.freeze({
  targetSegmentMinMs: 30_000,
  targetSegmentMaxMs: 120_000,
  preferredSwitchGapMs: 500,
  maxAvSyncDriftMs: 100,
  storageWarningRatio: 0.85,
  storageStopRatio: 0.95
});
