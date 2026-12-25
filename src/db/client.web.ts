import { DEFAULT_CURRENCY, type CurrencyCode } from '@/constants';
import { appendDemoRecords, getWebStore, resetWebStore, saveWebStore } from './web-store';

export function getDatabase(): Promise<never> {
  return Promise.resolve(null as never);
}

export async function resetAllData(currency: CurrencyCode = DEFAULT_CURRENCY): Promise<void> {
  resetWebStore(currency);
}

export async function loadDemoDataNow(): Promise<void> {
  const store = getWebStore();
  appendDemoRecords(store);
  saveWebStore(store);
}
