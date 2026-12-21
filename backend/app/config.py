import os
from typing import List
from dotenv import load_dotenv

load_dotenv()

APP_NAME = "KiraBilge 2.0 Groq + RAG API (FastAPI)"
APP_VERSION = "2.0.0"

GROQ_API_BASE_URL = os.getenv("GROQ_API_BASE_URL", "https://api.groq.com/openai/v1").rstrip("/")
GROQ_PRIMARY_MODEL = os.getenv("GROQ_PRIMARY_MODEL", "llama-3.3-70b-versatile").strip()

ALLOWED_MODELS: List[dict] = [
    {
        "id": "llama-3.3-70b-versatile",
        "label": "Llama 3.3 70B Versatile",
        "provider": "groq",
        "role": "primary",
        "description": "Birincil model — güçlü Türkçe hukuk muhakemesi ve kaynak disiplini.",
        "contextWindow": 128000,
        "defaultTemperature": 0.1,
        "defaultMaxTokens": 1400,
    },
    {
        "id": "llama-3.1-8b-instant",
        "label": "Llama 3.1 8B Instant",
        "provider": "groq",
        "role": "fast",
        "description": "Düşük gecikmeli hızlı yanıt ve maliyet karşılaştırması için.",
        "contextWindow": 128000,
        "defaultTemperature": 0.1,
        "defaultMaxTokens": 1000,
    },
    {
        "id": "mixtral-8x7b-32768",
        "label": "Mixtral 8x7B 32K",
        "provider": "groq",
        "role": "experiment",
        "description": "Alternatif mimariyle karşılaştırmalı deneyler için.",
        "contextWindow": 32768,
        "defaultTemperature": 0.1,
        "defaultMaxTokens": 1200,
    },
]

MAX_CONTRACT_FILE_BYTES = 5 * 1024 * 1024  # 5 MB
AUTH_DB_PATH = os.getenv("AUTH_DB_PATH", os.path.join(os.path.dirname(__file__), "..", "data", "kirabilge.sqlite3"))


def get_groq_api_key() -> str:
    return os.getenv("GROQ_API_KEY", "").strip()


def is_groq_configured() -> bool:
    return len(get_groq_api_key()) > 8


def is_allowed_model(model_id: str) -> bool:
    return any(m["id"] == model_id for m in ALLOWED_MODELS)


def get_cors_origins() -> List[str]:
    raw = os.getenv("CORS_ORIGINS", "")
    origins = [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]
    env = os.getenv("ENVIRONMENT", "development").lower()
    if not origins and env != "production":
        return [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:8081",
            "http://127.0.0.1:8081",
            "http://localhost:19006",
        ]
    return origins
