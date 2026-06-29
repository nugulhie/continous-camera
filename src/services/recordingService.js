import { buildTimeline } from '../core/index.js';

export class RecordingService {
  constructor({ repository, recorder, idFactory = defaultIdFactory, now = Date.now }) {
    this.repository = repository;
    this.recorder = recorder;
    this.idFactory = idFactory;
    this.now = now;
  }

  createSession({ title, preset = 'balanced' }) {
    return this.repository.saveSession({
      id: this.idFactory('session'),
      title,
      createdAtMs: this.now(),
      status: 'paused',
      preset
    });
  }

  async startRecording({ sessionId, facing = 'rear', preferWide = true }) {
    const session = requireSession(this.repository, sessionId);
    await this.recorder.start({ sessionId, facing, preferWide, preset: session.preset });
    return this.repository.saveSession({ ...session, status: 'recording' });
  }

  async stopRecording(sessionId) {
    const session = requireSession(this.repository, sessionId);
    const segment = await this.recorder.stop();
    this.repository.addSegment(segment);
    return this.repository.saveSession({ ...session, status: 'paused' });
  }

  async switchCamera({ sessionId, facing }) {
    const session = requireSession(this.repository, sessionId);
    const segment = await this.recorder.switchCamera(facing);
    this.repository.addSegment(segment);
    return this.repository.saveSession({ ...session, status: 'recording' });
  }

  getTimeline(sessionId) {
    return buildTimeline(this.repository.listSegments(sessionId));
  }
}

function requireSession(repository, sessionId) {
  const session = repository.getSession(sessionId);
  if (!session) throw new Error(`Session not found: ${sessionId}`);
  return session;
}

function defaultIdFactory(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}
