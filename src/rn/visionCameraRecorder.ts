import type { CameraVideoOutput, Recorder } from 'react-native-vision-camera';
import { QUALITY_PROFILES } from '../core/index.js';

type Facing = 'front' | 'rear';

type ActiveRecording = {
  sessionId: string;
  facing: Facing;
  lensZoom: number;
  startedAtMs: number;
  preset: 'proof' | 'balanced' | 'quality';
  recorder: Recorder;
  finishedPath: Promise<string>;
};

export class VisionCameraSegmentRecorder {
  private active: ActiveRecording | null = null;
  private sequence = 0;

  constructor(private readonly getVideoOutput: () => CameraVideoOutput) {}

  async start({ sessionId, facing = 'rear', preferWide = true, preset = 'balanced' }: {
    sessionId: string;
    facing: Facing;
    preferWide?: boolean;
    preset?: 'proof' | 'balanced' | 'quality';
  }) {
    if (this.active) throw new Error('Recording already active');

    const videoOutput = this.getVideoOutput();
    const recorder = await videoOutput.createRecorder({});
    let resolvePath: (path: string) => void = () => {};
    let rejectPath: (error: Error) => void = () => {};
    const finishedPath = new Promise<string>((resolve, reject) => {
      resolvePath = resolve;
      rejectPath = reject;
    });

    await recorder.startRecording(
      (filePath) => resolvePath(filePath),
      (error) => rejectPath(error)
    );

    this.active = {
      sessionId,
      facing,
      lensZoom: facing === 'rear' && preferWide ? 0.5 : 1,
      startedAtMs: Date.now(),
      preset,
      recorder,
      finishedPath
    };
  }

  async stop() {
    if (!this.active) throw new Error('Recording is not active');
    const active = this.active;
    this.active = null;

    await active.recorder.stopRecording();
    const filePath = await active.finishedPath;
    return this.createSegment(active, filePath);
  }

  async switchCamera(_facing: Facing) {
    return this.stop();
  }

  private createSegment(active: ActiveRecording, filePath: string) {
    const profile = QUALITY_PROFILES[active.preset] ?? QUALITY_PROFILES.balanced;
    const id = `segment_${++this.sequence}`;
    const durationMs = Math.max(1, Date.now() - active.startedAtMs);
    return {
      id,
      sessionId: active.sessionId,
      filePath,
      startedAtMs: active.startedAtMs,
      durationMs,
      facing: active.facing,
      lensZoom: active.lensZoom,
      codec: profile.codec,
      width: profile.width,
      height: profile.height,
      fps: profile.fps,
      bitrate: profile.bitrate,
      audioChannels: profile.audioChannels,
      orientationStartDeg: 0,
      orientationEndDeg: 0
    };
  }
}
