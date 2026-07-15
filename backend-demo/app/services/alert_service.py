import logging
from datetime import datetime, timedelta
from typing import List, Optional
from sqlalchemy.orm import Session
from app.models.alert import Alert, AlertSeverity, AlertStatus
from app.models.incident import Incident, IncidentStatus
from app.services.telegram_service import telegram_service
from app.services.ai_service import ai_service
from app.utils.formatters import generate_incident_id

logger = logging.getLogger(__name__)

class AlertService:
    def __init__(self, db: Session):
        self.db = db
    
    def create_alert(self, container_name: str, severity: AlertSeverity, message: str) -> Alert:
        """Create a new alert"""
        alert = Alert(
            container_name=container_name,
            severity=severity,
            status=AlertStatus.OPEN,
            message=message
        )
        self.db.add(alert)
        self.db.commit()
        self.db.refresh(alert)
        
        # Send Telegram notification
        if severity in [AlertSeverity.CRITICAL, AlertSeverity.WARNING]:
            telegram_service.send_alert(container_name, severity.value, message)
        
        return alert
    
    def acknowledge_alert(self, alert_id: int) -> Optional[Alert]:
        """Acknowledge an alert"""
        alert = self.db.query(Alert).filter(Alert.id == alert_id).first()
        if not alert:
            return None
        
        alert.status = AlertStatus.ACKNOWLEDGED
        alert.acknowledged_at = datetime.now()
        self.db.commit()
        self.db.refresh(alert)
        
        return alert
    
    def resolve_alert(self, alert_id: int, resolution: str = None) -> Optional[Alert]:
        """Resolve an alert"""
        alert = self.db.query(Alert).filter(Alert.id == alert_id).first()
        if not alert:
            return None
        
        alert.status = AlertStatus.RESOLVED
        alert.resolved_at = datetime.now()
        self.db.commit()
        self.db.refresh(alert)
        
        # Create incident if it was critical
        if alert.severity == AlertSeverity.CRITICAL:
            self._create_incident_from_alert(alert)
        
        return alert
    
    def _create_incident_from_alert(self, alert: Alert):
        """Create an incident from a critical alert"""
        incident = Incident(
            incident_id=generate_incident_id(),
            container_name=alert.container_name,
            status=IncidentStatus.RESOLVED,
            severity=alert.severity.value,
            started_at=alert.created_at,
            resolved_at=alert.resolved_at,
            duration_seconds=int((alert.resolved_at - alert.created_at).total_seconds()),
            root_cause=alert.message,
            auto_recovery="manual"
        )
        self.db.add(incident)
        self.db.commit()
    
    def get_alerts(self, status: Optional[AlertStatus] = None, severity: Optional[AlertSeverity] = None) -> List[Alert]:
        """Get alerts with filters"""
        query = self.db.query(Alert)
        
        if status:
            query = query.filter(Alert.status == status)
        if severity:
            query = query.filter(Alert.severity == severity)
        
        return query.order_by(Alert.created_at.desc()).all()
    
    def get_open_alerts(self) -> List[Alert]:
        """Get all open alerts"""
        return self.db.query(Alert).filter(
            Alert.status.in_([AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED])
        ).all()
    
    def check_reminders(self):
        """Check and send reminders for unacknowledged alerts"""
        open_alerts = self.db.query(Alert).filter(
            Alert.status == AlertStatus.OPEN,
            Alert.reminder_count < 10
        ).all()
        
        for alert in open_alerts:
            if alert.last_reminder:
                time_diff = datetime.now() - alert.last_reminder
                if time_diff.total_seconds() < 600:  # 10 minutes
                    continue
            
            alert.reminder_count += 1
            alert.last_reminder = datetime.now()
            
            telegram_service.send_message(
                f"⚠️ REMINDER {alert.reminder_count}/10\n\n"
                f"📦 {alert.container_name} is still DOWN\n"
                f"🕐 Message: {alert.message}\n\n"
                f"✅ ACK {alert.container_name} to stop"
            )
            
            self.db.commit()

# Global alert service will be created with DB session
