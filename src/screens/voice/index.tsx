import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { AccountLogo } from '@/components/account-logo';
import { AdaptiveGlass } from '@/components/adaptive-glass';
import { AmbientBackdrop } from '@/components/ambient-backdrop';
import { AppIcon } from '@/components/app-icon';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { FadeInSection } from '@/components/fade-in-section';
import { ResponsiveContainer } from '@/components/responsive-container';
import { ScalePressable } from '@/components/scale-pressable';
import { createTransactionsBatch } from '@/db/repositories/transactions-repo';
import { useFinanceData } from '@/hooks/use-finance-data';
import { useSettings } from '@/hooks/use-settings';
import { useVoiceRecorder } from '@/hooks/use-voice-recorder';
import { getGeminiApiKey } from '@/services/secure-keys';
import { processVoiceAudio, processVoiceText } from '@/services/voice/orchestrator';
import type { ParsedTransactionDraft, TransactionKind } from '@/services/voice/types';
import { colors, radius, spacing, type, useBrandColors } from '@/theme';
import { formatMoney, toMinorUnits } from '@/utils/currency';
import { formatShortDate } from '@/utils/date';

const QUICK_EXAMPLES = [
  '2 500 taxi en espèces',
  'Hier 15 000 courses marché avec Wave',
  'Reçu salaire 350 000 banque',
];

