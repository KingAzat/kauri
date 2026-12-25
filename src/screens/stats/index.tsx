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
import { IncomeExpenseBarChart } from '@/components/charts/bar-chart';
import { DonutChart } from '@/components/charts/donut-chart';
import { BalanceLineChart } from '@/components/charts/line-chart';
import { EmptyState } from '@/components/empty-state';
import { ProgressBar } from '@/components/progress-bar';
import { ResponsiveContainer, useResponsive } from '@/components/responsive-container';
import { listBudgetsForMonth } from '@/db/repositories/budgets-repo';
import {
  getBalanceTrendPoints,
  getCategoryBreakdown,
  getMonthTotals,
  getSixMonthSeries,
  type CategoryBreakdownItem,
  type MonthlySeriesPoint,
  type MonthTotals,
} from '@/db/repositories/stats-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { computeFinancialHealth, type FinancialHealthReport } from '@/services/financial-health';
import { colors, radius, spacing, type, useBrandColors, useResolvedColorScheme } from '@/theme';
import { formatMoney } from '@/utils/currency';
import { currentMonthKey, daysInMonth, formatMonthLabel, shiftMonthKey } from '@/utils/date';

export function StatsScreen() {
  useResolvedColorScheme();
  const brand = useBrandColors();
  const { isTablet, contentWidth } = useResponsive();
  const [settings] = useSettings();
  const { ready, revision, refresh } = useFinanceData();

  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totals, setTotals] = useState<MonthTotals>({ income: 0, expense: 0, net: 0 });
  const [breakdown, setBreakdown] = useState<CategoryBreakdownItem[]>([]);
  const [series, setSeries] = useState<MonthlySeriesPoint[]>([]);
  const [trend, setTrend] = useState<{ label: string; balance: number }[]>([]);
  const [health, setHealth] = useState<FinancialHealthReport | null>(null);

  const chartWidth = isTablet
    ? Math.max(240, Math.floor((contentWidth - spacing.lg) / 2) - spacing.md * 2)
    : Math.max(240, contentWidth - spacing.md * 2);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    (async () => {
      try {
        setError(null);
        const [t, br, ser, tr, budgets] = await Promise.all([
          getMonthTotals(monthKey),
          getCategoryBreakdown(monthKey, kind),
          getSixMonthSeries(monthKey),
          getBalanceTrendPoints(monthKey),
          listBudgetsForMonth(monthKey),
        ]);
        if (!active) return;
        setTotals(t);
        setBreakdown(br);
        setSeries(ser);
        setTrend(tr);
        setHealth(
          computeFinancialHealth({
            income: t.income,
            expense: t.expense,
            monthKey,
            exceededBudgetsCount: budgets.filter((b) => b.status === 'exceeded').length,
            warningBudgetsCount: budgets.filter((b) => b.status === 'warning').length,
          })
        );
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Erreur statistiques.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [ready, revision, monthKey, kind]);

  const [y, m] = monthKey.split('-').map(Number);
  const totalDays = daysInMonth(y, (m || 1) - 1);
  const dailyAvg = Math.round(totals.expense / Math.max(1, totalDays));
  const toneColor =
    health?.tone === 'income'
      ? brand.income
      : health?.tone === 'primary'
        ? brand.primary
        : health?.tone === 'warning'
          ? brand.warning
          : brand.expense;

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const donutCard = (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={type.sectionTitle}>Par catégorie</Text>
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.tertiarySurface,
            borderRadius: radius.sm,
            padding: 2,
          }}>
          {(['expense', 'income'] as const).map((k) => {
            const active = kind === k;
            return (
              <Pressable
                key={k}
                onPress={() => setKind(k)}
                style={{
                  paddingHorizontal: spacing.smd,
                  paddingVertical: 5,
                  borderRadius: radius.sm - 2,
                  backgroundColor: active ? colors.secondarySurface : 'transparent',
                }}>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
                    color: active ? colors.label : colors.secondaryLabel,
                  }}>
                  {k === 'expense' ? 'Dépenses' : 'Revenus'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {breakdown.length === 0 ? (
        <EmptyState
          icon="chart.pie.fill"
          title="Aucune donnée"
          message={`Aucun${kind === 'expense' ? 'e dépense' : ' revenu'} pour ${formatMonthLabel(monthKey)}.`}
        />
      ) : (
        <View style={{ gap: spacing.md }}>
          <View style={{ alignItems: 'center' }}>
            <DonutChart
              data={breakdown.map((b) => ({
                label: b.category_name,
                value: b.total,
                color: b.category_color,
              }))}
              currency={settings.currency}
              centerLabel={kind === 'expense' ? 'Total dépenses' : 'Total revenus'}
            />
          </View>

          <View style={{ gap: spacing.sm }}>
            {breakdown.map((item) => (
              <View
                key={String(item.category_id)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 5,
                    backgroundColor: item.category_color,
                  }}
                />
                <Text numberOfLines={1} style={[type.subheadStrong, { flex: 1 }]}>
                  {item.category_name}
                </Text>
                <Text
                  style={[
                    type.caption,
                    { fontVariant: ['tabular-nums'], width: 42, textAlign: 'right' },
                  ]}>
                  {Math.round(item.share * 100)} %
                </Text>
                <Text style={[type.subheadStrong, { fontVariant: ['tabular-nums'] }]}>
                  {settings.privacyMode ? '•••••' : formatMoney(item.total, settings.currency)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </Card>
  );

  const chartsCol = (
    <View style={{ gap: spacing.md }}>
      <Card style={{ gap: spacing.md }}>
        <Text style={type.sectionTitle}>Revenus vs Dépenses (6 mois)</Text>
        <IncomeExpenseBarChart data={series} currency={settings.currency} width={chartWidth} />
      </Card>
      <Card style={{ gap: spacing.md }}>
        <Text style={type.sectionTitle}>Évolution du solde</Text>
        <BalanceLineChart data={trend} currency={settings.currency} width={chartWidth} />
      </Card>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.groupedBackground }}>
      <AmbientBackdrop />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingVertical: spacing.md, paddingBottom: spacing.xxl + 56 }}>
        <ResponsiveContainer style={{ gap: spacing.md }}>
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
              accessibilityRole="button"
              accessibilityLabel="Mois précédent"
              onPress={() => setMonthKey((mk) => shiftMonthKey(mk, -1))}
              style={{ padding: spacing.xs }}>
              <AppIcon name="chevron.left" size={20} color={colors.label} />
            </Pressable>
            <Text style={type.subheadStrong}>{formatMonthLabel(monthKey)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mois suivant"
              onPress={() => setMonthKey((mk) => shiftMonthKey(mk, 1))}
              style={{ padding: spacing.xs }}>
              <AppIcon name="chevron.right" size={20} color={colors.label} />
            </Pressable>
          </AdaptiveGlass>

          {loading ? (
            <View style={{ padding: spacing.xxl, alignItems: 'center' }}>
              <ActivityIndicator color={brand.primary} />
            </View>
          ) : error ? (
            <EmptyState icon="exclamationmark.triangle.fill" title="Erreur" message={error} />
          ) : (
            <>
              {/* Score de santé financière & prévision */}
              {health ? (
                <AdaptiveGlass cornerRadius={radius.xl} style={{ padding: spacing.md, gap: spacing.sm }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <View style={{ gap: 2 }}>
                      <Text style={type.caption}>Score de santé financière</Text>
                      <Text style={[type.title, { color: toneColor }]}>
                        {health.score}/100 · {health.label}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 2 }}>
                      <Text style={type.caption}>Projection dépenses</Text>
                      <Text style={[type.subheadStrong, { fontVariant: ['tabular-nums'] }]}>
                        {settings.privacyMode
                          ? '•••••'
                          : formatMoney(health.projectedMonthExpense, settings.currency, { compact: true })}
                      </Text>
                    </View>
                  </View>
                  <ProgressBar ratio={health.score / 100} color={toneColor} height={8} />
                </AdaptiveGlass>
              ) : null}

              {/* Indicateurs clés */}
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Card style={{ flex: 1, gap: 4 }}>
                  <Text style={type.caption}>Solde net</Text>
                  <AmountText
                    amount={totals.net}
                    currency={settings.currency}
                    mode="auto"
                    signed
                    compact
                    style={[type.sectionTitle, { fontVariant: ['tabular-nums'] }]}
                  />
                </Card>
                <Card style={{ flex: 1, gap: 4 }}>
                  <Text style={type.caption}>Moyenne / jour</Text>
                  <Text style={[type.sectionTitle, { fontVariant: ['tabular-nums'] }]}>
                    {settings.privacyMode
                      ? '•••••'
                      : formatMoney(dailyAvg, settings.currency, { compact: true })}
                  </Text>
                </Card>
                <Card style={{ flex: 1, gap: 4 }}>
                  <Text style={type.caption}>Taux épargne</Text>
                  <Text
                    style={[
                      type.sectionTitle,
                      {
                        fontVariant: ['tabular-nums'],
                        color:
                          health?.savingsRate === null || health?.savingsRate === undefined
                            ? colors.secondaryLabel
                            : health.savingsRate >= 0
                              ? brand.income
                              : brand.expense,
                      },
                    ]}>
                    {health?.savingsRate === null || health?.savingsRate === undefined
                      ? '—'
                      : `${health.savingsRate} %`}
                  </Text>
                </Card>
              </View>

              {isTablet ? (
                <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}>{donutCard}</View>
                  <View style={{ flex: 1 }}>{chartsCol}</View>
                </View>
              ) : (
                <>
                  {donutCard}
                  {chartsCol}
                </>
              )}
            </>
          )}
        </ResponsiveContainer>
      </ScrollView>
    </View>
  );
}
