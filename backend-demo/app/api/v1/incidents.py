from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.models.incident import Incident
from app.schemas.incident import IncidentResponse
from app.services.incident_service import IncidentService

router = APIRouter(prefix="/incidents", tags=["incidents"])

@router.get("")
@router.get("/")
async def get_incidents(
    status: Optional[str] = None,
    db: Session = Depends(get_db)
) -> List[IncidentResponse]:
    """Get all incidents"""
    service = IncidentService(db)
    incidents = service.get_incidents()
    return incidents

@router.post("")
@router.post("/")
async def create_incident(
    incident_data: dict,
    db: Session = Depends(get_db)
) -> IncidentResponse:
    """Create a new incident (from AI Agent)"""
    service = IncidentService(db)
    
    container_name = incident_data.get("container_name")
    severity = incident_data.get("severity", "critical")
    root_cause = incident_data.get("root_cause", "Under investigation")
    
    incident = service.create_incident(container_name, severity, root_cause)
    
    # Broadcast via WebSocket
    from app.websocket.manager import ws_manager
    import asyncio
    asyncio.create_task(ws_manager.broadcast('incident:new', {
        'id': incident.incident_id,
        'container_name': incident.container_name,
        'status': incident.status.value,
        'severity': incident.severity,
        'started_at': incident.started_at.isoformat()
    }))
    
    return incident

@router.get("/{incident_id}")
async def get_incident(
    incident_id: str,
    db: Session = Depends(get_db)
) -> IncidentResponse:
    """Get incident by ID"""
    incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found")
    return incident

@router.post("/{incident_id}/resolve")
async def resolve_incident(
    incident_id: str,
    resolution: dict,
    db: Session = Depends(get_db)
) -> IncidentResponse:
    """Resolve an incident"""
    service = IncidentService(db)
    incident = service.resolve_incident(incident_id, resolution.get("message", "Resolved"))
    if not incident:
        raise HTTPException(status_code=404, detail=f"Incident {incident_id} not found")
    return incident
