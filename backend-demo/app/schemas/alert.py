from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models.alert import AlertSeverity, AlertStatus

class AlertCreate(BaseModel):
    container_name: str
    severity: AlertSeverity
    message: str

class AlertUpdate(BaseModel):
    status: Optional[AlertStatus] = None
    acknowledged_at: Optional[datetime] = None
    resolved_at: Optional[datetime] = None
    reminder_count: Optional[int] = None

class AlertResponse(BaseModel):
    id: int
    container_name: str
    severity: AlertSeverity
    status: AlertStatus
    message: str
    created_at: datetime
    acknowledged_at: Optional[datetime]
    resolved_at: Optional[datetime]
    reminder_count: int
    
    class Config:
        from_attributes = True
