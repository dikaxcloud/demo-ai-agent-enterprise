import logging
from typing import Optional
from app.services.demo_data import demo_data

logger = logging.getLogger(__name__)

class AIService:
    def __init__(self):
        pass

    def is_available(self) -> bool:
        return True

    def chat(self, message: str, context: Optional[dict] = None) -> str:
        return demo_data.get_ai_chat(message)

    def analyze_container(self, container_name: str, logs: str) -> dict:
        return demo_data.get_ai_analysis(container_name)

ai_service = AIService()
