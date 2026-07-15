import logging

logger = logging.getLogger(__name__)

class TelegramService:
    def send_message(self, text: str, chat_id: str = None) -> bool:
        logger.info(f"[DEMO] Telegram message suppressed: {text[:50]}...")
        return True

    def send_alert(self, container_name: str, status: str, analysis: str = None) -> bool:
        logger.info(f"[DEMO] Telegram alert suppressed for {container_name}: {status}")
        return True

    def send_recovery(self, container_name: str) -> bool:
        logger.info(f"[DEMO] Telegram recovery suppressed for {container_name}")
        return True

telegram_service = TelegramService()
