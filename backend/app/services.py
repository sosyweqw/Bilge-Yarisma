import base64
import hashlib
import hmac
import io
import json
import os
import re
import secrets
import sqlite3
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

import httpx
from pypdf import PdfReader

from .config import (
    AUTH_DB_PATH,
    GROQ_API_BASE_URL,
    GROQ_PRIMARY_MODEL,
    MAX_CONTRACT_FILE_BYTES,
    get_groq_api_key,
    is_groq_configured,
)

TEMP_CAP_START = "2022-06-11"
TEMP_CAP_END = "2024-07-01"
PREVIEW_DEFAULT_TUFE_RATE = 43.23

CORE_LEGISLATION = [
    {
        "id": "tbk-344",
        "lawCode": "TBK",
        "lawName": "6098 sayılı Türk Borçlar Kanunu",
        "articleNumber": "m. 344",
        "title": "Kira bedelinin belirlenmesi ve TÜFE üst sınırı",
        "text": "Yenilenen kira dönemlerinde uygulanacak kira bedeline ilişkin anlaşmalar, bir önceki kira yılında TÜFE oniki aylık ortalamalara göre değişim oranını geçmemek koşuluyla geçerlidir. Beş yıldan uzun süreli veya beş yıldan sonra yenilenen kira sözleşmelerinde hâkim, TÜFE oranı, kiralananın durumu ve emsal kira bedellerini göz önünde tutarak hakkaniyete uygun bedel belirler.",
        "effectiveStatus": "yururlukte",
        "isLatest": True,
        "updatedAt": "2024-07-01",
        "sourceUrl": "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5",
    },
    {
        "id": "tbk-342",
        "lawCode": "TBK",
        "lawName": "6098 sayılı Türk Borçlar Kanunu",
        "articleNumber": "m. 342",
        "title": "Kiracının güvence (depozito) vermesi",
        "text": "Konut ve çatılı işyeri kiralarında güvence bedeli üç aylık kira bedelini aşamaz. Para veya kıymetli evrak verilmesi kararlaştırılmışsa kiracı, kiraya verenin onayı olmaksızın çekilmemek üzere vadeli tasarruf hesabına yatırır.",
        "effectiveStatus": "yururlukte",
        "isLatest": True,
        "updatedAt": "2024-01-01",
        "sourceUrl": "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5",
    },
    {
        "id": "tbk-346",
        "lawCode": "TBK",
        "lawName": "6098 sayılı Türk Borçlar Kanunu",
        "articleNumber": "m. 346",
        "title": "Kiracı aleyhine düzenleme yasağı (cezai şart ve muacceliyet)",
        "text": "Kiracıya kira bedeli ve yan giderler dışında başka bir ödeme yükümlülüğü getirilemez. Özellikle kira bedelinin zamanında ödenmemesi hâlinde ceza koşulu ödeneceği veya sonraki kira bedellerinin muaccel olacağı anlaşmaları geçersizdir.",
        "effectiveStatus": "yururlukte",
        "isLatest": True,
        "updatedAt": "2024-01-01",
        "sourceUrl": "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5",
    },
    {
        "id": "tbk-301",
        "lawCode": "TBK",
        "lawName": "6098 sayılı Türk Borçlar Kanunu",
        "articleNumber": "m. 301",
        "title": "Kiralananı kullanıma elverişli bulundurma borcu",
        "text": "Kiraya veren, kiralananı kararlaştırılan tarihte, sözleşmede amaçlanan kullanıma elverişli bir durumda teslim etmek ve sözleşme süresince bu durumda bulundurmakla yükümlüdür.",
        "effectiveStatus": "yururlukte",
        "isLatest": True,
        "updatedAt": "2024-01-01",
        "sourceUrl": "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5",
    },
    {
        "id": "tbk-352",
        "lawCode": "TBK",
        "lawName": "6098 sayılı Türk Borçlar Kanunu",
        "articleNumber": "m. 352",
        "title": "Tahliye taahhüdü ve iki haklı ihtar",
        "text": "Kiracı, kiralananın teslim edilmesinden sonra belirli bir tarihte boşaltmayı yazılı olarak üstlenmişse kiraya veren icra veya dava yoluyla tahliye isteyebilir. Sözleşme ile aynı tarihte alınan tahliye taahhüdü geçerlilik bakımından tartışmalıdır.",
        "effectiveStatus": "yururlukte",
        "isLatest": True,
        "updatedAt": "2024-01-01",
        "sourceUrl": "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5",
    },
    {
        "id": "tkhk-11",
        "lawCode": "TKHK",
        "lawName": "6502 sayılı Tüketicinin Korunması Hakkında Kanun",
        "articleNumber": "m. 11",
        "title": "Ayıplı malda tüketicinin seçimlik hakları",
        "text": "Malın ayıplı olduğunun anlaşılması durumunda tüketici; sözleşmeden dönme, ayıp oranında indirim, ücretsiz onarım veya ayıpsız misliyle değişim haklarından birini kullanabilir.",
        "effectiveStatus": "yururlukte",
        "isLatest": True,
        "updatedAt": "2024-01-01",
        "sourceUrl": "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6502&MevzuatTur=1&MevzuatTertip=5",
    },
    {
        "id": "tbk-344-gecici25",
        "lawCode": "7456 s. Kanun",
        "lawName": "6098 sayılı TBK Geçici m. 1 ve 2 (%25 Sınırı)",
        "articleNumber": "Geçici m. 2",
        "title": "Konut kiralarında geçici %25 artış sınırı (süresi doldu)",
        "text": "11.06.2022 ile 01.07.2024 tarihleri arasında yenilenen konut kira sözleşmelerinde uygulanmış olan geçici %25 artış sınırı 01.07.2024 itibarıyla sona ermiştir.",
        "effectiveStatus": "suresi_doldu",
        "isLatest": False,
        "updatedAt": "2024-07-01",
        "sourceUrl": "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=6098&MevzuatTur=1&MevzuatTertip=5",
    },
]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _get_conn() -> sqlite3.Connection:
    os.makedirs(os.path.dirname(os.path.abspath(AUTH_DB_PATH)), exist_ok=True)
    conn = sqlite3.connect(AUTH_DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            phone TEXT UNIQUE NOT NULL,
            salt TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            expires_at REAL NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
        """
    )
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS chat_history (
            id TEXT PRIMARY KEY,
            user_id TEXT NOT NULL,
            conversation_id TEXT NOT NULL,
            title TEXT NOT NULL,
            messages_json TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
        )
        """
    )
    conn.commit()
    return conn


