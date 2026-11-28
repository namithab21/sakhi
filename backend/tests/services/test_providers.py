import pytest
from app.services.ai.llm_provider import (
    RuleBasedProvider,
    GeminiProvider,
    GroqProvider,
    OpenAICompatibleProvider,
    get_llm_provider,
)


@pytest.mark.asyncio
async def test_rule_based_provider_always_available():
    provider = RuleBasedProvider()
    assert await provider.is_available() is True


@pytest.mark.asyncio
async def test_rule_based_english_extraction():
    provider = RuleBasedProvider()
    res = await provider.generate("Today I sold 10 packets of papad for 250 rupees.")
    import json
    data = json.loads(res)
    assert data["event_type"] == "sale"
    assert data["quantity"] == 10
    assert data["total_amount"] == 250.0


@pytest.mark.asyncio
async def test_rule_based_kannada_extraction():
    provider = RuleBasedProvider()
    res = await provider.generate("ಇಂದು ನಾನು 20 ಪ್ಯಾಕೆಟ್ ಮಾರಿದ್ದೇನೆ 400 ರೂಪಾಯಿ.")
    import json
    data = json.loads(res)
    assert data["quantity"] == 20
    assert data["total_amount"] == 400.0


@pytest.mark.asyncio
async def test_rule_based_hindi_extraction():
    provider = RuleBasedProvider()
    res = await provider.generate("आज मैंने 500 रुपये का कच्चा माल खरीदा।")
    import json
    data = json.loads(res)
    assert data["event_type"] == "purchase"
    assert data["total_amount"] == 500.0


@pytest.mark.asyncio
async def test_gemini_provider_availability_check():
    provider = GeminiProvider()
    # Without an API key, it returns False safely instead of throwing
    assert await provider.is_available() is False


@pytest.mark.asyncio
async def test_groq_provider_availability_check():
    provider = GroqProvider()
    assert await provider.is_available() is False
