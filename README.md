# KiraBilge: Kira ve Tüketici Hakları Asistanı

> BİLGE dil modeli üzerine kurulu, **tek bir konuda uzman** yapay zeka asistanı: Türkiye'de **konut kira hukuku**.
> Kiracı ve ev sahibine sade Türkçeyle, mevzuata dayanarak ve kaynak göstererek yardım eder.

**Ulusal BİLGE Yarışmaları 2027** için geliştirilmektedir.

> ⚠️ **Yasal uyarı:** KiraBilge bir avukat değildir ve hukuki danışmanlık vermez. Genel bilgilendirme yapar. Önemli kararlar öncesinde bir avukata veya baro adli yardım bürosuna danışılmalıdır.

---

## 1. Problem

- Türkiye'de milyonlarca kiracı ve ev sahibi var, ama kira sözleşmeleri ve ilgili kanunlar çoğu kişi için anlaşılması zor bir dille yazılıyor.
- İnsanlar kira artışı, depozito, tahliye, tadilat masrafı gibi konularda forumlardan ve kulaktan dolma bilgiden yararlanıyor. Bu da yanlış karar ve gereksiz davalara yol açıyor.
- Avukata gitmek her soru için pratik ve ucuz değil.

## 2. Çözüm

KiraBilge, kira konusuna odaklanmış bir asistandır. Genel amaçlı bir sohbet botundan farkı:

| Genel sohbet botu | KiraBilge |
|---|---|
| Her konuda konuşur, kira konusunda yüzeysel kalabilir | Sadece kira hukukuna odaklıdır |
| Kaynak göstermeyebilir | Her cevabında ilgili kanun maddesini belirtir |
| Emin olmadığında uydurabilir | Emin değilse söyler ve avukata yönlendirir |
| Genel cevap verir | Kullanıcının durumuna göre (şehir, sözleşme tarihi, kira bedeli) cevap verir |

## 3. Hedef Kullanıcılar

- Kiracılar (öğrenciler, genç çalışanlar, aileler)
- Küçük ölçekli ev sahipleri
- Kira sözleşmesi imzalamak üzere olanlar

## 4. Özellikler

### 4.1 Soru-cevap
Örnek sorular:
- "Ev sahibi kirayı %60 artırmak istiyor, yasal mı?"
- "Depozitoyu ne zaman ve ne kadar geri almalıyım?"
- "Ev sahibi oğlu için evi istiyor, beni çıkarabilir mi?"
- "Evdeki kombi bozuldu, tamir masrafı kime ait?"

### 4.2 Sözleşme analizi
- Kullanıcı sözleşmesini yükler (PDF/fotoğraf/metin).
- Sistem maddeleri tek tek inceler ve **riskli maddeleri işaretler** (ör. aşırı cezai şart, yasaya aykırı artış maddesi).
- Her işaret için kısa bir gerekçe ve ilgili kanun maddesi verir.

### 4.3 Kira artışı hesaplayıcı
- Girdi: mevcut kira, sözleşme başlangıç tarihi, artış tarihi.
- Çıktı: yasal olarak istenebilecek **en yüksek artış** ve kullanıcıya hesabın açıklaması.
- Hesaplama dil modeline bırakılmaz, **kod ile deterministik** yapılır (TÜFE verisi güncel kaynaktan alınır).

### 4.4 Dilekçe ve ihtarname taslağı
- İtiraz mektubu, depozito iade talebi, kira bedeli tespit talebi gibi belgelerin taslağını üretir.
- Kullanıcı bilgilerini girer, sistem düzenlenebilir taslak çıkarır.

### 4.5 Güvenlik katmanı
- Konu dışı sorular nazikçe reddedilir ("Ben sadece kira konusunda yardımcı olabilirim").
- Cevaplarda **güven seviyesi** gösterilir. Düşükse avukata yönlendirme yapılır.
- Kişisel veriler (TC kimlik no, IBAN, adres) yüklenen belgelerde **maskelenir**.

## 5. Mimari

```
Kullanıcı (Web/Mobil arayüz)
        │
        ▼
┌─────────────────┐
│  API (FastAPI)  │
└────────┬────────┘
         │
 ┌───────┼────────────────────────────┐
 ▼       ▼                            ▼
Niyet   RAG modülü                 Araçlar
sınıf-  (kanun/emsal               - Kira artışı hesaplayıcı
landırıcı  vektör arama)           - Dilekçe şablonları
 │       │                         - Kişisel veri maskeleme
 └───────┴──────────┬──────────────┘
                    ▼
              BİLGE modeli
        (sistem istemi + bağlam + araçlar)
                    │
                    ▼
        Kaynaklı, yapılandırılmış cevap
```

