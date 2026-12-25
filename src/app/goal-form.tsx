import * as Haptics from 'expo-haptics';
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

import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { SWATCH_COLORS } from '@/constants';
import {
  contributeToGoal,
  createSavingsGoal,
  deleteSavingsGoal,
  getSavingsGoalById,
  updateSavingsGoal,
} from '@/db/repositories/goals-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { colors, radius, spacing, type, useBrandColors } from '@/theme';
import { formatMajorInput, formatMoney, parseUserAmount, toMinorUnits } from '@/utils/currency';

const GOAL_ICONS = [
  'shield.fill',
  'iphone',
  'car.fill',
  'house.fill',
  'graduationcap.fill',
  'heart.fill',
  'gift.fill',
  'chart.line.uptrend.xyaxis',
] as const;

export default function GoalFormRoute() {
  useColorScheme();
  const brand = useBrandColors();
  const params = useLocalSearchParams<{ id?: string }>();
  const editId = params.id ? Number(params.id) : null;
  const [settings] = useSettings();
  const { accounts, refresh } = useFinanceData();

  const [loading, setLoading] = useState(!!editId);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [targetText, setTargetText] = useState('');
  const [currentText, setCurrentText] = useState('0');
  const [targetDate, setTargetDate] = useState('');
  const [color, setColor] = useState<string>(SWATCH_COLORS[0]);
  const [icon, setIcon] = useState<string>(GOAL_ICONS[0]);
  const [accountId, setAccountId] = useState<number | null>(accounts[0]?.id ?? null);
  const [contribText, setContribText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) return;
    (async () => {
      try {
        const g = await getSavingsGoalById(editId);
        if (!g) {
          router.back();
          return;
        }
        setTitle(g.title);
        setTargetText(formatMajorInput(g.target_amount, settings.currency));
        setCurrentText(formatMajorInput(g.current_amount, settings.currency));
        setTargetDate(g.target_date ?? '');
        setColor(g.color);
        setIcon(g.icon);
        setAccountId(g.account_id);
      } finally {
        setLoading(false);
      }
    })();
  }, [editId, settings.currency]);

  const handleSave = async () => {
    setErrorMsg(null);
    if (!title.trim()) {
      setErrorMsg('Saisissez un nom d’objectif.');
      return;
    }
    const targetMajor = parseUserAmount(targetText, settings.currency);
    if (!targetMajor || targetMajor <= 0) {
      setErrorMsg('Indiquez un montant cible supérieur à 0.');
      return;
    }
    const currentMajor = parseUserAmount(currentText || '0', settings.currency) ?? 0;
    if (targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      setErrorMsg('Date cible invalide (format AAAA-MM-JJ).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        targetAmount: toMinorUnits(targetMajor, settings.currency),
        currentAmount: toMinorUnits(Math.max(0, currentMajor), settings.currency),
        targetDate: targetDate.trim() || null,
        color,
        icon,
        accountId,
      };
      if (editId) await updateSavingsGoal(editId, payload);
      else await createSavingsGoal(payload);
      await refresh();
      if (process.env.EXPO_OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      router.back();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur d’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const handleContribute = async (sign: 1 | -1) => {
    if (!editId) return;
    const major = parseUserAmount(contribText, settings.currency);
    if (!major || major <= 0) return;
    const delta = toMinorUnits(major, settings.currency) * sign;
    await contributeToGoal(editId, delta);
    const updated = await getSavingsGoalById(editId);
    if (updated) {
      setCurrentText(formatMajorInput(updated.current_amount, settings.currency));
    }
    setContribText('');
    await refresh();
    if (process.env.EXPO_OS === 'ios') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    Alert.alert(
      sign > 0 ? 'Épargne ajoutée' : 'Retrait effectué',
      `${sign > 0 ? '+' : '−'}${formatMoney(Math.abs(delta), settings.currency)}`
    );
  };

  const handleDelete = () => {
    if (!editId) return;
    Alert.alert('Supprimer l’objectif ?', 'Cette action est irréversible.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteSavingsGoal(editId);
          await refresh();
          router.back();
        },
      },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: editId ? 'Objectif d’épargne' : 'Nouvel objectif' }} />
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.groupedBackground }}>
          <ActivityIndicator color={brand.primary} />
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1, backgroundColor: colors.groupedBackground }}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl }}>
          {editId ? (
            <Card style={{ gap: spacing.sm }}>
              <Text style={type.subheadStrong}>Ajustement rapide</Text>
              <TextInput
                value={contribText}
                onChangeText={setContribText}
                keyboardType="numeric"
                placeholder={`Montant (${settings.currency})`}
                placeholderTextColor={colors.tertiaryLabel}
                style={{
                  backgroundColor: colors.groupedBackground,
                  borderRadius: radius.sm,
                  paddingHorizontal: spacing.smd,
                  paddingVertical: 11,
                  color: colors.label,
                  fontSize: 16,
                  fontVariant: ['tabular-nums'],
                }}
              />
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Button
                  title="Déposer"
                  icon="plus"
                  size="sm"
                  style={{ flex: 1 }}
                  disabled={!contribText.trim()}
                  onPress={() => handleContribute(1)}
                />
                <Button
                  title="Retirer"
                  variant="secondary"
                  size="sm"
                  style={{ flex: 1 }}
                  disabled={!contribText.trim()}
                  onPress={() => handleContribute(-1)}
                />
              </View>
            </Card>
          ) : null}

          <Card style={{ gap: spacing.sm }}>
            <Text style={type.caption}>Nom de l’objectif</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Ex : Fonds d’urgence, Moto, Voyage…"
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

            <Text style={type.caption}>Montant cible ({settings.currency})</Text>
            <TextInput
              value={targetText}
              onChangeText={setTargetText}
              keyboardType="numeric"
              placeholder="500000"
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

            <Text style={type.caption}>Déjà épargné ({settings.currency})</Text>
            <TextInput
              value={currentText}
              onChangeText={setCurrentText}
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
                fontVariant: ['tabular-nums'],
              }}
            />

            <Text style={type.caption}>Date cible (optionnel, AAAA-MM-JJ)</Text>
            <TextInput
              value={targetDate}
              onChangeText={setTargetDate}
              placeholder="2027-06-30"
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
            <Text style={type.caption}>Icône</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {GOAL_ICONS.map((ic) => (
                <Pressable
                  key={ic}
                  onPress={() => setIcon(ic)}
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: radius.md,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: icon === ic ? color : colors.groupedBackground,
                  }}>
                  <AppIcon name={ic} size={20} color={icon === ic ? '#FFFFFF' : colors.label} />
                </Pressable>
              ))}
            </View>
            <Text style={[type.caption, { marginTop: spacing.xs }]}>Couleur</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {SWATCH_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: radius.full,
                    backgroundColor: c,
                    borderWidth: color === c ? 3 : 0,
                    borderColor: colors.label,
                  }}
                />
              ))}
            </View>
          </Card>

          {errorMsg ? (
            <Text style={[type.subheadStrong, { color: brand.expense, textAlign: 'center' }]}>
              {errorMsg}
            </Text>
          ) : null}

          <Button
            title={editId ? 'Enregistrer' : 'Créer l’objectif'}
            size="lg"
            loading={saving}
            onPress={handleSave}
          />
          {editId ? (
            <Button title="Supprimer l’objectif" variant="destructive" onPress={handleDelete} />
          ) : null}
        </ScrollView>
      )}
    </>
  );
}
