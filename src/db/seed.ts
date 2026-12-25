import type { SQLiteDatabase } from 'expo-sqlite';

import type { AccountType, CurrencyCode } from '@/constants';
import { currentMonthKey, nowIsoLocal, shiftMonthKey, toIsoLocal } from '@/utils/date';

interface SeedCategory {
  name: string;
  kind: 'expense' | 'income';
  icon: string;
  color: string;
  keywords: string;
}

export const DEFAULT_CATEGORIES: SeedCategory[] = [
  // Dépenses
  {
    name: 'Alimentation & marché',
    kind: 'expense',
    icon: 'cart.fill',
    color: '#0F9D6E',
    keywords: 'courses,marche,supermarche,pain,lait,riz,viande,poisson,legumes,fruits,epicerie,boulangerie',
  },
  {
    name: 'Restaurant & maquis',
    kind: 'expense',
    icon: 'fork.knife',
    color: '#EA580C',
    keywords: 'restaurant,resto,maquis,repas,dejeuner,diner,cafe,attieke,sandwich,pizza,fastfood,manger,bouffe',
  },
  {
    name: 'Transport & taxi',
    kind: 'expense',
    icon: 'car.fill',
    color: '#2563EB',
    keywords: 'taxi,yango,uber,zem,gbaka,bus,transport,voiture,moto,course,trajet,avion,train',
  },
  {
    name: 'Carburant',
    kind: 'expense',
    icon: 'fuelpump.fill',
    color: '#D97706',
    keywords: 'essence,carburant,gasoil,station,plein,diesel',
  },
  {
    name: 'Logement & loyer',
    kind: 'expense',
    icon: 'house.fill',
    color: '#7C3AED',
    keywords: 'loyer,maison,appartement,chambre,studio,caution,menage,logement',
  },
  {
    name: 'Eau & électricité',
    kind: 'expense',
    icon: 'bolt.fill',
    color: '#0891B2',
    keywords: 'electricite,eau,facture,cie,sodeci,senelec,sde,eneo,gaz,courant',
  },
  {
    name: 'Télécom & internet',
    kind: 'expense',
    icon: 'wifi',
    color: '#0F766E',
    keywords: 'internet,wifi,forfait,credit,recharge,telephone,data,fibre,appel,orange,mtn,moov',
  },
  {
    name: 'Santé & pharmacie',
    kind: 'expense',
    icon: 'cross.case.fill',
    color: '#D9383A',
    keywords: 'sante,pharmacie,medicament,medecin,docteur,hopital,clinique,consultation,analyse',
  },
  {
    name: 'Éducation',
    kind: 'expense',
    icon: 'graduationcap.fill',
    color: '#4F46E5',
    keywords: 'ecole,scolarite,formation,cours,livre,cahier,fourniture,universite,etude',
  },
  {
    name: 'Habillement',
    kind: 'expense',
    icon: 'tshirt.fill',
    color: '#DB2777',
    keywords: 'vetement,habits,chaussure,chemise,pantalon,robe,tissu,couture,shopping,mode',
  },
  {
    name: 'Loisirs & sorties',
    kind: 'expense',
    icon: 'gamecontroller.fill',
    color: '#9333EA',
    keywords: 'loisir,sortie,cinema,sport,match,jeu,concert,bar,voyage,week-end,plage',
  },
  {
    name: 'Famille & dons',
    kind: 'expense',
    icon: 'heart.fill',
    color: '#E11D48',
    keywords: 'famille,parents,maman,papa,frere,soeur,don,aide,cadeau,mariage,bapteme,ceremonie,tontine',
  },
  {
    name: 'Abonnements',
    kind: 'expense',
    icon: 'repeat',
    color: '#475569',
    keywords: 'abonnement,netflix,spotify,canal,icloud,youtube,prime,assurance',
  },
  {
    name: 'Autre dépense',
    kind: 'expense',
    icon: 'ellipsis.circle.fill',
    color: '#64748B',
    keywords: 'autre,divers',
  },
  // Revenus
  {
    name: 'Salaire',
    kind: 'income',
    icon: 'banknote.fill',
    color: '#0F9D6E',
    keywords: 'salaire,paie,mensualite,prime,acompte',
  },
  {
    name: 'Business & freelance',
    kind: 'income',
    icon: 'briefcase.fill',
    color: '#0F766E',
    keywords: 'business,freelance,client,vente,vendu,prestation,facture,commission,chantier',
  },
  {
    name: 'Remboursement',
    kind: 'income',
    icon: 'arrow.uturn.left.circle.fill',
    color: '#2563EB',
    keywords: 'remboursement,rembourse,dette,retour',
  },
  {
    name: 'Cadeau & aide',
    kind: 'income',
    icon: 'gift.fill',
    color: '#D97706',
    keywords: 'cadeau,aide,don,famille,bourse',
  },
  {
    name: 'Autre revenu',
    kind: 'income',
    icon: 'chart.line.uptrend.xyaxis',
    color: '#475569',
    keywords: 'revenu,autre,gain,dividende,interet',
  },
];

