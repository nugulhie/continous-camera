# React Native App

## Purpose

The RN app is the PoC shell for validating the video algorithm. It should stay thin: UI and app state only. Recording, export, frame extraction, and highlight analysis must pass through service and native-port boundaries.

## Current Entry Points

- `index.js`: RN app registration.
- `src/rn/App.tsx`: camera-first PoC screen.
- `src/rn/useTravelTrekkingController.ts`: UI controller that calls services.
- `src/rn/visionCameraRecorder.ts`: VisionCamera-backed segment recorder port.
- `src/rn/nativePorts.ts`: mock native port factory retained for non-device tests.
- `src/services/*`: app services that call isolated algorithms and native ports.
- `src/core/*`: pure algorithm package.

## Current Flow

1. User taps record.
2. `RecordingService` starts a segment through `NativeSegmentRecorder`.
3. User switches camera.
4. The current segment is finalized and a new segment starts on the same timeline.
5. User exports.
6. `ExportService` creates a merge plan with `createMergePlan`.
7. `NativeTimelineExporter` executes the plan.
8. `HighlightService` ranks candidates and extracts photos.

## Install And Run

Dependencies are declared in `package.json`, but not installed in this repository yet.

```bash
npm install
npm run typecheck
npm test
npm run ios
npm run android
```

Use real devices for camera validation. Simulators are only useful for UI layout.

## Current Native Status

- iOS/Android native shells are present under `ios/` and `android/`.
- `react-native-vision-camera` autolinking is recognized by `npx react-native config`.
- Metro bundles for iOS and Android build successfully.
- Android native build currently requires a local Android SDK. Set `ANDROID_HOME` or `android/local.properties`.
- iOS native build currently requires full Xcode and CocoaPods. Command Line Tools alone are insufficient.

## Native Replacement Plan

Replace `src/rn/nativePorts.ts` in this order:

1. VisionCamera-backed segment recording is now wired through `VisionCameraSegmentRecorder`.
2. Replace exporter with iOS AVFoundation / Android MediaCodec export.
3. Replace frame extractor with native frame extraction.
4. Replace highlight analyzer with native sampling or ML module.

The contract stays stable while native implementations change.
