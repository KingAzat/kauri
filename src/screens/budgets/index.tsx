import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import { AdaptiveGlass } from '@/components/adaptive-glass';
import { AmbientBackdrop } from '@/components/ambient-backdrop';
import { AmountText } from '@/components/amount-text';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { EmptyState } from '@/components/empty-state';
import { ProgressBar } from '@/components/progress-bar';
import { ResponsiveContainer } from '@/components/responsive-container';
import { ScalePressable } from '@/components/scale-pressable';
import { FREQUENCY_LABELS } from '@/constants';
import {
  copyBudgetsFromPreviousMonth,
  deleteBudget,
  listBudgetsForMonth,
  type BudgetStatusRow,
} from '@/db/repositories/budgets-repo';
import { listSavingsGoals, type SavingsGoalRow } from '@/db/repositories/goals-repo';
import {
  listRecurringRules,
  setRecurringActive,
  type RecurringRuleRow,
} from '@/db/repositories/recurring-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { monthlyNeededForGoal } from '@/services/financial-health';
import { colors, radius, spacing, type, useBrandColors, useResolvedColorScheme } from '@/theme';
import { formatMoney } from '@/utils/currency';
import { currentMonthKey, formatMonthLabel, formatShortDate, shiftMonthKey } from '@/utils/date';

