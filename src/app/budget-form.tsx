import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, useColorScheme, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { upsertBudget } from '@/db/repositories/budgets-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { colors, radius, spacing, type, useBrandColors } from '@/theme';
import { formatMajorInput, parseUserAmount, toMinorUnits } from '@/utils/currency';
import { currentMonthKey, formatMonthLabel } from '@/utils/date';

export default function BudgetFormRoute() {
  useColorScheme();
  const brand = useBrandColors();
  const params = useLocalSearchParams<{ month?: string; categoryId?: string; limit?: string }>();
  const [settings] = useSettings();
  const { categories, refresh } = useFinanceData();

  const expenseCats = categories.filter((c) => c.kind === 'expense');
  const monthKey = params.month ?? currentMonthKey();

  const [categoryId, setCategoryId] = useState<number | null>(
    params.categoryId ? Number(params.categoryId) : (expenseCats[0]?.id ?? null)
  );
  const [limitText, setLimitText] = useState(
    params.limit ? formatMajorInput(Number(params.limit), settings.currency) : ''
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async () => {
    setErrorMsg(null);
    if (!categoryId) {
      setErrorMsg('Sélectionnez une catégorie.');
      return;
    }
    const parsed = parseUserAmount(limitText, settings.currency);
    if (!parsed || parsed <= 0) {
      setErrorMsg('Indiquez un plafond supérieur à 0.');
      return;
    }
    setSaving(true);
    try {
      await upsertBudget({
        categoryId,
        month: monthKey,
        amountLimit: toMinorUnits(parsed, settings.currency),
      });
      await refresh();
      router.back();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur d’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: `Budget · ${formatMonthLabel(monthKey)}` }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1, backgroundColor: colors.groupedBackground }}
        contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl }}>
        <Card style={{ gap: spacing.xs }}>
          <Text style={type.caption}>Plafond mensuel ({settings.currency})</Text>
          <TextInput
            value={limitText}
            onChangeText={setLimitText}
            keyboardType="numeric"
            placeholder="Ex : 50000"
            placeholderTextColor={colors.tertiaryLabel}
            autoFocus
            style={{
              fontSize: 32,
              fontWeight: '700',
              color: colors.label,
              fontVariant: ['tabular-nums'],
              paddingVertical: 4,
            }}
          />
          <Text style={type.caption}>
            Alerte orange à 80 %, alerte rouge à 100 % et au-delà.
          </Text>
        </Card>

        <Card style={{ gap: spacing.sm }}>
          <Text style={type.caption}>Catégorie de dépense</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {expenseCats.map((cat) => {
              const selected = categoryId === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategoryId(cat.id)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: spacing.smd,
                    paddingVertical: 8,
                    borderRadius: radius.full,
                    backgroundColor: selected ? cat.color : colors.groupedBackground,
                  }}>
                  <AppIcon
                    name={cat.icon}
                    size={14}
                    color={selected ? '#FFFFFF' : cat.color}
                  />
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: selected ? '#FFFFFF' : colors.label,
                    }}>
                    {cat.name}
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

        <Button title="Enregistrer le budget" size="lg" loading={saving} onPress={handleSave} />
      </ScrollView>
    </>
  );
}
