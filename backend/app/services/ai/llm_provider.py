"""
Modular LLM provider. Currently supports:
  - Ollama (local, default)
Future: Gemini Flash, OpenAI, etc.
"""
import httpx
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class LLMProvider:
    async def generate(self, prompt: str, system: str = "") -> str:
        raise NotImplementedError

    async def is_available(self) -> bool:
        raise NotImplementedError


class OllamaProvider(LLMProvider):
    def __init__(self):
        from app.core.config import settings
        self.base_url = settings.OLLAMA_BASE_URL
        self.model = settings.OLLAMA_MODEL

    async def is_available(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=3.0) as client:
                r = await client.get(f"{self.base_url}/api/tags")
                return r.status_code == 200
        except Exception:
            return False

    async def generate(self, prompt: str, system: str = "") -> str:
        payload = {
            "model": self.model,
            "prompt": prompt,
            "system": system,
            "stream": False,
            "options": {"temperature": 0.1, "num_predict": 512},
        }
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                r = await client.post(f"{self.base_url}/api/generate", json=payload)
                r.raise_for_status()
                data = r.json()
                return data.get("response", "")
        except Exception as e:
            logger.error(f"Ollama generation failed: {e}")
            raise


def get_llm_provider() -> LLMProvider:
    """Factory: swap provider here without touching callers."""
    return OllamaProvider()