**Temel fikir:** Model tek başına cevap uydurmaz. Önce **ilgili kanun maddeleri bulunur** (RAG), sonra model bunlara dayanarak cevap verir. Sayısal işlemler ise **koda** devredilir.

## 6. Bilgi Kaynakları (Bilgi Tabanı)

| Kaynak | İçerik | Not |
|---|---|---|
| 6098 sayılı Türk Borçlar Kanunu (kira hükümleri) | Kira sözleşmesinin temeli | mevzuat.gov.tr'den alınmalı |
| 6570 / ilgili geçiş hükümleri | Eski sözleşmeler için | Güncel durum kontrol edilmeli |
| Tüketici mevzuatı | Gerekirse tamamlayıcı | İhtiyaca göre |
| Yargıtay kararları | Uygulamadaki yorum | Yalnızca kamuya açık kararlar |
| TÜİK TÜFE verisi | Artış hesabı | Resmi kaynak |

> ✅ **Yapılacak:** Tüm kanun maddeleri ve oranlar, kullanılmadan önce **resmi kaynaktan doğrulanmalıdır**. Güncel değişiklikler (ör. geçici artış sınırları) takip edilmelidir.

## 7. Teknik Plan

### Teknolojiler (öneri)
- **Model:** BİLGE (erişim yöntemi yarışma şartnamesine göre belirlenecek)
- **Backend:** Python, FastAPI
- **Vektör veritabanı:** ChromaDB veya FAISS
- **Gömme (embedding) modeli:** Türkçe destekli çok dilli bir model
- **Belge okuma:** PDF için `pdfplumber`, fotoğraf için OCR (`Tesseract`)
- **Arayüz:** Streamlit (hızlı prototip) veya React

### Klasör yapısı (öneri)

```
kirabilge/
├── README.md
├── requirements.txt
├── data/
│   ├── raw/              # Ham kanun metinleri
│   └── processed/        # Parçalanmış, temizlenmiş metinler
├── src/
│   ├── api/              # FastAPI uç noktaları
│   ├── rag/              # Parçalama, gömme, arama
│   ├── tools/
│   │   ├── rent_increase.py   # Kira artışı hesaplayıcı
│   │   ├── contract_analyzer.py
│   │   └── pii_masker.py
│   ├── prompts/          # Sistem istemleri
│   └── guardrails/       # Konu dışı/güvensiz istek filtreleri
├── eval/
│   ├── test_questions.json    # Altın standart soru seti
│   └── run_eval.py
├── app/                  # Arayüz
└── docs/                 # Sunum, demo görselleri
```

## 8. Değerlendirme (Kalite Ölçümü)

Jüriye somut sonuç göstermek için:

1. **Test seti:** 100 civarı gerçekçi kira sorusu ve doğru cevapları (bir hukuk öğrencisi veya avukata kontrol ettirilmeli).
2. **Metrikler:**
   - Doğruluk oranı
   - Kaynak gösterme oranı (cevapların kaçında doğru madde var)
   - Uydurma (halüsinasyon) oranı
   - Konu dışı isteği reddetme oranı
3. **Karşılaştırma:** Aynı sorular, (a) çıplak model ve (b) KiraBilge ile cevaplatılıp sonuçlar tabloda gösterilir.

## 9. Demo Senaryosu (3 dakika)

1. Kullanıcı gerçek görünen bir kira sözleşmesinin fotoğrafını yükler.
2. Sistem 3 riskli maddeyi işaretler ve kanun maddesiyle açıklar.
3. Kullanıcı "Ev sahibi kirayı %70 artırmak istiyor" yazar.
4. Sistem hesaplayıcıyı çalıştırır ve yasal üst sınırı gösterir.
5. Kullanıcı "İtiraz dilekçesi hazırla" der, sistem taslağı üretir.

## 10. Yol Haritası

- [ ] **Hafta 1:** Yarışma şartnamesini oku, BİLGE erişimini kur, kanun metinlerini topla
- [ ] **Hafta 2:** RAG hattını kur (parçalama, gömme, arama)
- [ ] **Hafta 3:** Sistem istemi, güvenlik katmanı, konu dışı filtre
- [ ] **Hafta 4:** Kira artışı hesaplayıcı ve sözleşme analizi
- [ ] **Hafta 5:** Arayüz, dilekçe üretici
- [ ] **Hafta 6:** Test seti, değerlendirme, iyileştirme
- [ ] **Hafta 7:** Demo, sunum, dokümantasyon

