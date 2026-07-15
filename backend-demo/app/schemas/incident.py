from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.incident import IncidentStatus

class IncidentResponse(BaseModel):
    id: int
    incident_id: str
    container_name: str
    status: IncidentStatus
    severity: str
    root_cause: Optional[str]
    resolution: Optional[str]
    started_at: datetime
    resolved_at: Optional[datetime]
    duration_seconds: int
    ai_analysis: Optional[str]
    confidence_score: int
    recovery_plan: Optional[str]
    auto_recovery: str
    
    class Config:
        from_attributes = True

class IncidentCreate(BaseModel):
    container_name: str
    severity: str
    root_cause: Optional[str] = None

class IncidentUpdate(BaseModel):
    status: Optional[IncidentStatus] = None
    root_cause: Optional[str] = None
    resolution: Optional[str] = None
    resolved_at: Optional[datetime] = None
    ai_analysis: Optional[str] = None
    confidence_score: Optional[int] = None
    recovery_plan: Optional[str] = None
    auto_recovery: Optional[str] = None
