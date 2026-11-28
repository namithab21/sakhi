"""
Speech recognition service.
Uses faster-whisper if available, falls back gracefully.
Supports Kannada (kn), Hindi (hi), English (en).
"""
import logging
import tempfile
import os
from typing import Optional, Tuple

logger = logging.getLogger(__name__)

LANGUAGE_MAP = {
    "kn": "kn",
    "hi": "hi",
    "en": "en",
}

_whisper_model = None
_whisper_available = None


def _load_whisper() -> bool:
    global _whisper_model, _whisper_available
    if _whisper_available is not None:
        return _whisper_available
    try:
        from faster_whisper import WhisperModel
        from app.core.config import settings
        logger.info(f"Loading faster-whisper model: {settings.WHISPER_MODEL_SIZE}")
        _whisper_model = WhisperModel(
            settings.WHISPER_MODEL_SIZE,
            device="cpu",
            compute_type="int8",
        )
        _whisper_available = True
        logger.info("faster-whisper loaded successfully")
    except ImportError:
        logger.warning("faster-whisper not installed - speech recognition disabled")
        _whisper_available = False
    except Exception as e:
        logger.error(f"Failed to load faster-whisper: {e}")
        _whisper_available = False
    return _whisper_available


def is_speech_available() -> bool:
    return _load_whisper()


async def transcribe_audio(
    audio_bytes: bytes,
    hint_language: Optional[str] = None,
    audio_format: str = "webm",
) -> Tuple[str, str, float]:
    """
    Transcribe audio bytes.
    Returns: (transcript, detected_language, confidence_score)
    """
    if not _load_whisper():
        return "", "unknown", 0.0

    suffix = f".{audio_format}"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = tmp.name

    try:
        whisper_lang = LANGUAGE_MAP.get(hint_language) if hint_language else None
        segments, info = _whisper_model.transcribe(
            tmp_path,
            language=whisper_lang,
            beam_size=5,
            vad_filter=True,
        )
        transcript = " ".join(seg.text for seg in segments).strip()
        detected_lang = info.language if info else (hint_language or "en")
        confidence = float(info.language_probability) if info else 0.0
        return transcript, detected_lang, confidence
    except Exception as e:
        logger.error(f"Transcription failed: {e}")
        return "", "unknown", 0.0
    finally:
        try:
            os.unlink(tmp_path)
        except Exception:
            pass