def hash_password(password: str, salt_hex: str) -> str:
    return hashlib.scrypt(
        password.encode("utf-8"),
        salt=bytes.fromhex(salt_hex),
        n=2**14,
        r=8,
        p=1,
        dklen=64,
    ).hex()


def verify_password(password: str, salt_hex: str, expected_hex: str) -> bool:
    actual = hash_password(password, salt_hex)
    return hmac.compare_digest(actual, expected_hex)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def normalize_email(raw: str) -> str:
    return raw.strip().lower()


def normalize_phone_tr(raw: str) -> str:
    digits = re.sub(r"\D", "", raw or "")
    if digits.startswith("90") and len(digits) == 12:
        return "0" + digits[2:]
    if len(digits) == 10 and digits.startswith("5"):
        return "0" + digits
    return digits


def mask_sensitive_tr(text: str) -> Tuple[str, Dict[str, int]]:
    summary = {"tcKimlik": 0, "iban": 0, "phone": 0, "email": 0, "address": 0, "total": 0}

    def _sub_count(pattern: str, repl: str, key: str, flags: int = 0) -> None:
        nonlocal text

        def _cb(m: re.Match) -> str:
            summary[key] += 1
            if key == "address":
                return f"{m.group(1)}{repl}"
            return repl

        text = re.sub(pattern, _cb, text, flags=flags)

    _sub_count(r"\bTR\s?\d{2}(?:\s?\d{4}){5}\s?\d{2}\b", "[IBAN_GİZLENDİ]", "iban", re.I)
    _sub_count(r"(?<!\d)[1-9]\d{10}(?!\d)", "[TC_KİMLİK_GİZLENDİ]", "tcKimlik")
    _sub_count(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b", "[EPOSTA_GİZLENDİ]", "email")
    _sub_count(r"(?:\+90|0090|0)?\s?\(?5\d{2}\)?[\s.-]?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}\b", "[TELEFON_GİZLENDİ]", "phone")
    _sub_count(r"^(\s*(?:açık\s+adres|adres|ikametgah|tebligat\s+adresi)\s*[:\-]\s*)(.+)$", "[ADRES_GİZLENDİ]", "address", re.I | re.M)

    summary["total"] = sum(v for k, v in summary.items() if k != "total")
    return text, summary


def extract_pdf_text(file_bytes: bytes) -> str:
    if len(file_bytes) > MAX_CONTRACT_FILE_BYTES:
        raise ValueError("FILE_TOO_LARGE:Dosya boyutu 5 MB sınırını aşıyor.")
    if not file_bytes.startswith(b"%PDF-"):
        raise ValueError("INVALID_PDF:Seçilen dosya geçerli bir PDF belgesi değil.")
    reader = PdfReader(io.BytesIO(file_bytes))
    chunks: List[str] = []
    for page in reader.pages[:40]:
        page_text = page.extract_text() or ""
        if page_text.strip():
            chunks.append(page_text.strip())
    combined = "\n\n".join(chunks).strip()
    if len(re.findall(r"[A-Za-zÇĞİÖŞÜçğıöşü]", combined)) < 25:
        raise ValueError(
            "PDF_TEXT_EMPTY:Bu PDF dosyasından seçilebilir metin çıkarılamadı (taranmış görsel PDF olabilir)."
        )
    return combined[:30000]


def search_legislation(query: str, top_k: int = 5, include_historical: bool = False) -> List[Dict[str, Any]]:
    tokens = set(re.findall(r"[a-zçğıöşü0-9]{2,}", query.lower()))
    scored = []
    for doc in CORE_LEGISLATION:
        if not include_historical and not doc["isLatest"]:
            continue
        haystack = f"{doc['lawCode']} {doc['lawName']} {doc['articleNumber']} {doc['title']} {doc['text']}".lower()
        overlap = sum(1 for t in tokens if t in haystack)
        score = round(min(1.0, overlap / max(1, len(tokens))), 3) if tokens else 0.0
        scored.append({"doc": doc, "score": score})
    scored.sort(key=lambda x: x["score"], reverse=True)
    return scored[:top_k]


async def call_groq_chat(
    messages: List[Dict[str, str]],
    model: Optional[str] = None,
    temperature: float = 0.1,
    max_tokens: int = 1200,
) -> Tuple[str, str, int]:
    if not is_groq_configured():
        raise RuntimeError(
            "MISSING_API_KEY:Sunucuda GROQ_API_KEY tanımlı değil. Canlı yapay zekâ yanıtı üretilemiyor."
        )
    used_model = model or GROQ_PRIMARY_MODEL
    api_key = get_groq_api_key()
    endpoint = f"{GROQ_API_BASE_URL}/chat/completions"
    started = time.perf_counter()
    last_err: Optional[Exception] = None

    async with httpx.AsyncClient(timeout=35.0) as client:
        for attempt in range(3):
            try:
                resp = await client.post(
                    endpoint,
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": used_model,
                        "messages": messages,
                        "temperature": temperature,
                        "max_tokens": max_tokens,
                    },
                )
                if resp.status_code == 429 or resp.status_code >= 500:
                    last_err = RuntimeError(f"GROQ_HTTP_{resp.status_code}:Groq API geçici hata ({resp.status_code}).")
                    if attempt < 2:
                        import asyncio
                        await asyncio.sleep(0.8 * (2**attempt))
                        continue
                    raise last_err
                if resp.status_code >= 400:
                    raise RuntimeError(f"GROQ_HTTP_{resp.status_code}:Groq API isteği reddetti ({resp.status_code}).")
                data = resp.json()
                content = (
                    data.get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                    .strip()
                )
                latency_ms = int((time.perf_counter() - started) * 1000)
                return content, used_model, latency_ms
            except httpx.HTTPError as exc:
                last_err = exc
                if attempt < 2:
                    import asyncio
                    await asyncio.sleep(0.8 * (2**attempt))
                    continue
    raise RuntimeError(f"GROQ_NETWORK:Groq API bağlantısı başarısız: {last_err}")


