# KiraBilge Mobil — FastAPI Backend API Sözleşmesi

Bu doküman, KiraBilge Expo / React Native mobil istemcisinin (`src/services/api/schemas.ts`) beklediği Python **FastAPI** uç noktalarını ve JSON şemalarını tanımlar.

Mobil uygulama **model anahtarı veya RAG mantığı barındırmaz**. BİLGE modeli, vektör arama, OCR ve resmi TÜİK TÜFE veri doğrulaması bu backend katmanında çalışır.

## Temel Kurallar

- **Base URL:** `EXPO_PUBLIC_API_BASE_URL` veya uygulama içindeki **Ayarlar > API_BASE_URL** alanı (canlı ortamda **HTTPS** zorunludur).
- **Kimlik doğrulama:** İsteğe bağlı `Authorization: Bearer <token>` başlığı desteklenir.
- **Örnek Mod:** Backend erişimi yokken uygulama açıkça **"Örnek Mod"** etiketiyle çalışır.

## Uç Noktalar

### 1. Sağlık Kontrolü
`GET /api/v1/health`

```json
{
  "status": "ok",
  "service": "KiraBilge FastAPI",
  "version": "1.0.0",
  "model": "bilge-...",
  "timestamp": "2026-12-18T12:00:00Z"
}
```

### 2. Soru-Cevap (RAG + BİLGE)
`POST /api/v1/chat`

İstek:
```json
{
  "question": "Ev sahibim kirayı %60 artırmak istiyor, yasal mı?",
  "conversation_id": "conv_123",
  "user_context": {
    "role": "kiraci",
    "city": "İstanbul",
    "contract_start_date": "2023-07-01",
    "current_rent": 20000
  },
  "stream": false
}
```

Yanıt:
```json
{
  "conversation_id": "conv_123",
  "message_id": "msg_456",
  "answer": "6098 sayılı TBK m. 344 uyarınca...",
  "confidence": "yuksek",
  "confidence_reason": "Doğrudan TBK m. 344 hükmüne dayanmaktadır.",
  "is_out_of_scope": false,
  "citations": [
    {
      "article": "Madde 344",
      "law": "6098 sayılı TBK",
      "title": "Kira bedelinin belirlenmesi",
      "excerpt": "...",
      "sourceUrl": "https://www.mevzuat.gov.tr/..."
    }
  ],
  "follow_up_questions": ["Kira artışı itiraz mektubu nasıl hazırlanır?"],
  "disclaimer": "Genel bilgilendirme amaçlıdır...",
  "created_at": "2026-12-18T12:00:00Z"
}
```

### 3. Konuşma Geçmişi
`GET /api/v1/chat/history`

### 4. Sözleşme Risk Analizi
`POST /api/v1/contracts/analyze`

İstek:
```json
{
  "text": "Maskelenmiş sözleşme metni...",
  "file_name": "kira_sozlesmesi.pdf",
  "source_type": "text",
  "mime_type": "application/pdf",
  "file_base64": "...",
  "consent_accepted": true,
  "pii_already_masked": true
}
```

### 5. Deterministik Kira Artışı Hesaplayıcı
`POST /api/v1/calculator/rent-increase`

İstek:
```json
{
  "currentRent": 20000,
  "contractStartDate": "2023-07-01",
  "increaseDate": "2026-07-01",
  "manualTufeRate": 43.23,
  "proposedRent": 34000
}
```

### 6. Dilekçe / İhtarname Taslağı Üretimi
`POST /api/v1/documents/generate`

İstek:
```json
{
  "template_id": "kira_artis_itiraz",
  "fields": {
    "tenantName": "Ahmet Yılmaz",
    "currentRent": "20000"
  },
  "tone": "resmi"
}
```

### 7. Hesap Oluşturma
`POST /api/v1/auth/register`

İstek:
```json
{
  "email": "ornek@eposta.com",
  "phone": "+905551234567",
  "password": "********",
  "password_confirm": "********"
}
```

Yanıt (`200` / `201`):
```json
{
  "access_token": "eyJ...",
  "token_type": "bearer",
  "user": {
    "id": "usr_123",
    "email": "ornek@eposta.com",
    "phone": "+905551234567",
    "created_at": "2026-12-19T12:00:00Z"
  }
}
```

### 8. Giriş Yapma
`POST /api/v1/auth/login`

İstek (`identifier` e-posta veya Türkiye telefon numarası olabilir):
```json
{
  "identifier": "ornek@eposta.com",
  "password": "********"
}
```

Yanıt: `register` ile aynı `AuthResponseSchema` yapısını döner.

### 9. Çıkış Yapma
`POST /api/v1/auth/logout`

`Authorization: Bearer <token>` başlığıyla oturumu sonlandırır.

### 10. Aktif Kullanıcı Bilgisi
`GET /api/v1/auth/me`

`Authorization: Bearer <token>` başlığıyla mevcut kullanıcı nesnesini (`id`, `email`, `phone`, `created_at`) döner.

> **Not:** Örnek Mod açıkken hesap oluşturma ve giriş işlemleri cihazda Secure Store (web'de `localStorage`) üzerinde tuzlanmış özetle (salted hash) saklanır ve sunucuya gönderilmez.

