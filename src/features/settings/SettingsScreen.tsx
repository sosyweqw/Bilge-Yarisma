import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TextInputField } from '@/components/ui/TextInputField';
import { DisclaimerBanner, SectionHeader, StatusIndicator } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useHealthCheckMutation } from '@/hooks/useQueries';
import { triggerLightHaptic, triggerSuccessHaptic, triggerWarningHaptic } from '@/utils/haptics';
import { UserRole } from '@/types';

const ROLE_LABELS: Array<{ id: UserRole; label: string }> = [
  { id: 'kiraci', label: 'Kiracı' },
  { id: 'ev_sahibi', label: 'Ev Sahibi' },
  { id: 'sozlesme_oncesi', label: 'Hazırlık' },
];

export function SettingsScreen() {
  const router = useRouter();
  const { colors, typography, radius, isDark } = useTheme();
  const setTheme = useAppStore((s) => s.setTheme);
  const userRole = useAppStore((s) => s.userRole);
  const setUserRole = useAppStore((s) => s.setUserRole);
  const apiBaseUrl = useAppStore((s) => s.apiBaseUrl);
  const setApiBaseUrl = useAppStore((s) => s.setApiBaseUrl);
  const mockMode = useAppStore((s) => s.mockMode);
  const setMockMode = useAppStore((s) => s.setMockMode);
  const backendStatus = useAppStore((s) => s.backendStatus);
  const resetOnboarding = useAppStore((s) => s.resetOnboarding);
  const clearAllAppData = useAppStore((s) => s.clearAllAppData);
  const clearAllHistory = useHistoryStore((s) => s.clearAllHistory);

  const healthMutation = useHealthCheckMutation();
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSaveAndTest = async () => {
    setStatusNote(null);
    await setApiBaseUrl(urlInput);
    try {
      await healthMutation.mutateAsync();
      triggerSuccessHaptic();
      setStatusNote(
        mockMode
          ? 'Adres kaydedildi. Canlı test için Örnek Mod’u kapatın.'
          : 'Backend bağlantısı doğrulandı.'
      );
    } catch {
      triggerWarningHaptic();
      setStatusNote('Bağlantı testi başarısız oldu.');
    }
  };

  const handleDeleteAll = async () => {
    await clearAllHistory();
    await clearAllAppData();
    setConfirmClear(false);
    setUrlInput('');
    triggerWarningHaptic();
    router.replace('/onboarding');
  };

  const statusTone =
    backendStatus.state === 'connected'
      ? 'success'
      : backendStatus.state === 'mock'
      ? 'warning'
      : backendStatus.state === 'error'
      ? 'danger'
      : 'neutral';

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar title="Ayarlar" subtitle="Bağlantı, görünüm, gizlilik ve yasal bilgiler" />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Backend Status */}
        <SectionHeader title="Backend Bağlantısı" />
        <Card>
          <View style={styles.between}>
            <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
              Bağlantı Durumu
            </Text>
            <StatusIndicator
              label={
                backendStatus.state === 'connected'
                  ? 'Bağlı'
                  : backendStatus.state === 'mock'
                  ? 'Örnek Mod'
                  : backendStatus.state === 'error'
                  ? 'Hata'
                  : backendStatus.state === 'checking'
                  ? 'Kontrol ediliyor'
                  : 'Yapılandırılmadı'
              }
              tone={statusTone}
            />
          </View>
          <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
            {backendStatus.message}
            {backendStatus.latencyMs !== undefined ? ` · ${backendStatus.latencyMs} ms` : ''}
          </Text>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.between}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                Açık Örnek Mod
              </Text>
              <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 2 }]}>
                Canlı FastAPI / BİLGE sunucusu bağlı değilken önizleme verisiyle çalıştırır.
              </Text>
            </View>
            <Switch
              value={mockMode}
              onValueChange={(v) => {
                triggerLightHaptic();
                setMockMode(v);
              }}
              trackColor={{ false: colors.borderStrong, true: colors.accent }}
              thumbColor={colors.textInverse}
              accessibilityLabel="Örnek modu aç veya kapat"
            />
          </View>

          <TextInputField
            label="API_BASE_URL"
            value={urlInput}
            onChangeText={setUrlInput}
            placeholder="https://api.ornekdomain.tr"
            autoCapitalize="none"
            autoCorrect={false}
            helperText={
              Platform.OS === 'web'
                ? 'Web önizlemesinde localStorage’da saklanır. Android/iOS’ta Expo Secure Store kullanılır.'
                : 'Cihazınızda Expo Secure Store ile güvenli şekilde saklanır.'
            }
            containerStyle={{ marginTop: 14 }}
          />

          <Button
            title={healthMutation.isPending ? 'Test ediliyor…' : 'Kaydet ve Bağlantıyı Test Et'}
            variant="secondary"
            size="sm"
            loading={healthMutation.isPending}
            onPress={() => void handleSaveAndTest()}
            fullWidth
            style={{ marginTop: 12 }}
          />

          {statusNote ? (
            <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 8 }]}>
              {statusNote}
            </Text>
          ) : null}
        </Card>

        {/* Appearance & Profile */}
        <View style={{ marginTop: 24 }}>
          <SectionHeader title="Görünüm ve Kullanım Profili" />
          <Card>
            <View style={styles.between}>
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                  Koyu Tema
                </Text>
                <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 2 }]}>
                  Varsayılan koyu siyah / kömür tasarım
                </Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={(v) => {
                  triggerLightHaptic();
                  setTheme(v ? 'dark' : 'light');
                }}
                trackColor={{ false: colors.borderStrong, true: colors.accent }}
                thumbColor={colors.textInverse}
                accessibilityLabel="Koyu temayı aç veya kapat"
              />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <Text style={[typography.bodySmMedium, { color: colors.textPrimary, marginBottom: 8 }]}>
              Rol Seçimi
            </Text>
            <View style={styles.roleRow}>
              {ROLE_LABELS.map((r) => {
                const active = userRole === r.id;
                return (
                  <Pressable
                    key={r.id}
                    accessibilityRole="button"
                    onPress={() => {
                      triggerLightHaptic();
                      setUserRole(r.id);
                    }}
                    style={[
                      styles.roleBtn,
                      {
                        backgroundColor: active ? colors.accentSoft : colors.surfaceElevated,
                        borderColor: active ? colors.accent : colors.border,
                        borderRadius: radius.md,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.captionMedium,
                        { color: active ? colors.textPrimary : colors.textSecondary },
                      ]}
                    >
                      {r.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        </View>

        {/* Privacy & Data */}
        <View style={{ marginTop: 24 }}>
          <SectionHeader title="Gizlilik ve Veri Yönetimi" />
          <Card>
            <Text style={[typography.bodySm, { color: colors.textSecondary }]}>
              • Mobil uygulama içinde hiçbir model API anahtarı veya sunucu sırrı tutulmaz.
            </Text>
            <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6 }]}>
              • Sözleşme metinlerindeki TC Kimlik No, IBAN, telefon, e-posta ve etiketli adresler
              gönderim öncesi cihazda maskelenir.
            </Text>
            <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6 }]}>
              • Hassas ayar değerleri Android ve iOS cihazlarda Expo Secure Store’da saklanır.
            </Text>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            {!confirmClear ? (
              <View style={{ gap: 10 }}>
                <Button
                  title="Tanıtım Ekranını Yeniden Göster"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    resetOnboarding();
                    router.replace('/onboarding');
                  }}
                />
                <Button
                  title="Tüm Yerel Verileri Sil"
                  variant="danger"
                  size="sm"
                  icon={<Feather name="trash-2" size={14} color={colors.danger} />}
                  onPress={() => setConfirmClear(true)}
                />
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                <Text style={[typography.bodySmMedium, { color: colors.danger }]}>
                  Tüm sorular, analizler, hesaplamalar, taslaklar ve kayıtlı API adresi silinecek.
                  Onaylıyor musunuz?
                </Text>
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button
                    title="Vazgeç"
                    variant="secondary"
                    size="sm"
                    onPress={() => setConfirmClear(false)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Evet, Sil"
                    variant="danger"
                    size="sm"
                    onPress={() => void handleDeleteAll()}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            )}
          </Card>
        </View>

        {/* About */}
        <View style={{ marginTop: 24 }}>
          <SectionHeader title="Hakkında" />
          <Card>
            <Text style={[typography.h3, { color: colors.textPrimary }]}>KiraBilge</Text>
            <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 2 }]}>
              Sürüm 1.0.0 · Ulusal BİLGE Yarışmaları 2027 projesi
            </Text>
            <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 8 }]}>
              Türkiye’de konut kira hukuku konusunda kiracı ve ev sahiplerine sade, kaynaklı ve
              güvenli bilgilendirme sunmak amacıyla geliştirilen Expo / React Native istemcisidir.
            </Text>
          </Card>
        </View>

        <View style={{ marginTop: 20 }}>
          <DisclaimerBanner />
        </View>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 32,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleBtn: {
    flex: 1,
    borderWidth: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
