import base64
import json
import re
import secrets
from typing import Any, Dict, List, Optional

from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .config import (
    ALLOWED_MODELS,
    APP_NAME,
    APP_VERSION,
    GROQ_API_BASE_URL,
    GROQ_PRIMARY_MODEL,
    get_cors_origins,
    is_allowed_model,
    is_groq_configured,
)
from .services import (
    CORE_LEGISLATION,
    calculate_rent_increase,
    call_groq_chat,
    db_get_chat_history,
    db_get_user_by_token,
    db_login,
    db_logout_token,
    db_register,
    db_save_chat_exchange,
    extract_pdf_text,
    format_try,
    mask_sensitive_tr,
    search_legislation,
    utc_now_iso,
)

app = FastAPI(title=APP_NAME, version=APP_VERSION)

cors_origins = get_cors_origins()
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


def extract_bearer(authorization: Optional[str] = Header(default=None)) -> Optional[str]:
    if not authorization:
        return None
    parts = authorization.split(" ", 1)
    if len(parts) == 2 and parts[0].lower() == "bearer":
        tok = parts[1].strip()
        return tok if tok and not tok.startswith("local_") else None
    return None


def get_optional_user(token: Optional[str] = Depends(extract_bearer)) -> Optional[Dict[str, Any]]:
    return db_get_user_by_token(token)


def require_user(token: Optional[str] = Depends(extract_bearer)) -> Dict[str, Any]:
    user = db_get_user_by_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Bu işlem için geçerli bir oturum gerekiyor.")
    return user


# --- Pydantic Schemas ---
class AuthRegisterRequest(BaseModel):
    email: str
    phone: str
    password: str
    password_confirm: Optional[str] = None


class AuthLoginRequest(BaseModel):
    identifier: str
    password: str


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    conversation_id: Optional[str] = None
    user_context: Optional[Dict[str, Any]] = None
    model: Optional[str] = None
    stream: Optional[bool] = False


class ContractAnalyzeRequest(BaseModel):
    text: Optional[str] = None
    file_name: Optional[str] = "Sözleşme Metni"
    source_type: str = "text"
    mime_type: Optional[str] = None
    file_base64: Optional[str] = None
    consent_accepted: bool = False
    pii_already_masked: bool = False


class RentCalculateRequest(BaseModel):
    currentRent: float
    contractStartDate: str
    increaseDate: str
    manualTufeRate: Optional[float] = None
    proposedRent: Optional[float] = None


class DocumentGenerateRequest(BaseModel):
    template_id: str
    fields: Dict[str, str] = Field(default_factory=dict)
    tone: Optional[str] = "resmi"
    use_llm_polish: Optional[bool] = False


# --- Endpoints ---
@app.get("/api/v1/health")
def health_check() -> Dict[str, Any]:
    active_docs = sum(1 for d in CORE_LEGISLATION if d["isLatest"])
    hist_docs = len(CORE_LEGISLATION) - active_docs
    return {
        "status": "ok",
        "service": APP_NAME,
        "version": APP_VERSION,
        "provider": "groq",
        "model": GROQ_PRIMARY_MODEL,
        "groqConfigured": is_groq_configured(),
        "legislation": {
            "version": "tr-mevzuat-fastapi-v2.0",
            "activeDocs": active_docs,
            "historicalDocs": hist_docs,
        },
        "timestamp": utc_now_iso(),
    }


@app.get("/api/v1/models")
def list_models() -> Dict[str, Any]:
    return {
        "provider": "groq",
        "baseUrl": GROQ_API_BASE_URL,
        "primaryModel": GROQ_PRIMARY_MODEL,
        "configured": is_groq_configured(),
        "models": ALLOWED_MODELS,
    }


@app.get("/api/v1/rag/legislation")
def get_legislation(include_historical: bool = Query(default=False)) -> Dict[str, Any]:
    docs = [d for d in CORE_LEGISLATION if include_historical or d["isLatest"]]
    return {"docs": docs, "total": len(docs)}


