import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { Card } from '@/components/ui/Card';
import { DisclaimerBanner, SectionHeader } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { DOCUMENT_TEMPLATES } from '@/utils/petitionTemplates';
import { useAppStore } from '@/stores/useAppStore';

export function DocumentsHubScreen() {
  const router = useRouter();
  const { colors, typography } = useTheme();
  const setPendingDraftPreset = useAppStore((s) => s.setPendingDraftPreset);
  const contractCount = useHistoryStore((s) => s.contractAnalyses.length);
  const calcCount = useHistoryStore((s) => s.calculations.length);
  const docCount = useHistoryStore((s) => s.documents.length);

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar
        title="Belgeler"
        subtitle="Sözleşme kontrolü, hesaplama ve taslaklar"
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SectionHeader title="Temel Araçlar" />
        <View style={{ gap: 10 }}>
          <Card onPress={() => router.push('/contracts')}>
            <View style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                <Feather name="file-text" size={20} color={colors.textPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  Sözleşme Analizi
                </Text>
                <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 2 }]}>
                  PDF, galeri görseli, kamera veya metin üzerinden riskli madde taraması.
                </Text>
                <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 4 }]}>
                  Otomatik PII maskeleme · {contractCount} kayıtlı analiz
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.textTertiary} />
            </View>
          </Card>

          <Card onPress={() => router.push('/calculator')}>
            <View style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: colors.accentSoft, borderColor: colors.accentBorder }]}>
                <Feather name="percent" size={20} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  Kira Artışı Hesaplayıcı
                </Text>
                <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 2 }]}>
                  TBK m. 344 kapsamında deterministik yasal üst sınır hesabı.
                </Text>
                <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 4 }]}>
                  TÜİK TÜFE referansı · {calcCount} hesaplama
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.textTertiary} />
            </View>
          </Card>

          <Card onPress={() => router.push('/documents/generator')}>
            <View style={styles.row}>
              <View style={[styles.iconBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                <Feather name="edit-3" size={20} color={colors.textPrimary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[typography.h3, { color: colors.textPrimary }]}>
                  Dilekçe ve İhtarname Taslağı
                </Text>
                <Text style={[typography.bodySm, { color: colors.textSecondary, marginTop: 2 }]}>
                  Düzenlenebilir taslak oluşturun, PDF olarak kaydedin veya paylaşın.
                </Text>
                <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 4 }]}>
                  {DOCUMENT_TEMPLATES.length} şablon · {docCount} oluşturulan taslak
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.textTertiary} />
            </View>
          </Card>
        </View>

        <View style={{ marginTop: 26 }}>
          <SectionHeader title="Hazır Taslak Şablonları" />
          <View style={{ gap: 8 }}>
            {DOCUMENT_TEMPLATES.map((tpl) => (
              <Card
                key={tpl.id}
                onPress={() => {
                  setPendingDraftPreset({ templateId: tpl.id, fields: {} });
                  router.push('/documents/generator');
                }}
                style={{ padding: 14 }}
              >
                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={[typography.bodyMedium, { color: colors.textPrimary }]}>
                      {tpl.title}
                    </Text>
                    <Text style={[typography.caption, { color: colors.textTertiary, marginTop: 2 }]}>
                      {tpl.legalBasis} · {tpl.description}
                    </Text>
                  </View>
                  <Feather name="arrow-up-right" size={16} color={colors.textTertiary} />
                </View>
              </Card>
            ))}
          </View>
        </View>

        <View style={{ marginTop: 22 }}>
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
    paddingBottom: 28,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
