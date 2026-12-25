import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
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
import { AdaptiveGlass } from '@/components/adaptive-glass';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ResponsiveContainer } from '@/components/responsive-container';
import {
  createTransaction,
  deleteTransaction,
  getTransactionById,
  updateTransaction,
  type TxType,
} from '@/db/repositories/transactions-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { colors, radius, spacing, type, useBrandColors } from '@/theme';
import {
  formatMajorInput,
  formatMoney,
  getCurrencyConfig,
  parseUserAmount,
  toMinorUnits,
} from '@/utils/currency';
import { nowIsoLocal, todayDateKey } from '@/utils/date';
import { evaluateSimpleExpression } from '@/utils/expression';

export default function TransactionFormRoute() {
  useColorScheme();
  const brand = useBrandColors();
  const params = useLocalSearchParams<{ id?: string; type?: TxType }>();
  const editId = params.id ? Number(params.id) : null;

  const [settings] = useSettings();
  const { accounts, categories, refresh } = useFinanceData();
  const curCfg = getCurrencyConfig(settings.currency);

  const [loading, setLoading] = useState(!!editId);
  const [saving, setSaving] = useState(false);
  const [txType, setTxType] = useState<TxType>(params.type ?? 'expense');
  const [amountText, setAmountText] = useState('');
  const [description, setDescription] = useState('');
  const [note, setNote] = useState('');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [accountId, setAccountId] = useState<number | null>(
    settings.defaultAccountId ?? accounts[0]?.id ?? null
  );
  const [toAccountId, setToAccountId] = useState<number | null>(accounts[1]?.id ?? null);
  const [dateKey, setDateKey] = useState(todayDateKey());
  const [timePart, setTimePart] = useState(nowIsoLocal().slice(11));
  const [rawTranscript, setRawTranscript] = useState<string | null>(null);
  const [receiptUri, setReceiptUri] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) return;
    (async () => {
      try {
        const tx = await getTransactionById(editId);
        if (!tx) {
          router.back();
          return;
        }
        setTxType(tx.type);
        setAmountText(formatMajorInput(tx.amount, settings.currency));
        setDescription(tx.description);
        setNote(tx.note);
        setCategoryId(tx.category_id);
        setAccountId(tx.account_id);
        setToAccountId(tx.to_account_id);
        setDateKey(tx.occurred_at.slice(0, 10));
        setTimePart(tx.occurred_at.slice(11, 19) || '12:00:00');
        setRawTranscript(tx.raw_transcript);
        setReceiptUri(tx.receipt_uri);
      } finally {
        setLoading(false);
      }
    })();
  }, [editId, settings.currency]);

  const availCats = categories.filter(
    (c) => c.kind === (txType === 'income' ? 'income' : 'expense')
  );

  const quickAdds =
    curCfg.decimals === 0 ? [500, 1000, 2500, 5000, 10000] : [5, 10, 20, 50, 100];

  const exprResult = /[+\-*/×÷]/.test(amountText)
    ? evaluateSimpleExpression(amountText)
    : null;

  const resolveAmountMajor = (): number | null => {
    if (/[+\-*/×÷]/.test(amountText)) {
      return evaluateSimpleExpression(amountText);
    }
    return parseUserAmount(amountText, settings.currency);
  };

  const applyQuickAdd = (delta: number) => {
    const current = resolveAmountMajor() ?? 0;
    const next = Math.max(0, current + delta);
    setAmountText(curCfg.decimals === 0 ? String(Math.round(next)) : String(next));
    if (process.env.EXPO_OS === 'ios') {
      Haptics.selectionAsync();
    }
  };

  const pickReceipt = async (fromCamera: boolean) => {
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission caméra', 'Autorisez la caméra pour photographier un reçu.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({ quality: 0.7 });
        if (!res.canceled && res.assets?.[0]?.uri) setReceiptUri(res.assets[0].uri);
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission photos', 'Autorisez la galerie pour joindre un reçu.');
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
        });
        if (!res.canceled && res.assets?.[0]?.uri) setReceiptUri(res.assets[0].uri);
      }
    } catch (err) {
      Alert.alert('Image', err instanceof Error ? err.message : 'Impossible de joindre la photo.');
    }
  };

  const handleSave = async (asDuplicate = false) => {
    setErrorMsg(null);
    const parsedMajor = resolveAmountMajor();
    if (!parsedMajor || parsedMajor <= 0) {
      setErrorMsg('Saisissez un montant valide supérieur à 0.');
      return;
    }
    if (!accountId) {
      setErrorMsg('Choisissez un compte.');
      return;
    }
    if (txType === 'transfer' && (!toAccountId || toAccountId === accountId)) {
      setErrorMsg('Choisissez un compte de destination différent.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      setErrorMsg('Date invalide (format AAAA-MM-JJ).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type: txType,
        amount: toMinorUnits(parsedMajor, settings.currency),
        description:
          description.trim() ||
          (txType === 'transfer'
            ? 'Virement'
            : (availCats.find((c) => c.id === categoryId)?.name ?? 'Transaction')),
        note,
        categoryId: txType === 'transfer' ? null : (categoryId ?? availCats[0]?.id ?? null),
        accountId,
        toAccountId: txType === 'transfer' ? toAccountId : null,
        occurredAt: asDuplicate ? nowIsoLocal() : `${dateKey}T${timePart}`,
        receiptUri,
      };
      if (editId && !asDuplicate) {
        await updateTransaction(editId, payload);
      } else {
        await createTransaction(payload);
      }
      await refresh({ checkBudgetAlerts: txType === 'expense' });
      if (process.env.EXPO_OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      router.back();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Échec de l’enregistrement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (!editId) return;
    Alert.alert('Supprimer la transaction', 'Cette action est irréversible.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          await deleteTransaction(editId);
          await refresh();
          router.back();
        },
      },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ title: editId ? 'Modifier' : 'Nouvelle opération' }} />
      {loading ? (
        <View
          style={{
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            backgroundColor: colors.groupedBackground,
          }}>
          <ActivityIndicator color={brand.primary} />
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1, backgroundColor: colors.groupedBackground }}
          contentContainerStyle={{ paddingVertical: spacing.md, paddingBottom: spacing.xxl }}>
          <ResponsiveContainer style={{ gap: spacing.md }}>
            {/* Sélecteur type */}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: colors.tertiarySurface,
                borderRadius: radius.md,
                padding: 3,
              }}>
              {(
                [
                  { id: 'expense', label: 'Dépense', activeColor: brand.expense },
                  { id: 'income', label: 'Revenu', activeColor: brand.income },
                  { id: 'transfer', label: 'Virement', activeColor: brand.transfer },
                ] as const
              ).map((t) => {
                const active = txType === t.id;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => {
                      setTxType(t.id);
                      setCategoryId(null);
                    }}
                    style={{
                      flex: 1,
                      paddingVertical: 9,
                      borderRadius: radius.sm + 1,
                      alignItems: 'center',
                      backgroundColor: active ? colors.secondarySurface : 'transparent',
                    }}>
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '600',
                        color: active ? t.activeColor : colors.secondaryLabel,
                      }}>
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Montant + mini-calculatrice */}
            <AdaptiveGlass cornerRadius={radius.lg} style={{ padding: spacing.md, gap: spacing.sm }}>
              <Text style={type.caption}>
                Montant ({curCfg.symbol}) · astuce : tapez 2500+1500
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }}>
                <TextInput
                  value={amountText}
                  onChangeText={setAmountText}
                  keyboardType="default"
                  placeholder="0"
                  placeholderTextColor={colors.tertiaryLabel}
                  autoFocus={!editId}
                  style={{
                    flex: 1,
                    fontSize: 34,
                    fontWeight: '700',
                    color:
                      txType === 'expense'
                        ? brand.expense
                        : txType === 'income'
                          ? brand.income
                          : brand.transfer,
                    fontVariant: ['tabular-nums'],
                    paddingVertical: 4,
                  }}
                />
                <Text style={[type.sectionTitle, { color: colors.secondaryLabel }]}>
                  {curCfg.symbol}
                </Text>
              </View>
              {exprResult !== null && exprResult > 0 ? (
                <Text style={[type.subheadStrong, { color: brand.primary, fontVariant: ['tabular-nums'] }]}>
                  = {formatMoney(toMinorUnits(exprResult, settings.currency), settings.currency)}
                </Text>
              ) : null}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6 }}>
                {quickAdds.map((val) => (
                  <Pressable
                    key={val}
                    onPress={() => applyQuickAdd(val)}
                    style={{
                      paddingHorizontal: spacing.smd,
                      paddingVertical: 6,
                      borderRadius: radius.full,
                      backgroundColor: colors.tertiarySurface,
                    }}>
                    <Text style={[type.caption, { color: colors.label, fontWeight: '600', fontVariant: ['tabular-nums'] }]}>
                      +{val >= 1000 ? `${val / 1000}k` : val}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </AdaptiveGlass>

            {/* Détails */}
            <Card style={{ gap: spacing.sm }}>
              <View style={{ gap: 4 }}>
                <Text style={type.caption}>Libellé</Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Ex : Taxi, Courses marché, Salaire..."
                  placeholderTextColor={colors.tertiaryLabel}
                  style={{
                    backgroundColor: colors.groupedBackground,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.smd,
                    paddingVertical: 11,
                    color: colors.label,
                    fontSize: 15,
                  }}
                />
              </View>

              <View style={{ gap: 4 }}>
                <Text style={type.caption}>Date (AAAA-MM-JJ)</Text>
                <TextInput
                  value={dateKey}
                  onChangeText={setDateKey}
                  placeholder="2026-12-25"
                  placeholderTextColor={colors.tertiaryLabel}
                  style={{
                    backgroundColor: colors.groupedBackground,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.smd,
                    paddingVertical: 11,
                    color: colors.label,
                    fontSize: 15,
                    fontVariant: ['tabular-nums'],
                  }}
                />
              </View>

              <View style={{ gap: 4 }}>
                <Text style={type.caption}>Note (optionnel)</Text>
                <TextInput
                  value={note}
                  onChangeText={setNote}
                  placeholder="Détails supplémentaires…"
                  placeholderTextColor={colors.tertiaryLabel}
                  multiline
                  style={{
                    backgroundColor: colors.groupedBackground,
                    borderRadius: radius.sm,
                    paddingHorizontal: spacing.smd,
                    paddingVertical: 10,
                    color: colors.label,
                    fontSize: 14,
                    minHeight: 52,
                    textAlignVertical: 'top',
                  }}
                />
              </View>

              {rawTranscript ? (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: colors.groupedBackground,
                    padding: spacing.sm,
                    borderRadius: radius.sm,
                  }}>
                  <AppIcon name="mic.fill" size={14} color={colors.secondaryLabel} />
                  <Text style={[type.caption, { flex: 1, fontStyle: 'italic' }]}>
                    « {rawTranscript} »
                  </Text>
                </View>
              ) : null}
            </Card>

            {/* Catégorie */}
            {txType !== 'transfer' ? (
              <Card style={{ gap: spacing.sm }}>
                <Text style={type.caption}>Catégorie</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                  {availCats.map((cat) => {
                    const selected = categoryId === cat.id;
                    return (
                      <Pressable
                        key={cat.id}
                        onPress={() => setCategoryId(cat.id)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 6,
                          paddingHorizontal: spacing.smd,
                          paddingVertical: 8,
                          borderRadius: radius.full,
                          backgroundColor: selected ? cat.color : colors.groupedBackground,
                        }}>
                        <AppIcon
                          name={cat.icon}
                          size={14}
                          color={selected ? '#FFFFFF' : cat.color}
                        />
                        <Text
                          style={{
                            fontSize: 13,
                            fontWeight: '600',
                            color: selected ? '#FFFFFF' : colors.label,
                          }}>
                          {cat.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Card>
            ) : null}

            {/* Compte */}
            <Card style={{ gap: spacing.sm }}>
              <Text style={type.caption}>
                {txType === 'transfer' ? 'Depuis le compte' : 'Compte'}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                {accounts.map((acc) => {
                  const selected = accountId === acc.id;
                  return (
                    <Pressable
                      key={acc.id}
                      onPress={() => setAccountId(acc.id)}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: radius.full,
                        backgroundColor: selected ? acc.color : colors.groupedBackground,
                      }}>
                      <AccountLogo name={acc.name} icon={acc.icon} color={selected ? '#FFFFFF' : acc.color} size={20} borderRadius={10} />
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '600',
                          color: selected ? '#FFFFFF' : colors.label,
                        }}>
                        {acc.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {txType === 'transfer' ? (
                <>
                  <Text style={[type.caption, { marginTop: spacing.xs }]}>Vers le compte</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                    {accounts.map((acc) => {
                      const selected = toAccountId === acc.id;
                      return (
                        <Pressable
                          key={`to-${acc.id}`}
                          onPress={() => setToAccountId(acc.id)}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 6,
                            paddingHorizontal: 10,
                            paddingVertical: 6,
                            borderRadius: radius.full,
                            backgroundColor: selected ? acc.color : colors.groupedBackground,
                          }}>
                          <AccountLogo name={acc.name} icon={acc.icon} color={selected ? '#FFFFFF' : acc.color} size={20} borderRadius={10} />
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: '600',
                              color: selected ? '#FFFFFF' : colors.label,
                            }}>
                            {acc.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}
            </Card>

            {/* Reçu photo */}
            <Card style={{ gap: spacing.sm }}>
              <Text style={type.caption}>Ticket / reçu (optionnel)</Text>
              {receiptUri ? (
                <View style={{ gap: spacing.sm }}>
                  <Image
                    source={{ uri: receiptUri }}
                    contentFit="cover"
                    style={{
                      width: '100%',
                      height: 180,
                      borderRadius: radius.md,
                      backgroundColor: colors.groupedBackground,
                    }}
                  />
                  <Button
                    title="Retirer la photo"
                    variant="destructive"
                    size="sm"
                    icon="trash"
                    onPress={() => setReceiptUri(null)}
                  />
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <Button
                    title="Photo"
                    icon="camera.fill"
                    variant="secondary"
                    size="sm"
                    style={{ flex: 1 }}
                    onPress={() => pickReceipt(true)}
                  />
                  <Button
                    title="Galerie"
                    icon="photo.fill"
                    variant="secondary"
                    size="sm"
                    style={{ flex: 1 }}
                    onPress={() => pickReceipt(false)}
                  />
                </View>
              )}
            </Card>

            {errorMsg ? (
              <Text style={[type.subheadStrong, { color: brand.expense, textAlign: 'center' }]}>
                {errorMsg}
              </Text>
            ) : null}

            <Button
              title={editId ? 'Enregistrer les modifications' : 'Enregistrer'}
              icon="checkmark"
              size="lg"
              loading={saving}
              onPress={() => handleSave(false)}
            />

            {editId ? (
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Button
                  title="Dupliquer"
                  icon="doc.on.doc"
                  variant="secondary"
                  style={{ flex: 1 }}
                  onPress={() => handleSave(true)}
                />
                <Button
                  title="Supprimer"
                  icon="trash"
                  variant="destructive"
                  style={{ flex: 1 }}
                  onPress={handleDelete}
                />
              </View>
            ) : null}
          </ResponsiveContainer>
        </ScrollView>
      )}
    </>
  );
}
