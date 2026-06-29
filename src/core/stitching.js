import { QUALITY_PROFILES } from './models.js';

/**
 * Create a platform-neutral merge plan. Native adapters execute this plan.
 *
 * @param {import('./models.js').VideoSegment[]} orderedSegments
 * @param {import('./models.js').QualityPreset} preset
 * @returns {{targetProfile: import('./models.js').MediaProfile, steps: import('./models.js').MergeStep[], canStreamCopyAll: boolean}}
 */
export function createMergePlan(orderedSegments, preset = 'balanced') {
  const targetProfile = QUALITY_PROFILES[preset] ?? QUALITY_PROFILES.balanced;
  const normalizedTarget = { ...targetProfile };

  const steps = orderedSegments.map((segment) => {
    const reasons = mediaMismatchReasons(segment, normalizedTarget);
    return {
      action: reasons.length === 0 ? 'copy' : 'normalize',
      segmentId: segment.id,
      inputPath: segment.filePath,
      outputProfile: normalizedTarget,
      reasons
    };
  });

  return {
    targetProfile: normalizedTarget,
    steps,
    canStreamCopyAll: steps.every((step) => step.action === 'copy')
  };
}

/**
 * @param {import('./models.js').VideoSegment} segment
 * @param {import('./models.js').MediaProfile} target
 * @returns {string[]}
 */
export function mediaMismatchReasons(segment, target) {
  const reasons = [];
  if (segment.codec !== target.codec) reasons.push('codec');
  if (segment.width !== target.width || segment.height !== target.height) reasons.push('resolution');
  if (segment.fps !== target.fps) reasons.push('fps');
  if ((segment.audioChannels ?? target.audioChannels) !== target.audioChannels) reasons.push('audio_channels');
  if (segment.bitrate > target.bitrate * 1.25 || segment.bitrate < target.bitrate * 0.5) reasons.push('bitrate');
  return reasons;
}
