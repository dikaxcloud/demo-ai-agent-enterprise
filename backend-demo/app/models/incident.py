from sqlalchemy import Column, Integer, String, DateTime, Text, Enum
from sqlalchemy.sql import func
from app.core.database import Base
import enum

class IncidentStatus(str, enum.Enum):
    INVESTIGATING = "investigating"
    ONGOING = "ongoing"
    RESOLVED = "resolved"
    CLOSED = "closed"

class Incident(Base):
    __tablename__ = "incidents"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    incident_id = Column(String(50), unique=True, nullable=False, index=True)
    container_name = Column(String(255), nullable=False, index=True)
    status = Column(Enum(IncidentStatus), default=IncidentStatus.INVESTIGATING)
    severity = Column(String(50), default="critical")
    root_cause = Column(Text, nullable=True)
    resolution = Column(Text, nullable=True)
    started_at = Column(DateTime, server_default=func.now())
    resolved_at = Column(DateTime, nullable=True)
    duration_seconds = Column(Integer, default=0)
    
    # AI Analysis
    ai_analysis = Column(Text, nullable=True)
    confidence_score = Column(Integer, default=0)
    recovery_plan = Column(Text, nullable=True)
    auto_recovery = Column(String(50), default="manual")