def format_try(val: float) -> str:
    formatted = f"{val:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"₺{formatted}"


def calculate_rent_increase(payload: Dict[str, Any]) -> Dict[str, Any]:
    current_rent = float(payload.get("currentRent", 0))
    start_date = str(payload.get("contractStartDate", "")).strip()
    inc_date = str(payload.get("increaseDate", "")).strip()
    if current_rent <= 0 or current_rent > 50_000_000:
        raise ValueError("Geçerli bir mevcut kira tutarı girin.")
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", start_date) or not re.match(r"^\d{4}-\d{2}-\d{2}$", inc_date):
        raise ValueError("Tarihler YYYY-MM-DD biçiminde olmalıdır.")
    if inc_date < start_date:
        raise ValueError("Artış tarihi sözleşme başlangıcından önce olamaz.")

    manual_tufe_raw = payload.get("manualTufeRate")
    manual_tufe = float(manual_tufe_raw) if manual_tufe_raw not in (None, "") else None
    if manual_tufe is not None and not (0 <= manual_tufe <= 300):
        raise ValueError("TÜFE oranı 0 ile 300 arasında olmalıdır.")

    proposed_raw = payload.get("proposedRent")
    proposed_rent = float(proposed_raw) if proposed_raw not in (None, "") else None

    in_temp_cap = TEMP_CAP_START <= inc_date < TEMP_CAP_END
    applied_limit = 25.0 if in_temp_cap else (manual_tufe if manual_tufe is not None else PREVIEW_DEFAULT_TUFE_RATE)
    max_inc = round(current_rent * (applied_limit / 100.0), 2)
    max_legal = round(current_rent + max_inc, 2)

    dt_start = datetime.strptime(start_date, "%Y-%m-%d")
    dt_inc = datetime.strptime(inc_date, "%Y-%m-%d")
    is_five_year = ((dt_inc - dt_start).days / 365.25) >= 5

    rule = (
        "Geçici %25 Konut Kira Artış Sınırı (11.06.2022 – 01.07.2024 dönemi)"
        if in_temp_cap
        else "6098 sayılı TBK m. 344 — TÜFE 12 Aylık Ortalama Değişim Oranı Üst Sınırı"
    )
    breakdown = [
        f"1. Mevcut aylık kira bedeli: {format_try(current_rent)}",
        f"2. Sözleşme başlangıcı: {start_date} · Artış tarihi: {inc_date}",
        f"3. Uygulanan kural: {rule}",
        f"4. Yasal üst sınır oranı: %{applied_limit:.2f}".replace(".", ","),
        f"5. Maksimum artış tutarı: {format_try(max_inc)}",
        f"6. Uygulanabilecek en yüksek yeni kira: {format_try(max_legal)}",
    ]

    result: Dict[str, Any] = {
        "id": f"calc_{secrets.token_hex(6)}",
        "createdAt": utc_now_iso(),
        "currentRent": current_rent,
        "contractStartDate": start_date,
        "increaseDate": inc_date,
        "appliedLimitPercent": applied_limit,
        "maxIncreaseAmount": max_inc,
        "maxLegalRent": max_legal,
        "ruleApplied": rule,
        "officialDataSource": (
            "7409 / 7456 sayılı Kanun geçici hükümleri"
            if in_temp_cap
            else "Kullanıcı TÜFE girişi / sunucu referans oranı (resmi doğrulama: tuik.gov.tr)"
        ),
        "dataReferenceDate": inc_date,
        "isFiveYearEligible": is_five_year,
        "breakdown": breakdown,
        "disclaimer": "Bu hesaplama deterministik matematiksel formülle üretilmiş genel bilgilendirme amaçlı bir ön hesaptır.",
    }
    if proposed_rent is not None and proposed_rent > 0:
        prop_pct = round(((proposed_rent - current_rent) / current_rent) * 100.0, 2)
        diff = round(proposed_rent - max_legal, 2)
        result["proposedRent"] = proposed_rent
        result["proposedPercent"] = prop_pct
        result["differenceFromLegal"] = diff
        result["isProposalAboveLimit"] = proposed_rent > max_legal
        breakdown.append(f"7. Talep edilen kira: {format_try(proposed_rent)} (%{prop_pct:.2f}) · Fark: {format_try(diff)}")
    if is_five_year:
        breakdown.append("Not: Sözleşme 5 yılı doldurmuştur; TBK m. 344/3 kapsamında kira tespit davası gündeme gelebilir.")
    return result