export function BudgetsScreen() {
  useResolvedColorScheme();
  const brand = useBrandColors();
  const [settings] = useSettings();
  const { ready, revision, refresh } = useFinanceData();

  const [tab, setTab] = useState<'budgets' | 'goals' | 'recurring'>('budgets');
  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const [budgets, setBudgets] = useState<BudgetStatusRow[]>([]);
  const [goals, setGoals] = useState<SavingsGoalRow[]>([]);
  const [rules, setRules] = useState<RecurringRuleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copying, setCopying] = useState(false);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    (async () => {
      try {
        const [b, g, r] = await Promise.all([
          listBudgetsForMonth(monthKey),
          listSavingsGoals(),
          listRecurringRules(),
        ]);
        if (!active) return;
        setBudgets(b);
        setGoals(g);
        setRules(r);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [ready, revision, monthKey]);

  const totalLimit = budgets.reduce((s, b) => s + b.amount_limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const globalRatio = totalLimit > 0 ? totalSpent / totalLimit : 0;
  const globalStatus = globalRatio >= 1 ? 'exceeded' : globalRatio >= 0.8 ? 'warning' : 'ok';

  const handleCopyPrev = async () => {
    setCopying(true);
    try {
      const count = await copyBudgetsFromPreviousMonth(monthKey);
      await refresh();
      if (count === 0) {
        Alert.alert('Information', 'Aucun nouveau budget trouvé sur le mois précédent.');
      } else {
        if (process.env.EXPO_OS === 'ios') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        Alert.alert('Reconduit', `${count} budget${count > 1 ? 's' : ''} copié${count > 1 ? 's' : ''}.`);
      }
    } finally {
      setCopying(false);
    }
  };

  const confirmDeleteBudget = (b: BudgetStatusRow) => {
    Alert.alert('Supprimer le budget', `Supprimer la limite pour ${b.category_name} ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteBudget(b.id);
          await refresh();
        },
      },
    ]);
  };

  const handleToggleRule = async (rule: RecurringRuleRow, next: boolean) => {
    await setRecurringActive(rule.id, next);
    await refresh();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.groupedBackground }}>
      <AmbientBackdrop />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingVertical: spacing.md, paddingBottom: spacing.xxl + 56 }}>
        <ResponsiveContainer style={{ gap: spacing.md }}>
          {/* Segmented control */}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: colors.tertiarySurface,
              borderRadius: radius.md,
              borderCurve: 'continuous',
              padding: 3,
            }}>
            {(
              [
                { id: 'budgets', label: 'Budgets' },
                { id: 'goals', label: 'Objectifs' },
                { id: 'recurring', label: 'Récurrents' },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setTab(item.id)}
                  style={{
                    flex: 1,
                    paddingVertical: 8,
                    borderRadius: radius.sm + 1,
                    borderCurve: 'continuous',
                    alignItems: 'center',
                    backgroundColor: active ? colors.secondarySurface : 'transparent',
                  }}>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: '600',
                      color: active ? colors.label : colors.secondaryLabel,
                    }}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {loading ? (
            <View style={{ padding: spacing.xxl, alignItems: 'center' }}>
              <ActivityIndicator color={brand.primary} />
            </View>
          ) : tab === 'budgets' ? (
            <>
              <AdaptiveGlass
                cornerRadius={radius.md}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xs + 2,
                }}>
                <Pressable
                  onPress={() => setMonthKey((m) => shiftMonthKey(m, -1))}
                  style={{ padding: spacing.xs }}>
                  <AppIcon name="chevron.left" size={20} color={colors.label} />
                </Pressable>
                <Text style={type.subheadStrong}>{formatMonthLabel(monthKey)}</Text>
                <Pressable
                  onPress={() => setMonthKey((m) => shiftMonthKey(m, 1))}
                  style={{ padding: spacing.xs }}>
                  <AppIcon name="chevron.right" size={20} color={colors.label} />
                </Pressable>
              </AdaptiveGlass>

              {budgets.length > 0 ? (
                <AdaptiveGlass cornerRadius={radius.xl} style={{ padding: spacing.md, gap: spacing.sm }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Text style={type.subhead}>Budget global du mois</Text>
                    <Text
                      style={[
                        type.subheadStrong,
                        {
                          fontVariant: ['tabular-nums'],
                          color:
                            globalStatus === 'exceeded'
                              ? brand.expense
                              : globalStatus === 'warning'
                                ? brand.warning
                                : brand.income,
                        },
                      ]}>
                      {Math.round(globalRatio * 100)} %
                    </Text>
                  </View>
                  <Text style={[type.title, { fontVariant: ['tabular-nums'] }]}>
                    {settings.privacyMode ? '•••••' : formatMoney(totalSpent, settings.currency)}{' '}
                    <Text style={[type.subhead, { fontWeight: '400' }]}>
                      / {settings.privacyMode ? '•••••' : formatMoney(totalLimit, settings.currency)}
                    </Text>
                  </Text>
                  <ProgressBar ratio={globalRatio} status={globalStatus} height={10} />
                  {!settings.privacyMode ? (
                    <Text style={type.caption}>
                      {totalSpent <= totalLimit
                        ? `Reste disponible : ${formatMoney(totalLimit - totalSpent, settings.currency)}`
                        : `Dépassement global : ${formatMoney(totalSpent - totalLimit, settings.currency)}`}
                    </Text>
                  ) : null}
                </AdaptiveGlass>
              ) : null}

              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Button
                  title="Nouveau budget"
                  icon="plus"
                  style={{ flex: 1 }}
                  onPress={() => router.push(`/budget-form?month=${monthKey}`)}
                />
                <Button
                  title="Reconduire"
                  icon="arrow.clockwise"
                  variant="secondary"
                  loading={copying}
                  onPress={handleCopyPrev}
                />
              </View>

              {budgets.length === 0 ? (
                <Card>
                  <EmptyState
                    icon="chart.bar.fill"
                    title="Aucun budget défini"
                    message="Fixez un plafond mensuel par catégorie pour recevoir des alertes avant tout dépassement."
                    actionLabel="Créer un budget"
                    onAction={() => router.push(`/budget-form?month=${monthKey}`)}
                  />
                </Card>
              ) : (
                <View style={{ gap: spacing.sm }}>
                  {budgets.map((b) => {
                    const statusColor =
                      b.status === 'exceeded'
                        ? brand.expense
                        : b.status === 'warning'
                          ? brand.warning
                          : brand.income;

                    return (
                      <ScalePressable
                        key={b.id}
                        onPress={() =>
                          router.push(
                            `/budget-form?month=${monthKey}&categoryId=${b.category_id}&limit=${b.amount_limit}`
                          )
                        }
                        onLongPress={() => confirmDeleteBudget(b)}>
                        <Card style={{ gap: spacing.sm }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                            <View
                              style={{
                                width: 36,
                                height: 36,
                                borderRadius: radius.md,
                                borderCurve: 'continuous',
                                backgroundColor: `${b.category_color}22`,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}>
                              <AppIcon name={b.category_icon} size={18} color={b.category_color} />
                            </View>
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text numberOfLines={1} style={type.bodyMedium}>
                                {b.category_name}
                              </Text>
                              <Text style={type.caption}>
                                {settings.privacyMode
                                  ? '•••••'
                                  : `${formatMoney(b.spent, settings.currency)} / ${formatMoney(b.amount_limit, settings.currency)}`}
                              </Text>
                            </View>
                            <Text
                              style={[
                                type.subheadStrong,
                                { color: statusColor, fontVariant: ['tabular-nums'] },
                              ]}>
                              {Math.round(b.ratio * 100)} %
                            </Text>
                          </View>
                          <ProgressBar ratio={b.ratio} status={b.status} />
                          {!settings.privacyMode ? (
                            <Text
                              style={[
                                type.caption,
                                { color: b.status === 'ok' ? colors.secondaryLabel : statusColor },
                              ]}>
                              {b.status === 'exceeded'
                                ? `Dépassé de ${formatMoney(b.spent - b.amount_limit, settings.currency)}`
                                : b.status === 'warning'
                                  ? `Attention · reste ${formatMoney(b.amount_limit - b.spent, settings.currency)}`
                                  : `Reste ${formatMoney(b.amount_limit - b.spent, settings.currency)}`}
                            </Text>
                          ) : null}
                        </Card>
                      </ScalePressable>
                    );
                  })}
                </View>
              )}
            </>
          ) : tab === 'goals' ? (
            <>
              <Button
                title="Nouvel objectif d’épargne"
                icon="plus"
                onPress={() => router.push('/goal-form')}
              />

              {goals.length === 0 ? (
                <Card>
                  <EmptyState
                    icon="target"
                    title="Aucun objectif d’épargne"
                    message="Créez une cagnotte (urgence, voyage, projet) et suivez le montant à épargner chaque mois."
                    actionLabel="Créer un objectif"
                    onAction={() => router.push('/goal-form')}
                  />
                </Card>
              ) : (
                <View style={{ gap: spacing.sm }}>
                  {goals.map((g) => {
                    const remaining = Math.max(0, g.target_amount - g.current_amount);
                    const monthly = monthlyNeededForGoal(remaining, g.target_date);
                    return (
                      <ScalePressable
                        key={g.id}
                        onPress={() => router.push(`/goal-form?id=${g.id}`)}>
                        <Card style={{ gap: spacing.sm }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                            <View
                              style={{
                                width: 40,
                                height: 40,
                                borderRadius: radius.md,
                                borderCurve: 'continuous',
                                backgroundColor: `${g.color}22`,
                                alignItems: 'center',
                                justifyContent: 'center',
                              }}>
                              <AppIcon name={g.icon} size={20} color={g.color} />
                            </View>
                            <View style={{ flex: 1, gap: 2 }}>
                              <Text numberOfLines={1} style={type.bodyMedium}>
                                {g.title}
                              </Text>
                              <Text style={type.caption}>
                                {settings.privacyMode
                                  ? '•••••'
                                  : `${formatMoney(g.current_amount, settings.currency)} / ${formatMoney(g.target_amount, settings.currency)}`}
                                {g.target_date ? ` · cible ${formatShortDate(g.target_date)}` : ''}
                              </Text>
                            </View>
                            <Text
                              style={[
                                type.subheadStrong,
                                { color: g.color, fontVariant: ['tabular-nums'] },
                              ]}>
                              {Math.round(g.ratio * 100)} %
                            </Text>
                          </View>
                          <ProgressBar ratio={g.ratio} color={g.color} height={9} />
                          {!settings.privacyMode ? (
                            <Text style={type.caption}>
                              {remaining === 0
                                ? 'Objectif atteint !'
                                : monthly
                                  ? `À épargner : ~${formatMoney(monthly, settings.currency)} / mois`
                                  : `Reste ${formatMoney(remaining, settings.currency)}`}
                            </Text>
                          ) : null}
                        </Card>
                      </ScalePressable>
                    );
                  })}
                </View>
              )}
            </>
          ) : (
            <>
              <Button
                title="Nouvelle règle récurrente"
                icon="plus"
                onPress={() => router.push('/recurring-form')}
              />

              {rules.length === 0 ? (
                <Card>
                  <EmptyState
                    icon="repeat"
                    title="Aucune opération récurrente"
                    message="Automatisez votre loyer, vos abonnements internet ou votre salaire mensuel."
                    actionLabel="Ajouter un récurrent"
                    onAction={() => router.push('/recurring-form')}
                  />
                </Card>
              ) : (
                <Card padded={false} style={{ overflow: 'hidden' }}>
                  {rules.map((r, idx) => (
                    <Pressable
                      key={r.id}
                      onPress={() => router.push(`/recurring-form?id=${r.id}`)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: spacing.smd,
                        paddingHorizontal: spacing.md,
                        gap: spacing.smd,
                        borderBottomWidth: idx < rules.length - 1 ? 0.5 : 0,
                        borderBottomColor: colors.separator,
                        opacity: r.active ? 1 : 0.55,
                      }}>
                      <View
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: radius.md,
                          borderCurve: 'continuous',
                          backgroundColor: `${r.category_color ?? brand.primary}22`,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}>
                        <AppIcon
                          name={r.category_icon ?? 'repeat'}
                          size={18}
                          color={r.category_color ?? brand.primary}
                        />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text numberOfLines={1} style={type.bodyMedium}>
                          {r.title}
                        </Text>
                        <Text numberOfLines={1} style={type.caption}>
                          {FREQUENCY_LABELS[r.frequency]} · {r.account_name} · proch.{' '}
                          {formatShortDate(r.next_due_date)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <AmountText
                          amount={r.amount}
                          currency={settings.currency}
                          mode={r.type}
                          style={[type.subheadStrong, { fontVariant: ['tabular-nums'] }]}
                        />
                        <Switch
                          value={r.active === 1}
                          onValueChange={(v) => handleToggleRule(r, v)}
                        />
                      </View>
                    </Pressable>
                  ))}
                </Card>
              )}
            </>
          )}
        </ResponsiveContainer>
      </ScrollView>
    </View>
  );
}
