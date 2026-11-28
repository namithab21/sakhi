from pydantic_settings import BaseSettings
from typing import Optional
import secrets


class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite:///./sakhi.db"
    SECRET_KEY: str = secrets.token_hex(32)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080  # 7 days

    # LLM Provider selection: "ollama" | "gemini" | "groq" | "openai" | "rule_based"
    LLM_PROVIDER: str = "ollama"

    # Ollama settings (Local)
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen2.5:1.5b"

    # Google Gemini Flash settings (Free cloud API)
    GEMINI_API_KEY: Optional[str] = None
    GEMINI_MODEL: str = "gemini-1.5-flash"

    # Groq settings (Free fast cloud API - Llama 3 / Qwen)
    GROQ_API_KEY: Optional[str] = None
    GROQ_MODEL: str = "llama-3.3-70b-versatile"

    # OpenAI / OpenRouter / LM Studio settings
    OPENAI_API_KEY: Optional[str] = None
    OPENAI_BASE_URL: str = "https://api.openai.com/v1"
    OPENAI_MODEL: str = "gpt-4o-mini"

    # Speech recognition
    WHISPER_MODEL_SIZE: str = "small"
    ENVIRONMENT: str = "development"

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }


settings = Settings()
