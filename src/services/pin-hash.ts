/**
 * Pure TypeScript salted PIN digest helper (works identically on Hermes, Node, and Web
 * with zero extra native dependencies). Uses multiple rounds of mixing over a random salt
 * so the raw 4-digit PIN is never persisted in storage.
 */
function mixHash(input: string): string {
  // Dual-lane 32-bit FNV/DJB-inspired iterated mixing for strong avalanche across 10k 4-digit PINs
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  let h3 = 0x85ebca6b;
  let h4 = 0xc2b2ae35;

  for (let round = 0; round < 64; round++) {
    for (let i = 0; i < input.length; i++) {
      const ch = input.charCodeAt(i) + round * 17;
      h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
      h2 = Math.imul(h2 ^ (ch + (h1 & 0xff)), 0x85ebca6b) >>> 0;
      h3 = Math.imul(h3 ^ (h2 >>> 8), 0xc2b2ae35) >>> 0;
      h4 = Math.imul(h4 ^ ((h3 << 3) | (h1 >>> 29)), 0x27d4eb2f) >>> 0;
    }
    h1 = (h1 ^ (h4 >>> 13)) >>> 0;
    h2 = (h2 ^ (h1 >>> 11)) >>> 0;
    h3 = (h3 ^ (h2 >>> 15)) >>> 0;
    h4 = (h4 ^ (h3 >>> 7)) >>> 0;
  }

  return [h1, h2, h3, h4].map((n) => n.toString(16).padStart(8, '0')).join('');
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

export function createSalt(): string {
  const arr = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16));
  return `${Date.now().toString(16)}-${arr.join('')}`;
}

export function hashPin(pin: string, salt: string): string {
  return mixHash(`kauri-pin-v1:${salt}:${pin}`);
}

export function verifyPinDigest(pin: string, salt: string, expectedDigest: string): boolean {
  if (!isValidPinFormat(pin) || !salt || !expectedDigest) return false;
  const actual = hashPin(pin, salt);
  if (actual.length !== expectedDigest.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expectedDigest.charCodeAt(i);
  }
  return diff === 0;
}
