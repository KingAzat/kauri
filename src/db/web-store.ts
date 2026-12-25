import { DEFAULT_CURRENCY, type AccountType, type CurrencyCode, type RecurringFrequency } from '@/constants';
import { currentMonthKey, nowIsoLocal, shiftMonthKey, toIsoLocal } from '@/utils/date';

export interface WebAccount {
  id: number;
  name: string;
  type: AccountType;
  initial_balance: number;
  currency: CurrencyCode;
  color: string;
  icon: string;
  archived: number;
  created_at: string;
}

export interface WebCategory {
  id: number;
  name: string;
  kind: 'expense' | 'income';
  icon: string;
  color: string;
  keywords: string;
  is_default: number;
}

export interface WebTransaction {
  id: number;
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  description: string;
  note: string;
  category_id: number | null;
  account_id: number;
  to_account_id: number | null;
  occurred_at: string;
  source: 'manual' | 'voice_ai' | 'voice_local' | 'recurring';
  raw_transcript: string | null;
  receipt_uri: string | null;
  recurring_rule_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface WebBudget {
  id: number;
  category_id: number;
  month: string;
  amount_limit: number;
  alert_threshold: number;
}

export interface WebRecurringRule {
  id: number;
  title: string;
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  category_id: number | null;
  account_id: number;
  to_account_id: number | null;
  frequency: RecurringFrequency;
  interval_count: number;
  day_of_month: number | null;
  start_date: string;
  next_due_date: string;
  end_date: string | null;
  active: number;
  created_at: string;
}

export interface WebSavingsGoal {
  id: number;
  title: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  color: string;
  icon: string;
  account_id: number | null;
  created_at: string;
}

export interface WebStoreData {
  nextId: number;
  accounts: WebAccount[];
  categories: WebCategory[];
  transactions: WebTransaction[];
  budgets: WebBudget[];
  recurring_rules: WebRecurringRule[];
  savings_goals: WebSavingsGoal[];
}

const STORAGE_KEY = 'kauri_web_db_v5';

function createBaseData(currency: CurrencyCode = DEFAULT_CURRENCY, withDemo = false): WebStoreData {
  const now = nowIsoLocal();
  let id = 1;
  const next = () => id++;

  const categories: WebCategory[] = [
    { id: next(), name: 'Alimentation & marché', kind: 'expense', icon: 'cart.fill', color: '#0F9D6E', keywords: 'courses,marche,supermarche,pain,lait,riz,viande,poisson,legumes,fruits,epicerie,boulangerie', is_default: 1 },
    { id: next(), name: 'Restaurant & maquis', kind: 'expense', icon: 'fork.knife', color: '#EA580C', keywords: 'restaurant,resto,maquis,repas,dejeuner,diner,cafe,attieke,sandwich,pizza,fastfood,manger,bouffe', is_default: 1 },
    { id: next(), name: 'Transport & taxi', kind: 'expense', icon: 'car.fill', color: '#2563EB', keywords: 'taxi,yango,uber,zem,gbaka,bus,transport,voiture,moto,course,trajet,avion,train', is_default: 1 },
    { id: next(), name: 'Carburant', kind: 'expense', icon: 'fuelpump.fill', color: '#D97706', keywords: 'essence,carburant,gasoil,station,plein,diesel', is_default: 1 },
    { id: next(), name: 'Logement & loyer', kind: 'expense', icon: 'house.fill', color: '#7C3AED', keywords: 'loyer,maison,appartement,chambre,studio,caution,menage,logement', is_default: 1 },
    { id: next(), name: 'Eau & électricité', kind: 'expense', icon: 'bolt.fill', color: '#0891B2', keywords: 'electricite,eau,facture,cie,sodeci,senelec,sde,eneo,gaz,courant', is_default: 1 },
    { id: next(), name: 'Télécom & internet', kind: 'expense', icon: 'wifi', color: '#0F766E', keywords: 'internet,wifi,forfait,credit,recharge,telephone,data,fibre,appel,orange,mtn,moov', is_default: 1 },
    { id: next(), name: 'Santé & pharmacie', kind: 'expense', icon: 'cross.case.fill', color: '#D9383A', keywords: 'sante,pharmacie,medicament,medecin,docteur,hopital,clinique,consultation,analyse', is_default: 1 },
    { id: next(), name: 'Éducation', kind: 'expense', icon: 'graduationcap.fill', color: '#4F46E5', keywords: 'ecole,scolarite,formation,cours,livre,cahier,fourniture,universite,etude', is_default: 1 },
    { id: next(), name: 'Habillement', kind: 'expense', icon: 'tshirt.fill', color: '#DB2777', keywords: 'vetement,habits,chaussure,chemise,pantalon,robe,tissu,couture,shopping,mode', is_default: 1 },
    { id: next(), name: 'Loisirs & sorties', kind: 'expense', icon: 'gamecontroller.fill', color: '#9333EA', keywords: 'loisir,sortie,cinema,sport,match,jeu,concert,bar,voyage,week-end,plage', is_default: 1 },
    { id: next(), name: 'Famille & dons', kind: 'expense', icon: 'heart.fill', color: '#E11D48', keywords: 'famille,parents,maman,papa,frere,soeur,don,aide,cadeau,mariage,bapteme,ceremonie,tontine', is_default: 1 },
    { id: next(), name: 'Abonnements', kind: 'expense', icon: 'repeat', color: '#475569', keywords: 'abonnement,netflix,spotify,canal,icloud,youtube,prime,assurance', is_default: 1 },
    { id: next(), name: 'Autre dépense', kind: 'expense', icon: 'ellipsis.circle.fill', color: '#64748B', keywords: 'autre,divers', is_default: 1 },
    { id: next(), name: 'Salaire', kind: 'income', icon: 'banknote.fill', color: '#0F9D6E', keywords: 'salaire,paie,mensualite,prime,acompte', is_default: 1 },
    { id: next(), name: 'Business & freelance', kind: 'income', icon: 'briefcase.fill', color: '#0F766E', keywords: 'business,freelance,client,vente,vendu,prestation,facture,commission,chantier', is_default: 1 },
    { id: next(), name: 'Remboursement', kind: 'income', icon: 'arrow.uturn.left.circle.fill', color: '#2563EB', keywords: 'remboursement,rembourse,dette,retour', is_default: 1 },
    { id: next(), name: 'Cadeau & aide', kind: 'income', icon: 'gift.fill', color: '#D97706', keywords: 'cadeau,aide,don,famille,bourse', is_default: 1 },
    { id: next(), name: 'Autre revenu', kind: 'income', icon: 'chart.line.uptrend.xyaxis', color: '#475569', keywords: 'revenu,autre,gain,dividende,interet', is_default: 1 },
  ];

  const accounts: WebAccount[] = [
    { id: next(), name: 'Espèces', type: 'cash', initial_balance: withDemo ? 245000 : 0, currency, color: '#0F9D6E', icon: 'banknote', archived: 0, created_at: now },
    { id: next(), name: 'Wave', type: 'mobile_money', initial_balance: withDemo ? 145000 : 0, currency, color: '#0891B2', icon: 'iphone', archived: 0, created_at: now },
    { id: next(), name: 'Orange Money', type: 'mobile_money', initial_balance: withDemo ? 425000 : 0, currency, color: '#EA580C', icon: 'iphone', archived: 0, created_at: now },
    { id: next(), name: 'Compte bancaire', type: 'bank', initial_balance: withDemo ? 480000 : 0, currency, color: '#2563EB', icon: 'building.columns', archived: 0, created_at: now },
  ];

  const data: WebStoreData = {
    nextId: id,
    accounts,
    categories,
    transactions: [],
    budgets: [],
    recurring_rules: [],
    savings_goals: [],
  };

  if (withDemo) {
    appendDemoRecords(data);
  }
  return data;
}

export function appendDemoRecords(data: WebStoreData): void {
  const findAcc = (kw: string) =>
    data.accounts.find((a) => a.name.toLowerCase().includes(kw))?.id ?? data.accounts[0]?.id ?? 1;
  const findCat = (kw: string, kind: 'expense' | 'income') =>
    data.categories.find((c) => c.kind === kind && c.name.toLowerCase().includes(kw))?.id ??
    data.categories.find((c) => c.kind === kind)?.id ??
    null;

  const cashId = findAcc('esp');
  const waveId = findAcc('wave');
  const omId = findAcc('orange');
  const bankId = findAcc('banc');
  const curMonth = currentMonthKey();
  const nextMonth = shiftMonthKey(curMonth, 1);
  const now = new Date();
  const stamp = nowIsoLocal();

  const items: {
    daysAgo: number;
    type: 'expense' | 'income' | 'transfer';
    amount: number;
    desc: string;
    cat: number | null;
    acc: number;
    toAcc?: number | null;
    source?: 'manual' | 'voice_local' | 'recurring';
    transcript?: string | null;
  }[] = [
    { daysAgo: 0, type: 'expense', amount: 3500, desc: 'Taxi centre-ville', cat: findCat('transport', 'expense'), acc: cashId, source: 'voice_local', transcript: '3 500 taxi en espèces' },
    { daysAgo: 0, type: 'expense', amount: 14500, desc: 'Courses du marché', cat: findCat('alimentation', 'expense'), acc: waveId, source: 'voice_local', transcript: '14 500 courses marché avec Wave' },
    { daysAgo: 1, type: 'expense', amount: 13500, desc: 'Dîner entre amis', cat: findCat('restaurant', 'expense'), acc: cashId },
    { daysAgo: 2, type: 'expense', amount: 10000, desc: 'Forfait internet fibre', cat: findCat('télécom', 'expense'), acc: omId, source: 'recurring' },
    { daysAgo: 3, type: 'transfer', amount: 40000, desc: 'Recharge Wave', cat: null, acc: bankId, toAcc: waveId },
    { daysAgo: 4, type: 'expense', amount: 12000, desc: 'Pharmacie centrale', cat: findCat('santé', 'expense'), acc: waveId },
    { daysAgo: 6, type: 'expense', amount: 18000, desc: 'Carburant', cat: findCat('carburant', 'expense'), acc: cashId },
    { daysAgo: 8, type: 'income', amount: 350000, desc: 'Salaire mensuel', cat: findCat('salaire', 'income'), acc: bankId, source: 'recurring' },
    { daysAgo: 10, type: 'expense', amount: 85000, desc: 'Loyer appartement', cat: findCat('logement', 'expense'), acc: omId, source: 'recurring' },
    { daysAgo: 11, type: 'expense', amount: 22000, desc: 'Facture électricité', cat: findCat('eau', 'expense'), acc: waveId },
    { daysAgo: 13, type: 'income', amount: 85000, desc: 'Prestation client design', cat: findCat('business', 'income'), acc: waveId },
    { daysAgo: 15, type: 'expense', amount: 34000, desc: 'Supermarché', cat: findCat('alimentation', 'expense'), acc: waveId },
    { daysAgo: 35, type: 'income', amount: 350000, desc: 'Salaire mois précédent', cat: findCat('salaire', 'income'), acc: bankId },
    { daysAgo: 38, type: 'expense', amount: 85000, desc: 'Loyer appartement', cat: findCat('logement', 'expense'), acc: omId },
    { daysAgo: 40, type: 'expense', amount: 68000, desc: 'Alimentation & marché', cat: findCat('alimentation', 'expense'), acc: waveId },
    { daysAgo: 66, type: 'income', amount: 350000, desc: 'Salaire', cat: findCat('salaire', 'income'), acc: bankId },
    { daysAgo: 70, type: 'expense', amount: 152000, desc: 'Dépenses mensuelles', cat: findCat('alimentation', 'expense'), acc: cashId },
    { daysAgo: 96, type: 'income', amount: 390000, desc: 'Salaire + prime', cat: findCat('salaire', 'income'), acc: bankId },
    { daysAgo: 99, type: 'expense', amount: 178000, desc: 'Loyer & charges', cat: findCat('logement', 'expense'), acc: omId },
  ];

  for (const it of items) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - it.daysAgo, 10 + (it.daysAgo % 8), 15, 0);
    data.transactions.push({
      id: data.nextId++,
      type: it.type,
      amount: it.amount,
      description: it.desc,
      note: '',
      category_id: it.cat,
      account_id: it.acc,
      to_account_id: it.toAcc ?? null,
      occurred_at: toIsoLocal(d),
      source: it.source ?? 'manual',
      raw_transcript: it.transcript ?? null,
      receipt_uri: null,
      recurring_rule_id: null,
      created_at: stamp,
      updated_at: stamp,
    });
  }

  const foodCat = findCat('alimentation', 'expense');
  const transportCat = findCat('transport', 'expense');
  const restoCat = findCat('restaurant', 'expense');
  const upsertB = (catId: number | null, limit: number) => {
    if (!catId) return;
    const existing = data.budgets.find((b) => b.category_id === catId && b.month === curMonth);
    if (existing) existing.amount_limit = limit;
    else data.budgets.push({ id: data.nextId++, category_id: catId, month: curMonth, amount_limit: limit, alert_threshold: 0.8 });
  };
  upsertB(foodCat, 55000); // ~88% warning
  upsertB(transportCat, 20000);
  upsertB(restoCat, 12000); // >100% exceeded

  const rentCat = findCat('logement', 'expense');
  const telecomCat = findCat('télécom', 'expense');
  const salaryCat = findCat('salaire', 'income');
  if (rentCat) {
    data.recurring_rules.push({
      id: data.nextId++, title: 'Loyer mensuel', type: 'expense', amount: 85000,
      category_id: rentCat, account_id: omId, to_account_id: null, frequency: 'monthly',
      interval_count: 1, day_of_month: 5, start_date: `${curMonth}-05`, next_due_date: `${nextMonth}-05`,
      end_date: null, active: 1, created_at: stamp,
    });
  }
  if (telecomCat) {
    data.recurring_rules.push({
      id: data.nextId++, title: 'Forfait Internet', type: 'expense', amount: 10000,
      category_id: telecomCat, account_id: omId, to_account_id: null, frequency: 'monthly',
      interval_count: 1, day_of_month: 10, start_date: `${curMonth}-10`, next_due_date: `${nextMonth}-10`,
      end_date: null, active: 1, created_at: stamp,
    });
  }
  if (salaryCat) {
    data.recurring_rules.push({
      id: data.nextId++, title: 'Salaire', type: 'income', amount: 350000,
      category_id: salaryCat, account_id: bankId, to_account_id: null, frequency: 'monthly',
      interval_count: 1, day_of_month: 28, start_date: `${curMonth}-28`, next_due_date: `${nextMonth}-28`,
      end_date: null, active: 1, created_at: stamp,
    });
  }

  data.savings_goals.push(
    {
      id: data.nextId++, title: 'Fonds d’urgence', target_amount: 500000, current_amount: 315000,
      target_date: `${shiftMonthKey(curMonth, 5)}-01`, color: '#0F766E', icon: 'shield.fill',
      account_id: bankId, created_at: stamp,
    },
    {
      id: data.nextId++, title: 'Nouveau smartphone', target_amount: 250000, current_amount: 95000,
      target_date: `${shiftMonthKey(curMonth, 4)}-15`, color: '#2563EB', icon: 'iphone',
      account_id: waveId, created_at: stamp,
    }
  );
}

let memoryStore: WebStoreData | null = null;

function hasLocalStorage(): boolean {
  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis && !!globalThis.localStorage;
  } catch {
    return false;
  }
}

export function getWebStore(): WebStoreData {
  if (memoryStore) return memoryStore;
  if (hasLocalStorage()) {
    try {
      const raw = globalThis.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        memoryStore = JSON.parse(raw) as WebStoreData;
        return memoryStore;
      }
    } catch {
      // ignore corrupted storage
    }
  }
  memoryStore = createBaseData(DEFAULT_CURRENCY, false);
  saveWebStore(memoryStore);
  return memoryStore;
}

export function saveWebStore(data: WebStoreData): void {
  memoryStore = data;
  if (hasLocalStorage()) {
    try {
      globalThis.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // quota exceeded fallback
    }
  }
}

export function resetWebStore(currency: CurrencyCode = DEFAULT_CURRENCY): void {
  const fresh = createBaseData(currency, false);
  saveWebStore(fresh);
}