@app.get("/api/v1/rag/search")
def rag_search(
    q: str = Query(min_length=1, max_length=500),
    top_k: int = Query(default=5, ge=1, le=15),
    include_historical: bool = Query(default=False),
) -> Dict[str, Any]:
    return {"query": q, "results": search_legislation(q, top_k=top_k, include_historical=include_historical)}


@app.post("/api/v1/auth/register", status_code=201)
def register(payload: AuthRegisterRequest) -> Dict[str, Any]:
    try:
        return db_register(payload.email, payload.phone, payload.password, payload.password_confirm)
    except ValueError as exc:
        msg = str(exc)
        status = 409 if "EXISTS:" in msg else 400
        raise HTTPException(status_code=status, detail=msg.split(":", 1)[-1])


@app.post("/api/v1/auth/login")
def login(payload: AuthLoginRequest) -> Dict[str, Any]:
    try:
        return db_login(payload.identifier, payload.password)
    except ValueError as exc:
        raise HTTPException(status_code=401, detail=str(exc).split(":", 1)[-1])


@app.post("/api/v1/auth/logout")
def logout(token: Optional[str] = Depends(extract_bearer)) -> Dict[str, bool]:
    db_logout_token(token)
    return {"logged_out": True}


@app.get("/api/v1/auth/me")
def me(user: Dict[str, Any] = Depends(require_user)) -> Dict[str, Any]:
    return {"user": user}


@app.get("/api/v1/chat/history")
def chat_history(user: Dict[str, Any] = Depends(require_user)) -> Dict[str, Any]:
    return {"conversations": db_get_chat_history(user["id"])}


@app.post("/api/v1/chat")
async def chat(
    payload: ChatRequest,
    user: Optional[Dict[str, Any]] = Depends(get_optional_user),
) -> Dict[str, Any]:
    if not is_groq_configured():
        raise HTTPException(
            status_code=503,
            detail="Sunucuda GROQ_API_KEY tanımlı değil. Canlı yapay zekâ yanıtı için Render ortam değişkenlerinden GROQ_API_KEY ekleyin.",
        )

    rag_hits = search_legislation(payload.question, top_k=5, include_historical=False)
    context_lines = [
        f"[K{i+1}] {h['doc']['lawCode']} {h['doc']['articleNumber']} — {h['doc']['title']}: {h['doc']['text']} ({h['doc']['sourceUrl']})"
        for i, h in enumerate(rag_hits)
    ]
    system_prompt = (
        "Sen KiraBilge hukuk bilgilendirme asistanısın. "
        "Yalnızca aşağıdaki [K#] mevzuat kaynaklarına dayanarak sade, Türkçe ve tarafsız bilgi ver. "
        "Kaynakta olmayan madde veya karar UYDURMA. Belirsizlik varsa açıkça belirt.\n\n"
        "MEVZUAT:\n" + "\n".join(context_lines)
    )
    selected_model = payload.model if payload.model and is_allowed_model(payload.model) else GROQ_PRIMARY_MODEL

    try:
        answer, used_model, latency_ms = await call_groq_chat(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": payload.question.strip()},
            ],
            model=selected_model,
            temperature=0.1,
            max_tokens=1200,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc).split(":", 1)[-1])

    citations = [
        {
            "id": h["doc"]["id"],
            "law": h["doc"]["lawName"],
            "article": h["doc"]["articleNumber"],
            "title": h["doc"]["title"],
            "excerpt": h["doc"]["text"][:240],
            "sourceUrl": h["doc"]["sourceUrl"],
            "effectiveStatus": h["doc"]["effectiveStatus"],
            "isLatest": h["doc"]["isLatest"],
            "updatedAt": h["doc"]["updatedAt"],
        }
        for h in rag_hits
        if h["score"] > 0
    ]

    conv_id = (payload.conversation_id or f"c_{secrets.token_hex(6)}")[:80]
    msg_id = f"a_{secrets.token_hex(6)}"
    now_iso = utc_now_iso()
    confidence = "yuksek" if len(citations) >= 2 else ("orta" if len(citations) == 1 else "dusuk")

    if user:
        db_save_chat_exchange(
            user["id"],
            conv_id,
            {"id": f"u_{secrets.token_hex(4)}", "role": "user", "content": payload.question.strip(), "createdAt": now_iso},
            {"id": msg_id, "role": "assistant", "content": answer, "createdAt": now_iso, "citations": citations, "confidence": confidence},
        )

    return {
        "conversation_id": conv_id,
        "message_id": msg_id,
        "answer": answer,
        "confidence": confidence,
        "confidence_reason": f"{len(citations)} güncel mevzuat kaynağı ile eşleşti.",
        "is_out_of_scope": False,
        "abstained": False,
        "citations": citations,
        "model_used": used_model,
        "latency_ms": latency_ms,
        "follow_up_questions": [],
        "disclaimer": "KiraBilge bir avukat değildir; bu yanıt genel bilgilendirme amaçlıdır ve hukuki tavsiye niteliği taşımaz.",
        "created_at": now_iso,
    }


