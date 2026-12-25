import { useSyncExternalStore } from 'react';

import {
  DEFAULT_CURRENCY,
  DEFAULT_GEMINI_MODEL,
  type CurrencyCode,
  type VoiceMode,
} from '@/constants';
import type { AppSettings } from './use-settings';

export const DEFAULT_SETTINGS: AppSettings = {
  currency: DEFAULT_CURRENCY,
  voiceMode: 'auto',
  geminiModel: DEFAULT_GEMINI_MODEL,
  defaultAccountId: null,
  userName: '',
  themeMode: 'light', // Preview web defaults to crisp luminous Light Mode showcasing Liquid Glass!
  privacyMode: false,
  biometricLock: false,
  pinEnabled: false,
  onboardingDone: true,
  dailyReminderEnabled: false,
  dailyReminderHour: 20,
  dailyReminderMinute: 0,
  budgetAlertsEnabled: true,
};

const KEY = 'kauri_settings_v2';
const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cachedObj: AppSettings = DEFAULT_SETTINGS;

export function readSettings(): AppSettings {
  try {
    const raw = globalThis.localStorage?.getItem(KEY) ?? null;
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
  try {
    const raw = JSON.stringify(next);
    globalThis.localStorage?.setItem(KEY, raw);
    cachedRaw = raw;
  } catch {
    // ignore storage errors
  }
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
