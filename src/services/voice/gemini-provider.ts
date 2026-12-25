import { File } from 'expo-file-system';
import { z } from 'zod';

import { DEFAULT_GEMINI_MODEL } from '@/constants';
import { toDateKey, toIsoLocal } from '@/utils/date';
import type { ParsedTransactionDraft, VoiceParseContext, VoiceParseResult } from './types';

const geminiOutputSchema = z.object({
  transcript: z.string(),
  transactions: z.array(
    z.object({
      type: z.enum(['expense', 'income', 'transfer']),
      amount: z.number().positive(),
      description: z.string().min(1),
      categoryId: z.number().int().nullable().optional(),
      accountId: z.number().int().nullable().optional(),
      toAccountId: z.number().int().nullable().optional(),
      date: z.string().nullable().optional(),
      confidence: z.enum(['high', 'medium', 'low']).optional(),
    })
  ),
});

function guessMimeType(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp3')) return 'audio/mp3';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.flac')) return 'audio/flac';
  if (lower.endsWith('.aac')) return 'audio/aac';
  if (lower.endsWith('.webm')) return 'audio/webm';
  return 'audio/mp4';
}

function buildSystemPrompt(ctx: VoiceParseContext): string {
  const today = toDateKey(ctx.referenceDate ?? new Date());
  const catList = ctx.categories
    .map((c) => `- id=${c.id} (${c.kind}): ${c.name}`)
    .join('\n');
  const accList = ctx.accounts
    .map((a) => `- id=${a.id} (${a.type}): ${a.name}`)
    .join('\n');

  return [
    'Tu es un assistant comptable francophone expert en gestion de finances personnelles.',
    `Date du jour : ${today}. Devise par défaut : ${ctx.currency}.`,
    'Transcris fidèlement l’audio en français et extrais TOUTES les transactions mentionnées (dépenses, revenus, virements).',
    'Règles strictes :',
    '- "amount" doit être un nombre positif en unités majeures (ex: 12500 pour "douze mille cinq cents FCFA", 12.5 pour "douze euros cinquante").',
    '- "date" au format YYYY-MM-DD (résous "hier", "avant-hier", "lundi dernier", etc. par rapport à la date du jour). Null si non précisé.',
    '- Choisis le "categoryId" exact dans la liste ci-dessous (null pour un virement).',
    '- Choisis le "accountId" exact (et "toAccountId" si virement) dans la liste des comptes ci-dessous. Null si non mentionné.',
    '- "description" courte et claire en français (ex: "Taxi centre-ville", "Courses marché").',
    'Catégories disponibles :',
    catList,
    'Comptes disponibles :',
    accList,
    'Si l’audio est vide ou ne contient aucune transaction financière, renvoie transactions: [].',
  ].join('\n');
}

export async function testGeminiConnection(
  apiKey: string,
  model: string = DEFAULT_GEMINI_MODEL
): Promise<{ ok: boolean; message: string }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey.trim(),
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Réponds uniquement OK.' }] }],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      return {
        ok: false,
        message:
          res.status === 400 || res.status === 403
            ? 'Clé API invalide ou accès refusé.'
            : `Erreur API (${res.status}) : ${errBody.slice(0, 120)}`,
      };
    }

    return { ok: true, message: `Connexion réussie avec ${model}.` };
  } catch (e) {
    return {
      ok: false,
      message: `Impossible de joindre Gemini : ${e instanceof Error ? e.message : 'erreur réseau'}.`,
    };
  }
}

export async function transcribeAndParseWithGemini(params: {
  audioUri: string;
  apiKey: string;
  model?: string;
  ctx: VoiceParseContext;
}): Promise<VoiceParseResult> {
  const model = params.model || DEFAULT_GEMINI_MODEL;
  const audioFile = new File(params.audioUri);
  const base64Audio = await audioFile.base64();
  const mimeType = guessMimeType(params.audioUri);

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const prompt = buildSystemPrompt(params.ctx);

  const body = {
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType,
              data: base64Audio,
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: 'OBJECT',
        properties: {
          transcript: { type: 'STRING' },
          transactions: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                type: { type: 'STRING', enum: ['expense', 'income', 'transfer'] },
                amount: { type: 'NUMBER' },
                description: { type: 'STRING' },
                categoryId: { type: 'INTEGER', nullable: true },
                accountId: { type: 'INTEGER', nullable: true },
                toAccountId: { type: 'INTEGER', nullable: true },
                date: { type: 'STRING', nullable: true },
                confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] },
              },
              required: ['type', 'amount', 'description'],
            },
          },
        },
        required: ['transcript', 'transactions'],
      },
    },
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': params.apiKey.trim(),
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini HTTP ${response.status}: ${errText.slice(0, 180)}`);
  }

  const json = await response.json();
  const rawText: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Réponse vide reçue de Gemini.');
  }

  const parsed = geminiOutputSchema.parse(JSON.parse(rawText));
  const ref = params.ctx.referenceDate ?? new Date();
  const nowTime = toIsoLocal(ref).slice(11);

  const validCategoryIds = new Set(params.ctx.categories.map((c) => c.id));
  const validAccountIds = new Set(params.ctx.accounts.map((a) => a.id));

  const drafts: ParsedTransactionDraft[] = parsed.transactions.map((tx, index) => {
    const dateKey =
      tx.date && /^\d{4}-\d{2}-\d{2}$/.test(tx.date) ? tx.date : toDateKey(ref);

    const categoryId =
      tx.type === 'transfer'
        ? null
        : tx.categoryId && validCategoryIds.has(tx.categoryId)
          ? tx.categoryId
          : null;

    const accountId =
      tx.accountId && validAccountIds.has(tx.accountId)
        ? tx.accountId
        : (params.ctx.defaultAccountId ?? params.ctx.accounts[0]?.id ?? null);

    const toAccountId =
      tx.type === 'transfer'
        ? tx.toAccountId && validAccountIds.has(tx.toAccountId)
          ? tx.toAccountId
          : (params.ctx.accounts.find((a) => a.id !== accountId)?.id ?? null)
        : null;

    return {
      id: `ai-${Date.now()}-${index}`,
      type: tx.type,
      amount: tx.amount,
      description: tx.description.trim(),
      categoryId,
      categoryHint: categoryId
        ? (params.ctx.categories.find((c) => c.id === categoryId)?.name ?? null)
        : null,
      accountId,
      accountHint: accountId
        ? (params.ctx.accounts.find((a) => a.id === accountId)?.name ?? null)
        : null,
      toAccountId,
      occurredAt: `${dateKey}T${nowTime}`,
      confidence: tx.confidence ?? 'high',
    };
  });

  const warnings: string[] = [];
  if (drafts.length === 0) {
    warnings.push('Aucune dépense ou entrée reconnue dans l’enregistrement.');
  }

  return {
    transcript: parsed.transcript,
    source: 'voice_ai',
    drafts,
    warnings,
  };
}
