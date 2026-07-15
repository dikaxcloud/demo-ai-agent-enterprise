from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text, Enum
from sqlalchemy.sql import func
from app.core.database import Base
import enum

class AlertSeverity(str, enum.Enum):
    CRITICAL = "critical"
    WARNING = "warning"
    INFO = "info"

class AlertStatus(str, enum.Enum):
    OPEN = "open"
    ACKNOWLEDGED = "acknowledged"
    RESOLVED = "resolved"

class Alert(Base):
    __tablename__ = "alerts"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    container_name = Column(String(255), nullable=False, index=True)
    severity = Column(Enum(AlertSeverity), default=AlertSeverity.INFO)
    status = Column(Enum(AlertStatus), default=AlertStatus.OPEN)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, server_default=func.now())
    acknowledged_at = Column(DateTime, nullable=True)
    resolved_at = Column(DateTime, nullable=True)
    reminder_count = Column(Integer, default=0)
    last_reminder = Column(DateTime, nullable=True)
