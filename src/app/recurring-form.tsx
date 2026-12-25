import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';

import { AccountLogo } from '@/components/account-logo';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { FREQUENCY_LABELS, type RecurringFrequency } from '@/constants';
import {
  createRecurringRule,
  deleteRecurringRule,
  getRecurringRuleById,
  updateRecurringRule,
} from '@/db/repositories/recurring-repo';
import type { TxType } from '@/db/repositories/transactions-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { runDueRecurringRules } from '@/services/recurring-runner';
import { colors, radius, spacing, type, useBrandColors } from '@/theme';
import { formatMajorInput, parseUserAmount, toMinorUnits } from '@/utils/currency';
import { todayDateKey } from '@/utils/date';

const FREQUENCIES: RecurringFrequency[] = ['daily', 'weekly', 'monthly', 'yearly'];

export default function RecurringFormRoute() {
  useColorScheme();
  const brand = useBrandColors();
  const params = useLocalSearchParams<{ id?: string }>();
  const editId = params.id ? Number(params.id) : null;
  const [settings] = useSettings();
  const { accounts, categories, refresh } = useFinanceData();

  const [loading, setLoading] = useState(!!editId);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [txType, setTxType] = useState<TxType>('expense');
  const [amountText, setAmountText] = useState('');
  const [frequency, setFrequency] = useState<RecurringFrequency>('monthly');
  const [startDate, setStartDate] = useState(todayDateKey());
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [accountId, setAccountId] = useState<number | null>(
    settings.defaultAccountId ?? accounts[0]?.id ?? null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) return;
    (async () => {
      try {
        const rule = await getRecurringRuleById(editId);
        if (!rule) {
          router.back();
          return;
        }
        setTitle(rule.title);
        setTxType(rule.type);
        setAmountText(formatMajorInput(rule.amount, settings.currency));
        setFrequency(rule.frequency);
        setStartDate(rule.start_date);
        setCategoryId(rule.category_id);
        setAccountId(rule.account_id);
      } finally {
        setLoading(false);
      }
    })();
  }, [editId, settings.currency]);

  const availCats = categories.filter((c) => c.kind === (txType === 'income' ? 'income' : 'expense'));

  const handleSave = async () => {
    setErrorMsg(null);
    if (!title.trim()) {
      setErrorMsg('Saisissez un intitulé (ex : Loyer, Internet, Salaire).');
      return;
    }
    const parsed = parseUserAmount(amountText, settings.currency);
    if (!parsed || parsed <= 0) {
      setErrorMsg('Saisissez un montant valide.');
      return;
    }
    if (!accountId) {
      setErrorMsg('Choisissez un compte.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      setErrorMsg('Date invalide (AAAA-MM-JJ).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        type: txType,
        amount: toMinorUnits(parsed, settings.currency),
        categoryId: txType === 'transfer' ? null : (categoryId ?? availCats[0]?.id ?? null),
        accountId,
        frequency,
        startDate,
        active: true,
      };
      if (editId) {
        await updateRecurringRule(editId, payload);
      } else {
        await createRecurringRule(payload);
      }
      await runDueRecurringRules();
      await refresh();
      router.back();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur d’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!editId) return;
    Alert.alert('Supprimer la règle ?', 'Les transactions déjà créées seront conservées.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteRecurringRule(editId);
          await refresh();
          router.back();
        },
      },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: editId ? 'Modifier le récurrent' : 'Nouvelle règle récurrente' }} />
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.groupedBackground }}>
          <ActivityIndicator color={brand.primary} />
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1, backgroundColor: colors.groupedBackground }}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl }}>
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: colors.tertiarySurface,
              borderRadius: radius.md,
              padding: 3,
            }}>
            {(
              [
                { id: 'expense', label: 'Dépense' },
                { id: 'income', label: 'Revenu' },
              ] as const
            ).map((t) => {
              const active = txType === t.id;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => {
                    setTxType(t.id);
                    setCategoryId(null);
                  }}
                  style={{
                    flex: 1,
                    paddingVertical: 8,
                    borderRadius: radius.sm + 1,
                    alignItems: 'center',
                    backgroundColor: active ? colors.secondarySurface : 'transparent',
                  }}>
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: '600',
                      color: active ? colors.label : colors.secondaryLabel,
                    }}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Card style={{ gap: spacing.sm }}>
            <Text style={type.caption}>Intitulé</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Ex : Loyer appartement, Salaire..."
              placeholderTextColor={colors.tertiaryLabel}
              style={{
                backgroundColor: colors.groupedBackground,
                borderRadius: radius.sm,
                paddingHorizontal: spacing.smd,
                paddingVertical: 11,
                color: colors.label,
                fontSize: 15,
              }}
            />
            <Text style={type.caption}>Montant ({settings.currency})</Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={colors.tertiaryLabel}
              style={{
                backgroundColor: colors.groupedBackground,
                borderRadius: radius.sm,
                paddingHorizontal: spacing.smd,
                paddingVertical: 11,
                color: colors.label,
                fontSize: 16,
                fontWeight: '700',
                fontVariant: ['tabular-nums'],
              }}
            />
            <Text style={type.caption}>Prochaine échéance (AAAA-MM-JJ)</Text>
            <TextInput
              value={startDate}
              onChangeText={setStartDate}
              placeholder="2026-12-25"
              placeholderTextColor={colors.tertiaryLabel}
              style={{
                backgroundColor: colors.groupedBackground,
                borderRadius: radius.sm,
                paddingHorizontal: spacing.smd,
                paddingVertical: 11,
                color: colors.label,
                fontSize: 15,
                fontVariant: ['tabular-nums'],
              }}
            />
          </Card>

          <Card style={{ gap: spacing.sm }}>
            <Text style={type.caption}>Fréquence</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {FREQUENCIES.map((f) => {
                const active = frequency === f;
                return (
                  <Pressable
                    key={f}
                    onPress={() => setFrequency(f)}
                    style={{
                      paddingHorizontal: spacing.smd,
                      paddingVertical: 8,
                      borderRadius: radius.full,
                      backgroundColor: active ? brand.primary : colors.groupedBackground,
                    }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: active ? brand.primaryText : colors.label,
                      }}>
                      {FREQUENCY_LABELS[f]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[type.caption, { marginTop: spacing.xs }]}>Catégorie</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {availCats.map((cat) => {
                const active = categoryId === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setCategoryId(cat.id)}
                    style={{
                      paddingHorizontal: spacing.smd,
                      paddingVertical: 7,
                      borderRadius: radius.full,
                      backgroundColor: active ? cat.color : colors.groupedBackground,
                    }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: active ? '#FFFFFF' : colors.label,
                      }}>
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[type.caption, { marginTop: spacing.xs }]}>Compte</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {accounts.map((acc) => {
                const active = accountId === acc.id;
                return (
                  <Pressable
                    key={acc.id}
                    onPress={() => setAccountId(acc.id)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: 10,
                      paddingVertical: 5,
                      borderRadius: radius.full,
                      backgroundColor: active ? acc.color : colors.groupedBackground,
                    }}>
                    <AccountLogo name={acc.name} icon={acc.icon} color={active ? '#FFFFFF' : acc.color} size={18} borderRadius={9} />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: active ? '#FFFFFF' : colors.label,
                      }}>
                      {acc.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {errorMsg ? (
            <Text style={[type.subheadStrong, { color: brand.expense, textAlign: 'center' }]}>
              {errorMsg}
            </Text>
          ) : null}

          <Button
            title={editId ? 'Enregistrer' : 'Créer la règle'}
            size="lg"
            loading={saving}
            onPress={handleSave}
          />
          {editId ? (
            <Button title="Supprimer la règle" variant="destructive" onPress={handleDelete} />
          ) : null}
        </ScrollView>
      )}
    </>
  );
}
