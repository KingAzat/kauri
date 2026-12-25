import { router, Slot, usePathname } from 'expo-router';
import { Pressable, Text, View, useColorScheme } from 'react-native';

import { AdaptiveGlass } from '@/components/adaptive-glass';
import { AppIcon } from '@/components/app-icon';
import { useResponsive } from '@/components/responsive-container';
import { colors, radius, spacing, useBrandColors } from '@/theme';

const NAV_ITEMS = [
  { href: '/', match: '/', label: 'Accueil', icon: 'house.fill' },
  { href: '/(tabs)/(transactions)', match: 'transactions', label: 'Historique', icon: 'list.bullet' },
  { href: '/(tabs)/(stats)', match: 'stats', label: 'Stats', icon: 'chart.pie.fill' },
  { href: '/(tabs)/(budgets)', match: 'budgets', label: 'Budgets', icon: 'chart.bar.fill' },
  { href: '/(tabs)/(accounts)', match: 'accounts', label: 'Comptes', icon: 'wallet.pass.fill' },
] as const;

export default function WebTabLayout() {
  useColorScheme();
  const brand = useBrandColors();
  const pathname = usePathname();
  const { isTablet } = useResponsive();

  const isActive = (match: string) => {
    if (match === '/') return pathname === '/' || pathname === '/index';
    return pathname.includes(match);
  };

  if (isTablet) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', backgroundColor: colors.groupedBackground }}>
        {/* Sidebar Liquid Glass desktop/tablet */}
        <View style={{ width: 224, padding: spacing.md, gap: spacing.md }}>
          <AdaptiveGlass cornerRadius={radius.xl} style={{ flex: 1, padding: spacing.md, gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs }}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: radius.md,
                  backgroundColor: brand.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <AppIcon name="mic.fill" size={18} color={brand.primaryText} />
              </View>
              <Text style={{ fontSize: 19, fontWeight: '700', color: colors.label }}>Kauri</Text>
            </View>

            <View style={{ gap: 4, flex: 1 }}>
              {NAV_ITEMS.map((item) => {
                const active = isActive(item.match);
                return (
                  <Pressable
                    key={item.match}
                    onPress={() => router.navigate(item.href as never)}
                    style={({ pressed }) => ({
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: spacing.sm,
                      paddingVertical: 10,
                      paddingHorizontal: spacing.smd,
                      borderRadius: radius.md,
                      backgroundColor: active
                        ? brand.primarySoft
                        : pressed
                          ? colors.tertiarySurface
                          : 'transparent',
                    })}>
                    <AppIcon
                      name={item.icon}
                      size={19}
                      color={active ? brand.primary : colors.secondaryLabel}
                    />
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: active ? '700' : '500',
                        color: active ? brand.primary : colors.label,
                      }}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              onPress={() => router.push('/voice')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                paddingVertical: 11,
                borderRadius: radius.md,
                backgroundColor: brand.primary,
              }}>
              <AppIcon name="mic.fill" size={16} color={brand.primaryText} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: brand.primaryText }}>
                Parler
              </Text>
            </Pressable>
          </AdaptiveGlass>
        </View>

        <View style={{ flex: 1 }}>
          <Slot />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.groupedBackground }}>
      <View style={{ flex: 1 }}>
        <Slot />
      </View>

      {/* Dock Liquid Glass mobile web */}
      <View
        style={{
          position: 'absolute',
          left: spacing.smd,
          right: spacing.smd,
          bottom: spacing.smd,
        }}>
        <AdaptiveGlass
          cornerRadius={radius.full}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-around',
            paddingVertical: 8,
            paddingHorizontal: 6,
          }}>
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.match);
            return (
              <Pressable
                key={item.match}
                onPress={() => router.navigate(item.href as never)}
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 2,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: radius.full,
                  backgroundColor: active ? brand.primarySoft : 'transparent',
                }}>
                <AppIcon
                  name={item.icon}
                  size={20}
                  color={active ? brand.primary : colors.secondaryLabel}
                />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: active ? '700' : '500',
                    color: active ? brand.primary : colors.secondaryLabel,
                  }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </AdaptiveGlass>
      </View>
    </View>
  );
}
