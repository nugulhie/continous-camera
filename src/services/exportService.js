import { createMergePlan } from '../core/index.js';

export class ExportService {
  constructor({ repository, exporter, idFactory = defaultIdFactory }) {
    this.repository = repository;
    this.exporter = exporter;
    this.idFactory = idFactory;
  }

  async exportSession({ sessionId, outputPath }) {
    const session = this.repository.getSession(sessionId);
    if (!session) throw new Error(`Session not found: ${sessionId}`);

    const segments = this.repository.listSegments(sessionId);
    if (segments.length === 0) throw new Error(`Session has no segments: ${sessionId}`);

    const plan = createMergePlan(segments, session.preset);
    const job = this.repository.saveExportJob({
      id: this.idFactory('export'),
      sessionId,
      status: 'running',
      progress: 0,
      outputPath,
      errorMessage: null
    });

    try {
      const result = await this.exporter.export(plan, outputPath);
      this.repository.saveExportJob({ ...job, status: 'complete', progress: 1, outputPath: result.outputPath });
      this.repository.saveSession({ ...session, status: 'complete', exportPath: result.outputPath });
      return { jobId: job.id, plan, result };
    } catch (error) {
      this.repository.saveExportJob({ ...job, status: 'failed', errorMessage: error.message });
      throw error;
    }
  }
}

function defaultIdFactory(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}