# Auth helpers
def db_register(email: str, phone: str, password: str, password_confirm: Optional[str]) -> Dict[str, Any]:
    clean_email = normalize_email(email)
    clean_phone = normalize_phone_tr(phone)
    if not re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$", clean_email):
        raise ValueError("INVALID_EMAIL:Geçerli bir e-posta adresi girin.")
    if not re.match(r"^05\d{9}$", clean_phone):
        raise ValueError("INVALID_PHONE:Geçerli bir Türkiye cep telefonu numarası girin (05XX XXX XX XX).")
    if len(password) < 6 or len(password) > 128:
        raise ValueError("INVALID_PASSWORD:Şifre 6 ile 128 karakter arasında olmalıdır.")
    if password_confirm is not None and password != password_confirm:
        raise ValueError("PASSWORD_MISMATCH:Girilen şifreler birbiriyle eşleşmiyor.")

    conn = _get_conn()
    try:
        if conn.execute("SELECT 1 FROM users WHERE email = ?", (clean_email,)).fetchone():
            raise ValueError("EMAIL_EXISTS:Bu e-posta adresi ile zaten bir hesap kayıtlı.")
        if conn.execute("SELECT 1 FROM users WHERE phone = ?", (clean_phone,)).fetchone():
            raise ValueError("PHONE_EXISTS:Bu telefon numarası ile zaten bir hesap kayıtlı.")
        user_id = f"usr_{secrets.token_hex(8)}"
        salt_hex = secrets.token_hex(16)
        pw_hash = hash_password(password, salt_hex)
        created_at = utc_now_iso()
        token = secrets.token_urlsafe(32)
        conn.execute(
            "INSERT INTO users (id, email, phone, salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (user_id, clean_email, clean_phone, salt_hex, pw_hash, created_at),
        )
        conn.execute(
            "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
            (hash_token(token), user_id, time.time() + 60 * 60 * 24 * 30),
        )
        conn.commit()
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {"id": user_id, "email": clean_email, "phone": clean_phone, "created_at": created_at},
        }
    finally:
        conn.close()


