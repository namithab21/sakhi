import pytest
import json
from unittest.mock import AsyncMock, patch
from app.services.ai.extractor import extract_business_event


@pytest.mark.asyncio
async def test_extract_business_event_fallback_when_offline():
    with patch("app.services.ai.extractor.get_llm_provider") as mock_get_provider:
        mock_provider = AsyncMock()
        mock_provider.is_available.return_value = False
        mock_get_provider.return_value = mock_provider

        res = await extract_business_event("Today I sold 10 packets of papad for 250 rupees.", "en")
        assert res["llm_available"] is False
        assert res["raw_transcript"] == "Today I sold 10 packets of papad for 250 rupees."
        assert "clarification_needed" in res


@pytest.mark.asyncio
async def test_extract_business_event_english_success():
    mock_llm_response = json.dumps({
        "event_type": "sale",
        "product_name": "papad",
        "raw_material_name": None,
        "quantity": 10,
        "unit": "packet",
        "unit_price": 25,
        "total_amount": 250,
        "currency": "INR",
        "payment_method": "cash",
        "cash_amount": 250,
        "credit_amount": 0,
        "customer_name": None,
        "date_expression": "today",
        "notes": None,
        "confidence": 0.95,
        "missing_fields": [],
        "clarification_needed": None
    })

    with patch("app.services.ai.extractor.get_llm_provider") as mock_get_provider:
        mock_provider = AsyncMock()
        mock_provider.is_available.return_value = True
        mock_provider.generate.return_value = mock_llm_response
        mock_get_provider.return_value = mock_provider

        res = await extract_business_event("Today I sold 10 packets of papad for 250 rupees.", "en")
        assert res["llm_available"] is True
        assert res["event_type"] == "sale"
        assert res["total_amount"] == 250
        assert res["product_name"] == "papad"


@pytest.mark.asyncio
async def test_extract_business_event_kannada_utterance():
    mock_llm_response = json.dumps({
        "event_type": "sale",
        "product_name": "packets",
        "raw_material_name": None,
        "quantity": 20,
        "unit": "packet",
        "unit_price": None,
        "total_amount": None,
        "currency": "INR",
        "payment_method": None,
        "cash_amount": None,
        "credit_amount": None,
        "customer_name": None,
        "date_expression": "ಇಂದು",
        "notes": None,
        "confidence": 0.85,
        "missing_fields": ["total_amount", "unit_price"],
        "clarification_needed": "ದಯವಿಟ್ಟು ಒಟ್ಟು ಮೊತ್ತವನ್ನು ನಮೂದಿಸಿ."
    })

    with patch("app.services.ai.extractor.get_llm_provider") as mock_get_provider:
        mock_provider = AsyncMock()
        mock_provider.is_available.return_value = True
        mock_provider.generate.return_value = mock_llm_response
        mock_get_provider.return_value = mock_provider

        res = await extract_business_event("ಇಂದು ನಾನು 20 ಪ್ಯಾಕೆಟ್ ಮಾರಿದ್ದೇನೆ.", "kn")
        assert res["llm_available"] is True
        assert res["quantity"] == 20
        assert "total_amount" in res["missing_fields"]
        assert res["clarification_needed"] is not None


@pytest.mark.asyncio
async def test_extract_business_event_hindi_purchase():
    mock_llm_response = json.dumps({
        "event_type": "purchase",
        "product_name": None,
        "raw_material_name": "कच्चा माल",
        "quantity": None,
        "unit": None,
        "unit_price": None,
        "total_amount": 500,
        "currency": "INR",
        "payment_method": "cash",
        "cash_amount": 500,
        "credit_amount": 0,
        "customer_name": None,
        "date_expression": "आज",
        "notes": None,
        "confidence": 0.90,
        "missing_fields": ["quantity", "unit"],
        "clarification_needed": None
    })

    with patch("app.services.ai.extractor.get_llm_provider") as mock_get_provider:
        mock_provider = AsyncMock()
        mock_provider.is_available.return_value = True
        mock_provider.generate.return_value = mock_llm_response
        mock_get_provider.return_value = mock_provider

        res = await extract_business_event("आज मैंने 500 रुपये का कच्चा माल खरीदा।", "hi")
        assert res["llm_available"] is True
        assert res["event_type"] == "purchase"
        assert res["total_amount"] == 500
