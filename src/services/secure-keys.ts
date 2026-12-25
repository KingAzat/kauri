import * as SecureStore from 'expo-secure-store';

const GEMINI_KEY_NAME = 'kauri_gemini_api_key';

export async function getGeminiApiKey(): Promise<string | null> {
  try {
    const val = await SecureStore.getItemAsync(GEMINI_KEY_NAME);
    return val && val.trim().length > 0 ? val.trim() : null;
  } catch {
    return null;
  }
}

export async function setGeminiApiKey(key: string): Promise<void> {
  const trimmed = key.trim();
  if (!trimmed) {
    await SecureStore.deleteItemAsync(GEMINI_KEY_NAME);
    return;
  }
  await SecureStore.setItemAsync(GEMINI_KEY_NAME, trimmed);
}

export async function clearGeminiApiKey(): Promise<void> {
  await SecureStore.deleteItemAsync(GEMINI_KEY_NAME);
}
