from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.services.alert_service import AlertService
from app.models.alert import AlertSeverity, AlertStatus
from app.schemas.alert import AlertResponse

router = APIRouter(prefix="/alerts", tags=["alerts"])

@router.get("")
@router.get("/")
async def get_alerts(
    status: Optional[AlertStatus] = None,
    severity: Optional[AlertSeverity] = None,
    db: Session = Depends(get_db)
) -> List[AlertResponse]:
    """Get all alerts with filters"""
    service = AlertService(db)
    alerts = service.get_alerts(status, severity)
    return alerts

@router.post("")
@router.post("/")
async def create_alert(
    alert_data: dict,
    db: Session = Depends(get_db)
) -> AlertResponse:
    """Create a new alert (from AI Agent)"""
    service = AlertService(db)
    
    # Parse data from agent
    container_name = alert_data.get("container_name")
    severity_str = alert_data.get("severity", "critical")
    message = alert_data.get("message", f"Container {container_name} is down")
    
    # Convert severity
    severity_map = {
        "critical": AlertSeverity.CRITICAL,
        "warning": AlertSeverity.WARNING,
        "info": AlertSeverity.INFO
    }
    severity = severity_map.get(severity_str, AlertSeverity.CRITICAL)
    
    # Create alert
    alert = service.create_alert(container_name, severity, message)
    
    # Broadcast via WebSocket
    from app.websocket.manager import ws_manager
    import asyncio
    asyncio.create_task(ws_manager.broadcast('alert:new', {
        'id': alert.id,
        'container_name': alert.container_name,
        'severity': alert.severity.value,
        'message': alert.message,
        'created_at': alert.created_at.isoformat()
    }))
    
    return alert

@router.get("/open")
async def get_open_alerts(db: Session = Depends(get_db)) -> List[AlertResponse]:
    """Get all open alerts"""
    service = AlertService(db)
    alerts = service.get_open_alerts()
    return alerts

@router.post("/{alert_id}/acknowledge")
async def acknowledge_alert(alert_id: int, db: Session = Depends(get_db)) -> AlertResponse:
    """Acknowledge an alert"""
    service = AlertService(db)
    alert = service.acknowledge_alert(alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert {alert_id} not found")
    return alert

@router.post("/{alert_id}/resolve")
async def resolve_alert(alert_id: int, db: Session = Depends(get_db)) -> AlertResponse:
    """Resolve an alert"""
    service = AlertService(db)
    alert = service.resolve_alert(alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail=f"Alert {alert_id} not found")
    return alert
