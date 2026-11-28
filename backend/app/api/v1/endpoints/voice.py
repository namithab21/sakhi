from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import Optional
from app.core.database import get_db
from app.api.v1.deps import get_current_user
from app.models.user import User
from app.models.business import Business
from app.services.speech.recognizer import transcribe_audio, is_speech_available
from app.services.ai.extractor import extract_business_event

router = APIRouter()


def _get_business(business_id: int, current_user: User, db: Session) -> Business:
    b = db.query(Business).filter(
        Business.id == business_id,
        Business.owner_id == current_user.id,
        Business.is_active == True,
    ).first()
    if not b:
        raise HTTPException(404, "Business not found")
    return b


@router.get("/status")
async def voice_status(
    business_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    from app.services.ai.llm_provider import get_llm_provider
    provider = get_llm_provider()
    llm_ok = await provider.is_available()
    return {
        "speech_recognition_available": is_speech_available(),
        "llm_available": llm_ok,
        "supported_languages": ["en", "hi", "kn"],
    }


@router.post("/transcribe")
async def transcribe(
    business_id: int,
    audio: UploadFile = File(...),
    language: Optional[str] = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    _get_business(business_id, current_user, db)
    if not is_speech_available():
        raise HTTPException(503, "Speech recognition is not available on this server. Please use manual input.")

    audio_bytes = await audio.read()
    if len(audio_bytes) == 0:
        raise HTTPException(400, "Empty audio file")

    ext = "webm"
    if audio.filename and "." in audio.filename:
        ext = audio.filename.rsplit(".", 1)[-1]

    transcript, detected_lang, confidence = await transcribe_audio(audio_bytes, language, ext)
    if not transcript:
        raise HTTPException(422, "Could not transcribe audio. Please speak clearly or use manual input.")

    return {
        "transcript": transcript,
        "detected_language": detected_lang,
        "confidence": confidence,
    }


@router.post("/extract")
async def extract(
    business_id: int,
    transcript: str = Form(...),
    language: str = Form("en"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Given a transcript, run LLM extraction.
    Returns structured extraction for user to review and confirm.
    DOES NOT modify the database.
    """
    _get_business(business_id, current_user, db)
    result = await extract_business_event(transcript, language)
    return result
