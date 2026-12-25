import { describe, expect, it } from 'vitest';

import { parseFrenchTranscript } from './fr-parser';
import type { VoiceParseContext } from './types';

const ctx: VoiceParseContext = {
  currency: 'XOF',
  defaultAccountId: 1,
  referenceDate: new Date(2026, 11, 25, 14, 30, 0),
  accounts: [
    { id: 1, name: 'Espèces', type: 'cash' },
    { id: 2, name: 'Wave', type: 'mobile_money' },
    { id: 3, name: 'Orange Money', type: 'mobile_money' },
    { id: 4, name: 'Compte bancaire', type: 'bank' },
  ],
  categories: [
    { id: 10, name: 'Alimentation & marché', kind: 'expense', keywords: 'courses,marche,pain,lait,supermarche,riz' },
    { id: 11, name: 'Transport & taxi', kind: 'expense', keywords: 'taxi,bus,zem,yango,uber,transport,gbaka' },
    { id: 12, name: 'Logement & loyer', kind: 'expense', keywords: 'loyer,maison,appartement' },
    { id: 13, name: 'Télécom & internet', kind: 'expense', keywords: 'credit,forfait,internet,wifi,recharge' },
    { id: 20, name: 'Salaire', kind: 'income', keywords: 'salaire,paie,mensualite' },
    { id: 21, name: 'Business & freelance', kind: 'income', keywords: 'client,vente,vendu,freelance' },
  ],
};

describe('French offline voice parser', () => {
  it('parses a standard expense with spaced FCFA amount, category and account', () => {
    const res = parseFrenchTranscript("J'ai payé 3 500 francs de taxi avec Wave", ctx);
    expect(res.drafts).toHaveLength(1);
    expect(res.drafts[0]).toMatchObject({
      type: 'expense',
      amount: 3500,
      categoryId: 11,
      accountId: 2,
      confidence: 'high',
    });
  });

  it('parses written French amounts and relative dates (hier)', () => {
    const res = parseFrenchTranscript('Hier payé quinze mille loyer par Orange Money', ctx);
    expect(res.drafts).toHaveLength(1);
    expect(res.drafts[0].amount).toBe(15000);
    expect(res.drafts[0].categoryId).toBe(12);
    expect(res.drafts[0].accountId).toBe(3);
    expect(res.drafts[0].occurredAt.startsWith('2026-12-24')).toBe(true);
  });

  it('parses shorthand amounts (5k, deux mille cinq cents)', () => {
    expect(parseFrenchTranscript('Recharge internet 5k', ctx).drafts[0]).toMatchObject({
      amount: 5000,
      categoryId: 13,
    });
    expect(parseFrenchTranscript('Courses marché deux mille cinq cents', ctx).drafts[0]).toMatchObject({
      amount: 2500,
      categoryId: 10,
    });
  });

  it('splits multi-expense utterances cleanly', () => {
    const res = parseFrenchTranscript(
      'Hier 2 500 taxi en espèces et 12 000 courses au marché avec Wave',
      ctx
    );
    expect(res.drafts).toHaveLength(2);
    expect(res.drafts[0]).toMatchObject({
      type: 'expense',
      amount: 2500,
      categoryId: 11,
      accountId: 1,
    });
    expect(res.drafts[0].occurredAt.startsWith('2026-12-24')).toBe(true);
    expect(res.drafts[1]).toMatchObject({
      type: 'expense',
      amount: 12000,
      categoryId: 10,
      accountId: 2,
    });
    expect(res.drafts[1].occurredAt.startsWith('2026-12-24')).toBe(true);
  });

  it('does not split on "et" when there is only one amount', () => {
    const res = parseFrenchTranscript("J'ai acheté du pain et du lait pour 1 500", ctx);
    expect(res.drafts).toHaveLength(1);
    expect(res.drafts[0].amount).toBe(1500);
    expect(res.drafts[0].categoryId).toBe(10);
  });

  it('detects income and transfers', () => {
    const inc = parseFrenchTranscript('Reçu salaire 350 000 sur compte bancaire', ctx);
    expect(inc.drafts[0]).toMatchObject({
      type: 'income',
      amount: 350000,
      categoryId: 20,
      accountId: 4,
    });

    const trf = parseFrenchTranscript('Transféré 25 000 de Wave vers Orange Money', ctx);
    expect(trf.drafts[0]).toMatchObject({
      type: 'transfer',
      amount: 25000,
      accountId: 2,
      toAccountId: 3,
    });
  });

  it('returns warning when no amount is present', () => {
    const res = parseFrenchTranscript('Bonjour test sans montant', ctx);
    expect(res.drafts).toHaveLength(0);
    expect(res.warnings.length).toBeGreaterThan(0);
  });
});
