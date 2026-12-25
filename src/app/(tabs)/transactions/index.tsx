import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { TransactionsScreen } from '@/screens/transactions';
import { useBrandColors } from '@/theme';

export default function TransactionsRoute() {
  const brand = useBrandColors();
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Historique',
          headerSearchBarOptions: {
            placeholder: 'Rechercher une dépense…',
            onChangeText: (event) => setSearchQuery(event.nativeEvent.text),
            onCancelButtonPress: () => setSearchQuery(''),
          },
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ajouter une opération"
              onPress={() => router.push('/transaction-form')}
              style={{ padding: 6 }}>
              <AppIcon name="plus" size={24} color={brand.primary} />
            </Pressable>
          ),
        }}
      />
      <TransactionsScreen searchQuery={searchQuery} />
    </>
  );
}
