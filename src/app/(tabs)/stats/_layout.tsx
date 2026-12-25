import { Stack } from 'expo-router/stack';

import { colors } from '@/theme';

export default function StatsStack() {
  return (
    <Stack
      screenOptions={{
        headerLargeTitleEnabled: true,
        headerTitleStyle: { color: colors.label },
        headerShadowVisible: false,
      }}>
      <Stack.Screen name="index" options={{ title: 'Statistiques' }} />
    </Stack>
  );
}