@app.post("/api/v1/calculator/rent-increase")
def rent_calculate(payload: RentCalculateRequest) -> Dict[str, Any]:
    try:
        return calculate_rent_increase(payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/v1/documents/generate")
async def generate_document(payload: DocumentGenerateRequest) -> Dict[str, Any]:
    titles = {
        "kira_artis_itiraz": "Kira Artışına İtiraz Mektubu",
        "depozito_iade": "Depozito İade Talebi Taslağı",
        "tamirat_bildirim": "Ayıp ve Tamirat Bildirimi Taslağı",
        "tespit_on_ihtar": "Kira Bedeli Tespiti Ön Yazısı",
    }
    if payload.template_id not in titles:
        raise HTTPException(status_code=400, detail="Geçersiz belge şablonu seçildi.")

    f = payload.fields or {}
    today = utc_now_iso()[:10]
    header = "[TASLAK METİN — Göndermeden önce kişisel bilgileri doğrulayınız ve gerekirse bir avukata danışınız.]\n\n"

    def val(key: str, fallback: str) -> str:
        v = (f.get(key) or "").strip()
        return v[:1200] if v else fallback

    def money(key: str, fallback: str) -> str:
        raw = (f.get(key) or "").strip().replace(".", "").replace(",", ".")
        try:
            return format_try(float(raw))
        except Exception:
            return fallback

    if payload.template_id == "kira_artis_itiraz":
        content = (
            f"{header}Tarih: {today}\nSayın: {val('landlordName', '[Ev Sahibi Ad Soyad]')}\n"
            f"Konu: Kira Artışı Talebine İlişkin İtiraz ve Yasal Sınır Bildirimi\n\n"
            f"{val('propertyAddress', '[Kiralanan Adres]')} adresindeki taşınmazda {val('contractDate', '[Sözleşme Tarihi]')} başlangıçlı sözleşme ile kiracıyım.\n\n"
            f"Mevcut {money('currentRent', '[Mevcut Kira]')} kira bedelinin {money('requestedRent', '[Talep Edilen Kira]')} olması talep edilmiştir. 6098 sayılı TBK m. 344 uyarınca artış TÜFE 12 aylık ortalamasını (%{val('legalLimitPercent', '...')}) aşamaz. Yasal üst sınır {money('legalMaxRent', '[Yasal Üst Sınır]')} olup aşan kısmı kabul etmediğimi bildiririm.\n\n"
            f"Saygılarımla,\n{val('tenantName', '[Kiracı Ad Soyad]')}"
        )
    elif payload.template_id == "depozito_iade":
        content = (
            f"{header}Tarih: {today}\nSayın: {val('landlordName', '[Ev Sahibi Ad Soyad]')}\n"
            f"Konu: Güvence Bedelinin (Depozito) İadesi Talebi\n\n"
            f"{val('propertyAddress', '[Tahliye Edilen Adres]')} adresindeki konutu {val('evacuationDate', '[Anahtar Teslim Tarihi]')} tarihinde eksiksiz teslim ettim.\n"
            f"6098 sayılı TBK m. 342 kapsamında {money('depositAmount', '[Depozito Tutarı]')} güvence bedelinin 7 iş günü içinde {val('ibanNote', '[IBAN]')} hesabına iadesini talep ederim.\n\n"
            f"Saygılarımla,\n{val('tenantName', '[Kiracı Ad Soyad]')}"
        )
    elif payload.template_id == "tamirat_bildirim":
        content = (
            f"{header}Tarih: {today}\nSayın: {val('landlordName', '[Ev Sahibi Ad Soyad]')}\n"
            f"Konu: Kiralanan Konuttaki Ayıbın / Arızanın Giderilmesi Talebi\n\n"
            f"{val('propertyAddress', '[Kiralanan Adres]')} adresindeki konutta oluşan \"{val('issueDescription', '[Arıza açıklaması]')}\" arızasının 6098 sayılı TBK m. 301, 305-306 uyarınca {val('deadlineDays', '7')} gün içinde giderilmesini talep ederim.\n\n"
            f"Saygılarımla,\n{val('tenantName', '[Kiracı Ad Soyad]')}"
        )
    else:
        content = (
            f"{header}Tarih: {today}\nSayın: {val('recipientName', '[Muhatap Ad Soyad]')}\n"
            f"Konu: Kira Bedelinin Uyarlanması / Tespiti Hakkında Görüşme Daveti\n\n"
            f"{val('propertyAddress', '[Kiralanan Adres]')} adresindeki {val('contractDate', '[Sözleşme Tarihi]')} başlangıçlı sözleşmemizde 5 yıllık süre dolmuştur. TBK m. 344/3 çerçevesinde mevcut {money('currentRent', '[Mevcut Kira]')} kira bedelinin {money('proposedRent', '[Önerilen Kira]')} olarak güncellenmesini uzlaşma amacıyla öneririm.\n\n"
            f"Saygılarımla,\n{val('senderName', '[Gönderen Ad Soyad]')}"
        )

    return {
        "id": f"doc_{secrets.token_hex(6)}",
        "template_id": payload.template_id,
        "title": titles[payload.template_id],
        "content": content,
        "is_draft": True,
        "disclaimer": "Bu belge bilgilendirme amaçlı bir taslaktır; hukuki tavsiye yerine geçmez.",
        "created_at": utc_now_iso(),
    }


@app.post("/api/v1/contracts/analyze")
async def analyze_contract(payload: ContractAnalyzeRequest) -> Dict[str, Any]:
    if not payload.consent_accepted:
        raise HTTPException(status_code=400, detail="Sözleşme analizi için gizlilik onayı gereklidir.")

    source_type = payload.source_type if payload.source_type in ("text", "pdf", "image") else "text"
    file_name = (payload.file_name or "Sözleşme Metni").strip()[:140]

    if source_type == "text":
        raw_text = (payload.text or "").strip()
        if len(raw_text) < 30:
            raise HTTPException(status_code=400, detail="Lütfen en az 30 karakterlik sözleşme metni girin.")
    elif source_type == "pdf":
        if not payload.file_base64:
            raise HTTPException(status_code=400, detail="PDF içeriği gönderilmedi.")
        clean_b64 = re.sub(r"^data:[^;]+;base64,", "", payload.file_base64.strip())
        try:
            file_bytes = base64.b64decode(clean_b64, validate=False)
        except Exception:
            raise HTTPException(status_code=400, detail="Geçersiz dosya verisi.")
        if (payload.mime_type or "").lower() == "text/plain" or file_name.lower().endswith(".txt"):
            if len(file_bytes) > 5 * 1024 * 1024:
                raise HTTPException(status_code=413, detail="Dosya boyutu 5 MB sınırını aşıyor.")
            raw_text = file_bytes.decode("utf-8", errors="replace").strip()
        else:
            try:
                raw_text = extract_pdf_text(file_bytes)
            except ValueError as exc:
                msg = str(exc)
                code_num = 413 if "FILE_TOO_LARGE:" in msg else (422 if "PDF_TEXT_EMPTY:" in msg else 400)
                raise HTTPException(status_code=code_num, detail=msg.split(":", 1)[-1])
    else:
        raise HTTPException(
            status_code=422,
            detail="Görsel OCR servisi bu sunucuda etkin değil. Lütfen metin tabanlı PDF/.txt yükleyin veya metni yapıştırın.",
        )

    masked_text, pii_summary = mask_sensitive_tr(raw_text)
    if not is_groq_configured():
        raise HTTPException(
            status_code=503,
            detail="Canlı sözleşme analizi için sunucuda GROQ_API_KEY tanımlı olmalıdır. Eksik API anahtarı nedeniyle sahte analiz sonucu üretilmedi.",
        )

    rag_hits = search_legislation(masked_text[:600], top_k=6, include_historical=False)
    rag_ctx = "\n".join(
        f"[K{i+1}] {h['doc']['lawCode']} {h['doc']['articleNumber']} — {h['doc']['title']}: {h['doc']['text']}"
        for i, h in enumerate(rag_hits)
    )
    system_prompt = (
        "Sen Türkiye Cumhuriyeti mevzuatına dayalı sözleşme inceleme asistanısın. "
        "SADECE geçerli JSON döndür: {\"summary\":\"...\",\"warnings\":[\"...\"],\"risks\":[{\"clauseNumber\":\"Madde 1\",\"clauseText\":\"...\",\"riskLevel\":\"yuksek|orta|dusuk|bilgi\",\"issueTitle\":\"...\",\"explanation\":\"...\",\"legalBasis\":\"...\",\"recommendation\":\"...\"}]}. "
        "Kaynakta olmayan madde uydurma.\n\nMEVZUAT:\n" + rag_ctx
    )

    try:
        llm_out, _, _ = await call_groq_chat(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": f"Dosya: {file_name}\n\n{masked_text[:14000]}"},
            ],
            temperature=0.1,
            max_tokens=1800,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc).split(":", 1)[-1])

    start_idx = llm_out.find("{")
    end_idx = llm_out.rfind("}")
    if start_idx == -1 or end_idx <= start_idx:
        raise HTTPException(status_code=502, detail="Yapay zekâ yanıtı JSON olarak ayrıştırılamadı.")
    parsed = json.loads(llm_out[start_idx : end_idx + 1])
    raw_risks = parsed.get("risks") if isinstance(parsed.get("risks"), list) else []
    allowed_levels = {"yuksek", "orta", "dusuk", "bilgi"}
    risks = [
        {
            "id": f"risk_{i+1}_{secrets.token_hex(3)}",
            "clauseNumber": str(r.get("clauseNumber") or f"Madde {i+1}"),
            "clauseText": str(r.get("clauseText") or "")[:500],
            "riskLevel": r.get("riskLevel") if r.get("riskLevel") in allowed_levels else "orta",
            "issueTitle": str(r.get("issueTitle") or "İncelenmesi gereken madde"),
            "explanation": str(r.get("explanation") or ""),
            "legalBasis": str(r.get("legalBasis") or "İlgili TBK hükümleri"),
            "recommendation": str(r.get("recommendation") or "Bir avukata danışarak güncelleyin."),
        }
        for i, r in enumerate(raw_risks[:25])
    ]
    warnings = [str(w) for w in (parsed.get("warnings") or []) if str(w).strip()][:8]
    warnings.append("Yüklenen sözleşme sunucuda kalıcı olarak saklanmamıştır. Bu çıktı hukuki tavsiye veya mahkeme kararı değildir.")
    clause_count = len(re.findall(r"\b(?:madde|md\.)\s*\d+", masked_text, flags=re.I)) or 1

    return {
        "id": f"cnt_{secrets.token_hex(6)}",
        "createdAt": utc_now_iso(),
        "fileName": file_name,
        "sourceType": source_type,
        "summary": str(parsed.get("summary") or f"{clause_count} madde incelendi."),
        "extractedClauseCount": clause_count,
        "risks": risks,
        "warnings": warnings,
        "piiSummary": pii_summary,
    }
