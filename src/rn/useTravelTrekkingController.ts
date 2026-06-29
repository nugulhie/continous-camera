import { useMemo, useState } from 'react';
import { InMemorySessionRepository } from '../services/sessionRepository.js';
import { RecordingService } from '../services/recordingService.js';
import { ExportService } from '../services/exportService.js';
import { HighlightService } from '../services/highlightService.js';

type Facing = 'front' | 'rear';

const demoSamples = [
  { segmentId: 'segment_1', timestampMs: 3000, motion: 0.88, sceneChange: 0.91 },
  { segmentId: 'segment_2', timestampMs: 19000, faceConfidence: 0.86, audio: 0.82 },
  { segmentId: 'segment_3', timestampMs: 35000, manualMark: 1, viewpoint: 0.9 }
];

export function useTravelTrekkingController(ports: {
  recorder: any;
  exporter: any;
  frameExtractor: any;
}) {
  const services = useMemo(() => {
    const repository = new InMemorySessionRepository();
    return {
      repository,
      recording: new RecordingService({ repository, recorder: ports.recorder }),
      exporter: new ExportService({ repository, exporter: ports.exporter }),
      highlights: new HighlightService({ repository, frameExtractor: ports.frameExtractor as any })
    };
  }, [ports.exporter, ports.frameExtractor, ports.recorder]);

  const [session] = useState(() => services.recording.createSession({
    title: 'Trail Session 01',
    preset: 'balanced'
  }));
  const [recording, setRecording] = useState(false);
  const [facing, setFacing] = useState<Facing>('rear');
  const [status, setStatus] = useState('Tap to record a new segment');
  const [substatus, setSubstatus] = useState('Segments stay separate; export merges them later.');
  const [exportMode, setExportMode] = useState('copy');
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  const segments = services.repository.listSegments(session.id);
  const timeline = services.recording.getTimeline(session.id);
  const highlights = services.repository.listHighlights(session.id);
  const latestGap = timeline[timeline.length - 1]?.transitionIn?.gapMs ?? 0;

  async function toggleRecording() {
    if (recording) {
      await services.recording.stopRecording(session.id);
      setRecording(false);
      setStatus('Segment finalized');
      setSubstatus('Ready to continue the same timeline.');
    } else {
      await services.recording.startRecording({
        sessionId: session.id,
        facing,
        preferWide: facing === 'rear'
      });
      setRecording(true);
      setStatus(`Recording segment ${segments.length + 1}`);
      setSubstatus('Native core writes metadata at every boundary.');
    }
    setVersion((value) => value + 1);
  }

  async function switchCamera() {
    const nextFacing: Facing = facing === 'rear' ? 'front' : 'rear';
    if (recording) {
      await services.recording.stopRecording(session.id);
      setRecording(false);
      setStatus(nextFacing === 'front' ? 'Segment closed · front ready' : 'Segment closed · rear 0.5x ready');
      setSubstatus('Camera switch is stored as a segment boundary. Tap record to continue.');
    } else {
      setStatus(nextFacing === 'front' ? 'Previewing front camera' : 'Previewing rear 0.5x');
      setSubstatus('Start recording to append this view to the timeline.');
    }
    setFacing(nextFacing);
    setVersion((value) => value + 1);
  }

  async function exportSession() {
    if (recording) {
      await toggleRecording();
    }
    if (services.repository.listSegments(session.id).length === 0) {
      setStatus('No segments to export');
      setSubstatus('Record at least one segment first.');
      return;
    }
    const result = await services.exporter.exportSession({
      sessionId: session.id,
      outputPath: `app-media/sessions/${session.id}/exports/${session.id}.mp4`
    });
    services.highlights.analyzeSamples({
      sessionId: session.id,
      samples: demoSamples,
      options: { minScore: 0.2, diversityWindowMs: 4000 }
    });
    setExportMode(result.plan.canStreamCopyAll ? 'copy' : 'transcode');
    setStatus('Export plan complete');
    setSubstatus(`${result.plan.steps.length} merge steps · ${result.plan.canStreamCopyAll ? 'no transcode' : 'normalize required'}.`);
    setVersion((value) => value + 1);
  }

  async function extractPhoto() {
    if (services.repository.listSegments(session.id).length === 0) {
      setStatus('No frame available');
      setSubstatus('Record a segment before extracting a photo.');
      return;
    }
    const result = await services.highlights.extractPhoto({
      sessionId: session.id,
      timelineTimestampMs: 3000,
      outputPath: `app-media/sessions/${session.id}/photos/photo_1.jpg`
    });
    setPhotoPath(result.photoPath);
    setStatus('Photo extracted');
    setSubstatus(result.photoPath);
    setVersion((value) => value + 1);
  }

  return {
    session,
    recording,
    facing,
    status,
    substatus,
    segments,
    timeline,
    highlights,
    latestGap,
    exportMode,
    photoPath,
    version,
    toggleRecording,
    switchCamera,
    exportSession,
    extractPhoto
  };
}
