import {
  AudioModule,
  IOSOutputFormat,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
  type RecordingOptions,
} from 'expo-audio';
import { useCallback, useState } from 'react';

const SPEECH_RECORDING_OPTIONS: RecordingOptions = {
  ...RecordingPresets.LOW_QUALITY,
  extension: '.m4a',
  sampleRate: 16000,
  numberOfChannels: 1,
  bitRate: 32000,
  android: {
    extension: '.m4a',
    outputFormat: 'mpeg4',
    audioEncoder: 'aac',
    sampleRate: 16000,
  },
  ios: {
    extension: '.m4a',
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: 64,
    sampleRate: 16000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
};

export function useVoiceRecorder() {
  const recorder = useAudioRecorder(SPEECH_RECORDING_OPTIONS);
  const state = useAudioRecorderState(recorder, 200);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async (): Promise<boolean> => {
    setError(null);
    try {
      const perm = await AudioModule.requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setPermissionDenied(true);
        setError('Autorisation micro refusée. Activez-la dans les réglages du téléphone.');
        return false;
      }
      setPermissionDenied(false);
      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible de démarrer l’enregistrement.');
      return false;
    }
  }, [recorder]);

  const stop = useCallback(async (): Promise<string | null> => {
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      return recorder.uri ?? null;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’arrêter l’enregistrement.');
      return null;
    }
  }, [recorder]);

  return {
    isRecording: state.isRecording,
    durationMillis: state.durationMillis ?? 0,
    permissionDenied,
    error,
    start,
    stop,
  };
}