interface SeedAccount {
  name: string;
  type: AccountType;
  color: string;
  icon: string;
}

export const DEFAULT_ACCOUNTS: SeedAccount[] = [
  { name: 'Espèces', type: 'cash', color: '#0F9D6E', icon: 'banknote' },
  { name: 'Wave', type: 'mobile_money', color: '#0891B2', icon: 'iphone' },
  { name: 'Orange Money', type: 'mobile_money', color: '#EA580C', icon: 'iphone' },
  { name: 'Compte bancaire', type: 'bank', color: '#2563EB', icon: 'building.columns' },
];

export async function seedDatabaseIfEmpty(db: SQLiteDatabase, currency: CurrencyCode = 'XOF') {
  const catCount = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM categories');
  if ((catCount?.c ?? 0) === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      await db.runAsync(
        'INSERT INTO categories (name, kind, icon, color, keywords, is_default) VALUES (?, ?, ?, ?, ?, 1)',
        [cat.name, cat.kind, cat.icon, cat.color, cat.keywords]
      );
    }
  }

  const accCount = await db.getFirstAsync<{ c: number }>('SELECT COUNT(*) as c FROM accounts');
  if ((accCount?.c ?? 0) === 0) {
    const now = nowIsoLocal();
    for (const acc of DEFAULT_ACCOUNTS) {
      await db.runAsync(
        'INSERT INTO accounts (name, type, initial_balance, currency, color, icon, archived, created_at) VALUES (?, ?, 0, ?, ?, ?, 0, ?)',
        [acc.name, acc.type, currency, acc.color, acc.icon, now]
      );
    }
  }
}

