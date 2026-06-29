export class InMemorySessionRepository {
  constructor() {
    this.sessions = new Map();
    this.segments = new Map();
    this.highlights = new Map();
    this.exports = new Map();
  }

  saveSession(session) {
    this.sessions.set(session.id, { ...session });
    return this.getSession(session.id);
  }

  getSession(sessionId) {
    const session = this.sessions.get(sessionId);
    return session ? { ...session } : null;
  }

  addSegment(segment) {
    const current = this.segments.get(segment.sessionId) ?? [];
    this.segments.set(segment.sessionId, [...current, { ...segment }]);
    return { ...segment };
  }

  listSegments(sessionId) {
    return [...(this.segments.get(sessionId) ?? [])]
      .map((segment) => ({ ...segment }))
      .sort((a, b) => a.startedAtMs - b.startedAtMs || a.id.localeCompare(b.id));
  }

  saveHighlights(sessionId, highlights) {
    this.highlights.set(sessionId, highlights.map((highlight) => ({ ...highlight })));
    return this.listHighlights(sessionId);
  }

  listHighlights(sessionId) {
    return [...(this.highlights.get(sessionId) ?? [])].map((highlight) => ({ ...highlight }));
  }

  saveExportJob(job) {
    this.exports.set(job.id, { ...job });
    return { ...job };
  }

  getExportJob(jobId) {
    const job = this.exports.get(jobId);
    return job ? { ...job } : null;
  }
}
