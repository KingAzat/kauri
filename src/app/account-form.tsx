import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';

import { AccountLogo } from '@/components/account-logo';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import {
  ACCOUNT_TYPE_ICONS,
  ACCOUNT_TYPE_LABELS,
  SWATCH_COLORS,
  type AccountType,
} from '@/constants';
import {
  createAccount,
  deleteAccountIfEmpty,
  getAccountById,
  setAccountArchived,
  updateAccount,
} from '@/db/repositories/accounts-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { colors, radius, spacing, type, useBrandColors } from '@/theme';
import { formatMajorInput, parseUserAmount, toMinorUnits } from '@/utils/currency';

const ACCOUNT_TYPES: AccountType[] = ['cash', 'mobile_money', 'bank', 'card', 'savings'];

export default function AccountFormRoute() {
  useColorScheme();
  const brand = useBrandColors();
  const params = useLocalSearchParams<{ id?: string }>();
  const editId = params.id ? Number(params.id) : null;
  const [settings] = useSettings();
  const { refresh } = useFinanceData();

  const [loading, setLoading] = useState(!!editId);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [accType, setAccType] = useState<AccountType>('mobile_money');
  const [initialText, setInitialText] = useState('0');
  const [color, setColor] = useState<string>(SWATCH_COLORS[0]);
  const [archived, setArchived] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) return;
    (async () => {
      try {
        const acc = await getAccountById(editId);
        if (!acc) {
          router.back();
          return;
        }
        setName(acc.name);
        setAccType(acc.type);
        setInitialText(formatMajorInput(acc.initial_balance, settings.currency));
        setColor(acc.color);
        setArchived(acc.archived === 1);
      } finally {
        setLoading(false);
      }
    })();
  }, [editId, settings.currency]);

  const handleSave = async () => {
    setErrorMsg(null);
    if (!name.trim()) {
      setErrorMsg('Saisissez un nom de compte.');
      return;
    }
    const parsed = parseUserAmount(initialText || '0', settings.currency);
    if (parsed === null) {
      setErrorMsg('Solde initial invalide.');
      return;
    }
    setSaving(true);
    try {
      const minor = toMinorUnits(parsed, settings.currency);
      const icon = ACCOUNT_TYPE_ICONS[accType];
      if (editId) {
        await updateAccount(editId, {
          name,
          type: accType,
          initialBalance: minor,
          color,
          icon,
          archived,
        });
      } else {
        await createAccount({
          name,
          type: accType,
          initialBalance: minor,
          currency: settings.currency,
          color,
          icon,
        });
      }
      await refresh();
      router.back();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur d’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async () => {
    if (!editId) return;
    await setAccountArchived(editId, !archived);
    await refresh();
    router.back();
  };

  const handleDelete = async () => {
    if (!editId) return;
    const deleted = await deleteAccountIfEmpty(editId);
    if (!deleted) {
      Alert.alert(
        'Compte utilisé',
        'Ce compte contient des transactions. Archivez-le plutôt pour conserver votre historique.'
      );
      return;
    }
    await refresh();
    router.back();
  };

  return (
    <>
      <Stack.Screen options={{ title: editId ? 'Modifier le compte' : 'Nouveau compte' }} />
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.groupedBackground }}>
          <ActivityIndicator color={brand.primary} />
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1, backgroundColor: colors.groupedBackground }}
          contentContainerStyle={{ padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl }}>
          <Card style={{ gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <AccountLogo name={name || 'Compte'} icon={ACCOUNT_TYPE_ICONS[accType]} color={color} size={44} borderRadius={radius.md} />
              <View style={{ flex: 1 }}>
                <Text style={type.subheadStrong}>{name || 'Aperçu du compte'}</Text>
                <Text style={type.caption}>{ACCOUNT_TYPE_LABELS[accType]}</Text>
              </View>
            </View>
            <Text style={type.caption}>Nom du compte</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex : MTN MoMo, Wave, Caisse..."
              placeholderTextColor={colors.tertiaryLabel}
              style={{
                backgroundColor: colors.groupedBackground,
                borderRadius: radius.sm,
                paddingHorizontal: spacing.smd,
                paddingVertical: 11,
                color: colors.label,
                fontSize: 16,
              }}
            />

            <Text style={[type.caption, { marginTop: spacing.xs }]}>
              Solde initial ({settings.currency})
            </Text>
            <TextInput
              value={initialText}
              onChangeText={setInitialText}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor={colors.tertiaryLabel}
              style={{
                backgroundColor: colors.groupedBackground,
                borderRadius: radius.sm,
                paddingHorizontal: spacing.smd,
                paddingVertical: 11,
                color: colors.label,
                fontSize: 16,
                fontVariant: ['tabular-nums'],
              }}
            />
          </Card>

          <Card style={{ gap: spacing.sm }}>
            <Text style={type.caption}>Type</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {ACCOUNT_TYPES.map((t) => {
                const active = accType === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setAccType(t)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: spacing.smd,
                      paddingVertical: 8,
                      borderRadius: radius.full,
                      backgroundColor: active ? color : colors.groupedBackground,
                    }}>
                    <AppIcon
                      name={ACCOUNT_TYPE_ICONS[t]}
                      size={14}
                      color={active ? '#FFFFFF' : colors.secondaryLabel}
                    />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: active ? '#FFFFFF' : colors.label,
                      }}>
                      {ACCOUNT_TYPE_LABELS[t]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[type.caption, { marginTop: spacing.xs }]}>Couleur</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              {SWATCH_COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: radius.full,
                    backgroundColor: c,
                    borderWidth: color === c ? 3 : 0,
                    borderColor: colors.label,
                  }}
                />
              ))}
            </View>
          </Card>

          {errorMsg ? (
            <Text style={[type.subheadStrong, { color: brand.expense, textAlign: 'center' }]}>
              {errorMsg}
            </Text>
          ) : null}

          <Button
            title={editId ? 'Enregistrer' : 'Créer le compte'}
            size="lg"
            loading={saving}
            onPress={handleSave}
          />

          {editId ? (
            <View style={{ gap: spacing.sm }}>
              <Button
                title={archived ? 'Désarchiver le compte' : 'Archiver le compte'}
                variant="secondary"
                onPress={handleArchiveToggle}
              />
              <Button
                title="Supprimer (si vide)"
                variant="destructive"
                onPress={handleDelete}
              />
            </View>
          ) : null}
        </ScrollView>
      )}
    </>
  );
}
