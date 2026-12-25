import { Image } from 'expo-image';
import { router, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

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

const SIDEBAR_ROW_HEIGHT = 44;
const SIDEBAR_ROW_GAP = 4;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

type MinimalTabState = { index: number; routes: { key: string; name: string }[] };

function WebSidebar({ state }: { state: MinimalTabState }) {
  useResolvedColorScheme();
  const brand = useBrandColors();
  const activeRouteName = state.routes[state.index]?.name ?? '(home)';
  const activeIdx = Math.max(
    0,
    NAV_ITEMS.findIndex((i) => i.name === activeRouteName)
  );

  // Smooth sliding active highlight pill along the sidebar menu
  const indicatorY = useSharedValue(activeIdx * (SIDEBAR_ROW_HEIGHT + SIDEBAR_ROW_GAP));

  useEffect(() => {
    indicatorY.set(
      withSpring(activeIdx * (SIDEBAR_ROW_HEIGHT + SIDEBAR_ROW_GAP), {
        duration: 320,
        dampingRatio: 0.86,
        overshootClamping: true,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [activeIdx, indicatorY]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: indicatorY.get() }],
  }));

  return (
    <View style={{ width: 236, padding: spacing.md, backgroundColor: colors.groupedBackground }}>
      <AdaptiveGlass cornerRadius={radius.xl} style={{ flex: 1, padding: spacing.md, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.xs }}>
          <Image
            source={require('@/assets/images/kauri-logo.png')}
            contentFit="cover"
            style={{
              width: 36,
              height: 36,
              borderRadius: radius.md,
            }}
          />
          <Text style={{ fontSize: 19, fontWeight: '700', color: colors.label, letterSpacing: -0.3 }}>
            Kauri
          </Text>
        </View>

        <View style={{ flex: 1, position: 'relative' }}>
          {/* Animated sliding pill */}
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                left: 0,
                right: 0,
                top: 0,
                height: SIDEBAR_ROW_HEIGHT,
                borderRadius: radius.md,
                backgroundColor: brand.primarySoft,
              },
              indicatorStyle,
            ]}
          />

          <View style={{ gap: SIDEBAR_ROW_GAP }}>
            {NAV_ITEMS.map((item) => {
              const active = activeRouteName === item.name;
              return (
                <Pressable
                  key={item.name}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => router.navigate(item.href as never)}
                  style={({ pressed }) => ({
                    height: SIDEBAR_ROW_HEIGHT,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    paddingHorizontal: spacing.smd,
                    borderRadius: radius.md,
                    transform: [{ scale: pressed ? 0.97 : 1 }],
                    backgroundColor: !active && pressed ? colors.tertiarySurface : 'transparent',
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
        </View>

        <Pressable
          onPress={() => router.push('/voice')}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            paddingVertical: 11,
            borderRadius: radius.md,
            backgroundColor: brand.primary,
            transform: [{ scale: pressed ? 0.97 : 1 }],
          })}>
          <AppIcon name="mic.fill" size={16} color={brand.primaryText} />
          <Text style={{ fontSize: 14, fontWeight: '600', color: brand.primaryText }}>
            Parler
          </Text>
        </Pressable>
      </AdaptiveGlass>
    </View>
  );
}

function DockItem({
  item,
  active,
}: {
  item: (typeof NAV_ITEMS)[number];
  active: boolean;
}) {
  const brand = useBrandColors();
  const scale = useSharedValue(active ? 1.03 : 1);

  useEffect(() => {
    scale.set(
      withTiming(active ? 1.04 : 1, {
        duration: 180,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [active, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Animated.View style={animStyle}>
      <Pressable
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        onPress={() => router.navigate(item.href as never)}
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          gap: 2,
          paddingHorizontal: 11,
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
    </Animated.View>
  );
}

function WebDock({ state }: { state: MinimalTabState }) {
  useResolvedColorScheme();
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
          paddingVertical: 7,
          paddingHorizontal: 6,
        }}>
        {NAV_ITEMS.map((item) => (
          <DockItem key={item.name} item={item} active={activeRouteName === item.name} />
        ))}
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
        animation: 'fade',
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
