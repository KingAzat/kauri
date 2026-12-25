import { Stack } from 'expo-router';

import { VoiceScreen } from '@/screens/voice';

export default function VoiceRoute() {
  return (
    <>
      <Stack.Screen options={{ title: 'Commande vocale' }} />
      <VoiceScreen />
    </>
  );
}