def db_login(identifier: str, password: str) -> Dict[str, Any]:
    trimmed = (identifier or "").strip()
    is_email = "@" in trimmed
    norm_id = normalize_email(trimmed) if is_email else normalize_phone_tr(trimmed)
    col = "email" if is_email else "phone"
    conn = _get_conn()
    try:
        row = conn.execute(f"SELECT * FROM users WHERE {col} = ?", (norm_id,)).fetchone()
        if not row or not verify_password(password, row["salt"], row["password_hash"]):
            raise ValueError("INVALID_CREDENTIALS:E-posta/telefon veya şifre hatalı.")
        token = secrets.token_urlsafe(32)
        conn.execute(
            "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
            (hash_token(token), row["id"], time.time() + 60 * 60 * 24 * 30),
        )
        conn.commit()
        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": row["id"],
                "email": row["email"],
                "phone": row["phone"],
                "created_at": row["created_at"],
            },
        }
    finally:
        conn.close()


def db_get_user_by_token(token: Optional[str]) -> Optional[Dict[str, Any]]:
    if not token or token.startswith("local_"):
        return None
    conn = _get_conn()
    try:
        row = conn.execute(
            """
            SELECT u.id, u.email, u.phone, u.created_at
            FROM sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = ? AND s.expires_at > ?
            """,
            (hash_token(token), time.time()),
        ).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def db_logout_token(token: Optional[str]) -> None:
    if not token:
        return
    conn = _get_conn()
    try:
        conn.execute("DELETE FROM sessions WHERE token_hash = ?", (hash_token(token),))
        conn.commit()
    finally:
        conn.close()


def db_save_chat_exchange(user_id: str, conv_id: str, user_msg: Dict[str, Any], asst_msg: Dict[str, Any]) -> None:
    conn = _get_conn()
    try:
        row = conn.execute(
            "SELECT id, messages_json FROM chat_history WHERE user_id = ? AND conversation_id = ?",
            (user_id, conv_id),
        ).fetchone()
        now_iso = utc_now_iso()
        if row:
            msgs = json.loads(row["messages_json"])
            msgs.extend([user_msg, asst_msg])
            msgs = msgs[-60:]
            conn.execute(
                "UPDATE chat_history SET messages_json = ?, updated_at = ? WHERE id = ?",
                (json.dumps(msgs, ensure_ascii=False), now_iso, row["id"]),
            )
        else:
            title = user_msg.get("content", "Sohbet").strip()[:64]
            conn.execute(
                "INSERT INTO chat_history (id, user_id, conversation_id, title, messages_json, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
                (f"ch_{secrets.token_hex(6)}", user_id, conv_id, title, json.dumps([user_msg, asst_msg], ensure_ascii=False), now_iso),
            )
        conn.commit()
    finally:
        conn.close()


def db_get_chat_history(user_id: str) -> List[Dict[str, Any]]:
    conn = _get_conn()
    try:
        rows = conn.execute(
            "SELECT conversation_id, title, messages_json, updated_at FROM chat_history WHERE user_id = ? ORDER BY updated_at DESC LIMIT 40",
            (user_id,),
        ).fetchall()
        return [
            {
                "id": r["conversation_id"],
                "title": r["title"],
                "updated_at": r["updated_at"],
                "messages": json.loads(r["messages_json"]),
            }
            for r in rows
        ]
    finally:
        conn.close()
