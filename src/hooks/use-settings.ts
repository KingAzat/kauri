import 'expo-sqlite/localStorage/install';
import { useSyncExternalStore } from 'react';

import {
  DEFAULT_CURRENCY,
  DEFAULT_GEMINI_MODEL,
  type CurrencyCode,
  type VoiceMode,
} from '@/constants';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppSettings {
  currency: CurrencyCode;
  voiceMode: VoiceMode;
  geminiModel: string;
  defaultAccountId: number | null;
  userName: string;
  themeMode: ThemeMode;
  privacyMode: boolean;
  biometricLock: boolean;
  pinEnabled: boolean;
  onboardingDone: boolean;
  dailyReminderEnabled: boolean;
  dailyReminderHour: number;
  dailyReminderMinute: number;
  budgetAlertsEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  currency: DEFAULT_CURRENCY,
  voiceMode: 'auto',
  geminiModel: DEFAULT_GEMINI_MODEL,
  defaultAccountId: null,
  userName: '',
  themeMode: 'system',
  privacyMode: false,
  biometricLock: false,
  pinEnabled: false,
  onboardingDone: false,
  dailyReminderEnabled: false,
  dailyReminderHour: 20,
  dailyReminderMinute: 0,
  budgetAlertsEnabled: true,
};

const KEY = 'kauri_settings_v1';
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedObj: AppSettings = DEFAULT_SETTINGS;

export function readSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === cachedRaw) return cachedObj;
    cachedRaw = raw;
    if (!raw) {
      cachedObj = DEFAULT_SETTINGS;
      return cachedObj;
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    cachedObj = { ...DEFAULT_SETTINGS, ...parsed };
    return cachedObj;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function writeSettings(next: AppSettings) {
  const raw = JSON.stringify(next);
  localStorage.setItem(KEY, raw);
  cachedRaw = raw;
  cachedObj = next;
  listeners.forEach((fn) => fn());
}

export function useSettings(): [AppSettings, (patch: Partial<AppSettings>) => void] {
  const settings = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    readSettings,
    () => DEFAULT_SETTINGS
  );

  const update = (patch: Partial<AppSettings>) => {
    writeSettings({ ...readSettings(), ...patch });
  };

  return [settings, update];
}