export async function loadDemoData(db: SQLiteDatabase) {
  const accounts = await db.getAllAsync<{ id: number; name: string }>(
    'SELECT id, name FROM accounts WHERE archived = 0 ORDER BY id ASC'
  );
  const categories = await db.getAllAsync<{ id: number; name: string; kind: string }>(
    'SELECT id, name, kind FROM categories ORDER BY id ASC'
  );
  if (accounts.length === 0 || categories.length === 0) return;

  const findAcc = (kw: string) =>
    accounts.find((a) => a.name.toLowerCase().includes(kw))?.id ?? accounts[0].id;
  const findCat = (kw: string, kind: 'expense' | 'income') =>
    categories.find((c) => c.kind === kind && c.name.toLowerCase().includes(kw))?.id ??
    categories.find((c) => c.kind === kind)?.id ??
    null;

  const cashId = findAcc('esp');
  const waveId = findAcc('wave');
  const omId = findAcc('orange');
  const bankId = findAcc('banq');

  const now = new Date();
  const curMonth = currentMonthKey();

  const items: {
    daysAgo: number;
    type: 'expense' | 'income' | 'transfer';
    amount: number;
    desc: string;
    cat: number | null;
    acc: number;
    toAcc?: number | null;
    source?: 'manual' | 'voice_local' | 'recurring';
  }[] = [
    { daysAgo: 1, type: 'expense', amount: 3500, desc: 'Taxi centre-ville', cat: findCat('transport', 'expense'), acc: cashId, source: 'voice_local' },
    { daysAgo: 1, type: 'expense', amount: 14500, desc: 'Courses du marché', cat: findCat('alimentation', 'expense'), acc: waveId, source: 'voice_local' },
    { daysAgo: 2, type: 'expense', amount: 6500, desc: 'Déjeuner au maquis', cat: findCat('restaurant', 'expense'), acc: cashId },
    { daysAgo: 3, type: 'expense', amount: 10000, desc: 'Forfait internet mensuel', cat: findCat('télécom', 'expense'), acc: omId, source: 'recurring' },
    { daysAgo: 4, type: 'transfer', amount: 40000, desc: 'Retrait vers Wave', cat: null, acc: bankId, toAcc: waveId },
    { daysAgo: 5, type: 'expense', amount: 12000, desc: 'Pharmacie', cat: findCat('santé', 'expense'), acc: waveId },
    { daysAgo: 7, type: 'expense', amount: 18000, desc: 'Carburant', cat: findCat('carburant', 'expense'), acc: cashId },
    { daysAgo: 9, type: 'income', amount: 350000, desc: 'Salaire mensuel', cat: findCat('salaire', 'income'), acc: bankId, source: 'recurring' },
    { daysAgo: 11, type: 'expense', amount: 85000, desc: 'Loyer appartement', cat: findCat('logement', 'expense'), acc: omId, source: 'recurring' },
    { daysAgo: 12, type: 'expense', amount: 22000, desc: 'Facture électricité', cat: findCat('eau', 'expense'), acc: waveId },
    { daysAgo: 14, type: 'income', amount: 65000, desc: 'Prestation client web', cat: findCat('business', 'income'), acc: waveId },
    { daysAgo: 35, type: 'income', amount: 350000, desc: 'Salaire mois précédent', cat: findCat('salaire', 'income'), acc: bankId },
    { daysAgo: 38, type: 'expense', amount: 85000, desc: 'Loyer appartement', cat: findCat('logement', 'expense'), acc: omId },
    { daysAgo: 40, type: 'expense', amount: 48000, desc: 'Alimentation & marché', cat: findCat('alimentation', 'expense'), acc: waveId },
    { daysAgo: 68, type: 'income', amount: 350000, desc: 'Salaire', cat: findCat('salaire', 'income'), acc: bankId },
    { daysAgo: 70, type: 'expense', amount: 142000, desc: 'Dépenses mensuelles', cat: findCat('alimentation', 'expense'), acc: cashId },
    { daysAgo: 95, type: 'income', amount: 380000, desc: 'Salaire + prime', cat: findCat('salaire', 'income'), acc: bankId },
    { daysAgo: 98, type: 'expense', amount: 168000, desc: 'Loyer & charges', cat: findCat('logement', 'expense'), acc: omId },
  ];

  const stamp = nowIsoLocal();
  await db.withTransactionAsync(async () => {
    for (const it of items) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - it.daysAgo, 12, 0, 0);
      await db.runAsync(
        `INSERT INTO transactions
         (type, amount, description, note, category_id, account_id, to_account_id, occurred_at, source, created_at, updated_at)
         VALUES (?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?)`,
        [
          it.type,
          it.amount,
          it.desc,
          it.cat,
          it.acc,
          it.toAcc ?? null,
          toIsoLocal(d),
          it.source ?? 'manual',
          stamp,
          stamp,
        ]
      );
    }

    const foodCat = findCat('alimentation', 'expense');
    const transportCat = findCat('transport', 'expense');
    const restoCat = findCat('restaurant', 'expense');
    if (foodCat) {
      await db.runAsync(
        'INSERT OR REPLACE INTO budgets (category_id, month, amount_limit, alert_threshold) VALUES (?, ?, ?, 0.8)',
        [foodCat, curMonth, 60000]
      );
    }
    if (transportCat) {
      await db.runAsync(
        'INSERT OR REPLACE INTO budgets (category_id, month, amount_limit, alert_threshold) VALUES (?, ?, ?, 0.8)',
        [transportCat, curMonth, 20000]
      );
    }
    if (restoCat) {
      await db.runAsync(
        'INSERT OR REPLACE INTO budgets (category_id, month, amount_limit, alert_threshold) VALUES (?, ?, ?, 0.8)',
        [restoCat, curMonth, 15000]
      );
    }

    const nextMonth = shiftMonthKey(curMonth, 1);
    const rentCat = findCat('logement', 'expense');
    const telecomCat = findCat('télécom', 'expense');
    const salaryCat = findCat('salaire', 'income');
    if (rentCat) {
      await db.runAsync(
        `INSERT INTO recurring_rules (title, type, amount, category_id, account_id, frequency, interval_count, day_of_month, start_date, next_due_date, active, created_at)
         VALUES ('Loyer mensuel', 'expense', 85000, ?, ?, 'monthly', 1, 5, ?, ?, 1, ?)`,
        [rentCat, omId, `${curMonth}-05`, `${nextMonth}-05`, stamp]
      );
    }
    if (telecomCat) {
      await db.runAsync(
        `INSERT INTO recurring_rules (title, type, amount, category_id, account_id, frequency, interval_count, day_of_month, start_date, next_due_date, active, created_at)
         VALUES ('Forfait Internet', 'expense', 10000, ?, ?, 'monthly', 1, 10, ?, ?, 1, ?)`,
        [telecomCat, omId, `${curMonth}-10`, `${nextMonth}-10`, stamp]
      );
    }
    if (salaryCat) {
      await db.runAsync(
        `INSERT INTO recurring_rules (title, type, amount, category_id, account_id, frequency, interval_count, day_of_month, start_date, next_due_date, active, created_at)
         VALUES ('Salaire', 'income', 350000, ?, ?, 'monthly', 1, 28, ?, ?, 1, ?)`,
        [salaryCat, bankId, `${curMonth}-28`, `${nextMonth}-28`, stamp]
      );
    }
  });
}
