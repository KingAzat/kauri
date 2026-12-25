import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';

import { AdaptiveGlass } from '@/components/adaptive-glass';
import { AmbientBackdrop } from '@/components/ambient-backdrop';
import { AmountText } from '@/components/amount-text';
import { AppIcon } from '@/components/app-icon';
import { EmptyState } from '@/components/empty-state';
import { useResponsive } from '@/components/responsive-container';
import { TransactionRowItem } from '@/components/transaction-row';
import {
  listTransactions,
  type TransactionRow,
  type TxType,
} from '@/db/repositories/transactions-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { colors, radius, spacing, type, useBrandColors, useResolvedColorScheme } from '@/theme';
import { currentMonthKey, formatDayHeading, formatMonthLabel, shiftMonthKey } from '@/utils/date';

interface TxSection {
  title: string;
  dateKey: string;
  dayNet: number;
  data: TransactionRow[];
}

const TYPE_FILTERS: { id: TxType | 'all'; label: string }[] = [
  { id: 'all', label: 'Tout' },
  { id: 'expense', label: 'Dépenses' },
  { id: 'income', label: 'Revenus' },
  { id: 'transfer', label: 'Virements' },
];

export function TransactionsScreen({ searchQuery }: { searchQuery: string }) {
  useResolvedColorScheme();
  const brand = useBrandColors();
  const { maxWidth, horizontalPadding } = useResponsive();
  const [settings] = useSettings();
  const { ready, revision, refresh, accounts } = useFinanceData();

  const [webSearch, setWebSearch] = useState('');
  const activeQuery = Platform.OS === 'web' ? webSearch : searchQuery;

  const [monthKey, setMonthKey] = useState(currentMonthKey());
  const [typeFilter, setTypeFilter] = useState<TxType | 'all'>('all');
  const [accountFilter, setAccountFilter] = useState<number | null>(null);
  const [rows, setRows] = useState<TransactionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    (async () => {
      try {
        setError(null);
        const list = await listTransactions({
          monthKey: activeQuery.trim().length > 0 ? undefined : monthKey,
          type: typeFilter,
          accountId: accountFilter,
          search: activeQuery,
        });
        if (!active) return;
        setRows(list);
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
  }, [ready, revision, monthKey, typeFilter, accountFilter, activeQuery]);

  const sections = useMemo<TxSection[]>(() => {
    const map = new Map<string, TxSection>();
    for (const tx of rows) {
      const dateKey = tx.occurred_at.slice(0, 10);
      let section = map.get(dateKey);
      if (!section) {
        section = {
          title: formatDayHeading(dateKey),
          dateKey,
          dayNet: 0,
          data: [],
        };
        map.set(dateKey, section);
      }
      section.data.push(tx);
      if (tx.type === 'income') section.dayNet += tx.amount;
      if (tx.type === 'expense') section.dayNet -= tx.amount;
    }
    return Array.from(map.values());
  }, [rows]);

  const wrapStyle = {
    width: '100%' as const,
    maxWidth,
    alignSelf: 'center' as const,
    paddingHorizontal: horizontalPadding,
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.groupedBackground }}>
      <AmbientBackdrop />
      <SectionList
        sections={sections}
        keyExtractor={(item) => String(item.id)}
        contentInsetAdjustmentBehavior="automatic"
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              try {
                await refresh();
              } finally {
                setRefreshing(false);
              }
            }}
          />
        }
        contentContainerStyle={{ paddingBottom: spacing.xxl + 56, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={[wrapStyle, { paddingTop: spacing.sm, gap: spacing.sm, paddingBottom: spacing.sm }]}>
            {Platform.OS === 'web' ? (
              <AdaptiveGlass
                cornerRadius={radius.md}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  paddingHorizontal: spacing.smd,
                  paddingVertical: 9,
                }}>
                <AppIcon name="magnifyingglass" size={16} color={colors.secondaryLabel} />
                <TextInput
                  value={webSearch}
                  onChangeText={setWebSearch}
                  placeholder="Rechercher une dépense, catégorie, note vocale…"
                  placeholderTextColor={colors.tertiaryLabel}
                  style={{ flex: 1, fontSize: 15, color: colors.label }}
                />
                {webSearch ? (
                  <Pressable onPress={() => setWebSearch('')}>
                    <AppIcon name="xmark.circle.fill" size={16} color={colors.tertiaryLabel} />
                  </Pressable>
                ) : null}
              </AdaptiveGlass>
            ) : null}

            {activeQuery.trim().length === 0 ? (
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
                  onPress={() => setMonthKey((m) => shiftMonthKey(m, -1))}
                  style={{ padding: spacing.xs }}>
                  <AppIcon name="chevron.left" size={20} color={colors.label} />
                </Pressable>
                <Text style={type.subheadStrong}>{formatMonthLabel(monthKey)}</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mois suivant"
                  onPress={() => setMonthKey((m) => shiftMonthKey(m, 1))}
                  style={{ padding: spacing.xs }}>
                  <AppIcon name="chevron.right" size={20} color={colors.label} />
                </Pressable>
              </AdaptiveGlass>
            ) : null}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs }}>
              {TYPE_FILTERS.map((f) => {
                const selected = typeFilter === f.id;
                return (
                  <Pressable
                    key={f.id}
                    onPress={() => setTypeFilter(f.id)}
                    style={{
                      paddingHorizontal: spacing.smd,
                      paddingVertical: 7,
                      borderRadius: radius.full,
                      backgroundColor: selected ? brand.primary : colors.secondarySurface,
                    }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: selected ? brand.primaryText : colors.label,
                      }}>
                      {f.label}
                    </Text>
                  </Pressable>
                );
              })}
              {accounts.map((acc) => {
                const selected = accountFilter === acc.id;
                return (
                  <Pressable
                    key={`acc-${acc.id}`}
                    onPress={() => setAccountFilter(selected ? null : acc.id)}
                    style={{
                      paddingHorizontal: spacing.smd,
                      paddingVertical: 7,
                      borderRadius: radius.full,
                      backgroundColor: selected ? acc.color : colors.secondarySurface,
                    }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: selected ? '#FFFFFF' : colors.secondaryLabel,
                      }}>
                      {acc.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View
            style={[
              wrapStyle,
              {
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: spacing.md,
                paddingBottom: spacing.xs,
              },
            ]}>
            <Text style={[type.subheadStrong, { color: colors.secondaryLabel }]}>{section.title}</Text>
            {section.dayNet !== 0 ? (
              <AmountText
                amount={section.dayNet}
                currency={settings.currency}
                mode="auto"
                signed
                style={[type.caption, { fontWeight: '600' }]}
              />
            ) : null}
          </View>
        )}
        renderItem={({ item, index, section }) => (
          <View style={wrapStyle}>
            <View
              style={{
                backgroundColor: colors.secondarySurface,
                borderTopLeftRadius: index === 0 ? radius.lg : 0,
                borderTopRightRadius: index === 0 ? radius.lg : 0,
                borderBottomLeftRadius: index === section.data.length - 1 ? radius.lg : 0,
                borderBottomRightRadius: index === section.data.length - 1 ? radius.lg : 0,
                borderCurve: 'continuous',
                overflow: 'hidden',
              }}>
              <TransactionRowItem
                item={item}
                currency={settings.currency}
                showSeparator={index < section.data.length - 1}
                onPress={() => router.push(`/transaction-form?id=${item.id}`)}
              />
            </View>
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={{ padding: spacing.xxl, alignItems: 'center' }}>
              <ActivityIndicator color={brand.primary} />
            </View>
          ) : error ? (
            <EmptyState icon="exclamationmark.triangle.fill" title="Erreur" message={error} />
          ) : (
            <EmptyState
              icon="list.bullet"
              title={activeQuery.trim() ? 'Aucun résultat' : 'Aucune transaction'}
              message={
                activeQuery.trim()
                  ? `Rien ne correspond à « ${activeQuery.trim()} ».`
                  : 'Aucune opération enregistrée sur cette période.'
              }
              actionLabel={activeQuery.trim() ? undefined : 'Ajouter'}
              onAction={activeQuery.trim() ? undefined : () => router.push('/transaction-form')}
            />
          )
        }
      />
    </View>
  );
}
