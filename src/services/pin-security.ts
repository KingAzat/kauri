import * as SecureStore from 'expo-secure-store';

import { createSalt, hashPin, isValidPinFormat, verifyPinDigest } from './pin-hash';

const PIN_HASH_KEY = 'kauri_pin_digest_v1';
const PIN_SALT_KEY = 'kauri_pin_salt_v1';

export async function hasPinConfigured(): Promise<boolean> {
  try {
    const [digest, salt] = await Promise.all([
      SecureStore.getItemAsync(PIN_HASH_KEY),
      SecureStore.getItemAsync(PIN_SALT_KEY),
    ]);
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
  await Promise.all([
    SecureStore.setItemAsync(PIN_SALT_KEY, salt),
    SecureStore.setItemAsync(PIN_HASH_KEY, digest),
  ]);
}

export async function verifyStoredPin(pin: string): Promise<boolean> {
  try {
    const [digest, salt] = await Promise.all([
      SecureStore.getItemAsync(PIN_HASH_KEY),
      SecureStore.getItemAsync(PIN_SALT_KEY),
    ]);
    if (!digest || !salt) return false;
    return verifyPinDigest(pin, salt, digest);
  } catch {
    return false;
  }
}

export async function clearStoredPin(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(PIN_HASH_KEY),
    SecureStore.deleteItemAsync(PIN_SALT_KEY),
  ]);
}
