import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { ScreenShell } from '@/components/ui/ScreenShell';
import { HeaderBar } from '@/components/ui/HeaderBar';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatusIndicator, HairlineDivider } from '@/components/ui/Common';
import { useTheme } from '@/hooks/useTheme';
import { useResponsive } from '@/hooks/useResponsive';
import { useAppStore } from '@/stores/useAppStore';
import {
  deleteLabExperimentApi,
  fetchLabDatasetApi,
  fetchLabExperimentsApi,
  fetchLegislationApi,
  fetchModelsConfig,
  runLabExperimentApi,
  searchRagApi,
} from '@/services/api/endpoints';
import { triggerLightHaptic, triggerSelectionHaptic, triggerSuccessHaptic } from '@/utils/haptics';

type LabTab = 'benchmark' | 'rag' | 'dataset' | 'history';
type RagMode = 'keyword' | 'semantic' | 'hybrid' | 'rerank';

interface ModelInfo {
  id: string;
  label: string;
  role: string;
  description: string;
}

interface RagResultItem {
  doc: {
    id: string;
    category: string;
    lawCode: string;
    lawName: string;
    articleNumber: string;
    title: string;
    text: string;
    effectiveStatus: string;
    version: number;
    isLatest: boolean;
    updatedAt: string;
    sourceUrl: string;
  };
  score: number;
  breakdown: { keyword: number; semantic: number; hybrid: number; rerank: number };
}

interface ExperimentRecord {
  id: string;
  type: 'rag_retrieval_benchmark' | 'abc_experiment' | 'model_comparison';
  createdAt: string;
  datasetVersion: string;
  promptVersion?: string;
  parameters?: Record<string, unknown>;
  note?: string;
  modes?: Array<{
    mode: string;
    totalEvaluated: number;
    hitRateAtK: number;
    recallAtK: number;
    mrr: number;
    meanLatencyMs: number;
    p95LatencyMs: number;
  }>;
  systems?: Array<{
    systemId: string;
    label: string;
    modelId: string;
    useRag: boolean;
    promptVersion: string;
    evaluatedCount: number;
    metrics: {
      legalAccuracyPct: number | null;
      retrievalHitPct: number | null;
      citationPrecisionPct: number | null;
      hallucinationRatePct: number | null;
      meanLatencyMs: number;
      p95LatencyMs: number;
      abstentionSuccessPct: number | null;
    };
  }>;
}

function MetricBarChart({
  title,
  bars,
  unit = '%',
  maxVal = 100,
}: {
  title: string;
  bars: Array<{ label: string; value: number; color: string }>;
  unit?: string;
  maxVal?: number;
}) {
  const { colors, typography } = useTheme();
  const safeMax = Math.max(maxVal, ...bars.map((b) => b.value), 1);
  const rowHeight = 26;
  const chartHeight = Math.max(40, bars.length * (rowHeight + 10));

  return (
    <View style={styles.chartWrap}>
      <Text style={[typography.captionMedium, { color: colors.textPrimary, marginBottom: 8 }]}>
        {title}
      </Text>
      <Svg width="100%" height={chartHeight} viewBox={`0 0 360 ${chartHeight}`}>
        {bars.map((bar, idx) => {
          const y = idx * (rowHeight + 10) + 4;
          const fillW = Math.max(3, Math.round((bar.value / safeMax) * 200));
          return (
            <React.Fragment key={`${bar.label}_${idx}`}>
              <SvgText
                x="0"
                y={y + 15}
                fill={colors.textSecondary}
                fontSize="11"
                fontWeight="500"
              >
                {bar.label.slice(0, 16)}
              </SvgText>
              <Rect
                x="110"
                y={y + 4}
                width="200"
                height="13"
                rx="3"
                fill={colors.surfaceElevated}
              />
              <Rect
                x="110"
                y={y + 4}
                width={fillW}
                height="13"
                rx="3"
                fill={bar.color}
              />
              <SvgText
                x="318"
                y={y + 15}
                fill={colors.textPrimary}
                fontSize="11"
                fontWeight="600"
              >
                {`${bar.value}${unit}`}
              </SvgText>
            </React.Fragment>
          );
        })}
      </Svg>
    </View>
  );
}

const STATUS_BADGE_MAP: Record<string, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  yururlukte: { label: 'Yürürlükte', tone: 'success' },
  degisik: { label: 'Güncel / Değişik', tone: 'success' },
  mulga: { label: 'Mülga (Eski)', tone: 'danger' },
  suresi_doldu: { label: 'Süresi doldu', tone: 'warning' },
};

