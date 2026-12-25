import { router, Tabs } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AdaptiveGlass } from '@/components/adaptive-glass';
import { AppIcon } from '@/components/app-icon';
import { useResponsive } from '@/components/responsive-container';
import { colors, radius, spacing, useBrandColors, useResolvedColorScheme } from '@/theme';

export const unstable_settings = {
  initialRouteName: '(home)',
};

const NAV_ITEMS = [
  { name: '(home)', href: '/', label: 'Accueil', icon: 'house.fill' },
  { name: 'transactions', href: '/transactions', label: 'Historique', icon: 'list.bullet' },
  { name: 'stats', href: '/stats', label: 'Stats', icon: 'chart.pie.fill' },
  { name: 'budgets', href: '/budgets', label: 'Budgets', icon: 'chart.bar.fill' },
  { name: 'accounts', href: '/accounts', label: 'Comptes', icon: 'wallet.pass.fill' },
] as const;

type MinimalTabState = { index: number; routes: { key: string; name: string }[] };

function WebSidebar({ state }: { state: MinimalTabState }) {
  useResolvedColorScheme();
  const brand = useBrandColors();
  const activeRouteName = state.routes[state.index]?.name ?? '(home)';

  return (
    <View style={{ width: 232, padding: spacing.md, backgroundColor: colors.groupedBackground }}>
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
            const active = activeRouteName === item.name;
            return (
              <Pressable
                key={item.name}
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
  );
}

function WebDock({ state }: { state: MinimalTabState }) {
  useResolvedColorScheme();
  const brand = useBrandColors();
  const activeRouteName = state.routes[state.index]?.name ?? '(home)';

  return (
    <View
      style={{
        position: 'absolute',
        left: spacing.smd,
        right: spacing.smd,
        bottom: spacing.smd,
        pointerEvents: 'box-none',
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
          const active = activeRouteName === item.name;
          return (
            <Pressable
              key={item.name}
              onPress={() => router.navigate(item.href as never)}
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                gap: 2,
                paddingHorizontal: 10,
                paddingVertical: 5,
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
  );
}

export default function WebTabLayout() {
  const { isTablet } = useResponsive();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarPosition: isTablet ? 'left' : 'bottom',
      }}
      tabBar={(props) =>
        isTablet ? <WebSidebar state={props.state} /> : <WebDock state={props.state} />
      }>
      <Tabs.Screen name="(home)" options={{ title: 'Accueil' }} />
      <Tabs.Screen name="transactions" options={{ title: 'Historique' }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats' }} />
      <Tabs.Screen name="budgets" options={{ title: 'Budgets' }} />
      <Tabs.Screen name="accounts" options={{ title: 'Comptes' }} />
    </Tabs>
  );
}
