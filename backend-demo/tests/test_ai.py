import pytest
from app.services.ai_service import ai_service

def test_ai_available():
    available = ai_service.is_available()
    assert isinstance(available, bool)

def test_ai_chat():
    if ai_service.is_available():
        response = ai_service.chat("Say hello")
        assert response is not None
