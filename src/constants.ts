export type CurrencyCode = 'XOF' | 'XAF' | 'EUR' | 'USD' | 'CAD' | 'MAD' | 'CHF';

export interface CurrencyConfig {
  code: CurrencyCode;
  label: string;
  symbol: string;
  decimals: number;
  symbolPosition: 'before' | 'after';
  thousandSeparator: string;
  decimalSeparator: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  XOF: {
    code: 'XOF',
    label: 'Franc CFA (BCEAO)',
    symbol: 'FCFA',
    decimals: 0,
    symbolPosition: 'after',
    thousandSeparator: '\u202f',
    decimalSeparator: ',',
  },
  XAF: {
    code: 'XAF',
    label: 'Franc CFA (BEAC)',
    symbol: 'FCFA',
    decimals: 0,
    symbolPosition: 'after',
    thousandSeparator: '\u202f',
    decimalSeparator: ',',
  },
  EUR: {
    code: 'EUR',
    label: 'Euro',
    symbol: '€',
    decimals: 2,
    symbolPosition: 'after',
    thousandSeparator: '\u202f',
    decimalSeparator: ',',
  },
  USD: {
    code: 'USD',
    label: 'Dollar US',
    symbol: '$',
    decimals: 2,
    symbolPosition: 'before',
    thousandSeparator: ',',
    decimalSeparator: '.',
  },
  CAD: {
    code: 'CAD',
    label: 'Dollar canadien',
    symbol: '$ CA',
    decimals: 2,
    symbolPosition: 'after',
    thousandSeparator: '\u202f',
    decimalSeparator: ',',
  },
  MAD: {
    code: 'MAD',
    label: 'Dirham marocain',
    symbol: 'DH',
    decimals: 2,
    symbolPosition: 'after',
    thousandSeparator: '\u202f',
    decimalSeparator: ',',
  },
  CHF: {
    code: 'CHF',
    label: 'Franc suisse',
    symbol: 'CHF',
    decimals: 2,
    symbolPosition: 'after',
    thousandSeparator: '\u202f',
    decimalSeparator: '.',
  },
};

export const CURRENCY_LIST: CurrencyConfig[] = Object.values(CURRENCIES);

export const DEFAULT_CURRENCY: CurrencyCode = 'XOF';
export const DEFAULT_BUDGET_ALERT_THRESHOLD = 0.8;

export const GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommandé)' },
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash-Lite (Rapide)' },
] as const;

export const DEFAULT_GEMINI_MODEL = GEMINI_MODELS[0].id;

export type VoiceMode = 'auto' | 'local';

export type AccountType = 'cash' | 'mobile_money' | 'bank' | 'card' | 'savings';

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: 'Espèces',
  mobile_money: 'Mobile Money',
  bank: 'Banque',
  card: 'Carte',
  savings: 'Épargne',
};

export const ACCOUNT_TYPE_ICONS: Record<AccountType, string> = {
  cash: 'banknote',
  mobile_money: 'iphone',
  bank: 'building.columns',
  card: 'creditcard',
  savings: 'piggybank',
};

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export const FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  daily: 'Quotidien',
  weekly: 'Hebdomadaire',
  monthly: 'Mensuel',
  yearly: 'Annuel',
};

export const SWATCH_COLORS = [
  '#0F766E',
  '#0F9D6E',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#D9383A',
  '#EA580C',
  '#D97706',
  '#0891B2',
  '#475569',
] as const;

export const CATEGORY_ICON_CHOICES = [
  'cart.fill',
  'fork.knife',
  'car.fill',
  'fuelpump.fill',
  'house.fill',
  'bolt.fill',
  'wifi',
  'cross.case.fill',
  'graduationcap.fill',
  'tshirt.fill',
  'gamecontroller.fill',
  'heart.fill',
  'repeat',
  'ellipsis.circle.fill',
  'banknote.fill',
  'briefcase.fill',
  'arrow.uturn.left.circle.fill',
  'gift.fill',
  'chart.line.uptrend.xyaxis',
] as const;
