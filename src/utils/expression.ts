/**
 * Évalue de façon sécurisée une expression arithmétique simple (+, -, *, /, parenthèses)
 * saisie dans le champ montant (ex: "2500+1500" -> 4000, "3*1000" -> 3000).
 * Aucune utilisation de eval() ni Function().
 */
export function evaluateSimpleExpression(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/[\s\u00a0\u202f]/g, '')
    .replace(/[×xX]/g, '*')
    .replace(/÷/g, '/')
    .replace(/,/g, '.');

  if (!cleaned) return null;
  if (!/^[\d+\-*/().]+$/.test(cleaned)) return null;

  let pos = 0;

  function peek(): string {
    return cleaned[pos] ?? '';
  }

  function parseExpression(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    while (peek() === '+' || peek() === '-') {
      const op = cleaned[pos++];
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number | null {
    let left = parseFactor();
    if (left === null) return null;
    while (peek() === '*' || peek() === '/') {
      const op = cleaned[pos++];
      const right = parseFactor();
      if (right === null) return null;
      if (op === '/') {
        if (right === 0) return null;
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  function parseFactor(): number | null {
    if (peek() === '+') {
      pos++;
      return parseFactor();
    }
    if (peek() === '-') {
      pos++;
      const v = parseFactor();
      return v === null ? null : -v;
    }
    if (peek() === '(') {
      pos++;
      const inner = parseExpression();
      if (inner === null || peek() !== ')') return null;
      pos++;
      return inner;
    }
    const start = pos;
    let dotCount = 0;
    while (pos < cleaned.length && (/\d/.test(cleaned[pos]) || cleaned[pos] === '.')) {
      if (cleaned[pos] === '.') dotCount++;
      pos++;
    }
    if (pos === start || dotCount > 1) return null;
    const num = Number(cleaned.slice(start, pos));
    return Number.isFinite(num) ? num : null;
  }

  const result = parseExpression();
  if (result === null || pos !== cleaned.length || !Number.isFinite(result)) {
    return null;
  }
  return result;
}
