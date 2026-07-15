import os
from typing import List
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    APP_NAME: str = "AI Agent Enterprise [DEMO]"
    APP_VERSION: str = "5.0.0"
    ENVIRONMENT: str = "demo"
    DEBUG: bool = True
    SECRET_KEY: str = "demo-secret-key"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    DATABASE_URL: str = "sqlite:///./ai_agent_demo.db"
    DATABASE_URL_DEV: str = "sqlite:///./ai_agent_demo.db"

    REDIS_URL: str = ""

    DOCKER_HOST: str = ""

    TELEGRAM_BOT_TOKEN: str = ""
    TELEGRAM_CHAT_ID: str = ""

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"

    CORS_ORIGINS: List[str] = ["http://localhost:2008", "http://localhost:2009"]

    WS_PORT: int = 2011
    WS_PING_INTERVAL: int = 30

    MONITOR_INTERVAL: int = 5
    REMINDER_INTERVAL: int = 600
    MAX_REMINDER: int = 10

    LOG_LEVEL: str = "INFO"
    LOG_FILE: str = "logs/demo_agent.log"

    ADMIN_IDS: List[str] = []

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"
        case_sensitive = True

settings = Settings()
