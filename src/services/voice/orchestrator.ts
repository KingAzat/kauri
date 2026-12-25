import type { VoiceMode } from '@/constants';
import { getGeminiApiKey } from '@/services/secure-keys';
import { parseFrenchTranscript } from './fr-parser';
import { transcribeAndParseWithGemini } from './gemini-provider';
import type { VoiceParseContext, VoiceParseResult } from './types';

export interface ProcessAudioOutcome {
  ok: boolean;
  result?: VoiceParseResult;
  fallbackRequired?: boolean;
  reason?: string;
}

export async function processVoiceAudio(params: {
  audioUri: string;
  voiceMode: VoiceMode;
  geminiModel?: string;
  ctx: VoiceParseContext;
}): Promise<ProcessAudioOutcome> {
  if (params.voiceMode === 'local') {
    return {
      ok: false,
      fallbackRequired: true,
      reason:
        'Mode local actif : dictez via le micro du clavier ou écrivez votre dépense ci-dessous.',
    };
  }

  const apiKey = await getGeminiApiKey();
  if (!apiKey) {
    return {
      ok: false,
      fallbackRequired: true,
      reason:
        'Aucune clé API Gemini configurée (Réglages → Voix & IA). Utilisez la dictée du clavier ou la saisie naturelle ci-dessous.',
    };
  }

  try {
    const result = await transcribeAndParseWithGemini({
      audioUri: params.audioUri,
      apiKey,
      model: params.geminiModel,
      ctx: params.ctx,
    });
    return { ok: true, result };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'erreur inconnue';
    return {
      ok: false,
      fallbackRequired: true,
      reason: `Analyse IA indisponible (${msg}). Bascule vers la saisie locale hors-ligne.`,
    };
  }
}

export function processVoiceText(text: string, ctx: VoiceParseContext): VoiceParseResult {
  return parseFrenchTranscript(text, ctx);
}
