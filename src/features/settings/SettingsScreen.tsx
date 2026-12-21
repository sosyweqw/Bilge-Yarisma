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
import { ScreenShell } from '@/components/ui/ScreenShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TextInputField } from '@/components/ui/TextInputField';
import { ThemeSwitch } from '@/components/ui/ThemeSwitch';
import { RoleTransitionOverlay } from '@/components/ui/RoleTransitionOverlay';
import { HairlineDivider, StatusIndicator } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppStore } from '@/stores/useAppStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { useHealthCheckMutation } from '@/hooks/useQueries';
import { BRAND, openSupportEmail } from '@/constants/brand';
import { LEGAL_DOMAINS } from '@/constants/legalDomains';
import { COLOR_PALETTES, motion, PaletteId, ThemeMode } from '@/theme/tokens';
import { formatPhoneTR } from '@/utils/authUtils';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/utils/haptics';
import { UserRole } from '@/types';

type ProfileTab = 'genel' | 'gorunum' | 'sistem';

const ROLE_OPTIONS: Array<{ id: UserRole; label: string }> = [
  { id: 'kiraci', label: 'Kiracı' },
  { id: 'ev_sahibi', label: 'Ev sahibi' },
  { id: 'sozlesme_oncesi', label: 'Hazırlık' },
];

const QUICK_CITIES = ['İstanbul', 'Ankara', 'İzmir', 'Bursa', 'Antalya'];

