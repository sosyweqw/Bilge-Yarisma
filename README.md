<img width="1728" height="576" alt="Gemini_Generated_Image_f6c4747f0594cd49" src="https://github.com/user-attachments/assets/bbb18998-a820-4610-95dd-58297502b00d" />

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

<img width="1672" height="941" alt="KiraBilge_ Kira Hakları Asistanı" src="https://github.com/user-attachments/assets/e7e24ced-c430-464c-8e79-7410b0fd95a2" />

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
<img width="540" height="540" alt="52hhkJ5wQo_r6Izt6mLbfew9KAqW3dvDfBAySPm3kYf6FiBqv_Z8c-jwJNy-jsEyXvUiN4N0f6T_QqOfB5IGuapao9n2E4Z_Ao21p73Kz_ohzO9A5Cs_4FKmicSgxKMU0jbeI1xAynV3f0EDx0fNJ95Z-5gKPiu2sF9N7pSCr3sjYTrCVU2BJ5jimJXZTX5F" src="https://github.com/user-attachments/assets/284901b5-5916-4bf7-868b-dc0275b400df" /><img width="1280" height="1280" alt="JUa9DahNheJUGVjQmTtDVdVLgDdPdmCQ5FotJ9-ES8xMakUMuFecmEdOnirujD9_2AgV6h162HsRaR3GBZppjX2fsKVQMqtp94-sx-bGQ61cqStvIgCXMUsNFxYm6bdr3PwxrOY6scd25KTrXYQMe79UBBqoVCvLKeC9NWkN4X1kkgte7QmuwzTrL253lqMn" src="https://github.com/user-attachments/assets/4287e646-7702-435a-bafe-afe86cb76645" /><img width="2048" height="2048" alt="a3raCzV3K4JVBk61PTansRs_HemZG2KvGdnWpufmoUmfuf2PanvoMb1iepVd_Jvkpa4hB3KzpL2HUEvx0_VVrmzDmeczf7RAeub6ek_nqfT6xCuKWieWXjV_lXki3McAx0GYq8x7Mh59oqMlXjIpTdrm-hK3SFQzSVK2ks9Zh9_6ueK0dIYIRvBpWBndt4f6" src="https://github.com/user-attachments/assets/4b812aac-ffdc-4d91-b10e-e949750b0d1f" />


