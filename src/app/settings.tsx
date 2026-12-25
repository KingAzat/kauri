import { Stack } from 'expo-router';

import { SettingsScreen } from '@/screens/settings';

export default function SettingsRoute() {
  return (
    <>
      <Stack.Screen options={{ title: 'Réglages' }} />
      <SettingsScreen />
    </>
  );
}