function formatDuration(ms: number): string {
  const secs = Math.floor(ms / 1000);
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function VoiceScreen() {
  const brand = useBrandColors();
  const reduced = useReducedMotion();
  const [settings] = useSettings();
  const { accounts, categories, refresh } = useFinanceData();
  const recorder = useVoiceRecorder();
  const pulseScale = useSharedValue(1);
  const pulseOpacity = useSharedValue(0);

  useEffect(() => {
    if (recorder.isRecording && !reduced) {
      pulseScale.set(
        withRepeat(
          withTiming(1.36, { duration: 1100, easing: Easing.out(Easing.ease), reduceMotion: ReduceMotion.System }),
          -1,
          false
        )
      );
      pulseOpacity.set(
        withRepeat(
          withTiming(0, { duration: 1100, easing: Easing.out(Easing.ease), reduceMotion: ReduceMotion.System }),
          -1,
          false
        )
      );
    } else {
      pulseScale.set(1);
      pulseOpacity.set(0);
    }
  }, [pulseOpacity, pulseScale, recorder.isRecording, reduced]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.get() }],
    opacity: recorder.isRecording ? Math.max(0.05, pulseOpacity.get() + 0.4) : 0,
  }));

  const [hasApiKey, setHasApiKey] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [source, setSource] = useState<'voice_ai' | 'voice_local'>('voice_local');
  const [drafts, setDrafts] = useState<ParsedTransactionDraft[]>([]);

  useEffect(() => {
    getGeminiApiKey().then((k) => setHasApiKey(!!k));
  }, []);

  const parseContext = {
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      kind: c.kind,
      keywords: c.keywords,
    })),
    accounts: accounts.map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
    })),
    defaultAccountId: settings.defaultAccountId ?? accounts[0]?.id ?? null,
    currency: settings.currency,
  };

  const handleMicPress = async () => {
    if (process.env.EXPO_OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }

    if (!recorder.isRecording) {
      setStatusMessage(null);
      await recorder.start();
      return;
    }

    const uri = await recorder.stop();
    if (!uri) return;

    setProcessing(true);
    setStatusMessage('Analyse de votre note vocale…');
    try {
      const outcome = await processVoiceAudio({
        audioUri: uri,
        voiceMode: settings.voiceMode,
        geminiModel: settings.geminiModel,
        ctx: parseContext,
      });

      if (outcome.ok && outcome.result) {
        setTranscript(outcome.result.transcript);
        setSource(outcome.result.source);
        setDrafts(outcome.result.drafts);
        setStatusMessage(outcome.result.warnings.join(' ') || null);
        if (process.env.EXPO_OS === 'ios') {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
      } else {
        setStatusMessage(outcome.reason ?? 'Impossible d’analyser l’audio.');
      }
    } finally {
      setProcessing(false);
    }
  };

  const handleAnalyzeText = (overrideText?: string) => {
    const raw = (overrideText ?? textInput).trim();
    if (!raw) return;
    const res = processVoiceText(raw, parseContext);
    setTranscript(res.transcript);
    setSource('voice_local');
    setDrafts(res.drafts);
    setStatusMessage(res.warnings.join(' ') || null);
    if (res.drafts.length > 0 && process.env.EXPO_OS === 'ios') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const updateDraft = (id: string, patch: Partial<ParsedTransactionDraft>) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSaveAll = async () => {
    if (drafts.length === 0) return;
    const invalid = drafts.find((d) => !d.amount || d.amount <= 0 || !d.accountId);
    if (invalid) {
      Alert.alert('Champs incomplets', 'Chaque transaction doit avoir un montant et un compte.');
      return;
    }

    setSaving(true);
    try {
      await createTransactionsBatch(
        drafts.map((d) => ({
          type: d.type,
          amount: toMinorUnits(d.amount, settings.currency),
          description: d.description.trim() || 'Dépense vocale',
          categoryId: d.type === 'transfer' ? null : d.categoryId,
          accountId: d.accountId!,
          toAccountId: d.type === 'transfer' ? d.toAccountId : null,
          occurredAt: d.occurredAt,
          source,
          rawTranscript: transcript,
        }))
      );
      await refresh({ checkBudgetAlerts: drafts.some((d) => d.type === 'expense') });
      if (process.env.EXPO_OS === 'ios') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      router.back();
    } catch (err) {
      Alert.alert(
        'Erreur d’enregistrement',
        err instanceof Error ? err.message : 'Impossible d’enregistrer les opérations.'
      );
    } finally {
      setSaving(false);
    }
  };

  const aiReady = settings.voiceMode === 'auto' && hasApiKey;

  return (
    <View style={{ flex: 1, backgroundColor: colors.groupedBackground }}>
      <AmbientBackdrop />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingVertical: spacing.md, paddingBottom: spacing.xxl + 24 }}>
        <ResponsiveContainer style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: spacing.smd,
                paddingVertical: 6,
                borderRadius: radius.full,
                backgroundColor: aiReady ? brand.primarySoft : colors.tertiarySurface,
              }}>
              <AppIcon
                name={aiReady ? 'sparkles' : 'mic.fill'}
                size={14}
                color={aiReady ? brand.primary : colors.secondaryLabel}
              />
              <Text
                style={[
                  type.caption,
                  { fontWeight: '600', color: aiReady ? brand.primary : colors.secondaryLabel },
                ]}>
                {aiReady ? 'Mode IA Gemini actif' : 'Mode local hors-ligne'}
              </Text>
            </View>
            <Pressable onPress={() => router.push('/settings')}>
              <Text style={[type.subheadStrong, { color: brand.primary }]}>Configurer</Text>
            </Pressable>
          </View>

          <FadeInSection delay={40}>
            <AdaptiveGlass
              cornerRadius={radius.xl}
              style={{ alignItems: 'center', gap: spacing.smd, paddingVertical: spacing.lg, paddingHorizontal: spacing.md }}>
              <View style={{ width: 120, height: 120, alignItems: 'center', justifyContent: 'center' }}>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    {
                      position: 'absolute',
                      width: 96,
                      height: 96,
                      borderRadius: radius.full,
                      backgroundColor: brand.expense,
                    },
                    pulseStyle,
                  ]}
                />
                <ScalePressable
                  haptic
                  accessibilityLabel={recorder.isRecording ? 'Arrêter' : 'Parler'}
                  disabled={processing}
                  onPress={handleMicPress}
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: radius.full,
                    backgroundColor: recorder.isRecording ? brand.expense : brand.primary,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: processing ? 0.55 : 1,
                    transform: [{ scale: recorder.isRecording ? 1.05 : 1 }],
                  }}>
                  {processing ? (
                    <ActivityIndicator color="#FFFFFF" size="large" />
                  ) : (
                    <AppIcon
                      name={recorder.isRecording ? 'stop.fill' : 'mic.fill'}
                      size={38}
                      color="#FFFFFF"
                    />
                  )}
                </ScalePressable>
              </View>

            <Text style={[type.sectionTitle, { textAlign: 'center' }]}>
              {processing
                ? 'Analyse en cours…'
                : recorder.isRecording
                  ? `Écoute… ${formatDuration(recorder.durationMillis)}`
                  : 'Appuyez pour parler'}
            </Text>

            <Text style={[type.subhead, { textAlign: 'center', maxWidth: 300 }]}>
              {aiReady
                ? 'Parlez naturellement : vous pouvez citer plusieurs dépenses dans une même phrase.'
                : 'Ajoutez une clé Gemini dans Réglages pour l’audio IA, ou dictez/écrivez ci-dessous.'}
            </Text>

            {recorder.error ? (
              <Text style={[type.caption, { color: brand.expense, textAlign: 'center' }]}>
                {recorder.error}
              </Text>
            ) : null}
          </AdaptiveGlass>
          </FadeInSection>

          <Card style={{ gap: spacing.sm }}>
            <Text style={type.subheadStrong}>Écrire ou dicter via le clavier</Text>
            <TextInput
              value={textInput}
              onChangeText={setTextInput}
              placeholder="Ex : Hier payé 3 500 taxi en espèces et 12 000 courses Wave"
              placeholderTextColor={colors.tertiaryLabel}
              multiline
              returnKeyType="done"
              style={{
                minHeight: 74,
                borderRadius: radius.md,
                borderCurve: 'continuous',
                backgroundColor: colors.groupedBackground,
                padding: spacing.smd,
                fontSize: 15,
                color: colors.label,
                textAlignVertical: 'top',
              }}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {QUICK_EXAMPLES.map((ex) => (
                <Pressable
                  key={ex}
                  onPress={() => {
                    setTextInput(ex);
                    handleAnalyzeText(ex);
                  }}
                  style={{
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 6,
                    borderRadius: radius.full,
                    backgroundColor: colors.tertiarySurface,
                  }}>
                  <Text style={type.caption}>{ex}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Button
              title="Analyser le texte"
              icon="sparkles"
              variant="secondary"
              disabled={!textInput.trim()}
              onPress={() => handleAnalyzeText()}
            />
          </Card>

          {statusMessage ? (
            <View
              style={{
                flexDirection: 'row',
                gap: spacing.sm,
                padding: spacing.smd,
                borderRadius: radius.md,
                borderCurve: 'continuous',
                backgroundColor: brand.warningSoft,
              }}>
              <AppIcon name="info.circle.fill" size={16} color={brand.warning} />
              <Text style={[type.caption, { flex: 1, color: colors.label }]}>{statusMessage}</Text>
            </View>
          ) : null}

          {drafts.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              <Text style={type.sectionTitle}>Opérations détectées ({drafts.length})</Text>
              {transcript ? (
                <Text style={[type.caption, { fontStyle: 'italic' }]}>« {transcript} »</Text>
              ) : null}

              {drafts.map((d) => {
                const availCats = categories.filter(
                  (c) => c.kind === (d.type === 'income' ? 'income' : 'expense')
                );
                return (
                  <Card key={d.id} style={{ gap: spacing.sm }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        {(['expense', 'income', 'transfer'] as TransactionKind[]).map((kind) => {
                          const active = d.type === kind;
                          return (
                            <Pressable
                              key={kind}
                              onPress={() => updateDraft(d.id, { type: kind, categoryId: null })}
                              style={{
                                paddingHorizontal: 10,
                                paddingVertical: 5,
                                borderRadius: radius.full,
                                backgroundColor: active ? brand.primary : colors.tertiarySurface,
                              }}>
                              <Text
                                style={{
                                  fontSize: 12,
                                  fontWeight: '600',
                                  color: active ? brand.primaryText : colors.secondaryLabel,
                                }}>
                                {kind === 'expense'
                                  ? 'Dépense'
                                  : kind === 'income'
                                    ? 'Revenu'
                                    : 'Virement'}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                      <Pressable onPress={() => removeDraft(d.id)} style={{ padding: 4 }}>
                        <AppIcon name="trash" size={16} color={brand.expense} />
                      </Pressable>
                    </View>

                    <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                      <TextInput
                        value={d.description}
                        onChangeText={(v) => updateDraft(d.id, { description: v })}
                        placeholder="Libellé"
                        placeholderTextColor={colors.tertiaryLabel}
                        style={{
                          flex: 1,
                          backgroundColor: colors.groupedBackground,
                          borderRadius: radius.sm,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: 10,
                          color: colors.label,
                          fontSize: 15,
                        }}
                      />
                      <TextInput
                        value={String(d.amount)}
                        keyboardType="numeric"
                        onChangeText={(v) => {
                          const n = Number(v.replace(/[^\d.]/g, ''));
                          updateDraft(d.id, { amount: Number.isFinite(n) ? n : 0 });
                        }}
                        placeholder="Montant"
                        placeholderTextColor={colors.tertiaryLabel}
                        style={{
                          width: 112,
                          backgroundColor: colors.groupedBackground,
                          borderRadius: radius.sm,
                          paddingHorizontal: spacing.sm,
                          paddingVertical: 10,
                          color: colors.label,
                          fontSize: 15,
                          fontWeight: '700',
                          fontVariant: ['tabular-nums'],
                          textAlign: 'right',
                        }}
                      />
                    </View>

                    {d.type !== 'transfer' ? (
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                        {availCats.map((cat) => {
                          const selected = d.categoryId === cat.id;
                          return (
                            <Pressable
                              key={cat.id}
                              onPress={() => updateDraft(d.id, { categoryId: cat.id })}
                              style={{
                                paddingHorizontal: 10,
                                paddingVertical: 6,
                                borderRadius: radius.full,
                                backgroundColor: selected ? cat.color : colors.groupedBackground,
                              }}>
                              <Text
                                style={{
                                  fontSize: 12,
                                  fontWeight: '600',
                                  color: selected ? '#FFFFFF' : colors.secondaryLabel,
                                }}>
                                {cat.name}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                    ) : null}

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                      {accounts.map((acc) => {
                        const selected = d.accountId === acc.id;
                        return (
                          <Pressable
                            key={acc.id}
                            onPress={() => updateDraft(d.id, { accountId: acc.id })}
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 6,
                              paddingHorizontal: 9,
                              paddingVertical: 5,
                              borderRadius: radius.full,
                              backgroundColor: selected ? acc.color : colors.groupedBackground,
                            }}>
                            <AccountLogo name={acc.name} icon={acc.icon} color={selected ? '#FFFFFF' : acc.color} size={18} borderRadius={9} />
                            <Text
                              style={{
                                fontSize: 12,
                                fontWeight: '600',
                                color: selected ? '#FFFFFF' : colors.secondaryLabel,
                              }}>
                              {acc.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>

                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={type.caption}>Date : {formatShortDate(d.occurredAt)}</Text>
                      <Text style={[type.caption, { fontWeight: '600', fontVariant: ['tabular-nums'] }]}>
                        {formatMoney(toMinorUnits(d.amount, settings.currency), settings.currency)}
                      </Text>
                    </View>
                  </Card>
                );
              })}

              <Button
                title={`Enregistrer (${drafts.length})`}
                icon="checkmark.circle.fill"
                size="lg"
                loading={saving}
                onPress={handleSaveAll}
              />
            </View>
          ) : null}
        </ResponsiveContainer>
      </ScrollView>
    </View>
  );
}
