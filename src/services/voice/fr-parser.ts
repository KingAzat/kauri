import { toDateKey, toIsoLocal } from '@/utils/date';

import type {
  ParsedTransactionDraft,
  TransactionKind,
  VoiceAccountRef,
  VoiceCategoryRef,
  VoiceParseContext,
  VoiceParseResult,
} from './types';

function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`]/g, "'")
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const FR_UNITS: Record<string, number> = {
  zero: 0,
  un: 1,
  une: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  onze: 11,
  douze: 12,
  treize: 13,
  quatorze: 14,
  quinze: 15,
  seize: 16,
  vingt: 20,
  vingts: 20,
  trente: 30,
  quarante: 40,
  cinquante: 50,
  soixante: 60,
};

const FR_NUM_TOKENS = new Set([
  ...Object.keys(FR_UNITS),
  'et',
  'cent',
  'cents',
  'mille',
  'milles',
  'million',
  'millions',
]);

function parseFrenchWordSequence(tokens: string[]): number | null {
  let total = 0;
  let current = 0;
  let matched = false;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === 'et') {
      continue;
    }
    if (t in FR_UNITS) {
      const v = FR_UNITS[t];
      // "quatre vingt(s)" -> 80
      if (v === 4 && (tokens[i + 1] === 'vingt' || tokens[i + 1] === 'vingts')) {
        current += 80;
        i++;
      } else {
        current += v;
      }
      matched = true;
    } else if (t === 'cent' || t === 'cents') {
      if (current === 0) current = 1;
      current *= 100;
      matched = true;
    } else if (t === 'mille' || t === 'milles') {
      if (current === 0) current = 1;
      total += current * 1000;
      current = 0;
      matched = true;
    } else if (t === 'million' || t === 'millions') {
      if (current === 0) current = 1;
      total += current * 1_000_000;
      current = 0;
      matched = true;
    } else {
      break;
    }
  }

  if (!matched) return null;
  const value = total + current;
  return value > 0 ? value : null;
}

function replaceFrenchNumbersWithDigits(normalizedText: string): string {
  // Replace hyphens between number words ("soixante-quinze" -> "soixante quinze")
  const expanded = normalizedText.replace(/([a-z])-([a-z])/g, (m, a, b) => {
    const pair = m.split('-');
    if (FR_NUM_TOKENS.has(pair[0]) && FR_NUM_TOKENS.has(pair[1])) {
      return `${pair[0]} ${pair[1]}`;
    }
    return m;
  });

  const words = expanded.split(' ');
  const out: string[] = [];
  let i = 0;

  while (i < words.length) {
    const w = words[i].replace(/[,.;:!?]+$/, '');
    const suffix = words[i].slice(w.length);

    if (w in FR_UNITS || w === 'cent' || w === 'mille' || w === 'million' || w === 'millions') {
      // Avoid turning isolated article "un" / "une" before a noun into "1" unless followed by a number scale/currency
      if ((w === 'un' || w === 'une') && i + 1 < words.length) {
        const nextClean = words[i + 1].replace(/[,.;:!?]+$/, '');
        const isScale =
          nextClean === 'cent' ||
          nextClean === 'cents' ||
          nextClean === 'mille' ||
          nextClean === 'million' ||
          nextClean === 'millions';
        if (!isScale) {
          out.push(words[i]);
          i++;
          continue;
        }
      }

      // Collect contiguous number words
      let j = i;
      const chunk: string[] = [];
      while (j < words.length) {
        const cw = words[j].replace(/[,.;:!?]+$/, '');
        if (FR_NUM_TOKENS.has(cw)) {
          // Do not absorb trailing "et" if the next token is not a number
          if (cw === 'et') {
            const nw = words[j + 1]?.replace(/[,.;:!?]+$/, '');
            if (!nw || !FR_NUM_TOKENS.has(nw) || nw === 'et') break;
          }
          chunk.push(cw);
          j++;
        } else {
          break;
        }
      }

      // Handle "5 mille" handled elsewhere; here parse word sequences
      const val = parseFrenchWordSequence(chunk);
      if (val !== null && (val >= 2 || chunk.length > 1)) {
        // Keep trailing "et" if accidentally absorbed
        const trailingSuffix = words[j - 1].slice(words[j - 1].replace(/[,.;:!?]+$/, '').length);
        out.push(`${val}${trailingSuffix || suffix}`);
        i = j;
        continue;
      }
    }

    out.push(words[i]);
    i++;
  }

  return out.join(' ');
}

interface AmountMatch {
  amount: number;
  raw: string;
  start: number;
  end: number;
}

const AMOUNT_REGEX =
  /(?:^|\s)(\d{1,3}(?:[ .]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*(k|mille|million|millions|fcfa|cfa|xof|xaf|francs?|fr|f|euros?|eur|€|dollars?|usd|\$|dh|mad|chf)?(?=$|\s|[,;!?])/gi;

function findAmounts(textWithDigits: string): AmountMatch[] {
  const matches: AmountMatch[] = [];
  const regex = new RegExp(AMOUNT_REGEX.source, 'gi');
  let m: RegExpExecArray | null;

  while ((m = regex.exec(textWithDigits)) !== null) {
    const full = m[0];
    const numStr = m[1];
    const unit = (m[2] ?? '').toLowerCase();

    // Skip "le 15" day references unless followed by a currency or scale
    const before = textWithDigits.slice(Math.max(0, m.index - 4), m.index + (full.startsWith(' ') ? 1 : 0));
    if (/\ble\s*$/i.test(before) && !unit && Number(numStr) <= 31) {
      continue;
    }

    let num = 0;
    if (/^\d{1,3}(?:[ .]\d{3})+$/.test(numStr)) {
      num = Number(numStr.replace(/[ .]/g, ''));
    } else {
      num = Number(numStr.replace(',', '.'));
    }
    if (!Number.isFinite(num) || num <= 0) continue;

    if (unit === 'k' || unit === 'mille') {
      num *= 1000;
    } else if (unit === 'million' || unit === 'millions') {
      num *= 1_000_000;
    }

    const leadingSpace = full.startsWith(' ') ? 1 : 0;
    matches.push({
      amount: Math.round(num * 100) / 100,
      raw: full.trim(),
      start: m.index + leadingSpace,
      end: m.index + full.length,
    });
  }

  return matches;
}

const WEEKDAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];

function extractDateIso(normText: string, ref: Date): { iso: string; matched: boolean } {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), ref.getHours(), ref.getMinutes(), 0);

  if (/\bavant[- ]hier\b/.test(normText)) {
    d.setDate(d.getDate() - 2);
    return { iso: toIsoLocal(d), matched: true };
  }
  if (/\bhier\b/.test(normText)) {
    d.setDate(d.getDate() - 1);
    return { iso: toIsoLocal(d), matched: true };
  }
  if (/\baujourd'?hui\b|\bce matin\b|\bce soir\b/.test(normText)) {
    return { iso: toIsoLocal(d), matched: true };
  }

  for (let idx = 0; idx < WEEKDAYS_FR.length; idx++) {
    const wd = WEEKDAYS_FR[idx];
    if (new RegExp(`\\b${wd}(?: dernier)?\\b`).test(normText)) {
      const diff = (d.getDay() - idx + 7) % 7 || 7;
      d.setDate(d.getDate() - diff);
      return { iso: toIsoLocal(d), matched: true };
    }
  }

  const dayMatch = normText.match(/\ble\s+(\d{1,2})\b/);
  if (dayMatch) {
    const day = Number(dayMatch[1]);
    if (day >= 1 && day <= 31) {
      if (day > d.getDate()) {
        d.setMonth(d.getMonth() - 1);
      }
      d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
      return { iso: toIsoLocal(d), matched: true };
    }
  }

  return { iso: toIsoLocal(d), matched: false };
}

function detectType(normText: string): TransactionKind {
  if (/\b(transfere|transfert|virement|envoye .* (vers|sur)|depose sur|mis sur)\b/.test(normText)) {
    return 'transfer';
  }
  if (
    /\b(recu|salaire|gagne|encaisse|vendu|vente|rembourse|remboursement|prime|revenu|versement recu|paie|paye par|aide recu|cadeau recu)\b/.test(
      normText
    )
  ) {
    return 'income';
  }
  return 'expense';
}

const ACCOUNT_ALIASES: { pattern: RegExp; matchNames: string[]; types: VoiceAccountRef['type'][] }[] = [
  { pattern: /\bwave\b/, matchNames: ['wave'], types: ['mobile_money'] },
  { pattern: /\b(orange money|orange|om)\b/, matchNames: ['orange'], types: ['mobile_money'] },
  { pattern: /\b(mtn|momo|mobile money)\b/, matchNames: ['mtn', 'momo', 'mobile'], types: ['mobile_money'] },
  { pattern: /\bmoov\b/, matchNames: ['moov'], types: ['mobile_money'] },
  { pattern: /\b(especes|espece|cash|liquide|monnaie)\b/, matchNames: ['especes', 'cash'], types: ['cash'] },
  { pattern: /\b(carte|cb|visa|mastercard)\b/, matchNames: ['carte', 'banque'], types: ['card', 'bank'] },
  { pattern: /\b(banque|virement|compte bancaire)\b/, matchNames: ['banque', 'bank'], types: ['bank'] },
  { pattern: /\b(epargne|caisse|coffre)\b/, matchNames: ['epargne'], types: ['savings'] },
];

function matchAccounts(
  normText: string,
  accounts: VoiceAccountRef[],
  type: TransactionKind
): { from: VoiceAccountRef | null; to: VoiceAccountRef | null; hint: string | null } {
  const hits: { acc: VoiceAccountRef; index: number; hint: string }[] = [];

  for (const acc of accounts) {
    const accNorm = normalize(acc.name);
    const idx = normText.indexOf(accNorm);
    if (accNorm.length >= 3 && idx !== -1) {
      hits.push({ acc, index: idx, hint: acc.name });
    }
  }

  for (const alias of ACCOUNT_ALIASES) {
    const m = normText.match(alias.pattern);
    if (!m || m.index === undefined) continue;
    const found =
      accounts.find((a) => alias.matchNames.some((n) => normalize(a.name).includes(n))) ??
      accounts.find((a) => alias.types.includes(a.type));
    if (found && !hits.some((h) => h.acc.id === found.id)) {
      hits.push({ acc: found, index: m.index, hint: m[0] });
    }
  }

  hits.sort((a, b) => a.index - b.index);

  if (type === 'transfer' && hits.length >= 2) {
    return { from: hits[0].acc, to: hits[1].acc, hint: `${hits[0].hint} → ${hits[1].hint}` };
  }
  return {
    from: hits[0]?.acc ?? null,
    to: null,
    hint: hits[0]?.hint ?? null,
  };
}

function matchCategory(
  normText: string,
  categories: VoiceCategoryRef[],
  kind: 'expense' | 'income'
): { category: VoiceCategoryRef | null; confidence: 'high' | 'medium' } {
  const pool = categories.filter((c) => c.kind === kind);
  let best: VoiceCategoryRef | null = null;
  let bestScore = 0;

  for (const cat of pool) {
    let score = 0;
    const catWords = normalize(cat.name)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4);
    for (const w of catWords) {
      if (normText.includes(w)) score += 2;
    }

    const keywords = cat.keywords
      .split(',')
      .map((k) => normalize(k))
      .filter((k) => k.length >= 2);
    for (const kw of keywords) {
      const re = new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
      if (re.test(normText)) {
        score += kw.length >= 5 ? 4 : 3;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = cat;
    }
  }

  if (best && bestScore >= 3) {
    return { category: best, confidence: 'high' };
  }
  return { category: best, confidence: 'medium' };
}

function buildDescription(rawSegment: string, amountRaw: string, categoryName: string | null): string {
  let desc = rawSegment
    .replace(amountRaw, ' ')
    .replace(/\b(j'ai|jai|je|viens de|de|du|des|d'|un|une|le|la|les|au|aux|pour|en|par|avec|sur|vers|dans|chez)\b/gi, ' ')
    .replace(
      /\b(payé|paye|acheté|achete|dépensé|depense|reçu|recu|gagné|gagne|encaissé|encaisse|transféré|transfere|envoyé|envoye|mis|hier|avant-hier|aujourd'hui|aujourdhui|dernier|matin|soir)\b/gi,
      ' '
    )
    .replace(
      /\b(orange money|wave|mtn|momo|moov|espèces|especes|cash|liquide|carte bancaire|carte|banque|om|fcfa|cfa|xof|xaf|francs?|euros?|eur|€|dollars?|usd|\$)\b/gi,
      ' '
    )
    .replace(/[,.;:!?'"()-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (desc.length < 2) {
    return categoryName ?? 'Transaction';
  }
  return desc.charAt(0).toUpperCase() + desc.slice(1);
}

function splitMultiSegments(textWithDigits: string): string[] {
  const rawParts = textWithDigits
    .split(/\s*(?:;|\bpuis\b|\bensuite\b|\bet\b(?=\s+(?:j'ai|paye|achete|depense|recu|\d)))\s*/i)
    .map((p) => p.trim())
    .filter(Boolean);

  if (rawParts.length <= 1) return [textWithDigits];

  // Keep split only if at least 2 parts actually contain an amount
  const partsWithAmounts = rawParts.filter((p) => findAmounts(p).length > 0);
  if (partsWithAmounts.length >= 2) {
    return partsWithAmounts;
  }
  return [textWithDigits];
}

export function parseFrenchTranscript(transcript: string, ctx: VoiceParseContext): VoiceParseResult {
  const trimmed = transcript.trim();
  if (!trimmed) {
    return {
      transcript: '',
      source: 'voice_local',
      drafts: [],
      warnings: ['Aucun texte à analyser.'],
    };
  }

  const refDate = ctx.referenceDate ?? new Date();
  const fullNorm = normalize(trimmed);
  const withDigits = replaceFrenchNumbersWithDigits(fullNorm);
  const sharedDate = extractDateIso(fullNorm, refDate);
  const segments = splitMultiSegments(withDigits);

  const drafts: ParsedTransactionDraft[] = [];
  const warnings: string[] = [];

  segments.forEach((seg, idx) => {
    const segNorm = normalize(seg);
    const amounts = findAmounts(seg);
    if (amounts.length === 0) {
      return;
    }

    const segDate = extractDateIso(segNorm, refDate);
    const occurredAt = segDate.matched ? segDate.iso : sharedDate.iso;
    const type = detectType(segNorm);
    const accountMatch = matchAccounts(segNorm, ctx.accounts, type);

    // For a single segment with multiple distinct amounts, create one draft per amount
    const amountItems = amounts.length > 1 && segments.length === 1 ? amounts : [amounts[0]];

    amountItems.forEach((amt, amtIdx) => {
      const catMatch =
        type === 'transfer'
          ? { category: null, confidence: 'high' as const }
          : matchCategory(segNorm, ctx.categories, type);

      const accountId = accountMatch.from?.id ?? ctx.defaultAccountId ?? ctx.accounts[0]?.id ?? null;
      const toAccountId =
        type === 'transfer'
          ? (accountMatch.to?.id ??
            ctx.accounts.find((a) => a.id !== accountId)?.id ??
            null)
          : null;

      const confidence =
        amt.amount > 0 && (catMatch.category || type === 'transfer') && catMatch.confidence === 'high'
          ? 'high'
          : amt.amount > 0
            ? 'medium'
            : 'low';

      drafts.push({
        id: `local-${Date.now()}-${idx}-${amtIdx}`,
        type,
        amount: amt.amount,
        description: buildDescription(seg, amt.raw, catMatch.category?.name ?? null),
        categoryId: catMatch.category?.id ?? null,
        categoryHint: catMatch.category?.name ?? null,
        accountId,
        accountHint: accountMatch.hint,
        toAccountId,
        occurredAt,
        confidence,
      });
    });
  });

  if (drafts.length === 0) {
    warnings.push(
      `Aucun montant détecté dans « ${trimmed} ». Essayez par exemple : « 2 500 taxi en espèces ».`
    );
  } else if (drafts.some((d) => d.confidence === 'medium' && d.type !== 'transfer')) {
    warnings.push('Vérifiez la catégorie et le compte avant d’enregistrer.');
  }

  return {
    transcript: trimmed,
    source: 'voice_local',
    drafts,
    warnings,
  };
}

export function getTodayKeyFromRef(ref: Date = new Date()): string {
  return toDateKey(ref);
}
