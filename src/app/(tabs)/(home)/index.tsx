import { router, Stack } from 'expo-router';
import { Pressable } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { HomeScreen } from '@/screens/home';
import { useBrandColors } from '@/theme';

export default function HomeRoute() {
  const brand = useBrandColors();

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Accueil',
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
      <HomeScreen />
    </>
  );
}
