import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';

import { AccountLogo } from '@/components/account-logo';
import { AmbientBackdrop } from '@/components/ambient-backdrop';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { ResponsiveContainer } from '@/components/responsive-container';
import { CURRENCY_LIST, GEMINI_MODELS, type CurrencyCode } from '@/constants';
import {
  exportBackupJson,
  exportTransactionsCsv,
  pickAndRestoreBackupJson,
  restoreBackupFromJson,
} from '@/db/backup';
import { loadDemoDataNow, resetAllData } from '@/db/client';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings, type ThemeMode } from '@/hooks/use-settings';
import { isBiometricAvailable } from '@/services/biometrics';
import { hasPinConfigured } from '@/services/pin-security';
import {
  scheduleDailyExpenseReminder,
  sendTestNotification,
} from '@/services/notifications';
import { clearGeminiApiKey, getGeminiApiKey, setGeminiApiKey } from '@/services/secure-keys';
import { testGeminiConnection } from '@/services/voice/gemini-provider';
import { colors, radius, spacing, type, useBrandColors, useResolvedColorScheme } from '@/theme';

export function SettingsScreen() {
  useResolvedColorScheme();
  const brand = useBrandColors();
  const [settings, updateSettings] = useSettings();
  const { accounts, refresh } = useFinanceData();

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [hasSavedKey, setHasSavedKey] = useState(false);
  const [testingKey, setTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [notifResult, setNotifResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [pinConfigured, setPinConfigured] = useState(false);
  const [restoreJson, setRestoreJson] = useState('');
  const [showRestore, setShowRestore] = useState(false);
  const [busyExport, setBusyExport] = useState(false);

  useEffect(() => {
    getGeminiApiKey().then((k) => {
      if (k) {
        setHasSavedKey(true);
        setApiKeyInput(k);
      }
    });
    isBiometricAvailable().then(setBioAvailable);
    hasPinConfigured().then(setPinConfigured);
  }, [settings.pinEnabled]);

  const handleTogglePin = (enabled: boolean) => {
    if (enabled) {
      router.push('/pin-setup?mode=enable');
    } else {
      router.push('/pin-setup?mode=disable');
    }
  };

  const handleToggleBiometric = (enabled: boolean) => {
    if (enabled && !pinConfigured) {
      router.push('/pin-setup?mode=enable&enableBiometric=1');
      return;
    }
    updateSettings({ biometricLock: enabled });
  };

  const handleToggleDailyReminder = async (enabled: boolean) => {
    const ok = await scheduleDailyExpenseReminder(
      enabled,
      settings.dailyReminderHour,
      settings.dailyReminderMinute
    );
    if (!ok && enabled) {
      setNotifResult({
        ok: false,
        message: 'Permission notifications refusée. Activez-la dans les réglages système.',
      });
      return;
    }
    updateSettings({ dailyReminderEnabled: enabled });
    setNotifResult(
      enabled
        ? {
            ok: true,
            message: `Rappel quotidien programmé à ${String(settings.dailyReminderHour).padStart(2, '0')}h${String(settings.dailyReminderMinute).padStart(2, '0')}.`,
          }
        : { ok: true, message: 'Rappel quotidien désactivé.' }
    );
  };

  const shiftReminderHour = async (delta: number) => {
    const nextHour = (settings.dailyReminderHour + delta + 24) % 24;
    updateSettings({ dailyReminderHour: nextHour });
    if (settings.dailyReminderEnabled) {
      await scheduleDailyExpenseReminder(true, nextHour, settings.dailyReminderMinute);
    }
  };

  const handleTestNotification = async () => {
    const res = await sendTestNotification();
    setNotifResult(res);
  };

  const handleSaveKey = async () => {
    await setGeminiApiKey(apiKeyInput);
    const trimmed = apiKeyInput.trim();
    setHasSavedKey(trimmed.length > 0);
    setTestResult(null);
    Alert.alert('Enregistré', trimmed ? 'Clé API stockée de façon sécurisée.' : 'Clé API effacée.');
  };

  const handleTestKey = async () => {
    const key = apiKeyInput.trim();
    if (!key) {
      setTestResult({ ok: false, message: 'Saisissez une clé API Gemini avant de tester.' });
      return;
    }
    setTestingKey(true);
    setTestResult(null);
    try {
      const res = await testGeminiConnection(key, settings.geminiModel);
      setTestResult(res);
      if (res.ok) {
        await setGeminiApiKey(key);
        setHasSavedKey(true);
      }
    } finally {
      setTestingKey(false);
    }
  };

  const handleClearKey = async () => {
    await clearGeminiApiKey();
    setApiKeyInput('');
    setHasSavedKey(false);
    setTestResult(null);
  };

  const handleExportCsv = async () => {
    setBusyExport(true);
    try {
      await exportTransactionsCsv();
    } catch (e) {
      Alert.alert('Erreur export CSV', e instanceof Error ? e.message : 'Échec');
    } finally {
      setBusyExport(false);
    }
  };

  const handleExportJson = async () => {
    setBusyExport(true);
    try {
      await exportBackupJson();
    } catch (e) {
      Alert.alert('Erreur sauvegarde JSON', e instanceof Error ? e.message : 'Échec');
    } finally {
      setBusyExport(false);
    }
  };

  const handlePickJson = async () => {
    try {
      const res = await pickAndRestoreBackupJson();
      if (!res) return;
      await refresh();
      Alert.alert('Restauration réussie', `${res.transactions} transactions restaurées.`);
    } catch (e) {
      Alert.alert('Import invalide', e instanceof Error ? e.message : 'Échec de l’import JSON.');
    }
  };

  const handleRestoreJson = async () => {
    try {
      const res = await restoreBackupFromJson(restoreJson);
      await refresh();
      setRestoreJson('');
      setShowRestore(false);
      Alert.alert('Restauration réussie', `${res.transactions} transactions restaurées.`);
    } catch (e) {
      Alert.alert(
        'JSON invalide',
        e instanceof Error ? e.message : 'Impossible de restaurer cette sauvegarde.'
      );
    }
  };

  const handleLoadDemo = () => {
    Alert.alert(
      'Charger des données de démo',
      'Ajoute des transactions, budgets, objectifs et règles récurrentes d’exemple en FCFA.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Charger',
          onPress: async () => {
            await loadDemoDataNow();
            await refresh();
            Alert.alert('Prêt', 'Les données de démonstration ont été ajoutées.');
          },
        },
      ]
    );
  };

  const handleResetAll = () => {
    Alert.alert(
      'Tout effacer ?',
      'Toutes vos transactions, budgets, objectifs, comptes et règles récurrentes seront supprimés.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Effacer tout',
          style: 'destructive',
          onPress: async () => {
            await resetAllData(settings.currency);
            await refresh();
            Alert.alert('Réinitialisé', 'L’application a été remise à zéro.');
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.groupedBackground }}>
      <AmbientBackdrop />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingVertical: spacing.md, paddingBottom: spacing.xxl + 24 }}>
        <ResponsiveContainer style={{ gap: spacing.md }}>
          {/* Apparence */}
          <Card style={{ gap: spacing.sm }}>
            <Text style={type.sectionTitle}>Apparence</Text>
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: colors.tertiarySurface,
                borderRadius: radius.md,
                padding: 3,
              }}>
              {(
                [
                  { id: 'light', label: 'Clair' },
                  { id: 'dark', label: 'Sombre' },
                  { id: 'system', label: 'Système' },
                ] as { id: ThemeMode; label: string }[]
              ).map((opt) => {
                const active = settings.themeMode === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => updateSettings({ themeMode: opt.id })}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: radius.sm + 1,
                      alignItems: 'center',
                      backgroundColor: active ? colors.secondarySurface : 'transparent',
                    }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: active ? colors.label : colors.secondaryLabel,
                      }}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {/* Profil & Sécurité */}
          <Card style={{ gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <AppIcon name="shield.fill" size={18} color={brand.primary} />
              <Text style={type.sectionTitle}>Profil & sécurité</Text>
            </View>
            <TextInput
              value={settings.userName}
              onChangeText={(v) => updateSettings({ userName: v })}
              placeholder="Votre prénom (affiché sur l’accueil)"
              placeholderTextColor={colors.tertiaryLabel}
              style={{
                backgroundColor: colors.groupedBackground,
                borderRadius: radius.md,
                paddingHorizontal: spacing.smd,
                paddingVertical: 10,
                color: colors.label,
                fontSize: 15,
              }}
            />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, paddingRight: spacing.sm }}>
                <Text style={type.bodyMedium}>Mode discret</Text>
                <Text style={type.caption}>Masquer les montants (•••••)</Text>
              </View>
              <Switch
                value={settings.privacyMode}
                onValueChange={(v) => updateSettings({ privacyMode: v })}
              />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, paddingRight: spacing.sm }}>
                <Text style={type.bodyMedium}>Code PIN (4 chiffres)</Text>
                <Text style={type.caption}>
                  {settings.pinEnabled && pinConfigured
                    ? 'Code PIN actif à l’ouverture'
                    : 'Protège l’accès à vos finances'}
                </Text>
              </View>
              <Switch
                value={settings.pinEnabled && pinConfigured}
                onValueChange={handleTogglePin}
              />
            </View>
            {settings.pinEnabled && pinConfigured ? (
              <Button
                title="Changer le code PIN"
                variant="secondary"
                size="sm"
                icon="lock.fill"
                onPress={() => router.push('/pin-setup?mode=change')}
              />
            ) : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, paddingRight: spacing.sm }}>
                <Text style={type.bodyMedium}>Verrouillage biométrique</Text>
                <Text style={type.caption}>
                  {bioAvailable
                    ? 'Face ID / Empreinte + code PIN de secours'
                    : 'Non disponible sur cet appareil (utilisez le code PIN)'}
                </Text>
              </View>
              <Switch
                disabled={!bioAvailable}
                value={settings.biometricLock && bioAvailable}
                onValueChange={handleToggleBiometric}
              />
            </View>
          </Card>

          {/* Notifications */}
          <Card style={{ gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <AppIcon name="bell.badge.fill" size={18} color={brand.primary} />
              <Text style={type.sectionTitle}>Notifications</Text>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, paddingRight: spacing.sm }}>
                <Text style={type.bodyMedium}>Rappel quotidien</Text>
                <Text style={type.caption}>Vous invite à noter vos dépenses du jour</Text>
              </View>
              <Switch
                value={settings.dailyReminderEnabled}
                onValueChange={handleToggleDailyReminder}
              />
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={type.subhead}>Heure du rappel</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Pressable
                  onPress={() => shiftReminderHour(-1)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: radius.full,
                    backgroundColor: colors.tertiarySurface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={{ fontSize: 18, color: colors.label }}>−</Text>
                </Pressable>
                <Text style={[type.subheadStrong, { fontVariant: ['tabular-nums'], minWidth: 54, textAlign: 'center' }]}>
                  {String(settings.dailyReminderHour).padStart(2, '0')}h
                  {String(settings.dailyReminderMinute).padStart(2, '0')}
                </Text>
                <Pressable
                  onPress={() => shiftReminderHour(1)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: radius.full,
                    backgroundColor: colors.tertiarySurface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={{ fontSize: 18, color: colors.label }}>+</Text>
                </Pressable>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1, paddingRight: spacing.sm }}>
                <Text style={type.bodyMedium}>Alertes budget (80 % / 100 %)</Text>
                <Text style={type.caption}>Notification immédiate lors d’un dépassement</Text>
              </View>
              <Switch
                value={settings.budgetAlertsEnabled}
                onValueChange={(v) => updateSettings({ budgetAlertsEnabled: v })}
              />
            </View>

            <Button
              title="Tester une notification"
              icon="bell.fill"
              variant="secondary"
              size="sm"
              onPress={handleTestNotification}
            />
            {notifResult ? (
              <Text
                selectable
                style={[
                  type.caption,
                  { color: notifResult.ok ? brand.income : brand.expense, fontWeight: '600' },
                ]}>
                {notifResult.message}
              </Text>
            ) : null}
          </Card>

          {/* Devise */}
          <Card style={{ gap: spacing.sm }}>
            <Text style={type.sectionTitle}>Devise principale</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {CURRENCY_LIST.map((cur) => {
                const active = settings.currency === cur.code;
                return (
                  <Pressable
                    key={cur.code}
                    onPress={() => updateSettings({ currency: cur.code as CurrencyCode })}
                    style={{
                      paddingHorizontal: spacing.smd,
                      paddingVertical: 8,
                      borderRadius: radius.md,
                      borderCurve: 'continuous',
                      backgroundColor: active ? brand.primary : colors.groupedBackground,
                    }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: active ? brand.primaryText : colors.label,
                      }}>
                      {cur.code} ({cur.symbol})
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          {/* Compte par défaut */}
          {accounts.length > 0 ? (
            <Card style={{ gap: spacing.sm }}>
              <Text style={type.sectionTitle}>Compte par défaut</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                {accounts.map((acc) => {
                  const active =
                    settings.defaultAccountId === acc.id ||
                    (!settings.defaultAccountId && accounts[0].id === acc.id);
                  return (
                    <Pressable
                      key={acc.id}
                      onPress={() => updateSettings({ defaultAccountId: acc.id })}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: radius.md,
                        borderCurve: 'continuous',
                        backgroundColor: active ? acc.color : colors.groupedBackground,
                      }}>
                      <AccountLogo name={acc.name} icon={acc.icon} color={active ? '#FFFFFF' : acc.color} size={20} borderRadius={6} />
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: '600',
                          color: active ? '#FFFFFF' : colors.label,
                        }}>
                        {acc.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </Card>
          ) : null}

          {/* Voix & IA Gemini */}
          <Card style={{ gap: spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
              <AppIcon name="sparkles" size={18} color={brand.primary} />
              <Text style={type.sectionTitle}>Voix & IA (Gemini)</Text>
            </View>
            <Text style={type.caption}>
              Stockée localement de façon chiffrée (expo-secure-store). Sans clé, le parseur local français reste disponible hors-ligne.
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing.xs }}>
              {(
                [
                  { id: 'auto', label: 'Auto (IA + secours)' },
                  { id: 'local', label: 'Local uniquement' },
                ] as const
              ).map((m) => {
                const active = settings.voiceMode === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => updateSettings({ voiceMode: m.id })}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      borderRadius: radius.md,
                      alignItems: 'center',
                      backgroundColor: active ? brand.primary : colors.groupedBackground,
                    }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '600',
                        color: active ? brand.primaryText : colors.label,
                      }}>
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
              {GEMINI_MODELS.map((m) => {
                const active = settings.geminiModel === m.id;
                return (
                  <Pressable
                    key={m.id}
                    onPress={() => updateSettings({ geminiModel: m.id })}
                    style={{
                      paddingHorizontal: spacing.smd,
                      paddingVertical: 7,
                      borderRadius: radius.md,
                      backgroundColor: active ? brand.primarySoft : colors.groupedBackground,
                    }}>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: active ? brand.primary : colors.secondaryLabel,
                      }}>
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={apiKeyInput}
              onChangeText={setApiKeyInput}
              placeholder="AIza..."
              placeholderTextColor={colors.tertiaryLabel}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              style={{
                backgroundColor: colors.groupedBackground,
                borderRadius: radius.md,
                paddingHorizontal: spacing.smd,
                paddingVertical: 12,
                color: colors.label,
                fontSize: 15,
              }}
            />
            <View style={{ flexDirection: 'row', gap: spacing.xs }}>
              <Button title="Enregistrer" size="sm" style={{ flex: 1 }} onPress={handleSaveKey} />
              <Button
                title="Tester"
                size="sm"
                variant="secondary"
                loading={testingKey}
                style={{ flex: 1 }}
                onPress={handleTestKey}
              />
              {hasSavedKey ? (
                <Button title="Effacer" size="sm" variant="destructive" onPress={handleClearKey} />
              ) : null}
            </View>
            {testResult ? (
              <Text
                selectable
                style={[
                  type.caption,
                  { color: testResult.ok ? brand.income : brand.expense, fontWeight: '600' },
                ]}>
                {testResult.message}
              </Text>
            ) : null}
          </Card>

          {/* Catégories */}
          <Pressable onPress={() => router.push('/categories')}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.smd }}>
              <AppIcon name="tag.fill" size={20} color={brand.primary} />
              <View style={{ flex: 1 }}>
                <Text style={type.bodyMedium}>Catégories personnalisées</Text>
                <Text style={type.caption}>Ajouter ou supprimer des catégories</Text>
              </View>
              <AppIcon name="chevron.right" size={14} color={colors.tertiaryLabel} />
            </Card>
          </Pressable>

          {/* Export & Sauvegarde */}
          <Card style={{ gap: spacing.sm }}>
            <Text style={type.sectionTitle}>Export & sauvegarde</Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button
                title="Export CSV"
                icon="square.and.arrow.up"
                variant="secondary"
                loading={busyExport}
                style={{ flex: 1 }}
                onPress={handleExportCsv}
              />
              <Button
                title="Sauvegarde JSON"
                icon="square.and.arrow.down"
                variant="secondary"
                loading={busyExport}
                style={{ flex: 1 }}
                onPress={handleExportJson}
              />
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button
                title="Importer un fichier JSON"
                variant="secondary"
                size="sm"
                style={{ flex: 1 }}
                onPress={handlePickJson}
              />
              <Button
                title={showRestore ? 'Masquer' : 'Coller JSON'}
                variant="ghost"
                size="sm"
                onPress={() => setShowRestore((v) => !v)}
              />
            </View>
            {showRestore ? (
              <View style={{ gap: spacing.sm }}>
                <TextInput
                  value={restoreJson}
                  onChangeText={setRestoreJson}
                  placeholder="Collez ici le contenu du fichier kauri-sauvegarde.json"
                  placeholderTextColor={colors.tertiaryLabel}
                  multiline
                  style={{
                    minHeight: 90,
                    backgroundColor: colors.groupedBackground,
                    borderRadius: radius.md,
                    padding: spacing.sm,
                    color: colors.label,
                    fontSize: 13,
                    textAlignVertical: 'top',
                  }}
                />
                <Button
                  title="Restaurer maintenant"
                  variant="primary"
                  disabled={!restoreJson.trim()}
                  onPress={handleRestoreJson}
                />
              </View>
            ) : null}
          </Card>

          {/* Maintenance */}
          <Card style={{ gap: spacing.sm }}>
            <Text style={type.sectionTitle}>Maintenance</Text>
            <Button title="Charger des données de démo" variant="secondary" onPress={handleLoadDemo} />
            <Button title="Revoir l’écran d’accueil" variant="ghost" size="sm" onPress={() => updateSettings({ onboardingDone: false })} />
            <Button
              title="Réinitialiser toutes les données"
              variant="destructive"
              onPress={handleResetAll}
            />
          </Card>
        </ResponsiveContainer>
      </ScrollView>
    </View>
  );
}
