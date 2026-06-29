import React, { useEffect, useMemo } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import {
  Camera,
  CommonResolutions,
  useCameraDevice,
  useCameraPermission,
  useMicrophonePermission,
  usePreviewOutput,
  useVideoOutput
} from 'react-native-vision-camera';
import { MockFrameExtractor, MockTimelineExporter } from '../adapters/mockNative.js';
import { colors } from './theme';
import { useTravelTrekkingController } from './useTravelTrekkingController';
import { VisionCameraSegmentRecorder } from './visionCameraRecorder';

export default function App() {
  const cameraPermission = useCameraPermission();
  const microphonePermission = useMicrophonePermission();
  const previewOutput = usePreviewOutput();
  const videoOutput = useVideoOutput({
    targetResolution: CommonResolutions.FHD_16_9,
    targetBitRate: 8_000_000,
    enableAudio: microphonePermission.hasPermission,
    fileType: 'mp4'
  });
  const recorder = useMemo(() => new VisionCameraSegmentRecorder(() => videoOutput), [videoOutput]);
  const ports = useMemo(() => ({
    recorder,
    exporter: new MockTimelineExporter(),
    frameExtractor: new MockFrameExtractor()
  }), [recorder]);
  const controller = useTravelTrekkingController(ports);
  const device = useCameraDevice(controller.facing === 'rear' ? 'back' : 'front', controller.facing === 'rear'
    ? { physicalDevices: ['ultra-wide-angle', 'wide-angle'] }
    : undefined);
  const outputs = useMemo(() => [previewOutput, videoOutput], [previewOutput, videoOutput]);
  const hasCapturePermission = cameraPermission.hasPermission && microphonePermission.hasPermission;
  const lensLabel = controller.facing === 'rear' ? '0.5x REAR' : '1x FRONT';
  const mode = `${controller.recording ? 'REC' : 'READY'} · ${lensLabel}`;

  useEffect(() => {
    if (!cameraPermission.hasPermission && cameraPermission.canRequestPermission) {
      cameraPermission.requestPermission();
    }
    if (!microphonePermission.hasPermission && microphonePermission.canRequestPermission) {
      microphonePermission.requestPermission();
    }
  }, [cameraPermission, microphonePermission]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.screen}>
        <View style={styles.camera}>
          {hasCapturePermission && device ? (
            <Camera
              style={styles.feed}
              device={device}
              outputs={outputs}
              isActive
              resizeMode="cover"
              zoom={controller.facing === 'rear' ? 0.5 : 1}
              enableNativeTapToFocusGesture
              enableSmoothAutoFocus
            />
          ) : (
            <View style={styles.feed}>
              <View style={styles.sky} />
              <View style={styles.ridge} />
              <View style={styles.trail} />
              <View style={styles.permissionPanel}>
                <Text style={styles.permissionTitle}>
                  {device ? 'Camera permission required' : 'No camera device detected'}
                </Text>
                <Text style={styles.permissionText}>
                  Grant camera and microphone access to validate real segment capture.
                </Text>
                <TouchableOpacity
                  style={styles.permissionButton}
                  onPress={() => {
                    cameraPermission.requestPermission();
                    microphonePermission.requestPermission();
                  }}
                >
                  <Text style={styles.permissionButtonText}>Grant Access</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.topbar}>
            <TouchableOpacity style={styles.roundButton} accessibilityRole="button">
              <Text style={styles.roundButtonText}>≡</Text>
            </TouchableOpacity>
            <View style={styles.modePill}>
              <View style={[styles.statusDot, controller.recording && styles.statusDotRecording]} />
              <Text style={styles.modeText}>{mode}</Text>
            </View>
            <TouchableOpacity style={styles.roundButton} onPress={controller.switchCamera} accessibilityRole="button">
              <Text style={styles.roundButtonText}>⇄</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.hud}>
            <Metric label="SWITCH GAP" value={`${controller.latestGap} ms`} />
            <Metric label="SEGMENTS" value={`${controller.segments.length}`} />
            <Metric label="EXPORT" value={controller.exportMode} />
          </View>

          <View style={styles.viewLabel}>
            <Text style={styles.viewLabelText}>
              {controller.facing === 'rear' ? 'Rear ultra-wide' : 'Front camera'} · continuity timeline active
            </Text>
          </View>

          <View style={styles.bottomSheet}>
            <View style={styles.sheetHeader}>
              <View style={styles.titleBlock}>
                <Text style={styles.sessionTitle}>{controller.session.title}</Text>
                <Text style={styles.sessionMeta}>
                  {controller.segments.length} segments · {controller.highlights.length} highlights
                </Text>
              </View>
              <TouchableOpacity style={styles.exportButton} onPress={controller.exportSession} accessibilityRole="button">
                <Text style={styles.exportText}>Export</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.segmentRail}>
              {controller.segments.length === 0 ? (
                <View style={[styles.segment, styles.emptySegment]}>
                  <Text style={styles.segmentText}>waiting</Text>
                </View>
              ) : controller.segments.map((segment) => (
                <View key={segment.id} style={styles.segment}>
                  <Text style={styles.segmentText}>
                    {segment.facing === 'rear' ? 'rear 0.5x' : 'front'}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.transport}>
              <TouchableOpacity
                style={styles.recordButton}
                onPress={hasCapturePermission && device ? controller.toggleRecording : undefined}
                accessibilityRole="button"
                accessibilityLabel={controller.recording ? 'Stop recording' : 'Start recording'}
              >
                <View style={[styles.recordCore, controller.recording && styles.stopCore]} />
              </TouchableOpacity>
              <View style={styles.stateText}>
                <Text style={styles.stateTitle}>{controller.status}</Text>
                <Text style={styles.stateSub} numberOfLines={2}>{controller.substatus}</Text>
              </View>
              <TouchableOpacity style={styles.photoButton} onPress={controller.extractPhoto} accessibilityRole="button">
                <Text style={styles.photoText}>□</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.evidence}>
          <Text style={styles.sectionTitle}>Algorithm Evidence</Text>
          <View style={styles.evidenceGrid}>
            <Evidence label="Timeline" value={`${controller.timeline.length} cuts`} />
            <Evidence label="Lens Path" value={lensLabel} />
            <Evidence label="Photo" value={controller.photoPath ? 'ready' : 'none'} />
          </View>

          <Text style={styles.sectionTitle}>Highlights</Text>
          <View style={styles.highlightList}>
            {controller.highlights.length === 0 ? (
              <Text style={styles.emptyText}>Export to generate explainable highlight candidates.</Text>
            ) : controller.highlights.map((item) => (
              <View key={`${item.segmentId}-${item.timestampMs}`} style={styles.highlightRow}>
                <Text style={styles.highlightTime}>{Math.round(item.timestampMs / 1000)}s</Text>
                <Text style={styles.highlightReasons}>{item.reasons.join(' + ')}</Text>
                <Text style={styles.highlightScore}>{item.score.toFixed(2)}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

function Evidence({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.evidenceCard}>
      <Text style={styles.evidenceLabel}>{label}</Text>
      <Text style={styles.evidenceValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.paper
  },
  screen: {
    padding: 16,
    gap: 16
  },
  camera: {
    minHeight: 700,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: colors.carbon
  },
  feed: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#4f694e'
  },
  sky: {
    height: '34%',
    backgroundColor: '#b9c8c2'
  },
  ridge: {
    position: 'absolute',
    top: '26%',
    left: 0,
    right: 0,
    height: '34%',
    backgroundColor: '#65796f',
    transform: [{ skewY: '-8deg' }]
  },
  trail: {
    position: 'absolute',
    left: '30%',
    right: '18%',
    bottom: 0,
    height: '56%',
    backgroundColor: '#c9b47a',
    transform: [{ skewX: '-18deg' }],
    opacity: 0.86
  },
  permissionPanel: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: 210,
    borderRadius: 8,
    padding: 18,
    backgroundColor: 'rgba(20,19,17,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)'
  },
  permissionTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 8
  },
  permissionText: {
    color: 'rgba(255,255,255,0.74)',
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14
  },
  permissionButton: {
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white
  },
  permissionButtonText: {
    color: colors.carbon,
    fontSize: 13,
    fontWeight: '900'
  },
  topbar: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  roundButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20,19,17,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)'
  },
  roundButtonText: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '800'
  },
  modePill: {
    height: 38,
    borderRadius: 19,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(20,19,17,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)'
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.green
  },
  statusDotRecording: {
    backgroundColor: colors.record
  },
  modeText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800'
  },
  hud: {
    position: 'absolute',
    top: 76,
    right: 14,
    gap: 10
  },
  metric: {
    width: 94,
    borderRadius: 8,
    padding: 10,
    backgroundColor: 'rgba(20,19,17,0.56)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)'
  },
  metricLabel: {
    color: 'rgba(255,255,255,0.64)',
    fontSize: 10,
    fontWeight: '800',
    marginBottom: 4
  },
  metricValue: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '900'
  },
  viewLabel: {
    position: 'absolute',
    left: 16,
    bottom: 242,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 9,
    backgroundColor: 'rgba(20,19,17,0.52)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)'
  },
  viewLabelText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '800'
  },
  bottomSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 14,
    backgroundColor: 'rgba(246,243,238,0.96)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.7)'
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12
  },
  titleBlock: {
    flex: 1
  },
  sessionTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '900'
  },
  sessionMeta: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 3
  },
  exportButton: {
    height: 36,
    borderRadius: 18,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.carbon
  },
  exportText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '900'
  },
  segmentRail: {
    height: 42,
    flexDirection: 'row',
    gap: 4,
    marginBottom: 14
  },
  segment: {
    flex: 1,
    borderRadius: 6,
    justifyContent: 'center',
    paddingHorizontal: 8,
    backgroundColor: '#5f7569'
  },
  emptySegment: {
    backgroundColor: '#bdb5a8'
  },
  segmentText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '900'
  },
  transport: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14
  },
  recordButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(37,37,37,0.18)'
  },
  recordCore: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.record
  },
  stopCore: {
    width: 22,
    height: 22,
    borderRadius: 6
  },
  stateText: {
    flex: 1
  },
  stateTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '900'
  },
  stateSub: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 3
  },
  photoButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line
  },
  photoText: {
    color: colors.carbon,
    fontSize: 22,
    fontWeight: '900'
  },
  evidence: {
    gap: 12
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '900'
  },
  evidenceGrid: {
    flexDirection: 'row',
    gap: 10
  },
  evidenceCard: {
    flex: 1,
    borderRadius: 8,
    padding: 14,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line
  },
  evidenceLabel: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 8
  },
  evidenceValue: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '900'
  },
  highlightList: {
    gap: 8
  },
  highlightRow: {
    minHeight: 48,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.panel,
    borderWidth: 1,
    borderColor: colors.line
  },
  highlightTime: {
    width: 36,
    color: colors.teal,
    fontWeight: '900'
  },
  highlightReasons: {
    flex: 1,
    color: colors.ink,
    fontWeight: '800'
  },
  highlightScore: {
    color: colors.muted,
    fontWeight: '800'
  },
  emptyText: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 20
  }
});