export function SettingsScreen() {
  const router = useRouter();
  const { colors, typography, radius, isDark, palette } = useTheme();
  const { isDesktop, pagePaddingX, isShortHeight } = useResponsive();

  const setTheme = useAppStore((s) => s.setTheme);
  const setPalette = useAppStore((s) => s.setPalette);
  const userRole = useAppStore((s) => s.userRole);
  const setUserRole = useAppStore((s) => s.setUserRole);
  const userCity = useAppStore((s) => s.userCity);
  const setUserCity = useAppStore((s) => s.setUserCity);
  const favoriteDomains = useAppStore((s) => s.favoriteDomains);
  const toggleFavoriteDomain = useAppStore((s) => s.toggleFavoriteDomain);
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
  const [activeTab, setActiveTab] = useState<ProfileTab>('genel');
  const [urlInput, setUrlInput] = useState(apiBaseUrl);
  const [cityInput, setCityInput] = useState(userCity);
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
          ? 'Adres kaydedildi. Canlı Groq + RAG bağlantısı için Örnek Mod’u kapatın.'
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
      <View
        style={[
          styles.root,
          { paddingHorizontal: pagePaddingX, paddingTop: isDesktop ? 28 : isShortHeight ? 12 : 18 },
        ]}
      >
        <View style={[styles.topArea, isDesktop && styles.desktopMax]}>
          <View style={styles.headerRow}>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>Profil</Text>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`İletişim: ${BRAND.email}`}
              onPress={() => openSupportEmail('KiraBilge Destek')}
              hitSlop={8}
            >
              <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                İletişim
              </Text>
            </Pressable>
          </View>

          {/* Segmented tabs keep settings neatly inside one viewport */}
          <View
            style={[
              styles.tabsBar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.sm,
              },
            ]}
          >
            {(
              [
                { id: 'genel', label: 'Genel' },
                { id: 'gorunum', label: 'Görünüm' },
                { id: 'sistem', label: 'Sunucu & Hakkında' },
              ] as const
            ).map((t) => {
              const active = activeTab === t.id;
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setActiveTab(t.id);
                  }}
                  style={[
                    styles.tabBtn,
                    {
                      backgroundColor: active ? colors.surfaceElevated : 'transparent',
                      borderColor: active ? colors.borderStrong : 'transparent',
                      borderRadius: radius.xs,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.captionMedium,
                      { color: active ? colors.textPrimary : colors.textSecondary },
                    ]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.scrollInner, isDesktop && styles.desktopMax]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {activeTab === 'genel' ? (
            <Animated.View
              key="genel"
              entering={FadeInDown.duration(motion.fastMs).easing(Easing.out(Easing.cubic))}
              style={{ gap: 14 }}
            >
              {/* Account Card */}
              <Card>
                {user ? (
                  <>
                    <View style={styles.accountRow}>
                      <View
                        style={[
                          styles.avatarBox,
                          { backgroundColor: colors.accent, borderRadius: radius.sm },
                        ]}
                      >
                        <Text style={[typography.captionMedium, { color: colors.textInverse, fontWeight: '700' }]}>
                          {initials}
                        </Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text numberOfLines={1} style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                          {user.email}
                        </Text>
                        <Text numberOfLines={1} style={[typography.micro, { color: colors.textSecondary, marginTop: 2 }]}>
                          {formatPhoneTR(user.phone)}
                        </Text>
                      </View>
                      <Button title="Çıkış" variant="outline" size="sm" onPress={() => void handleLogout()} />
                    </View>
                  </>
                ) : (
                  <View style={styles.guestRow}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                        Hesap oluşturun veya giriş yapın
                      </Text>
                      <Text style={[typography.micro, { color: colors.textSecondary, marginTop: 2 }]}>
                        Kayıtlarınızı güvenle saklayın
                      </Text>
                    </View>
                    <View style={styles.authBtns}>
                      <Button
                        title="Giriş"
                        variant="primary"
                        size="sm"
                        onPress={() => router.push({ pathname: '/auth', params: { mode: 'login' } })}
                      />
                      <Button
                        title="Kayıt"
                        variant="secondary"
                        size="sm"
                        onPress={() => router.push({ pathname: '/auth', params: { mode: 'register' } })}
                      />
                    </View>
                  </View>
                )}
              </Card>

              {/* Role & City */}
              <Card style={{ gap: 12 }}>
                <View>
                  <Text style={[typography.captionMedium, { color: colors.textSecondary, marginBottom: 8 }]}>
                    Kullanıcı durumu
                  </Text>
                  <View style={styles.roleRow}>
                    {ROLE_OPTIONS.map((r) => {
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
                  <Text style={[typography.captionMedium, { color: colors.textSecondary, marginBottom: 6 }]}>
                    Şehir
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6, marginBottom: 8 }}
                  >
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
                              borderRadius: radius.sm,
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
                    placeholder="Farklı şehir yazın"
                  />
                </View>
              </Card>

              {/* Favorite Legal Domains */}
              <Card style={{ gap: 10 }}>
                <View style={styles.between}>
                  <Text style={[typography.captionMedium, { color: colors.textSecondary }]}>
                    Favori hukuk alanları
                  </Text>
                  <Text style={[typography.micro, { color: colors.textTertiary }]}>
                    {favoriteDomains.length} seçili
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {LEGAL_DOMAINS.map((d) => {
                    const active = favoriteDomains.includes(d.id);
                    return (
                      <Pressable
                        key={d.id}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: active }}
                        onPress={() => {
                          triggerSelectionHaptic();
                          toggleFavoriteDomain(d.id);
                        }}
                        style={[
                          styles.cityChip,
                          {
                            backgroundColor: active ? colors.accentSoft : colors.surfaceElevated,
                            borderColor: active ? colors.accent : colors.border,
                            borderRadius: radius.sm,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typography.micro,
                            {
                              color: active ? colors.accentInk : colors.textSecondary,
                              fontWeight: active ? '600' : '500',
                            },
                          ]}
                        >
                          {d.shortName}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Card>

              {/* Privacy & Reset */}
              <Card>
                {!confirmClear ? (
                  <View style={styles.rowActions}>
                    <Button
                      title="Tanıtımı göster"
                      variant="outline"
                      size="sm"
                      onPress={() => {
                        resetOnboarding();
                        router.replace('/onboarding');
                      }}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title="Verileri sil"
                      variant="danger"
                      size="sm"
                      onPress={() => setConfirmClear(true)}
                      style={{ flex: 1 }}
                    />
                  </View>
                ) : (
                  <View style={{ gap: 10 }}>
                    <Text style={[typography.captionMedium, { color: colors.danger }]}>
                      Hesabınız ve tüm kayıtlarınız bu cihazdan silinecek. Emin misiniz?
                    </Text>
                    <View style={styles.rowActions}>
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
            </Animated.View>
          ) : null}

          {activeTab === 'gorunum' ? (
            <Animated.View
              key="gorunum"
              entering={FadeInDown.duration(motion.fastMs).easing(Easing.out(Easing.cubic))}
            >
              <Card style={{ gap: 14 }}>
                <View
                  style={[
                    styles.modeSegmented,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                      borderRadius: radius.sm,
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
                            borderRadius: radius.xs,
                          },
                        ]}
                      >
                        <Feather
                          name={m.icon}
                          size={14}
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

                <View style={styles.paletteGrid}>
                  {COLOR_PALETTES.map((preset) => {
                    const selected = preset.id === palette;
                    const preview = isDark ? preset.dark : preset.light;
                    return (
                      <Pressable
                        key={preset.id}
                        accessibilityRole="radio"
                        accessibilityState={{ selected }}
                        onPress={() => handleSelectPalette(preset.id)}
                        style={({ pressed }) => [
                          styles.paletteCard,
                          {
                            backgroundColor: selected ? colors.surfaceElevated : colors.bg,
                            borderColor: selected ? colors.accent : colors.border,
                            borderWidth: selected ? 1.5 : 1,
                            borderRadius: radius.sm,
                            opacity: pressed ? 0.82 : 1,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.swatchDot,
                            { backgroundColor: preview.accent, borderRadius: radius.xs },
                          ]}
                        />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <Text numberOfLines={1} style={[typography.captionMedium, { color: colors.textPrimary }]}>
                            {preset.name}
                          </Text>
                          <Text numberOfLines={1} style={[typography.micro, { color: colors.textTertiary }]}>
                            {preset.description}
                          </Text>
                        </View>
                        {selected ? (
                          <Feather name="check" size={14} color={colors.accentInk} />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </Card>
            </Animated.View>
          ) : null}

          {activeTab === 'sistem' ? (
            <Animated.View
              key="sistem"
              entering={FadeInDown.duration(motion.fastMs).easing(Easing.out(Easing.cubic))}
              style={{ gap: 14 }}
            >
              <Card style={{ gap: 12 }}>
                <View style={styles.between}>
                  <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                    {BRAND.modelLabel} bağlantı durumu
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
                <HairlineDivider />
                <View style={styles.between}>
                  <View style={{ flex: 1, paddingRight: 12 }}>
                    <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                      Örnek Mod
                    </Text>
                    <Text style={[typography.micro, { color: colors.textTertiary, marginTop: 2 }]}>
                      Sunucu olmadan yerel test yanıtları üretir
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
                  label="API adresi (API_BASE_URL)"
                  value={urlInput}
                  onChangeText={setUrlInput}
                  placeholder="https://api.ornekdomain.tr"
                  autoCapitalize="none"
                  autoCorrect={false}
                  helperText={
                    Platform.OS === 'web'
                      ? 'Tarayıcıda yerel depolama alanında saklanır.'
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
                />
                {statusNote ? (
                  <Text style={[typography.micro, { color: colors.textSecondary }]}>
                    {statusNote}
                  </Text>
                ) : null}
              </Card>

              <Card style={{ gap: 10 }}>
                <View style={styles.between}>
                  <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                    Bilimsel Araştırma Laboratuvarı
                  </Text>
                  <Feather name="bar-chart-2" size={16} color={colors.accentInk} />
                </View>
                <Text style={[typography.caption, { color: colors.textSecondary, lineHeight: 18 }]}>
                  210 soruluk kişisel verisiz test seti, Keyword / Semantic / Hybrid / Rerank RAG testi, A / B / C karşılaştırma ve model değerlendirme modülü.
                </Text>
                <Button
                  title="Laboratuvarı Aç"
                  variant="primary"
                  size="sm"
                  onPress={() => {
                    triggerLightHaptic();
                    router.push('/lab');
                  }}
                  fullWidth
                />
              </Card>

              <Card style={{ gap: 8 }}>
                <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                  {BRAND.name} · v{BRAND.version}
                </Text>
                <Text style={[typography.caption, { color: colors.textSecondary, lineHeight: 18 }]}>
                  {BRAND.slogan} {BRAND.disclaimer}
                </Text>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel={`İletişim e-postası: ${BRAND.email}`}
                  onPress={() => openSupportEmail('KiraBilge İletişim')}
                  style={[styles.emailRow, { borderTopColor: colors.borderSubtle }]}
                >
                  <Feather name="mail" size={14} color={colors.accentInk} />
                  <Text style={[typography.captionMedium, { color: colors.accentInk }]}>
                    {BRAND.email}
                  </Text>
                </Pressable>
              </Card>
            </Animated.View>
          ) : null}
        </ScrollView>
      </View>

      <RoleTransitionOverlay
        visible={switchingRole !== null}
        role={switchingRole ?? userRole}
        durationMs={1800}
        onComplete={() => setSwitchingRole(null)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  topArea: {
    flexShrink: 0,
    marginBottom: 14,
    width: '100%',
  },
  desktopMax: {
    maxWidth: 780,
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  tabsBar: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  tabBtn: {
    flex: 1,
    minHeight: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  flex: {
    flex: 1,
    minHeight: 0,
  },
  scrollInner: {
    paddingBottom: 20,
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  guestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  avatarBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleBtn: {
    flex: 1,
    borderWidth: 1,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 32,
    justifyContent: 'center',
  },
  rowActions: {
    flexDirection: 'row',
    gap: 8,
  },
  modeSegmented: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 36,
    borderWidth: 1,
  },
  paletteGrid: {
    gap: 8,
  },
  paletteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  swatchDot: {
    width: 24,
    height: 24,
    flexShrink: 0,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderTopWidth: 1,
    paddingTop: 10,
    marginTop: 4,
  },
});
