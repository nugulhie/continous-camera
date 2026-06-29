import { DEFAULT_LIMITS } from './models.js';

/**
 * @param {{usedBytes: number, availableBytes: number, pendingCaptureBytes?: number}} storage
 * @param {{warningRatio?: number, stopRatio?: number}} [limits]
 * @returns {{level: 'ok' | 'warning' | 'stop', projectedRatio: number, reasons: string[]}}
 */
export function evaluateStoragePressure(storage, limits = {}) {
  const warningRatio = limits.warningRatio ?? DEFAULT_LIMITS.storageWarningRatio;
  const stopRatio = limits.stopRatio ?? DEFAULT_LIMITS.storageStopRatio;
  const total = storage.usedBytes + storage.availableBytes;
  const projectedUsed = storage.usedBytes + (storage.pendingCaptureBytes ?? 0);
  const projectedRatio = total <= 0 ? 1 : projectedUsed / total;
  const reasons = [];

  if (storage.availableBytes <= 0) reasons.push('no_available_space');
  if (storage.pendingCaptureBytes && storage.pendingCaptureBytes > storage.availableBytes) reasons.push('pending_capture_exceeds_available');

  if (projectedRatio >= stopRatio) {
    reasons.push('stop_ratio_exceeded');
    return { level: 'stop', projectedRatio, reasons };
  }

  if (projectedRatio >= warningRatio) {
    reasons.push('warning_ratio_exceeded');
    return { level: 'warning', projectedRatio, reasons };
  }

  return { level: 'ok', projectedRatio, reasons };
}

/**
 * @param {number} bitrate bits per second
 * @param {number} durationMs
 * @returns {number}
 */
export function estimateSegmentBytes(bitrate, durationMs) {
  return Math.ceil((bitrate / 8) * (durationMs / 1000));
}
