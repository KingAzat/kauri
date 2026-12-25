import { router, Stack } from 'expo-router';
import { Pressable } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { AccountsScreen } from '@/screens/accounts';
import { useBrandColors } from '@/theme';

export default function AccountsRoute() {
  const brand = useBrandColors();

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Comptes',
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Réglages"
              onPress={() => router.push('/settings')}
              style={{ padding: 6 }}>
              <AppIcon name="gearshape" size={22} color={brand.primary} />
            </Pressable>
          ),
        }}
      />
      <AccountsScreen />
    </>
  );
}
