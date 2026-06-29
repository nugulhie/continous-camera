/**
 * Score sampled sensor/frame/audio signals into highlight candidates.
 *
 * @param {import('./models.js').SensorSample[]} samples
 * @param {{minScore?: number, maxCandidates?: number, diversityWindowMs?: number}} [options]
 * @returns {{segmentId: string, timestampMs: number, score: number, reasons: import('./models.js').HighlightReason[]}[]}
 */
export function scoreHighlights(samples, options = {}) {
  const minScore = options.minScore ?? 0.55;
  const maxCandidates = options.maxCandidates ?? 12;
  const diversityWindowMs = options.diversityWindowMs ?? 5_000;

  const scored = samples
    .map(scoreSample)
    .filter((candidate) => candidate.score >= minScore)
    .sort((a, b) => b.score - a.score);

  const selected = [];
  for (const candidate of scored) {
    const tooClose = selected.some((existing) => (
      existing.segmentId === candidate.segmentId &&
      Math.abs(existing.timestampMs - candidate.timestampMs) < diversityWindowMs
    ));
    if (!tooClose) selected.push(candidate);
    if (selected.length >= maxCandidates) break;
  }

  return selected.sort((a, b) => a.timestampMs - b.timestampMs);
}

function scoreSample(sample) {
  const weights = [
    ['motion', sample.motion ?? 0, 0.22],
    ['audio', sample.audio ?? 0, 0.16],
    ['scene_change', sample.sceneChange ?? 0, 0.2],
    ['face', sample.faceConfidence ?? 0, 0.18],
    ['manual_mark', sample.manualMark ?? 0, 0.18],
    ['viewpoint', sample.viewpoint ?? 0, 0.06]
  ];

  let score = 0;
  const reasons = [];
  for (const [reason, rawValue, weight] of weights) {
    const value = clamp01(rawValue);
    score += value * weight;
    if (value >= 0.72) reasons.push(reason);
  }

  return {
    segmentId: sample.segmentId,
    timestampMs: sample.timestampMs,
    score: Number(score.toFixed(4)),
    reasons
  };
}

function clamp01(value) {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}
