import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TextInputField } from '@/components/ui/TextInputField';
import { ThemeSwitch } from '@/components/ui/ThemeSwitch';
import { RoleTransitionOverlay } from '@/components/ui/RoleTransitionOverlay';
import {
  DisclaimerBanner,
  HairlineDivider,
  SectionHeader,
  StatusIndicator,
} from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useHealthCheckMutation } from '@/hooks/useQueries';
import { COLOR_PALETTES, motion, PaletteId, ThemeMode } from '@/theme/tokens';
import { formatPhoneTR } from '@/utils/authUtils';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/utils/haptics';
import { UserRole } from '@/types';

const ROLE_LABELS: Array<{ id: UserRole; label: string }> = [
  { id: 'kiraci', label: 'Kiracı' },
  { id: 'ev_sahibi', label: 'Ev sahibi' },
  { id: 'sozlesme_oncesi', label: 'Hazırlık' },
];

const QUICK_CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya'];

export function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, typography, radius, sizes, isDark, palette } = useTheme();

  const setTheme = useAppStore((s) => s.setTheme);
  const setPalette = useAppStore((s) => s.setPalette);
  const userRole = useAppStore((s) => s.userRole);
  const setUserRole = useAppStore((s) => s.setUserRole);
  const userCity = useAppStore((s) => s.userCity);
  const setUserCity = useAppStore((s) => s.setUserCity);
  const apiBaseUrl = useAppStore((s) => s.apiBaseUrl);
  const setApiBaseUrl = useAppStore((s) => s.setApiBaseUrl);
  const mockMode = useAppStore((s) => s.mockMode);
  const setMockMode = useAppStore((s) => s.setMockMode);
  const backendStatus = useAppStore((s) => s.backendStatus);
  const resetOnboarding = useAppStore((s) => s.resetOnboarding);
  const clearAllAppData = useAppStore((s) => s.clearAllAppData);
  const clearAllHistory = useHistoryStore((s) => s.clearAllHistory);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const clearAuthData = useAuthStore((s) => s.clearAuthData);

  const healthMutation = useHealthCheckMutation();
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [cityInput, setCityInput] = useState(userCity);
  const [showDeveloper, setShowDeveloper] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [switchingRole, setSwitchingRole] = useState<UserRole | null>(null);

  const handleSelectPalette = (id: PaletteId) => {
    triggerSelectionHaptic();
    setPalette(id);
  };

  const handleSelectMode = (next: ThemeMode) => {
    triggerSelectionHaptic();
    setTheme(next);
  };

  const handleSaveAndTest = async () => {
    setStatusNote(null);
    await setApiBaseUrl(urlInput);
    try {
      await healthMutation.mutateAsync();
      triggerSuccessHaptic();
      setStatusNote(
        mockMode
          ? 'Adres kaydedildi. Canlı bağlantı için Örnek Mod’u kapatın.'
          : 'Sunucu bağlantısı doğrulandı.'
      );
    } catch {
      triggerWarningHaptic();
      setStatusNote('Bağlantı kurulamadı. Adresi kontrol edin.');
    }
  };

  const handleLogout = async () => {
    await logout();
    triggerLightHaptic();
  };

  const handleDeleteAll = async () => {
    await clearAllHistory();
    await clearAuthData();
    await clearAllAppData();
    setConfirmClear(false);
    setUrlInput('');
    setCityInput('İstanbul');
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

  const initials = user?.email ? user.email.slice(0, 2).toUpperCase() : null;

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar title="Ayarlar" subtitle="Hesap, görünüm ve tercihleriniz" />
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: sizes.tabBarBottomClearance + Math.max(insets.bottom, 0) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Hesabım */}
        <Animated.View entering={FadeInDown.duration(motion.normalMs).easing(Easing.out(Easing.cubic))}>
          <SectionHeader title="Hesabım" />
          {user ? (
            <Card>
              <View style={styles.accountRow}>
                <View
                  style={[
                    styles.avatarBox,
                    { backgroundColor: colors.accent, borderRadius: radius.md },
                  ]}
                >
                  <Text style={[typography.bodyMedium, { color: colors.textInverse, fontWeight: '700' }]}>
                    {initials}
                  </Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text numberOfLines={1} style={[typography.bodyMedium, { color: colors.textPrimary }]}>
                    {user.email}
                  </Text>
                  <Text numberOfLines={1} style={[typography.caption, { color: colors.textSecondary, marginTop: 2 }]}>
                    {formatPhoneTR(user.phone)}
                  </Text>
                </View>
              </View>
              <View style={{ marginVertical: 14 }}>
                <HairlineDivider />
              </View>
              <Button
                title="Çıkış Yap"
                variant="outline"
                size="sm"
                fullWidth
                onPress={() => void handleLogout()}
              />
            </Card>
          ) : (
            <Card>
              <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
                Hesap oluşturun veya giriş yapın
              </Text>
              <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 4, lineHeight: 18 }]}>
                E-posta, telefon numarası ve şifrenizle hesabınızı güvenle yönetin.
              </Text>
              <View style={styles.authBtns}>
                <Button
                  title="Giriş Yap"
                  variant="primary"
                  size="sm"
                  onPress={() => router.push({ pathname: '/auth', params: { mode: 'login' } })}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Hesap Oluştur"
                  variant="secondary"
                  size="sm"
                  onPress={() => router.push({ pathname: '/auth', params: { mode: 'register' } })}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          )}
        </Animated.View>

        {/* 2. Görünüm & Renkler */}
        <Animated.View
          entering={FadeInDown.delay(35).duration(motion.normalMs).easing(Easing.out(Easing.cubic))}
          style={styles.sectionGap}
        >
          <SectionHeader title="Görünüm ve Renkler" />
          <Card style={{ gap: 16 }}>
            <View
              style={[
                styles.modeSegmented,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  borderRadius: radius.md,
                },
              ]}
            >
              {(
                [
                  { id: 'dark', label: 'Koyu Tema', icon: 'moon' as const },
                  { id: 'light', label: 'Açık Tema', icon: 'sun' as const },
                ] as const
              ).map((m) => {
                const active = (isDark ? 'dark' : 'light') === m.id;
                return (
                  <Pressable
                    key={m.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => handleSelectMode(m.id)}
                    style={[
                      styles.modeBtn,
                      {
                        backgroundColor: active ? colors.surface : 'transparent',
                        borderColor: active ? colors.borderStrong : 'transparent',
                        borderRadius: radius.sm,
                      },
                    ]}
                  >
                    <Feather
                      name={m.icon}
                      size={15}
                      color={active ? colors.accentInk : colors.textSecondary}
                    />
                    <Text
                      style={[
                        typography.captionMedium,
                        { color: active ? colors.textPrimary : colors.textSecondary },
                      ]}
                    >
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <HairlineDivider />

            <View>
              <Text style={[typography.bodySmMedium, { color: colors.textPrimary, marginBottom: 10 }]}>
                Uygulama rengi
              </Text>
              <View style={styles.paletteGrid}>
                {COLOR_PALETTES.map((preset) => {
                  const selected = preset.id === palette;
                  const preview = isDark ? preset.dark : preset.light;
                  return (
                    <Pressable
                      key={preset.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      accessibilityLabel={`${preset.name} renk paleti`}
                      onPress={() => handleSelectPalette(preset.id)}
                      style={({ pressed }) => [
                        styles.paletteCard,
                        {
                          backgroundColor: selected ? colors.surfaceElevated : colors.bg,
                          borderColor: selected ? colors.accent : colors.border,
                          borderWidth: selected ? 1.5 : 1,
                          borderRadius: radius.md,
                          opacity: pressed ? 0.82 : 1,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.miniScreen,
                          {
                            backgroundColor: preview.bg,
                            borderColor: preview.border,
                            borderRadius: radius.xs,
                          },
                        ]}
                      >
                        <View style={styles.miniHeader}>
                          <View style={[styles.miniBar, { backgroundColor: preview.surfaceElevated }]} />
                          <View style={[styles.miniDot, { backgroundColor: preview.accent }]} />
                        </View>
                        <View
                          style={[
                            styles.miniSurface,
                            { backgroundColor: preview.surface, borderColor: preview.borderSubtle },
                          ]}
                        >
                          <View style={[styles.miniLine, { backgroundColor: preview.textPrimary, width: '62%' }]} />
                          <View style={[styles.miniLineThin, { backgroundColor: preview.textTertiary, width: '84%' }]} />
                          <View style={[styles.miniBtn, { backgroundColor: preview.accent }]} />
                        </View>
                      </View>

                      <View style={styles.paletteMetaRow}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text numberOfLines={1} style={[typography.captionMedium, { color: colors.textPrimary }]}>
                            {preset.name}
                          </Text>
                          <Text numberOfLines={1} style={[typography.micro, { color: colors.textTertiary, marginTop: 1 }]}>
                            {preset.description}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.checkCircle,
                            {
                              backgroundColor: selected ? preview.accent : 'transparent',
                              borderColor: selected ? preview.accent : colors.borderStrong,
                            },
                          ]}
                        >
                          {selected ? (
                            <Feather name="check" size={11} color={preview.accentOn} />
                          ) : null}
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </Card>
        </Animated.View>

        {/* 3. Bilgilerim */}
        <View style={styles.sectionGap}>
          <SectionHeader title="Bilgilerim" />
          <Card style={{ gap: 14 }}>
            <View>
              <Text style={[typography.captionMedium, { color: colors.textSecondary, marginBottom: 8 }]}>
                Sizin durumunuz
              </Text>
              <View style={styles.roleRow}>
                {ROLE_LABELS.map((r) => {
                  const active = userRole === r.id;
                  return (
                    <Pressable
                      key={r.id}
                      accessibilityRole="button"
                      onPress={() => {
                        if (r.id === userRole) return;
                        triggerSelectionHaptic();
                        setUserRole(r.id);
                        setSwitchingRole(r.id);
                      }}
                      style={[
                        styles.roleBtn,
                        {
                          backgroundColor: active ? colors.accent : colors.surfaceElevated,
                          borderColor: active ? colors.accent : colors.border,
                          borderRadius: radius.sm,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.captionMedium,
                          { color: active ? colors.textInverse : colors.textSecondary },
                        ]}
                      >
                        {r.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View>
              <Text style={[typography.captionMedium, { color: colors.textSecondary, marginBottom: 8 }]}>
                Şehir
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 10 }}>
                {QUICK_CITIES.map((c) => {
                  const active = cityInput === c;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => {
                        triggerSelectionHaptic();
                        setCityInput(c);
                        setUserCity(c);
                      }}
                      style={[
                        styles.cityChip,
                        {
                          backgroundColor: active ? colors.accentSoft : colors.surfaceElevated,
                          borderColor: active ? colors.accent : colors.border,
                          borderRadius: radius.full,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.captionMedium,
                          { color: active ? colors.accentInk : colors.textSecondary },
                        ]}
                      >
                        {c}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
              <TextInputField
                value={cityInput}
                onChangeText={(val) => {
                  setCityInput(val);
                  setUserCity(val.trim() || 'İstanbul');
                }}
                placeholder="Farklı bir şehir yazın"
              />
            </View>
          </Card>
        </View>

        {/* 4. Verilerim & Gizlilik */}
        <View style={styles.sectionGap}>
          <SectionHeader title="Verilerim ve Gizlilik" />
          <Card>
            <Text style={[typography.caption, { color: colors.textSecondary, lineHeight: 19 }]}>
              Sözleşme kontrolünde TC kimlik, IBAN ve telefon numaralarınız cihazınızda otomatik gizlenir. İstediğiniz an tüm kayıtlarınızı silebilirsiniz.
            </Text>

            <View style={{ marginVertical: 14 }}>
              <HairlineDivider />
            </View>

            {!confirmClear ? (
              <View style={{ gap: 10 }}>
                <Button
                  title="Karşılama ekranını tekrar göster"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    resetOnboarding();
                    router.replace('/onboarding');
                  }}
                />
                <Button
                  title="Tüm kayıtlarımı sil"
                  variant="danger"
                  size="sm"
                  onPress={() => setConfirmClear(true)}
                />
              </View>
            ) : (
              <View style={{ gap: 10 }}>
                <Text style={[typography.captionMedium, { color: colors.danger }]}>
                  Hesabınız, sorularınız, hesaplarınız ve taslaklarınız bu cihazdan silinecek. Emin misiniz?
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <Button
                    title="Vazgeç"
                    variant="secondary"
                    size="sm"
                    onPress={() => setConfirmClear(false)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="Evet, sil"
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

        {/* 5. Collapsible Developer / Connection Settings */}
        <View style={styles.sectionGap}>
          <Card padded={false}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerLightHaptic();
                setShowDeveloper((v) => !v);
              }}
              style={styles.devHeader}
            >
              <View style={{ flex: 1 }}>
                <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                  Geliştirici ve Sunucu Ayarları
                </Text>
                <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 2 }]}>
                  Özel sunucu bağlantısı (isteğe bağlı)
                </Text>
              </View>
              <Feather
                name={showDeveloper ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={colors.textTertiary}
              />
            </Pressable>

            {showDeveloper ? (
              <View style={[styles.devBody, { borderTopColor: colors.borderSubtle }]}>
                <View style={styles.between}>
                  <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                    Bağlantı durumu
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
                        ? 'Kontrol'
                        : 'Tanımsız'
                    }
                    tone={statusTone}
                  />
                </View>

                <View style={{ marginVertical: 12 }}>
                  <HairlineDivider />
                </View>

                <View style={styles.between}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                      Örnek Mod
                    </Text>
                    <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 2 }]}>
                      Sunucu olmadan yerel test verileriyle çalışır
                    </Text>
                  </View>
                  <ThemeSwitch
                    value={mockMode}
                    onValueChange={(v) => {
                      triggerLightHaptic();
                      setMockMode(v);
                    }}
                    accessibilityLabel="Örnek modu aç veya kapat"
                  />
                </View>

                <TextInputField
                  label="Sunucu adresi (API_BASE_URL)"
                  value={urlInput}
                  onChangeText={setUrlInput}
                  placeholder="https://api.ornekdomain.tr"
                  autoCapitalize="none"
                  autoCorrect={false}
                  containerStyle={{ marginTop: 14 }}
                  helperText={
                    Platform.OS === 'web'
                      ? 'Web önizlemesinde localStorage kullanılır.'
                      : 'Cihazda şifreli saklama alanında tutulur.'
                  }
                />
                <Button
                  title={healthMutation.isPending ? 'Kontrol ediliyor...' : 'Kaydet ve Test Et'}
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
              </View>
            ) : null}
          </Card>
        </View>

        {/* 6. Hakkında */}
        <View style={styles.sectionGap}>
          <Card>
            <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>KiraBilge</Text>
            <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 2 }]}>
              Sürüm 1.0.0 · Konut kira hukuku rehberi
            </Text>
          </Card>
        </View>

        <View style={{ marginTop: 24 }}>
          <DisclaimerBanner />
        </View>
      </ScrollView>
      <RoleTransitionOverlay
        visible={switchingRole !== null}
        role={switchingRole ?? userRole}
        durationMs={1900}
        onComplete={() => setSwitchingRole(null)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  sectionGap: {
    marginTop: 22,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authBtns: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  modeSegmented: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 38,
    borderWidth: 1,
  },
  paletteGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  paletteCard: {
    width: '48.3%',
    flexGrow: 1,
    padding: 10,
    gap: 10,
  },
  miniScreen: {
    borderWidth: 1,
    padding: 8,
    gap: 6,
  },
  miniHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniBar: {
    height: 5,
    width: '42%',
    borderRadius: 3,
  },
  miniDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  miniSurface: {
    borderWidth: 1,
    borderRadius: 5,
    padding: 7,
    gap: 5,
  },
  miniLine: {
    height: 4,
    borderRadius: 2,
  },
  miniLineThin: {
    height: 3,
    borderRadius: 2,
    opacity: 0.7,
  },
  miniBtn: {
    height: 6,
    width: '46%',
    borderRadius: 3,
    marginTop: 2,
  },
  paletteMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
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
  cityChip: {
    borderWidth: 1,
    paddingHorizontal: 13,
    minHeight: 34,
    justifyContent: 'center',
  },
  devHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  devBody: {
    borderTopWidth: 1,
    padding: 16,
  },
});
