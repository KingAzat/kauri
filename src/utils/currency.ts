import { CURRENCIES, type CurrencyCode, DEFAULT_CURRENCY } from '@/constants';

export function getCurrencyConfig(code?: string | null) {
  if (code && code in CURRENCIES) {
    return CURRENCIES[code as CurrencyCode];
  }
  return CURRENCIES[DEFAULT_CURRENCY];
}

export function toMinorUnits(majorAmount: number, currency: CurrencyCode = DEFAULT_CURRENCY): number {
  const { decimals } = getCurrencyConfig(currency);
  const factor = 10 ** decimals;
  return Math.round(majorAmount * factor);
}

export function fromMinorUnits(minorAmount: number, currency: CurrencyCode = DEFAULT_CURRENCY): number {
  const { decimals } = getCurrencyConfig(currency);
  const factor = 10 ** decimals;
  return minorAmount / factor;
}

export function parseUserAmount(input: string, currency: CurrencyCode = DEFAULT_CURRENCY): number | null {
  const cleaned = input
    .trim()
    .replace(/[\s\u00a0\u202f]/g, '')
    .replace(/[^\d.,-]/g, '');

  if (!cleaned || cleaned === '-') return null;

  const { decimals } = getCurrencyConfig(currency);
  let normalized = cleaned;

  if (decimals === 0) {
    normalized = cleaned.replace(/[.,]/g, '');
  } else {
    const lastComma = cleaned.lastIndexOf(',');
    const lastDot = cleaned.lastIndexOf('.');
    const sepIdx = Math.max(lastComma, lastDot);
    if (sepIdx !== -1) {
      const intPart = cleaned.slice(0, sepIdx).replace(/[.,]/g, '');
      const fracPart = cleaned.slice(sepIdx + 1).replace(/[.,]/g, '');
      normalized = `${intPart}.${fracPart}`;
    }
  }

  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return value;
}

function groupThousands(intStr: string, separator: string): string {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

export function formatMoney(
  minorAmount: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
  options?: { signed?: boolean; compact?: boolean; hideSymbol?: boolean }
): string {
  const cfg = getCurrencyConfig(currency);
  const isNegative = minorAmount < 0;
  const absMinor = Math.abs(Math.round(minorAmount));
  const major = absMinor / 10 ** cfg.decimals;

  let numberStr: string;
  if (options?.compact && major >= 1_000_000) {
    const val = major / 1_000_000;
    numberStr = `${val.toFixed(val >= 10 ? 0 : 1).replace('.', cfg.decimalSeparator)}M`;
  } else if (options?.compact && major >= 10_000) {
    const val = major / 1_000;
    numberStr = `${val.toFixed(val >= 100 ? 0 : 1).replace(/\.0$/, '').replace('.', cfg.decimalSeparator)}k`;
  } else if (cfg.decimals === 0) {
    numberStr = groupThousands(String(absMinor), cfg.thousandSeparator);
  } else {
    const fixed = major.toFixed(cfg.decimals);
    const [intPart, fracPart] = fixed.split('.');
    numberStr = `${groupThousands(intPart, cfg.thousandSeparator)}${cfg.decimalSeparator}${fracPart}`;
  }

  const sign = isNegative ? '−' : options?.signed && minorAmount > 0 ? '+' : '';
  if (options?.hideSymbol) {
    return `${sign}${numberStr}`;
  }

  if (cfg.symbolPosition === 'before') {
    return `${sign}${cfg.symbol}${numberStr}`;
  }
  return `${sign}${numberStr} ${cfg.symbol}`;
}

export function formatMajorInput(minorAmount: number, currency: CurrencyCode = DEFAULT_CURRENCY): string {
  const cfg = getCurrencyConfig(currency);
  const major = fromMinorUnits(minorAmount, currency);
  if (cfg.decimals === 0) return String(Math.round(major));
  return major.toFixed(cfg.decimals).replace('.', ',');
}
