import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import { AdaptiveGlass } from '@/components/adaptive-glass';
import { AmbientBackdrop } from '@/components/ambient-backdrop';
import { AmountText } from '@/components/amount-text';
import { AppIcon } from '@/components/app-icon';
import { Card } from '@/components/card';
import { EmptyState } from '@/components/empty-state';
import { FadeInSection } from '@/components/fade-in-section';
import { ProgressBar } from '@/components/progress-bar';
import { ResponsiveContainer, useResponsive } from '@/components/responsive-container';
import { ScalePressable } from '@/components/scale-pressable';
import { TransactionRowItem } from '@/components/transaction-row';
import { listBudgetsForMonth, type BudgetStatusRow } from '@/db/repositories/budgets-repo';
import { listSavingsGoals, type SavingsGoalRow } from '@/db/repositories/goals-repo';
import { getMonthTotals, type MonthTotals } from '@/db/repositories/stats-repo';
import { listTransactions, type TransactionRow } from '@/db/repositories/transactions-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { colors, radius, shadows, spacing, type, useBrandColors, useResolvedColorScheme } from '@/theme';
import { formatMoney } from '@/utils/currency';
import { currentMonthKey, formatMonthLabel } from '@/utils/date';

export function HomeScreen() {
  useResolvedColorScheme();
  const brand = useBrandColors();
  const { isTablet } = useResponsive();
  const [settings, updateSettings] = useSettings();
  const { ready, initError, accounts, revision, refresh, autoPostedCount, dismissAutoPosted } =
    useFinanceData();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totals, setTotals] = useState<MonthTotals>({ income: 0, expense: 0, net: 0 });
  const [recentTx, setRecentTx] = useState<TransactionRow[]>([]);
  const [alerts, setAlerts] = useState<BudgetStatusRow[]>([]);
  const [goals, setGoals] = useState<SavingsGoalRow[]>([]);

  const monthKey = currentMonthKey();

  useEffect(() => {
    if (!ready) return;
    let active = true;
    (async () => {
      try {
        setError(null);
        const [t, tx, budgets, gs] = await Promise.all([
          getMonthTotals(monthKey),
          listTransactions({ limit: 6 }),
          listBudgetsForMonth(monthKey),
          listSavingsGoals(),
        ]);
        if (!active) return;
        setTotals(t);
        setRecentTx(tx);
        setAlerts(budgets.filter((b) => b.status === 'warning' || b.status === 'exceeded'));
        setGoals(gs);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erreur de chargement.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [ready, revision, monthKey]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);
  const greeting = settings.userName.trim()
    ? `Bonjour, ${settings.userName.trim()}`
    : 'Solde total';

  if (initError) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: spacing.lg,
          backgroundColor: colors.groupedBackground,
        }}>
        <EmptyState
          icon="exclamationmark.triangle.fill"
          title="Erreur base de données"
          message={initError}
        />
      </View>
    );
  }

  const heroCard = (
    <FadeInSection delay={0}>
      <AdaptiveGlass
        cornerRadius={radius.xl}
        style={{
          padding: spacing.md + 4,
          gap: spacing.md,
        }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <View style={{ gap: 4, flex: 1 }}>
          <Text style={type.subhead}>
            {greeting} · {accounts.length} comptes
          </Text>
          <AmountText
            amount={totalBalance}
            currency={settings.currency}
            mode="neutral"
            style={[type.heroAmount, { fontSize: 36 }]}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 2 }}>
            <Text style={type.caption}>{formatMonthLabel(monthKey)}</Text>
            {totals.net !== 0 ? (
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderRadius: radius.full,
                  backgroundColor: totals.net > 0 ? brand.incomeSoft : brand.expenseSoft,
                }}>
                <AmountText
                  amount={totals.net}
                  currency={settings.currency}
                  mode="auto"
                  signed
                  compact
                  style={{ fontSize: 11, fontWeight: '700' }}
                />
              </View>
            ) : null}
          </View>
        </View>

        <ScalePressable
          accessibilityLabel={settings.privacyMode ? 'Afficher les soldes' : 'Masquer les soldes'}
          haptic
          onPress={() => updateSettings({ privacyMode: !settings.privacyMode })}
          style={{
            width: 38,
            height: 38,
            borderRadius: radius.full,
            backgroundColor: colors.tertiarySurface,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <AppIcon
            name={settings.privacyMode ? 'eye.slash.fill' : 'eye.fill'}
            size={18}
            color={colors.label}
          />
        </ScalePressable>
      </View>

      <View
        style={{
          flexDirection: 'row',
          gap: spacing.sm,
          paddingTop: spacing.smd,
          borderTopWidth: 0.5,
          borderTopColor: colors.separator,
        }}>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: radius.full,
                backgroundColor: brand.incomeSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <AppIcon name="arrow.down.left" size={12} color={brand.income} />
            </View>
            <Text style={type.caption}>Revenus</Text>
          </View>
          <AmountText amount={totals.income} currency={settings.currency} mode="income" style={type.amount} />
        </View>

        <View style={{ width: 0.5, backgroundColor: colors.separator }} />

        <View style={{ flex: 1, gap: 4, paddingLeft: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: radius.full,
                backgroundColor: brand.expenseSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <AppIcon name="arrow.up.right" size={12} color={brand.expense} />
            </View>
            <Text style={type.caption}>Dépenses</Text>
          </View>
          <AmountText amount={totals.expense} currency={settings.currency} mode="expense" style={type.amount} />
        </View>
      </View>

      {/* Actions rapides Liquid Glass */}
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <ScalePressable
          haptic
          accessibilityLabel="Parler pour noter une dépense"
          onPress={() => {
            if (process.env.EXPO_OS === 'ios') {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            }
            router.push('/voice');
          }}
          style={{
            flex: 1.25,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.sm,
            paddingVertical: 13,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            backgroundColor: brand.primary,
          }}>
          <AppIcon name="mic.fill" size={18} color={brand.primaryText} />
          <Text style={{ color: brand.primaryText, fontSize: 16, fontWeight: '600' }}>Parler</Text>
        </ScalePressable>

        <ScalePressable
          haptic
          accessibilityLabel="Ajouter une opération manuellement"
          onPress={() => router.push('/transaction-form')}
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: spacing.xs,
            paddingVertical: 13,
            borderRadius: radius.md,
            borderCurve: 'continuous',
            backgroundColor: colors.tertiarySurface,
          }}>
          <AppIcon name="plus" size={18} color={colors.label} />
          <Text style={{ color: colors.label, fontSize: 16, fontWeight: '600' }}>Ajouter</Text>
        </ScalePressable>
      </View>
    </AdaptiveGlass>
    </FadeInSection>
  );

  const alertsSection =
    alerts.length > 0 ? (
      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={type.sectionTitle}>Alertes budget</Text>
          <Pressable onPress={() => router.push('/budgets')}>
            <Text style={[type.subheadStrong, { color: brand.primary }]}>Voir budgets</Text>
          </Pressable>
        </View>
        <Card style={{ gap: spacing.smd }}>
          {alerts.slice(0, 3).map((b) => {
            const isOver = b.status === 'exceeded';
            const accent = isOver ? brand.expense : brand.warning;
            return (
              <View key={b.id} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                    <AppIcon name="exclamationmark.triangle.fill" size={14} color={accent} />
                    <Text numberOfLines={1} style={[type.subheadStrong, { flexShrink: 1 }]}>
                      {b.category_name}
                    </Text>
                  </View>
                  <Text
                    style={[
                      type.caption,
                      { color: accent, fontWeight: '700', fontVariant: ['tabular-nums'] },
                    ]}>
                    {Math.round(b.ratio * 100)} %
                  </Text>
                </View>
                <ProgressBar ratio={b.ratio} status={b.status} />
                <Text style={type.caption}>
                  {settings.privacyMode
                    ? '•••••'
                    : `${formatMoney(b.spent, settings.currency)} / ${formatMoney(b.amount_limit, settings.currency)}`}
                  {isOver && !settings.privacyMode
                    ? ` · dépassé de ${formatMoney(b.spent - b.amount_limit, settings.currency)}`
                    : ''}
                </Text>
              </View>
            );
          })}
        </Card>
      </View>
    ) : null;

  const goalsSection =
    goals.length > 0 ? (
      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={type.sectionTitle}>Objectifs d’épargne</Text>
          <Pressable onPress={() => router.push('/budgets')}>
            <Text style={[type.subheadStrong, { color: brand.primary }]}>Gérer</Text>
          </Pressable>
        </View>
        <View style={{ gap: spacing.sm }}>
          {goals.slice(0, 2).map((g) => (
            <ScalePressable key={g.id} onPress={() => router.push(`/goal-form?id=${g.id}`)}>
              <Card style={{ gap: spacing.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: radius.md,
                      borderCurve: 'continuous',
                      backgroundColor: `${g.color}22`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <AppIcon name={g.icon} size={17} color={g.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={type.subheadStrong}>
                      {g.title}
                    </Text>
                    <Text style={type.caption}>
                      {settings.privacyMode
                        ? '•••••'
                        : `${formatMoney(g.current_amount, settings.currency)} / ${formatMoney(g.target_amount, settings.currency)}`}
                    </Text>
                  </View>
                  <Text style={[type.subheadStrong, { color: g.color, fontVariant: ['tabular-nums'] }]}>
                    {Math.round(g.ratio * 100)} %
                  </Text>
                </View>
                <ProgressBar ratio={g.ratio} color={g.color} />
              </Card>
            </ScalePressable>
          ))}
        </View>
      </View>
    ) : null;

  const accountsSection =
    accounts.length > 0 ? (
      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={type.sectionTitle}>Portefeuilles</Text>
          <Pressable onPress={() => router.push('/accounts')}>
            <Text style={[type.subheadStrong, { color: brand.primary }]}>Gérer</Text>
          </Pressable>
        </View>
        {isTablet ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {accounts.map((acc) => (
              <ScalePressable
                key={acc.id}
                onPress={() => router.push(`/account-form?id=${acc.id}`)}
                style={{
                  flexBasis: '48%',
                  flexGrow: 1,
                  padding: spacing.smd,
                  borderRadius: radius.lg,
                  borderCurve: 'continuous',
                  backgroundColor: colors.secondarySurface,
                  boxShadow: shadows.card,
                  gap: spacing.sm,
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: radius.sm,
                      borderCurve: 'continuous',
                      backgroundColor: `${acc.color}22`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <AppIcon name={acc.icon} size={16} color={acc.color} />
                  </View>
                  <Text numberOfLines={1} style={[type.subheadStrong, { flex: 1 }]}>
                    {acc.name}
                  </Text>
                </View>
                <AmountText
                  amount={acc.balance}
                  currency={settings.currency}
                  mode="neutral"
                  style={[type.amount, { fontSize: 15 }]}
                />
              </ScalePressable>
            ))}
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm }}>
            {accounts.map((acc) => (
              <ScalePressable
                key={acc.id}
                onPress={() => router.push(`/account-form?id=${acc.id}`)}
                style={{
                  minWidth: 152,
                  padding: spacing.smd,
                  borderRadius: radius.lg,
                  borderCurve: 'continuous',
                  backgroundColor: colors.secondarySurface,
                  boxShadow: shadows.card,
                  gap: spacing.sm,
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: radius.sm,
                      borderCurve: 'continuous',
                      backgroundColor: `${acc.color}22`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <AppIcon name={acc.icon} size={16} color={acc.color} />
                  </View>
                  <Text numberOfLines={1} style={[type.subheadStrong, { flex: 1 }]}>
                    {acc.name}
                  </Text>
                </View>
                <AmountText
                  amount={acc.balance}
                  currency={settings.currency}
                  mode="neutral"
                  style={[type.amount, { fontSize: 15 }]}
                />
              </ScalePressable>
            ))}
          </ScrollView>
        )}
      </View>
    ) : null;

  const recentSection = (
    <FadeInSection delay={110} style={{ gap: spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={type.sectionTitle}>Dernières opérations</Text>
        <Pressable onPress={() => router.push('/transactions')}>
          <Text style={[type.subheadStrong, { color: brand.primary }]}>Tout voir</Text>
        </Pressable>
      </View>
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {loading ? (
          <View style={{ padding: spacing.xl, alignItems: 'center' }}>
            <ActivityIndicator color={brand.primary} />
          </View>
        ) : error ? (
          <EmptyState icon="exclamationmark.triangle.fill" title="Impossible de charger" message={error} />
        ) : recentTx.length === 0 ? (
          <EmptyState
            icon="mic.fill"
            title="Aucune dépense pour l'instant"
            message="Appuyez sur Parler pour dicter votre première dépense, ou ajoutez-la manuellement."
            actionLabel="Dicter une dépense"
            onAction={() => router.push('/voice')}
          />
        ) : (
          recentTx.map((tx, idx) => (
            <TransactionRowItem
              key={tx.id}
              item={tx}
              currency={settings.currency}
              showSeparator={idx < recentTx.length - 1}
              onPress={() => router.push(`/transaction-form?id=${tx.id}`)}
            />
          ))
        )}
      </Card>
    </FadeInSection>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.groupedBackground }}>
      <AmbientBackdrop />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingVertical: spacing.md, paddingBottom: spacing.xxl + 56 }}>
        <ResponsiveContainer style={{ gap: spacing.md }}>
          {autoPostedCount > 0 ? (
            <Pressable
              onPress={dismissAutoPosted}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                padding: spacing.smd,
                borderRadius: radius.md,
                borderCurve: 'continuous',
                backgroundColor: brand.primarySoft,
              }}>
              <AppIcon name="repeat" size={18} color={brand.primary} />
              <Text style={[type.subheadStrong, { flex: 1, color: brand.primary }]}>
                {autoPostedCount} transaction{autoPostedCount > 1 ? 's' : ''} récurrente
                {autoPostedCount > 1 ? 's' : ''} ajoutée{autoPostedCount > 1 ? 's' : ''} automatiquement.
              </Text>
              <AppIcon name="xmark" size={14} color={brand.primary} />
            </Pressable>
          ) : null}

          {isTablet ? (
            <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' }}>
              <View style={{ flex: 1.05, gap: spacing.md }}>
                {heroCard}
                {alertsSection}
                {goalsSection}
              </View>
              <View style={{ flex: 1, gap: spacing.md }}>
                {accountsSection}
                {recentSection}
              </View>
            </View>
          ) : (
            <>
              {heroCard}
              {alertsSection}
              {accountsSection}
              {goalsSection}
              {recentSection}
            </>
          )}
        </ResponsiveContainer>
      </ScrollView>
    </View>
  );
}
