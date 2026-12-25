import { Stack } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { CATEGORY_ICON_CHOICES, SWATCH_COLORS } from '@/constants';
import { createCategory, deleteCategory } from '@/db/repositories/categories-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { colors, radius, spacing, type, useBrandColors } from '@/theme';

export default function CategoriesRoute() {
  useColorScheme();
  const brand = useBrandColors();
  const { categories, refresh } = useFinanceData();

  const [kind, setKind] = useState<'expense' | 'income'>('expense');
  const [name, setName] = useState('');
  const [keywords, setKeywords] = useState('');
  const [icon, setIcon] = useState<string>(CATEGORY_ICON_CHOICES[0]);
  const [color, setColor] = useState<string>(SWATCH_COLORS[0]);
  const [saving, setSaving] = useState(false);

  const filtered = categories.filter((c) => c.kind === kind);

  const handleAdd = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await createCategory({ name, kind, icon, color, keywords });
      setName('');
      setKeywords('');
      await refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: number, catName: string) => {
    Alert.alert('Supprimer la catégorie', `Supprimer « ${catName} » ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteCategory(id);
          await refresh();
        },
      },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Catégories' }} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1, backgroundColor: colors.groupedBackground }}
        contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl }}>
        <View
          style={{
            flexDirection: 'row',
            backgroundColor: colors.tertiarySurface,
            borderRadius: radius.md,
            padding: 3,
          }}>
          {(
            [
              { id: 'expense', label: 'Dépenses' },
              { id: 'income', label: 'Revenus' },
            ] as const
          ).map((k) => {
            const active = kind === k.id;
            return (
              <Pressable
                key={k.id}
                onPress={() => setKind(k.id)}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: radius.sm + 1,
                  alignItems: 'center',
                  backgroundColor: active ? colors.secondarySurface : 'transparent',
                }}>
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: '600',
                    color: active ? colors.label : colors.secondaryLabel,
                  }}>
                  {k.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Card style={{ gap: spacing.sm }}>
          <Text style={type.sectionTitle}>Nouvelle catégorie</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ex : Tontine, Coiffeur, Parking..."
            placeholderTextColor={colors.tertiaryLabel}
            style={{
              backgroundColor: colors.groupedBackground,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.smd,
              paddingVertical: 10,
              color: colors.label,
              fontSize: 15,
            }}
          />
          <TextInput
            value={keywords}
            onChangeText={setKeywords}
            placeholder="Mots-clés vocaux (ex : coiffeur,tresse,barbier)"
            placeholderTextColor={colors.tertiaryLabel}
            style={{
              backgroundColor: colors.groupedBackground,
              borderRadius: radius.sm,
              paddingHorizontal: spacing.smd,
              paddingVertical: 10,
              color: colors.label,
              fontSize: 14,
            }}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {CATEGORY_ICON_CHOICES.map((ic) => (
              <Pressable
                key={ic}
                onPress={() => setIcon(ic)}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: radius.sm,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: icon === ic ? color : colors.groupedBackground,
                }}>
                <AppIcon name={ic} size={18} color={icon === ic ? '#FFFFFF' : colors.label} />
              </Pressable>
            ))}
          </ScrollView>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {SWATCH_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: radius.full,
                  backgroundColor: c,
                  borderWidth: color === c ? 2.5 : 0,
                  borderColor: colors.label,
                }}
              />
            ))}
          </View>
          <Button
            title="Ajouter la catégorie"
            disabled={!name.trim()}
            loading={saving}
            onPress={handleAdd}
          />
        </Card>

        <Card padded={false} style={{ overflow: 'hidden' }}>
          {filtered.map((cat, idx) => (
            <View
              key={cat.id}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: spacing.smd,
                paddingHorizontal: spacing.md,
                gap: spacing.smd,
                borderBottomWidth: idx < filtered.length - 1 ? 0.5 : 0,
                borderBottomColor: colors.separator,
              }}>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: radius.sm,
                  backgroundColor: `${cat.color}22`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <AppIcon name={cat.icon} size={18} color={cat.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={type.bodyMedium}>{cat.name}</Text>
                {cat.keywords ? (
                  <Text numberOfLines={1} style={type.caption}>
                    {cat.keywords}
                  </Text>
                ) : null}
              </View>
              <Pressable onPress={() => handleDelete(cat.id, cat.name)} style={{ padding: 6 }}>
                <AppIcon name="trash" size={16} color={brand.expense} />
              </Pressable>
            </View>
          ))}
        </Card>
      </ScrollView>
    </>
  );
}
