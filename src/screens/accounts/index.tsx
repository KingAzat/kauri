import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, useColorScheme, View } from 'react-native';

import { AdaptiveGlass } from '@/components/adaptive-glass';
import { AmbientBackdrop } from '@/components/ambient-backdrop';
import { AmountText } from '@/components/amount-text';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { EmptyState } from '@/components/empty-state';
import { FadeInSection } from '@/components/fade-in-section';
import { ResponsiveContainer } from '@/components/responsive-container';
import { ScalePressable } from '@/components/scale-pressable';
import { ACCOUNT_TYPE_LABELS } from '@/constants';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { colors, radius, spacing, type, useBrandColors, useResolvedColorScheme } from '@/theme';

export function AccountsScreen() {
  useResolvedColorScheme();
  const brand = useBrandColors();
  const [settings, updateSettings] = useSettings();
  const { allAccounts } = useFinanceData();
  const [showArchived, setShowArchived] = useState(false);

  const activeAccounts = allAccounts.filter((a) => a.archived === 0);
  const archivedAccounts = allAccounts.filter((a) => a.archived === 1);
  const totalBalance = activeAccounts.reduce((s, a) => s + a.balance, 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.groupedBackground }}>
      <AmbientBackdrop />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingVertical: spacing.md, paddingBottom: spacing.xxl + 56 }}>
        <ResponsiveContainer style={{ gap: spacing.md }}>
          <FadeInSection delay={0}>
            <AdaptiveGlass cornerRadius={radius.xl} style={{ padding: spacing.md + 4, gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={type.subhead}>Patrimoine liquide disponible</Text>
              <ScalePressable
                haptic
                accessibilityLabel={settings.privacyMode ? 'Afficher les soldes' : 'Masquer les soldes'}
                onPress={() => updateSettings({ privacyMode: !settings.privacyMode })}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: radius.full,
                  backgroundColor: colors.tertiarySurface,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <AppIcon
                  name={settings.privacyMode ? 'eye.slash.fill' : 'eye.fill'}
                  size={16}
                  color={colors.label}
                />
              </ScalePressable>
            </View>
            <AmountText amount={totalBalance} currency={settings.currency} style={type.heroAmount} />
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
              <Button
                title="Nouveau compte"
                icon="plus"
                size="sm"
                style={{ flex: 1 }}
                onPress={() => router.push('/account-form')}
              />
              <Button
                title="Virement"
                icon="arrow.left.arrow.right"
                variant="secondary"
                size="sm"
                style={{ flex: 1 }}
                onPress={() => router.push('/transaction-form?type=transfer')}
              />
            </View>
          </AdaptiveGlass>
          </FadeInSection>

          {activeAccounts.length === 0 ? (
            <Card>
              <EmptyState
                icon="wallet.pass.fill"
                title="Aucun compte actif"
                message="Ajoutez un portefeuille (Espèces, Wave, Orange Money, Banque) pour suivre vos soldes."
                actionLabel="Créer un compte"
                onAction={() => router.push('/account-form')}
              />
            </Card>
          ) : (
            <Card padded={false} style={{ overflow: 'hidden' }}>
              {activeAccounts.map((acc, idx) => (
                <Pressable
                  key={acc.id}
                  onPress={() => router.push(`/account-form?id=${acc.id}`)}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: spacing.smd + 2,
                    paddingHorizontal: spacing.md,
                    gap: spacing.smd,
                    backgroundColor: pressed ? colors.tertiarySurface : 'transparent',
                    borderBottomWidth: idx < activeAccounts.length - 1 ? 0.5 : 0,
                    borderBottomColor: colors.separator,
                  })}>
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: radius.md,
                      borderCurve: 'continuous',
                      backgroundColor: `${acc.color}22`,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <AppIcon name={acc.icon} size={20} color={acc.color} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text numberOfLines={1} style={type.bodyMedium}>
                      {acc.name}
                    </Text>
                    <Text style={type.caption}>
                      {ACCOUNT_TYPE_LABELS[acc.type]}
                      {settings.defaultAccountId === acc.id ? ' · Par défaut' : ''}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
                    <AmountText amount={acc.balance} currency={settings.currency} style={type.amount} />
                    <AppIcon name="chevron.right" size={14} color={colors.tertiaryLabel} />
                  </View>
                </Pressable>
              ))}
            </Card>
          )}

          {archivedAccounts.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              <Pressable
                onPress={() => setShowArchived((v) => !v)}
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={[type.subheadStrong, { color: colors.secondaryLabel }]}>
                  Comptes archivés ({archivedAccounts.length})
                </Text>
                <AppIcon
                  name={showArchived ? 'chevron.down' : 'chevron.right'}
                  size={14}
                  color={colors.secondaryLabel}
                />
              </Pressable>
              {showArchived ? (
                <Card padded={false} style={{ overflow: 'hidden', opacity: 0.7 }}>
                  {archivedAccounts.map((acc, idx) => (
                    <Pressable
                      key={acc.id}
                      onPress={() => router.push(`/account-form?id=${acc.id}`)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: spacing.md,
                        gap: spacing.smd,
                        borderBottomWidth: idx < archivedAccounts.length - 1 ? 0.5 : 0,
                        borderBottomColor: colors.separator,
                      }}>
                      <AppIcon name={acc.icon} size={18} color={acc.color} />
                      <Text style={[type.body, { flex: 1 }]}>{acc.name}</Text>
                      <AmountText amount={acc.balance} currency={settings.currency} style={type.amount} />
                    </Pressable>
                  ))}
                </Card>
              ) : null}
            </View>
          ) : null}

          <ScalePressable onPress={() => router.push('/settings')}>
            <AdaptiveGlass
              cornerRadius={radius.lg}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.smd,
                padding: spacing.md,
              }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: radius.md,
                  borderCurve: 'continuous',
                  backgroundColor: brand.primarySoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <AppIcon name="gearshape.fill" size={20} color={brand.primary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={type.bodyMedium}>Réglages, Notifications & IA</Text>
                <Text style={type.caption}>
                  Devise ({settings.currency}), rappels, sécurité biométrique, Gemini, export
                </Text>
              </View>
              <AppIcon name="chevron.right" size={14} color={colors.tertiaryLabel} />
            </AdaptiveGlass>
          </ScalePressable>
        </ResponsiveContainer>
      </ScrollView>
    </View>
  );
}
