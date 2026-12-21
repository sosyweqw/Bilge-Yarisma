import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { Button } from '@/components/ui/Button';
import { TextInputField } from '@/components/ui/TextInputField';
import { HakbilLogo } from '@/components/ui/HakbilLogo';
import { useTheme } from '@/hooks/useTheme';
import { useAuthStore } from '@/stores/useAuthStore';
import { motion } from '@/theme/tokens';
import {
  triggerLightHaptic,
  triggerSelectionHaptic,
  triggerSuccessHaptic,
  triggerWarningHaptic,
} from '@/utils/haptics';

type AuthMode = 'login' | 'register';

function autoFormatTRPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 4) return digits;
  if (digits.length <= 7) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  if (digits.length <= 9) return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
  return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 9)} ${digits.slice(9, 11)}`;
}

export function AuthScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const insets = useSafeAreaInsets();
  const { colors, typography, radius } = useTheme();

  const register = useAuthStore((s) => s.register);
  const login = useAuthStore((s) => s.login);
  const loading = useAuthStore((s) => s.loading);

  const [mode, setMode] = useState<AuthMode>(params.mode === 'register' ? 'register' : 'login');

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const passwordStrength = useMemo(() => {
    if (!password) return { level: 0, label: '', color: colors.border };
    let score = 0;
    if (password.length >= 6) score++;
    if (password.length >= 10) score++;
    if (/[A-ZÇĞİÖŞÜ]/.test(password) && /[0-9]/.test(password)) score++;
    if (score <= 1) return { level: 1, label: 'Zayıf', color: colors.danger };
    if (score === 2) return { level: 2, label: 'Orta', color: colors.warning };
    return { level: 3, label: 'Güçlü', color: colors.success };
  }, [password, colors.border, colors.danger, colors.warning, colors.success]);

  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const switchMode = (next: AuthMode) => {
    if (next === mode) return;
    triggerSelectionHaptic();
    setMode(next);
    setErrorMsg(null);
    setSuccessMsg(null);
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      if (mode === 'register') {
        await register({
          email,
          phone,
          password,
          confirmPassword,
        });
        triggerSuccessHaptic();
        setSuccessMsg('Hesabınız hazır! Yönlendiriliyorsunuz...');
      } else {
        await login({
          identifier,
          password,
        });
        triggerSuccessHaptic();
        setSuccessMsg('Giriş yapıldı.');
      }
      setTimeout(() => {
        if (router.canGoBack()) router.back();
        else router.replace('/(tabs)/settings');
      }, 300);
    } catch (err) {
      triggerWarningHaptic();
      setErrorMsg(err instanceof Error ? err.message : 'İşlem tamamlanamadı.');
    }
  };

  return (
    <ScreenShell edges={['top']} maxWidth={560}>
      <HeaderBar
        title={mode === 'login' ? 'Giriş Yap' : 'Hesap Oluştur'}
        subtitle="KiraBilge hesabınız"
        showBack
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { paddingBottom: 32 + Math.max(insets.bottom, 12) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.brandIntro}>
            <HakbilLogo size={40} />
            <Text style={[typography.h1, { color: colors.textPrimary, marginTop: 14 }]}>
              {mode === 'login' ? 'Tekrar hoş geldiniz' : 'Ücretsiz hesap oluşturun'}
            </Text>
            <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6 }]}>
              {mode === 'login'
                ? 'E-posta adresiniz veya telefon numaranızla hızlıca giriş yapın.'
                : 'Birkaç saniyede e-posta ve telefon numaranızla kaydolun.'}
            </Text>
          </View>

          <View
            style={[
              styles.segmented,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.md,
              },
            ]}
          >
            {(
              [
                { id: 'login', label: 'Giriş Yap' },
                { id: 'register', label: 'Hesap Oluştur' },
              ] as const
            ).map((tab) => {
              const active = mode === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => switchMode(tab.id)}
                  style={[
                    styles.segmentBtn,
                    {
                      backgroundColor: active ? colors.accent : 'transparent',
                      borderRadius: radius.sm,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.bodySmMedium,
                      {
                        color: active ? colors.textInverse : colors.textSecondary,
                        fontWeight: active ? '600' : '500',
                      },
                    ]}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Animated.View
            key={mode}
            entering={FadeInDown.duration(motion.fastMs).easing(Easing.out(Easing.cubic))}
            style={[
              styles.formCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.lg,
              },
            ]}
          >
            {mode === 'login' ? (
              <>
                <TextInputField
                  label="E-posta veya Telefon"
                  value={identifier}
                  onChangeText={setIdentifier}
                  placeholder="ornek@eposta.com veya 0555..."
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="username"
                />

                <TextInputField
                  label="Şifre"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Şifrenizi girin"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="password"
                  rightAdornment={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                      hitSlop={8}
                      onPress={() => {
                        triggerLightHaptic();
                        setShowPassword((v) => !v);
                      }}
                    >
                      <Feather
                        name={showPassword ? 'eye-off' : 'eye'}
                        size={17}
                        color={colors.textTertiary}
                      />
                    </Pressable>
                  }
                />
              </>
            ) : (
              <>
                <TextInputField
                  label="E-posta"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="ornek@eposta.com"
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                />

                <TextInputField
                  label="Telefon Numarası"
                  value={phone}
                  onChangeText={(t) => setPhone(autoFormatTRPhone(t))}
                  placeholder="0555 123 45 67"
                  keyboardType="phone-pad"
                  textContentType="telephoneNumber"
                />

                <View style={{ gap: 6 }}>
                  <TextInputField
                    label="Şifre"
                    value={password}
                    onChangeText={setPassword}
                    placeholder="En az 6 karakter"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    textContentType="newPassword"
                    rightAdornment={
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                        hitSlop={8}
                        onPress={() => {
                          triggerLightHaptic();
                          setShowPassword((v) => !v);
                        }}
                      >
                        <Feather
                          name={showPassword ? 'eye-off' : 'eye'}
                          size={17}
                          color={colors.textTertiary}
                        />
                      </Pressable>
                    }
                  />
                  {password.length > 0 ? (
                    <View style={styles.strengthRow}>
                      <View style={styles.strengthBars}>
                        {[1, 2, 3].map((lvl) => (
                          <View
                            key={lvl}
                            style={[
                              styles.strengthSeg,
                              {
                                backgroundColor:
                                  passwordStrength.level >= lvl
                                    ? passwordStrength.color
                                    : colors.borderStrong,
                              },
                            ]}
                          />
                        ))}
                      </View>
                      <Text style={[typography.micro, { color: passwordStrength.color }]}>
                        {passwordStrength.label}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <TextInputField
                  label="Şifre Tekrar"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Şifrenizi tekrar yazın"
                  secureTextEntry={!showConfirmPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  errorText={passwordsMismatch ? 'Şifreler henüz eşleşmiyor.' : undefined}
                  helperText={passwordsMatch ? 'Şifreler eşleşiyor.' : undefined}
                  rightAdornment={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showConfirmPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                      hitSlop={8}
                      onPress={() => {
                        triggerLightHaptic();
                        setShowConfirmPassword((v) => !v);
                      }}
                    >
                      <Feather
                        name={showConfirmPassword ? 'eye-off' : 'eye'}
                        size={17}
                        color={colors.textTertiary}
                      />
                    </Pressable>
                  }
                />
              </>
            )}

            {errorMsg ? (
              <View
                style={[
                  styles.feedbackBox,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.dangerBorder,
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <Text style={[typography.captionMedium, { color: colors.danger }]}>
                  {errorMsg}
                </Text>
              </View>
            ) : null}

            {successMsg ? (
              <View
                style={[
                  styles.feedbackBox,
                  {
                    backgroundColor: colors.successSoft,
                    borderColor: colors.successBorder,
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <Text style={[typography.captionMedium, { color: colors.success }]}>
                  {successMsg}
                </Text>
              </View>
            ) : null}

            <Button
              title={
                loading
                  ? mode === 'login'
                    ? 'Giriş yapılıyor...'
                    : 'Hesap oluşturuluyor...'
                  : mode === 'login'
                  ? 'Giriş Yap'
                  : 'Hesap Oluştur'
              }
              onPress={() => void handleSubmit()}
              loading={loading}
              fullWidth
              style={{ marginTop: 4 }}
            />
          </Animated.View>

          <Text style={[typography.caption, { color: colors.textTertiary, textAlign: 'center', marginTop: 18 }]}>
            Şifreleriniz geri döndürülemez biçimde özetlenerek saklanır.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 22,
  },
  brandIntro: {
    marginBottom: 22,
  },
  segmented: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCard: {
    marginTop: 18,
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  strengthBars: {
    flex: 1,
    flexDirection: 'row',
    gap: 4,
  },
  strengthSeg: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  feedbackBox: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