## 11. Riskler ve Sınırlılıklar

| Risk | Önlem |
|---|---|
| Yanlış hukuki bilgi | Zorunlu kaynak gösterme, düşük güvende avukata yönlendirme |
| Kanunların değişmesi | Bilgi tabanı için güncelleme takvimi |
| Kişisel veri sızıntısı | Maskeleme, verilerin saklanmaması, yerel çalışma |
| Kullanıcının tavsiyeyi kesin hüküm sanması | Her cevapta kısa uyarı |

## 12. Gelecek Geliştirmeler

- İşyeri kirası ve tüketici hakları (garanti, iade, ayıplı mal) modüllerinin eklenmesi
- Sesli asistan desteği
- Kullanıcının sözleşmesine göre takvimli hatırlatmalar (artış tarihi, bildirim süreleri)
- Baro ve adli yardım kuruluşlarıyla yönlendirme entegrasyonu

## 13. Katkı ve Lisans

Katkılar memnuniyetle karşılanır. Lisans: yarışma kurallarına uygun olarak belirlenecek (öneri: MIT veya Apache-2.0).

## 14. Takım

| İsim | Görev |
|---|---|
| _Hulusi Eymen Çınar_ | _Dev / Code_ |
| _Talha Avcu_ | _Qa tester / 2nd Dev_ |
| _Cemal Ege Sarı_ | _Designer / Art_ |

---

## 15. Mobil Uygulama (Expo / React Native)

KiraBilge mobil istemcisi **Expo (SDK 53)**, **React Native**, **TypeScript**, **Expo Router**, **Reanimated**, **Gesture Handler**, **Expo Secure Store**, **TanStack Query** ve **Zustand** ile geliştirilmiştir.

### Proje Yapısı

```text
src/
  app/                 # Expo Router ekranları (tabs, onboarding, contracts, calculator, documents)
  components/ui/       # Tekrar kullanılabilir koyu tema bileşenleri
  features/            # Ekran bazlı özellik modülleri
  services/api/        # FastAPI istemcisi, şemalar ve açık Örnek Mod adaptörü
  stores/              # Zustand durum yönetimi
  hooks/               # Tema ve TanStack Query kancaları
  theme/               # Renk, tipografi, boşluk ve yarıçap token'ları
  types/               # Ortak TypeScript tipleri
  utils/               # PII maskeleme, deterministik kira hesabı, şablonlar, Secure Store yardımcıları
docs/
  BACKEND_API.md       # Beklenen Python FastAPI uç nokta sözleşmesi
```

### Kurulum ve Çalıştırma

```bash
npm install
npx expo start
```

### Fiziksel Android / iOS Cihazda Çalıştırma

1. Telefonunuza **Expo Go** uygulamasını yükleyin (Google Play veya App Store).
2. Bilgisayarınız ve telefonunuzun aynı Wi-Fi ağında olduğundan emin olun.
3. Terminalde `npx expo start` komutunu çalıştırın.
4. Android’de **Expo Go** içinden QR kodu tarayın; iOS’ta **Kamera** uygulamasıyla QR kodu tarayın.
5. Android emülatör için `npm run android`, iOS simülatör için `npm run ios`, web önizleme için `npm run web` komutunu kullanabilirsiniz.

### Backend API URL Yapılandırması

1. `.env.example` dosyasını `.env` olarak kopyalayın:
   ```env
   EXPO_PUBLIC_API_BASE_URL=https://api.kirabilge.tr
   EXPO_PUBLIC_ENABLE_MOCK_MODE=false
   ```
2. Yerel ağda çalışan bir FastAPI sunucusuna fiziksel telefondan bağlanmak için `localhost` yerine bilgisayarınızın yerel IP adresini kullanın (ör. `http://192.168.1.25:8000`).
3. Alternatif olarak uygulama içindeki **Ayarlar > Backend Bağlantısı** ekranından `API_BASE_URL` değerini kaydedip bağlantıyı test edebilirsiniz.
4. Backend bağlı değilken uygulama açıkça **Örnek Mod** etiketiyle önizleme verileri üretir; canlı BİLGE bağlantısı gibi davranmaz.
5. Detaylı FastAPI uç nokta ve JSON şemaları için `docs/BACKEND_API.md` dosyasına bakın.
