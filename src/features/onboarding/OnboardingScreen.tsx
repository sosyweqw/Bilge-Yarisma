import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { KiraBilgeLogo } from '@/components/ui/KiraBilgeLogo';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TextInputField } from '@/components/ui/TextInputField';
import { useTheme } from '@/hooks/useTheme';
import { useAppStore } from '@/stores/useAppStore';
import { UserRole } from '@/types';
import { triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';

const ROLE_OPTIONS: Array<{ id: UserRole; title: string; subtitle: string; icon: React.ComponentProps<typeof Feather>['name'] }> = [
  {
    id: 'kiraci',
    title: 'Kiracı',
    subtitle: 'Artış sınırı, depozito, tahliye ve tamirat hakları',
    icon: 'home',
  },
  {
    id: 'ev_sahibi',
    title: 'Ev Sahibi',
    subtitle: 'Sözleşme düzenleme, kira tespiti ve yasal süreçler',
    icon: 'key',
  },
  {
    id: 'sozlesme_oncesi',
    title: 'Sözleşme Hazırlığında',
    subtitle: 'İmza öncesi riskli madde kontrolü ve kontrol listesi',
    icon: 'file-text',
  },
];

export function OnboardingScreen() {
  const router = useRouter();
  const { colors, typography, radius } = useTheme();
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [selectedRole, setSelectedRole] = useState<UserRole>('kiraci');
  const [city, setCity] = useState('İstanbul');
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);

  const handleFinish = () => {
    triggerSuccessHaptic();
    completeOnboarding(selectedRole, city);
    router.replace('/(tabs)');
  };

  return (
    <ScreenShell edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <View style={styles.brandLockup}>
            <KiraBilgeLogo size={30} color={colors.textPrimary} accentColor={colors.accent} />
            <Text style={[typography.h2, { color: colors.textPrimary, marginLeft: 10 }]}>
              KiraBilge
            </Text>
          </View>
          <Text style={[typography.caption, { color: colors.textTertiary }]}>
            {step + 1} / 3
          </Text>
        </View>

        <View style={styles.progressTrack}>
          {[0, 1, 2].map((idx) => (
            <View
              key={idx}
              style={[
                styles.progressSegment,
                {
                  backgroundColor: idx <= step ? colors.accent : colors.border,
                },
              ]}
            />
          ))}
        </View>

        {step === 0 ? (
          <Animated.View key="step0" entering={FadeInDown.duration(260)} style={styles.body}>
            <Text style={[typography.captionMedium, { color: colors.accent, marginBottom: 10 }]}>
              6098 sayılı Türk Borçlar Kanunu Odaklı
            </Text>
            <Text style={[typography.display, { color: colors.textPrimary }]}>
              Türkiye’de konut kira hukuku için sade ve kaynaklı asistan.
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 14 }]}>
              KiraBilge genel amaçlı bir sohbet botu değildir. Yalnızca konut kiraları, kira artışı,
              depozito, tahliye ve sözleşme riskleri konusunda mevzuata dayalı bilgilendirme sunar.
            </Text>

            <View style={{ marginTop: 28, gap: 12 }}>
              {[
                {
                  icon: 'book-open' as const,
                  title: 'Kaynaklı bilgilendirme',
                  desc: 'Yanıtlar ilgili TBK maddeleriyle birlikte sunulur, güven düzeyi açıkça belirtilir.',
                },
                {
                  icon: 'percent' as const,
                  title: 'Deterministik kira hesabı',
                  desc: 'Yasal kira artışı üst sınırı dil modeline bırakılmaz, kod ile hesaplanır.',
                },
                {
                  icon: 'shield' as const,
                  title: 'Gizlilik ve veri maskeleme',
                  desc: 'Sözleşme metinlerindeki TC kimlik, IBAN ve iletişim bilgileri gönderim öncesi gizlenir.',
                },
              ].map((item) => (
                <Card key={item.title} tone="default" style={styles.featureCard}>
                  <View style={styles.featureRow}>
                    <View
                      style={[
                        styles.iconBox,
                        { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                      ]}
                    >
                      <Feather name={item.icon} size={18} color={colors.textPrimary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[typography.h3, { color: colors.textPrimary }]}>{item.title}</Text>
                      <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 3 }]}>
                        {item.desc}
                      </Text>
                    </View>
                  </View>
                </Card>
              ))}
            </View>
          </Animated.View>
        ) : null}

        {step === 1 ? (
          <Animated.View key="step1" entering={FadeInDown.duration(260)} style={styles.body}>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>
              Size en uygun şekilde yardımcı olalım
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 8 }]}>
              Bu seçim yalnızca başlangıç sorularını ve bilgilendirme dilini düzenler. Ayarlar’dan
              istediğiniz zaman değiştirebilirsiniz.
            </Text>

            <View style={{ marginTop: 24, gap: 10 }}>
              {ROLE_OPTIONS.map((option) => {
                const selected = selectedRole === option.id;
                return (
                  <Card
                    key={option.id}
                    onPress={() => {
                      triggerSelectionHaptic();
                      setSelectedRole(option.id);
                    }}
                    tone={selected ? 'accent' : 'default'}
                    accessibilityLabel={option.title}
                  >
                    <View style={styles.featureRow}>
                      <View
                        style={[
                          styles.iconBox,
                          {
                            backgroundColor: selected ? colors.accent : colors.surfaceElevated,
                            borderColor: selected ? colors.accent : colors.border,
                          },
                        ]}
                      >
                        <Feather
                          name={option.icon}
                          size={18}
                          color={selected ? colors.textInverse : colors.textPrimary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[typography.h3, { color: colors.textPrimary }]}>
                          {option.title}
                        </Text>
                        <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 2 }]}>
                          {option.subtitle}
                        </Text>
                      </View>
                      {selected ? (
                        <Feather name="check" size={18} color={colors.accent} />
                      ) : null}
                    </View>
                  </Card>
                );
              })}
            </View>

            <TextInputField
              label="Şehir (isteğe bağlı)"
              value={city}
              onChangeText={setCity}
              placeholder="Örn. İstanbul, Ankara, İzmir"
              containerStyle={{ marginTop: 20 }}
            />
          </Animated.View>
        ) : null}

        {step === 2 ? (
          <Animated.View key="step2" entering={FadeInDown.duration(260)} style={styles.body}>
            <Text style={[typography.h1, { color: colors.textPrimary }]}>
              Yasal bilgilendirme ve gizlilik
            </Text>
            <Text style={[typography.body, { color: colors.textSecondary, marginTop: 8 }]}>
              KiraBilge’yi kullanmadan önce aşağıdaki temel ilkeleri onaylamanız gerekir.
            </Text>

            <Card tone="warning" style={{ marginTop: 22 }}>
              <Text style={[typography.h3, { color: colors.textPrimary }]}>
                Hukuki temsil değildir
              </Text>
              <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 6 }]}>
                KiraBilge bir avukat değildir ve hukuki danışmanlık vermez. Üretilen açıklamalar ve
                dilekçe taslakları genel bilgilendirme amaçlıdır. Dava, tahliye veya yüksek tutarlı
                anlaşmazlıklarda bir avukata veya il barosu adli yardım bürosuna başvurulmalıdır.
              </Text>
            </Card>

            <View style={{ marginTop: 18, gap: 12 }}>
              {[
                'Kimlik numarası, IBAN ve adres gibi kişisel veriler metin analizinde gönderim öncesi maskelenir.',
                'Canlı FastAPI / BİLGE sunucusu bağlı değilken uygulama açıkça “Örnek Mod” etiketiyle çalışır.',
                'API anahtarları veya model sırları mobil uygulama içinde saklanmaz.',
              ].map((line, i) => (
                <View key={i} style={styles.bulletLine}>
                  <Feather name="check-circle" size={16} color={colors.textSecondary} style={{ marginTop: 2 }} />
                  <Text style={[typography.bodySm, { color: colors.textSecondary, flex: 1 }]}>
                    {line}
                  </Text>
                </View>
              ))}
            </View>

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: disclaimerAccepted }}
              onPress={() => {
                triggerSelectionHaptic();
                setDisclaimerAccepted((v) => !v);
              }}
              style={[
                styles.consentRow,
                {
                  borderColor: disclaimerAccepted ? colors.accent : colors.border,
                  backgroundColor: colors.surface,
                  borderRadius: radius.md,
                },
              ]}
            >
              <View
                style={[
                  styles.checkbox,
                  {
                    borderColor: disclaimerAccepted ? colors.accent : colors.borderStrong,
                    backgroundColor: disclaimerAccepted ? colors.accent : 'transparent',
                  },
                ]}
              >
                {disclaimerAccepted ? (
                  <Feather name="check" size={14} color={colors.textInverse} />
                ) : null}
              </View>
              <Text style={[typography.bodySm, { color: colors.textPrimary, flex: 1 }]}>
                KiraBilge’nin genel bilgilendirme amaçlı olduğunu ve hukuki temsil sağlamadığını
                okudum, anladım.
              </Text>
            </Pressable>
          </Animated.View>
        ) : null}

        <View style={styles.footer}>
          {step > 0 ? (
            <Button
              title="Geri"
              variant="secondary"
              onPress={() => setStep((s) => (s === 2 ? 1 : 0))}
              style={{ flex: 1 }}
            />
          ) : null}
          {step < 2 ? (
            <Button
              title="Devam Et"
              onPress={() => setStep((s) => (s === 0 ? 1 : 2))}
              style={{ flex: 2 }}
            />
          ) : (
            <Button
              title="KiraBilge’ye Başla"
              disabled={!disclaimerAccepted}
              onPress={handleFinish}
              style={{ flex: 2 }}
            />
          )}
        </View>
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 28,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandLockup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressTrack: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 20,
    marginBottom: 28,
  },
  progressSegment: {
    flex: 1,
    height: 3,
    borderRadius: 2,
  },
  body: {
    flex: 1,
  },
  featureCard: {
    padding: 16,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bulletLine: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    padding: 14,
    marginTop: 24,
    minHeight: 56,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 32,
  },
});
