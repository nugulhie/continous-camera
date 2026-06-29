import { QUALITY_PROFILES } from '../core/index.js';

export class MockSegmentRecorder {
  constructor({ clock = createIncrementingClock(), idFactory = defaultIdFactory } = {}) {
    this.clock = clock;
    this.idFactory = idFactory;
    this.active = null;
  }

  async start({ sessionId, facing = 'rear', preferWide = true, preset = 'balanced' }) {
    if (this.active) throw new Error('Recording already active');
    const profile = QUALITY_PROFILES[preset] ?? QUALITY_PROFILES.balanced;
    this.active = {
      sessionId,
      facing,
      lensZoom: facing === 'rear' && preferWide ? 0.5 : 1,
      startedAtMs: this.clock.now(),
      profile
    };
  }

  async stop() {
    if (!this.active) throw new Error('Recording is not active');
    const active = this.active;
    this.active = null;
    return this.createSegment(active);
  }

  async switchCamera(facing) {
    const segment = await this.stop();
    const profile = QUALITY_PROFILES[inferPreset(segment)] ?? QUALITY_PROFILES.balanced;
    this.active = {
      sessionId: segment.sessionId,
      facing,
      lensZoom: facing === 'rear' ? 0.5 : 1,
      startedAtMs: segment.startedAtMs + segment.durationMs,
      profile
    };
    return segment;
  }

  createSegment(active) {
    const endedAtMs = this.clock.now();
    const durationMs = Math.max(1, endedAtMs - active.startedAtMs);
    const id = this.idFactory('segment');
    return {
      id,
      sessionId: active.sessionId,
      filePath: `app-media/sessions/${active.sessionId}/segments/${id}.mp4`,
      startedAtMs: active.startedAtMs,
      durationMs,
      facing: active.facing,
      lensZoom: active.lensZoom,
      codec: active.profile.codec,
      width: active.profile.width,
      height: active.profile.height,
      fps: active.profile.fps,
      bitrate: active.profile.bitrate,
      audioChannels: active.profile.audioChannels,
      orientationStartDeg: 0,
      orientationEndDeg: active.facing === 'front' ? 8 : 0
    };
  }
}

export class MockTimelineExporter {
  async export(plan, outputPath) {
    return {
      outputPath,
      durationMs: plan.steps.length * 1_000,
      plan
    };
  }

  async cancel() {}
}

export class MockFrameExtractor {
  async extract({ timestampMs, outputPath }) {
    return {
      photoPath: outputPath,
      timestampMs
    };
  }
}

export function createIncrementingClock({ startMs = 0, stepMs = 10_000 } = {}) {
  let current = startMs;
  return {
    now() {
      const value = current;
      current += stepMs;
      return value;
    }
  };
}

function inferPreset(segment) {
  if (segment.width >= 3840) return 'quality';
  if (segment.width <= 1280) return 'proof';
  return 'balanced';
}

function defaultIdFactory(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}
