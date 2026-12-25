const GEMINI_KEY_NAME = 'kauri_gemini_api_key';

export async function getGeminiApiKey(): Promise<string | null> {
  try {
    const val = globalThis.localStorage?.getItem(GEMINI_KEY_NAME);
    return val && val.trim().length > 0 ? val.trim() : null;
  } catch {
    return null;
  }
}

export async function setGeminiApiKey(key: string): Promise<void> {
  try {
    const trimmed = key.trim();
    if (!trimmed) globalThis.localStorage?.removeItem(GEMINI_KEY_NAME);
    else globalThis.localStorage?.setItem(GEMINI_KEY_NAME, trimmed);
  } catch {
    // ignore storage errors on web
  }
}

export async function clearGeminiApiKey(): Promise<void> {
  try {
    globalThis.localStorage?.removeItem(GEMINI_KEY_NAME);
  } catch {
    // ignore
  }
}
