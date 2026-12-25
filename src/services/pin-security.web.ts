import { createSalt, hashPin, isValidPinFormat, verifyPinDigest } from './pin-hash';

const PIN_HASH_KEY = 'kauri_pin_digest_v1';
const PIN_SALT_KEY = 'kauri_pin_salt_v1';

export async function hasPinConfigured(): Promise<boolean> {
  try {
    const digest = globalThis.localStorage?.getItem(PIN_HASH_KEY);
    const salt = globalThis.localStorage?.getItem(PIN_SALT_KEY);
    return !!(digest && salt);
  } catch {
    return false;
  }
}

export async function savePin(pin: string): Promise<void> {
  if (!isValidPinFormat(pin)) {
    throw new Error('Le code PIN doit contenir exactement 4 chiffres.');
  }
  const salt = createSalt();
  const digest = hashPin(pin, salt);
  globalThis.localStorage?.setItem(PIN_SALT_KEY, salt);
  globalThis.localStorage?.setItem(PIN_HASH_KEY, digest);
}

export async function verifyStoredPin(pin: string): Promise<boolean> {
  try {
    const digest = globalThis.localStorage?.getItem(PIN_HASH_KEY);
    const salt = globalThis.localStorage?.getItem(PIN_SALT_KEY);
    if (!digest || !salt) return false;
    return verifyPinDigest(pin, salt, digest);
  } catch {
    return false;
  }
}

export async function clearStoredPin(): Promise<void> {
  globalThis.localStorage?.removeItem(PIN_HASH_KEY);
  globalThis.localStorage?.removeItem(PIN_SALT_KEY);
}