const MODE_LABELS: Record<string, string> = {
  keyword: 'Keyword (BM25)',
  semantic: 'Semantic (Vektör)',
  hybrid: 'Hybrid (RRF)',
  rerank: 'Hybrid + Rerank',
};

export function ResearchLabScreen() {
  const { colors, typography, radius } = useTheme();
  const { isDesktop, pagePaddingX } = useResponsive();
  const apiBaseUrl = useAppStore((s) => s.apiBaseUrl);

  const [tab, setTab] = useState<LabTab>('benchmark');
  const [groqConfigured, setGroqConfigured] = useState<boolean | null>(null);
  const [primaryModel, setPrimaryModel] = useState('llama-3.3-70b-versatile');
  const [models, setModels] = useState<ModelInfo[]>([]);
  const [selectedCompareModel, setSelectedCompareModel] = useState('llama-3.1-8b-instant');
  const [sampleSize, setSampleSize] = useState(10);
  const [experiments, setExperiments] = useState<ExperimentRecord[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [running, setRunning] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // RAG tab state
  const [ragQuery, setRagQuery] = useState('Konut kiralarında %25 zam sınırı hâlâ geçerli mi?');
  const [ragMode, setRagMode] = useState<RagMode>('rerank');
  const [includeHistorical, setIncludeHistorical] = useState(true);
  const [ragResults, setRagResults] = useState<RagResultItem[]>([]);
  const [ragLatency, setRagLatency] = useState<number | null>(null);
  const [ragLoading, setRagLoading] = useState(false);
  const [legStats, setLegStats] = useState<{
    version: string;
    totalDocs: number;
    activeDocs: number;
    historicalDocs: number;
    categories: Array<{ id: string; code: string; name: string; count: number; url: string }>;
  } | null>(null);

  // Dataset tab state
  const [dsSummary, setDsSummary] = useState<{
    version: string;
    totalQuestions: number;
    answerableCount: number;
    abstainCount: number;
    piiFree: boolean;
    byCategory: Record<string, number>;
  } | null>(null);
  const [dsFilter, setDsFilter] = useState<string>('ALL');
  const [dsItems, setDsItems] = useState<
    Array<{
      id: string;
      domain: string;
      category: string;
      difficulty: string;
      question: string;
      expectedArticles: string[];
      shouldAbstain: boolean;
    }>
  >([]);

  const loadLabState = useCallback(async () => {
    setLoadingInit(true);
    setErrorMsg(null);
    try {
      const [modelCfg, expRes, legRes, dsRes] = await Promise.all([
        fetchModelsConfig(apiBaseUrl),
        fetchLabExperimentsApi(apiBaseUrl),
        fetchLegislationApi(apiBaseUrl, true),
        fetchLabDatasetApi(apiBaseUrl, { limit: 40 }),
      ]);
      setGroqConfigured(modelCfg.configured);
      setPrimaryModel(modelCfg.primaryModel);
      setModels(modelCfg.models);
      setExperiments(expRes.experiments as unknown as ExperimentRecord[]);
      setLegStats(legRes.stats);
      setDsSummary(dsRes.summary);
      setDsItems(dsRes.items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Laboratuvar verileri yüklenemedi.');
    } finally {
      setLoadingInit(false);
    }
  }, [apiBaseUrl]);

  useEffect(() => {
    void loadLabState();
  }, [loadLabState]);

  const handleRunRagSearch = async () => {
    const clean = ragQuery.trim();
    if (!clean) return;
    setRagLoading(true);
    setErrorMsg(null);
    try {
      const res = await searchRagApi(apiBaseUrl, {
        query: clean,
        mode: ragMode,
        includeHistorical,
        topK: 6,
      });
      setRagResults(res.results);
      setRagLatency(res.latencyMs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'RAG araması başarısız.');
    } finally {
      setRagLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'rag' && ragResults.length === 0) {
      void handleRunRagSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const handleLoadDatasetFilter = async (cat: string) => {
    triggerSelectionHaptic();
    setDsFilter(cat);
    try {
      const res = await fetchLabDatasetApi(apiBaseUrl, {
        category: cat === 'ALL' || cat === 'ABSTAIN' ? undefined : cat,
        abstain: cat === 'ABSTAIN',
        limit: 60,
      });
      setDsItems(res.items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Veri seti filtrelenemedi.');
    }
  };

  const handleRunBenchmark = async (mode: 'rag_only' | 'abc' | 'model_compare') => {
    triggerLightHaptic();
    setRunning(mode);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const payload: {
        mode: 'rag_only' | 'abc' | 'model_compare';
        sampleSize?: number;
        topK?: number;
        models?: string[];
        temperature?: number;
        maxTokens?: number;
      } =
        mode === 'rag_only'
          ? { mode: 'rag_only', sampleSize: 210, topK: 5 }
          : mode === 'abc'
          ? {
              mode: 'abc',
              sampleSize,
              topK: 5,
              models: [primaryModel, selectedCompareModel],
              temperature: 0.1,
              maxTokens: 700,
            }
          : {
              mode: 'model_compare',
              sampleSize,
              topK: 5,
              models: [primaryModel, selectedCompareModel],
              temperature: 0.1,
              maxTokens: 700,
            };

      const record = (await runLabExperimentApi(apiBaseUrl, payload)) as unknown as ExperimentRecord;
      setExperiments((prev) => [record, ...prev]);
      triggerSuccessHaptic();
      setInfoMsg(
        mode === 'rag_only'
          ? 'Gerçek RAG erişim ölçümü (Keyword / Semantic / Hybrid / Rerank) tamamlandı.'
          : 'Canlı Groq deney çalıştırması tamamlandı ve kaydedildi.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Deney çalıştırılamadı.');
    } finally {
      setRunning(null);
    }
  };

  const handleDeleteExperiment = async (id: string) => {
    try {
      await deleteLabExperimentApi(apiBaseUrl, id);
      setExperiments((prev) => prev.filter((x) => x.id !== id));
    } catch {
      setErrorMsg('Deney kaydı silinemedi.');
    }
  };

  const latestRagBench = experiments.find((e) => e.type === 'rag_retrieval_benchmark');
  const latestLlmBench = experiments.find(
    (e) => e.type === 'abc_experiment' || e.type === 'model_comparison'
  );

  return (
    <ScreenShell edges={['top']}>
      <HeaderBar
        title="Bilimsel Araştırma Laboratuvarı"
        subtitle="Groq + RAG deney, mevzuat sürüm ve model karşılaştırma"
        showBack
      />

      <View style={[styles.container, { paddingHorizontal: pagePaddingX }]}>
        <View style={[styles.inner, isDesktop && styles.desktopMax]}>
          {/* Top segmented navigation */}
          <View style={[styles.tabRow, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.sm }]}>
            {(
              [
                { id: 'benchmark', label: 'A/B/C & Model' },
                { id: 'rag', label: 'RAG & Mevzuat' },
                { id: 'dataset', label: 'Veri Seti' },
                { id: 'history', label: `Kayıtlar (${experiments.length})` },
              ] as Array<{ id: LabTab; label: string }>
            ).map((t) => {
              const active = tab === t.id;
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    triggerSelectionHaptic();
                    setTab(t.id);
                  }}
                  style={[
                    styles.tabBtn,
                    {
                      backgroundColor: active ? colors.accent : 'transparent',
                      borderRadius: radius.xs,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      typography.micro,
                      {
                        color: active ? '#F5F5F5' : colors.textSecondary,
                        fontWeight: active ? '600' : '500',
                      },
                    ]}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {loadingInit ? (
              <View style={styles.centerState}>
                <ActivityIndicator size="small" color={colors.accentInk} />
                <Text style={[typography.caption, { color: colors.textSecondary, marginTop: 8 }]}>
                  Laboratuvar verileri yükleniyor...
                </Text>
              </View>
            ) : null}

            {errorMsg ? (
              <Card style={{ borderColor: colors.dangerBorder, backgroundColor: colors.dangerSoft }}>
                <Text style={[typography.caption, { color: colors.danger }]}>{errorMsg}</Text>
              </Card>
            ) : null}

            {infoMsg ? (
              <Card style={{ borderColor: colors.successBorder, backgroundColor: colors.successSoft }}>
                <Text style={[typography.caption, { color: colors.success }]}>{infoMsg}</Text>
              </Card>
            ) : null}

            {/* ================== TAB 1: A/B/C & Model Comparison ================== */}
            {!loadingInit && tab === 'benchmark' ? (
              <View style={{ gap: 14 }}>
                <Card style={{ gap: 10 }}>
                  <View style={styles.between}>
                    <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                      Model ve Anahtar Durumu
                    </Text>
                    <StatusIndicator
                      label={groqConfigured ? 'GROQ_API_KEY tanımlı' : 'GROQ_API_KEY eksik'}
                      tone={groqConfigured ? 'success' : 'warning'}
                    />
                  </View>
                  <Text style={[typography.caption, { color: colors.textSecondary, lineHeight: 18 }]}>
                    Birincil model: <Text style={{ color: colors.textPrimary }}>{primaryModel}</Text>.
                    API anahtarı yalnızca sunucu ortam değişkeninde tutulur, tarayıcıya gönderilmez.
                  </Text>
                  {!groqConfigured ? (
                    <Text style={[typography.micro, { color: colors.warning, lineHeight: 16 }]}>
                      Canlı A/B/C ve model karşılaştırma deneyleri sahte sonuç üretmez. Groq API anahtarı eklendikten sonra çalışır. Aşağıdaki RAG Erişim Testi ise hemen şimdi gerçek veriyle çalışır.
                    </Text>
                  ) : null}
                </Card>

                {/* RAG Retrieval Benchmark (Always real, zero API key required) */}
                <Card style={{ gap: 12 }}>
                  <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                    Deterministik RAG Erişim Testi (210 soru kümesi)
                  </Text>
                  <Text style={[typography.micro, { color: colors.textSecondary, lineHeight: 16 }]}>
                    Keyword (BM25), Semantic (Vektör), Hybrid (RRF) ve Rerank modlarını aynı veri setinde ölçer; Hit@5, Recall@5, MRR ve gerçek gecikmeyi hesaplar.
                  </Text>
                  <Button
                    title={running === 'rag_only' ? 'Ölçülüyor...' : 'RAG Karşılaştırmasını Çalıştır'}
                    loading={running === 'rag_only'}
                    disabled={running !== null}
                    onPress={() => void handleRunBenchmark('rag_only')}
                    size="sm"
                    fullWidth
                  />
                  {latestRagBench?.modes ? (
                    <View style={{ gap: 14, marginTop: 6 }}>
                      <MetricBarChart
                        title="Kaynak Bulma Başarısı (Hit@5)"
                        bars={latestRagBench.modes.map((m, i) => ({
                          label: MODE_LABELS[m.mode] || m.mode,
                          value: m.hitRateAtK,
                          color: i === 3 ? '#C1121F' : i === 2 ? '#E04B55' : '#666666',
                        }))}
                      />
                      <MetricBarChart
                        title="Recall@5 (Tüm beklenen maddeler)"
                        bars={latestRagBench.modes.map((m, i) => ({
                          label: MODE_LABELS[m.mode] || m.mode,
                          value: m.recallAtK,
                          color: i === 3 ? '#C1121F' : i === 2 ? '#E04B55' : '#666666',
                        }))}
                      />
                      <View style={styles.tableWrap}>
                        {latestRagBench.modes.map((m) => (
                          <View
                            key={m.mode}
                            style={[styles.metricRow, { borderBottomColor: colors.borderSubtle }]}
                          >
                            <Text style={[typography.captionMedium, { color: colors.textPrimary, flex: 1 }]}>
                              {MODE_LABELS[m.mode] || m.mode}
                            </Text>
                            <Text style={[typography.micro, { color: colors.textSecondary }]}>
                              MRR {m.mrr} · {m.meanLatencyMs} ms
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : (
                    <Text style={[typography.micro, { color: colors.textTertiary }]}>
                      Henüz kayıtlı RAG ölçümü yok. Yukarıdaki düğmeye basarak gerçek testi başlatın.
                    </Text>
                  )}
                </Card>

                {/* Live A/B/C & Model Comparison (Requires GROQ_API_KEY) */}
                <Card style={{ gap: 12 }}>
                  <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                    Canlı LLM Deneyi: Sistem A / B / C ve Model Karşılaştırma
                  </Text>
                  <Text style={[typography.micro, { color: colors.textSecondary, lineHeight: 16 }]}>
                    A: Genel amaçlı LLM · B: {primaryModel} (RAG yok) · C: {primaryModel} (RAG ile).
                    Tüm test koşulları (prompt sürümü, veri seti sürümü, temperature=0.1, topK=5) sabit tutulur.
                  </Text>

                  <View style={styles.controlRow}>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>Örneklem:</Text>
                    {[10, 20, 30].map((n) => (
                      <Pressable
                        key={n}
                        onPress={() => setSampleSize(n)}
                        style={[
                          styles.chipBtn,
                          {
                            borderColor: sampleSize === n ? colors.accent : colors.border,
                            backgroundColor: sampleSize === n ? colors.accentSoft : colors.bg,
                            borderRadius: radius.xs,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typography.micro,
                            { color: sampleSize === n ? colors.accentInk : colors.textSecondary },
                          ]}
                        >
                          {n} soru
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <View style={{ gap: 6 }}>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      Karşılaştırma modeli:
                    </Text>
                    <View style={styles.wrapRow}>
                      {models
                        .filter((m) => m.id !== primaryModel)
                        .map((m) => (
                          <Pressable
                            key={m.id}
                            onPress={() => setSelectedCompareModel(m.id)}
                            style={[
                              styles.chipBtn,
                              {
                                borderColor: selectedCompareModel === m.id ? colors.accent : colors.border,
                                backgroundColor: selectedCompareModel === m.id ? colors.accentSoft : colors.bg,
                                borderRadius: radius.xs,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                typography.micro,
                                {
                                  color:
                                    selectedCompareModel === m.id ? colors.accentInk : colors.textSecondary,
                                },
                              ]}
                            >
                              {m.label}
                            </Text>
                          </Pressable>
                        ))}
                    </View>
                  </View>

                  <View style={styles.btnPair}>
                    <View style={{ flex: 1 }}>
                      <Button
                        title={running === 'abc' ? 'Çalışıyor...' : 'A / B / C Deneyi'}
                        loading={running === 'abc'}
                        disabled={running !== null || !groqConfigured}
                        onPress={() => void handleRunBenchmark('abc')}
                        size="sm"
                        fullWidth
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button
                        title={running === 'model_compare' ? 'Çalışıyor...' : 'Model Karşılaştır'}
                        variant="secondary"
                        loading={running === 'model_compare'}
                        disabled={running !== null || !groqConfigured}
                        onPress={() => void handleRunBenchmark('model_compare')}
                        size="sm"
                        fullWidth
                      />
                    </View>
                  </View>

                  {latestLlmBench?.systems ? (
                    <View style={{ gap: 14, marginTop: 6 }}>
                      <MetricBarChart
                        title="Hukuki Doğruluk (%)"
                        bars={latestLlmBench.systems.map((s) => ({
                          label: s.systemId,
                          value: s.metrics.legalAccuracyPct ?? 0,
                          color: s.useRag ? '#C1121F' : '#666666',
                        }))}
                      />
                      <MetricBarChart
                        title="Halüsinasyon Oranı (düşük daha iyi)"
                        bars={latestLlmBench.systems.map((s) => ({
                          label: s.systemId,
                          value: s.metrics.hallucinationRatePct ?? 0,
                          color: s.useRag ? '#40B973' : '#C1121F',
                        }))}
                      />
                    </View>
                  ) : (
                    <Text style={[typography.micro, { color: colors.textTertiary }]}>
                      Henüz tamamlanmış canlı LLM deneyi yok. Önceden uydurulmuş grafik gösterilmez.
                    </Text>
                  )}
                </Card>
              </View>
            ) : null}

            {/* ================== TAB 2: RAG Search & Legislation DB ================== */}
            {!loadingInit && tab === 'rag' ? (
              <View style={{ gap: 14 }}>
                {legStats ? (
                  <Card style={{ gap: 8 }}>
                    <View style={styles.between}>
                      <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                        Mevzuat Veri Tabanı ({legStats.version})
                      </Text>
                      <Text style={[typography.micro, { color: colors.textSecondary }]}>
                        {legStats.activeDocs} güncel · {legStats.historicalDocs} eski sürüm
                      </Text>
                    </View>
                    <View style={styles.wrapRow}>
                      {legStats.categories.map((c) => (
                        <Pressable
                          key={c.id}
                          onPress={() => void Linking.openURL(c.url)}
                          style={[
                            styles.chipBtn,
                            { borderColor: colors.border, backgroundColor: colors.bg, borderRadius: radius.xs },
                          ]}
                        >
                          <Text style={[typography.micro, { color: colors.textSecondary }]}>
                            {c.id} ({c.count})
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </Card>
                ) : null}

                <Card style={{ gap: 10 }}>
                  <TextInput
                    value={ragQuery}
                    onChangeText={setRagQuery}
                    placeholder="Mevzuat veya hukuki soru ara..."
                    placeholderTextColor={colors.textTertiary}
                    style={[
                      styles.searchInput,
                      {
                        color: colors.textPrimary,
                        backgroundColor: colors.bg,
                        borderColor: colors.border,
                        borderRadius: radius.sm,
                      },
                    ]}
                  />

                  <View style={styles.wrapRow}>
                    {(['keyword', 'semantic', 'hybrid', 'rerank'] as RagMode[]).map((m) => (
                      <Pressable
                        key={m}
                        onPress={() => setRagMode(m)}
                        style={[
                          styles.chipBtn,
                          {
                            borderColor: ragMode === m ? colors.accent : colors.border,
                            backgroundColor: ragMode === m ? colors.accentSoft : colors.bg,
                            borderRadius: radius.xs,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typography.micro,
                            { color: ragMode === m ? colors.accentInk : colors.textSecondary },
                          ]}
                        >
                          {MODE_LABELS[m]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <View style={styles.between}>
                    <Pressable
                      onPress={() => setIncludeHistorical((v) => !v)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
                    >
                      <Feather
                        name={includeHistorical ? 'check-square' : 'square'}
                        size={14}
                        color={includeHistorical ? colors.accentInk : colors.textTertiary}
                      />
                      <Text style={[typography.caption, { color: colors.textSecondary }]}>
                        Eski / mülga sürümleri dahil et
                      </Text>
                    </Pressable>
                    <Button
                      title="Ara"
                      size="sm"
                      loading={ragLoading}
                      onPress={() => void handleRunRagSearch()}
                    />
                  </View>

                  {ragLatency !== null ? (
                    <Text style={[typography.micro, { color: colors.textTertiary }]}>
                      Mod: {MODE_LABELS[ragMode]} · Süre: {ragLatency} ms · {ragResults.length} sonuç
                    </Text>
                  ) : null}
                </Card>

                {ragResults.map((item) => {
                  const badge = STATUS_BADGE_MAP[item.doc.effectiveStatus] || {
                    label: item.doc.effectiveStatus,
                    tone: 'warning' as const,
                  };
                  return (
                    <Card key={item.doc.id} style={{ gap: 6 }}>
                      <View style={styles.between}>
                        <Text style={[typography.captionMedium, { color: colors.accentInk, flex: 1 }]}>
                          {item.doc.lawCode} · {item.doc.articleNumber} (v{item.doc.version})
                        </Text>
                        <StatusIndicator label={badge.label} tone={badge.tone} />
                      </View>
                      <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                        {item.doc.title}
                      </Text>
                      <Text style={[typography.caption, { color: colors.textSecondary, lineHeight: 18 }]}>
                        {item.doc.text}
                      </Text>
                      <HairlineDivider />
                      <View style={styles.between}>
                        <Text style={[typography.micro, { color: colors.textTertiary }]}>
                          Skor: {item.score} · BM25:{item.breakdown.keyword} · Sem:{item.breakdown.semantic}
                        </Text>
                        <Pressable onPress={() => void Linking.openURL(item.doc.sourceUrl)}>
                          <Text style={[typography.micro, { color: colors.accentInk }]}>
                            Resmî kaynak ({item.doc.updatedAt})
                          </Text>
                        </Pressable>
                      </View>
                    </Card>
                  );
                })}
              </View>
            ) : null}

            {/* ================== TAB 3: 210-Question Dataset ================== */}
            {!loadingInit && tab === 'dataset' && dsSummary ? (
              <View style={{ gap: 14 }}>
                <Card style={{ gap: 8 }}>
                  <View style={styles.between}>
                    <Text style={[typography.bodySmMedium, { color: colors.textPrimary }]}>
                      {dsSummary.version}
                    </Text>
                    <StatusIndicator label="Kişisel verisiz (PII-free)" tone="success" />
                  </View>
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>
                    Toplam {dsSummary.totalQuestions} soru · {dsSummary.answerableCount} cevaplanabilir ·{' '}
                    {dsSummary.abstainCount} cevapsız kalma (abstention) testi.
                  </Text>
                  <View style={styles.wrapRow}>
                    {['ALL', 'TBK', 'TMK', 'HMK', 'IIK', 'TKHK', 'YON', 'DEG', 'ABSTAIN'].map((cat) => (
                      <Pressable
                        key={cat}
                        onPress={() => void handleLoadDatasetFilter(cat)}
                        style={[
                          styles.chipBtn,
                          {
                            borderColor: dsFilter === cat ? colors.accent : colors.border,
                            backgroundColor: dsFilter === cat ? colors.accentSoft : colors.bg,
                            borderRadius: radius.xs,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typography.micro,
                            { color: dsFilter === cat ? colors.accentInk : colors.textSecondary },
                          ]}
                        >
                          {cat === 'ALL' ? 'Tümü' : cat === 'ABSTAIN' ? 'Cevapsız Kalma' : cat}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </Card>

                {dsItems.map((item) => (
                  <Card key={item.id} style={{ gap: 5 }}>
                    <View style={styles.between}>
                      <Text style={[typography.micro, { color: colors.accentInk, fontWeight: '600' }]}>
                        {item.id} · {item.category} · {item.difficulty}
                      </Text>
                      {item.shouldAbstain ? (
                        <StatusIndicator label="Cevapsız kalmalı" tone="warning" />
                      ) : (
                        <Text style={[typography.micro, { color: colors.textTertiary }]}>
                          {item.expectedArticles.join(', ')}
                        </Text>
                      )}
                    </View>
                    <Text style={[typography.caption, { color: colors.textPrimary, lineHeight: 18 }]}>
                      {item.question}
                    </Text>
                  </Card>
                ))}
              </View>
            ) : null}

            {/* ================== TAB 4: Saved Experiments History ================== */}
            {!loadingInit && tab === 'history' ? (
              <View style={{ gap: 12 }}>
                {experiments.length === 0 ? (
                  <Card>
                    <Text style={[typography.caption, { color: colors.textSecondary }]}>
                      Henüz kaydedilmiş deney sonucu yok. A/B/C & Model sekmesinden gerçek ölçüm başlatabilirsiniz.
                    </Text>
                  </Card>
                ) : (
                  experiments.map((exp) => (
                    <Card key={exp.id} style={{ gap: 8 }}>
                      <View style={styles.between}>
                        <Text style={[typography.captionMedium, { color: colors.textPrimary, flex: 1 }]}>
                          {exp.type === 'rag_retrieval_benchmark'
                            ? 'RAG Erişim Ölçümü'
                            : exp.type === 'abc_experiment'
                            ? 'A / B / C Karşılaştırma'
                            : 'Model Karşılaştırma'}
                        </Text>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => void handleDeleteExperiment(exp.id)}
                          hitSlop={8}
                        >
                          <Feather name="trash-2" size={14} color={colors.textTertiary} />
                        </Pressable>
                      </View>
                      <Text style={[typography.micro, { color: colors.textTertiary }]}>
                        {exp.id} · {exp.datasetVersion} · {exp.createdAt.slice(0, 16).replace('T', ' ')}
                      </Text>
                      {exp.modes ? (
                        <View style={{ gap: 4 }}>
                          {exp.modes.map((m) => (
                            <Text key={m.mode} style={[typography.micro, { color: colors.textSecondary }]}>
                              {MODE_LABELS[m.mode] || m.mode}: Hit@5 %{m.hitRateAtK} · Recall@5 %{m.recallAtK} · MRR {m.mrr}
                            </Text>
                          ))}
                        </View>
                      ) : null}
                      {exp.systems ? (
                        <View style={{ gap: 4 }}>
                          {exp.systems.map((s) => (
                            <Text key={s.systemId} style={[typography.micro, { color: colors.textSecondary }]}>
                              {s.systemId} ({s.modelId}): Doğruluk %{s.metrics.legalAccuracyPct ?? '-'} · Halüsinasyon %{s.metrics.hallucinationRatePct ?? '-'} · {s.metrics.meanLatencyMs} ms
                            </Text>
                          ))}
                        </View>
                      ) : null}
                    </Card>
                  ))
                )}
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 0,
  },
  inner: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    gap: 12,
    paddingTop: 8,
  },
  desktopMax: {
    maxWidth: 880,
    alignSelf: 'center',
  },
  tabRow: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 3,
    gap: 3,
    flexShrink: 0,
  },
  tabBtn: {
    flex: 1,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  scrollContent: {
    gap: 12,
    paddingBottom: 32,
  },
  centerState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chipBtn: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  btnPair: {
    flexDirection: 'row',
    gap: 8,
  },
  chartWrap: {
    width: '100%',
  },
  tableWrap: {
    gap: 4,
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  searchInput: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
});
