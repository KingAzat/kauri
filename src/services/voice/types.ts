export type TransactionKind = 'expense' | 'income' | 'transfer';

export interface VoiceCategoryRef {
  id: number;
  name: string;
  kind: 'expense' | 'income';
  keywords: string;
}

export interface VoiceAccountRef {
  id: number;
  name: string;
  type: 'cash' | 'mobile_money' | 'bank' | 'card' | 'savings';
}

export interface ParsedTransactionDraft {
  id: string;
  type: TransactionKind;
  /** Major amount (e.g. 12500 for FCFA, 12.5 for EUR) */
  amount: number;
  description: string;
  categoryId: number | null;
  categoryHint: string | null;
  accountId: number | null;
  accountHint: string | null;
  toAccountId: number | null;
  /** Local ISO date-time string YYYY-MM-DDTHH:mm:ss */
  occurredAt: string;
  confidence: 'high' | 'medium' | 'low';
}

export interface VoiceParseResult {
  transcript: string;
  source: 'voice_ai' | 'voice_local';
  drafts: ParsedTransactionDraft[];
  warnings: string[];
}

export interface VoiceParseContext {
  categories: VoiceCategoryRef[];
  accounts: VoiceAccountRef[];
  defaultAccountId: number | null;
  currency: string;
  referenceDate?: Date;
}
