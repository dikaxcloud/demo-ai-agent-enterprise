import logging
from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.incident import Incident, IncidentStatus
from app.utils.formatters import generate_incident_id

logger = logging.getLogger(__name__)

class IncidentService:
    def __init__(self, db: Session):
        self.db = db
    
    def create_incident(self, container_name: str, severity: str, root_cause: str = None) -> Incident:
        """Create a new incident"""
        incident = Incident(
            incident_id=generate_incident_id(),
            container_name=container_name,
            status=IncidentStatus.INVESTIGATING,
            severity=severity,
            root_cause=root_cause or "Under investigation",
            started_at=datetime.now()
        )
        self.db.add(incident)
        self.db.commit()
        self.db.refresh(incident)
        return incident
    
    def update_incident(self, incident_id: str, **kwargs) -> Optional[Incident]:
        """Update an incident"""
        incident = self.db.query(Incident).filter(Incident.incident_id == incident_id).first()
        if not incident:
            return None
        
        for key, value in kwargs.items():
            if hasattr(incident, key):
                setattr(incident, key, value)
        
        if kwargs.get('status') == IncidentStatus.RESOLVED and not incident.resolved_at:
            incident.resolved_at = datetime.now()
            incident.duration_seconds = int((incident.resolved_at - incident.started_at).total_seconds())
        
        self.db.commit()
        self.db.refresh(incident)
        return incident
    
    def get_incidents(self, status: Optional[IncidentStatus] = None) -> List[Incident]:
        """Get all incidents with optional status filter"""
        query = self.db.query(Incident)
        if status:
            query = query.filter(Incident.status == status)
        return query.order_by(Incident.started_at.desc()).all()
    
    def get_incident(self, incident_id: str) -> Optional[Incident]:
        """Get incident by ID"""
        return self.db.query(Incident).filter(Incident.incident_id == incident_id).first()
    
    def get_active_incidents(self) -> List[Incident]:
        """Get all active incidents (investigating or ongoing)"""
        return self.db.query(Incident).filter(
            Incident.status.in_([IncidentStatus.INVESTIGATING, IncidentStatus.ONGOING])
        ).all()
    
    def resolve_incident(self, incident_id: str, resolution: str) -> Optional[Incident]:
        """Resolve an incident"""
        incident = self.get_incident(incident_id)
        if not incident:
            return None
        
        incident.status = IncidentStatus.RESOLVED
        incident.resolution = resolution
        incident.resolved_at = datetime.now()
        incident.duration_seconds = int((incident.resolved_at - incident.started_at).total_seconds())
        
        self.db.commit()
        self.db.refresh(incident)
        return incident
