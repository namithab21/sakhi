"""
Voice transcript -> structured business event extraction.
LLM extracts structure; Python validates; nothing reaches DB without user confirmation.
"""
import json
import logging
from typing import Dict, Any
from app.services.ai.llm_provider import get_llm_provider

logger = logging.getLogger(__name__)

EXTRACTION_SYSTEM = """You are a business data extraction assistant for SAKHI, an app used by women micro-entrepreneurs in India.

Your job is to extract structured business events from voice transcripts in Kannada, Hindi, or English.

Always respond with valid JSON only. No explanations. No markdown fences.

Extract these fields (use null for missing):
{
  "event_type": "sale|purchase|expense|production|customer_payment|return|wastage",
  "product_name": "string or null",
  "raw_material_name": "string or null",
  "quantity": number_or_null,
  "unit": "string or null",
  "unit_price": number_or_null,
  "total_amount": number_or_null,
  "currency": "INR",
  "payment_method": "cash|credit|upi|bank_transfer|other or null",
  "cash_amount": number_or_null,
  "credit_amount": number_or_null,
  "customer_name": "string or null",
  "date_expression": "string or null",
  "notes": "string or null",
  "confidence": 0.0_to_1.0,
  "missing_fields": ["list of ambiguous/missing fields"],
  "clarification_needed": "question to ask user, or null"
}

Rules:
- If total_amount is stated, use it.
- If only quantity and unit_price are given, calculate total_amount = quantity * unit_price.
- For credit sales: payment_method = "credit", credit_amount = total_amount, cash_amount = 0.
- For cash sales: payment_method = "cash", cash_amount = total_amount, credit_amount = 0.
- Always output valid JSON. NEVER fabricate amounts not in the transcript."""


async def extract_business_event(transcript: str, language: str = "en") -> Dict[str, Any]:
    """
    Extract a structured business event from a voice transcript.
    Returns extraction dict. Caller MUST present to user for confirmation before DB write.
    """
    provider = get_llm_provider()

    if not await provider.is_available():
        logger.warning("LLM provider unavailable - returning raw transcript fallback")
        return {
            "event_type": None,
            "product_name": None,
            "quantity": None,
            "unit": None,
            "unit_price": None,
            "total_amount": None,
            "currency": "INR",
            "payment_method": None,
            "cash_amount": None,
            "credit_amount": None,
            "customer_name": None,
            "date_expression": None,
            "notes": transcript,
            "confidence": 0.0,
            "missing_fields": ["all - LLM unavailable, please fill manually"],
            "clarification_needed": "The AI assistant is currently offline. Please fill in the transaction details manually.",
            "llm_available": False,
            "raw_transcript": transcript,
        }

    prompt = f"Language: {language}\nTranscript: {transcript}\n\nExtract the business event as JSON:"
    try:
        raw = await provider.generate(prompt, system=EXTRACTION_SYSTEM)
        raw = raw.strip()
        # Strip markdown code fences if present
        if raw.startswith("```"):
            lines = raw.split("\n")
            raw = "\n".join(lines[1:-1] if lines[-1].startswith("```") else lines[1:])
        data = json.loads(raw)
        data["llm_available"] = True
        data["raw_transcript"] = transcript
        return data
    except json.JSONDecodeError as e:
        logger.error(f"LLM returned invalid JSON: {e} | raw: {raw[:200]}")
        return {
            "event_type": None,
            "total_amount": None,
            "confidence": 0.0,
            "missing_fields": ["all - JSON parse failed"],
            "clarification_needed": "Could not parse AI response. Please enter details manually.",
            "llm_available": True,
            "raw_transcript": transcript,
            "parse_error": str(e),
        }
    except Exception as e:
        logger.error(f"Extraction error: {e}")
        return {
            "event_type": None,
            "total_amount": None,
            "confidence": 0.0,
            "missing_fields": ["all - extraction error"],
            "clarification_needed": "An error occurred. Please enter details manually.",
            "llm_available": True,
            "raw_transcript": transcript,
            "error": str(e),
        }
