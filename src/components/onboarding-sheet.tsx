import { useState } from 'react';
import { Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';

import { CURRENCY_LIST, type CurrencyCode } from '@/constants';
import { loadDemoDataNow } from '@/db/client';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { scheduleDailyExpenseReminder } from '@/services/notifications';
import { colors, radius, spacing, type, useBrandColors } from '@/theme';
import { AdaptiveGlass } from './adaptive-glass';
import { AmbientBackdrop } from './ambient-backdrop';
import { AppIcon } from './app-icon';
import { Button } from './button';

export function OnboardingSheet({ onDone }: { onDone: () => void }) {
  const brand = useBrandColors();
  const [settings, updateSettings] = useSettings();
  const { refresh } = useFinanceData();

  const [name, setName] = useState(settings.userName);
  const [currency, setCurrency] = useState<CurrencyCode>(settings.currency);
  const [reminder, setReminder] = useState(true);
  const [withDemo, setWithDemo] = useState(false);
  const [busy, setBusy] = useState(false);

  const finish = async () => {
    setBusy(true);
    try {
      updateSettings({
        userName: name.trim(),
        currency,
        dailyReminderEnabled: reminder,
        onboardingDone: true,
      });
      if (reminder) {
        await scheduleDailyExpenseReminder(true, 20, 0);
      }
      if (withDemo) {
        await loadDemoDataNow();
        await refresh();
      }
      onDone();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.groupedBackground }}>
      <AmbientBackdrop />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: spacing.lg,
          maxWidth: 480,
          width: '100%',
          alignSelf: 'center',
          gap: spacing.md,
        }}>
        <View style={{ alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: radius.xl,
              borderCurve: 'continuous',
              backgroundColor: brand.primary,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
            <AppIcon name="mic.fill" size={34} color={brand.primaryText} />
          </View>
          <Text style={[type.heroAmount, { fontSize: 30, textAlign: 'center' }]}>
            Bienvenue sur Kauri
          </Text>
          <Text style={[type.subhead, { textAlign: 'center', maxWidth: 320 }]}>
            Parlez, notez, maîtrisez votre argent. Vos données restent privées sur votre appareil.
          </Text>
        </View>

        <AdaptiveGlass style={{ padding: spacing.md, gap: spacing.md }}>
          <View style={{ gap: 6 }}>
            <Text style={type.subheadStrong}>Comment doit-on vous appeler ? (optionnel)</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex : Moussa, Awa, Alex…"
              placeholderTextColor={colors.tertiaryLabel}
              style={{
                backgroundColor: colors.groupedBackground,
                borderRadius: radius.md,
                paddingHorizontal: spacing.smd,
                paddingVertical: 11,
                color: colors.label,
                fontSize: 16,
              }}
            />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={type.subheadStrong}>Devise par défaut</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {CURRENCY_LIST.map((cur) => {
                const active = currency === cur.code;
                return (
                  <Pressable
                    key={cur.code}
                    onPress={() => setCurrency(cur.code as CurrencyCode)}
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
                      {cur.code} ({cur.symbol})
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: spacing.xs,
              borderTopWidth: 0.5,
              borderTopColor: colors.separator,
            }}>
            <View style={{ flex: 1, paddingRight: spacing.sm }}>
              <Text style={type.bodyMedium}>Rappel quotidien (20h00)</Text>
              <Text style={type.caption}>Une douce notification pour noter vos dépenses</Text>
            </View>
            <Switch value={reminder} onValueChange={setReminder} />
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
            <View style={{ flex: 1, paddingRight: spacing.sm }}>
              <Text style={type.bodyMedium}>Charger des exemples</Text>
              <Text style={type.caption}>Découvrir les graphiques et budgets dès maintenant</Text>
            </View>
            <Switch value={withDemo} onValueChange={setWithDemo} />
          </View>
        </AdaptiveGlass>

        <Button
          title="Commencer"
          icon="arrow.right"
          size="lg"
          loading={busy}
          onPress={finish}
        />
      </ScrollView>
    </View>
  );
}
