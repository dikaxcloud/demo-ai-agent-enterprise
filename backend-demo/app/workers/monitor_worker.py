import asyncio
import logging
from datetime import datetime
from typing import Dict, Any
from app.services.docker_service import DockerService
from app.services.telegram_service import telegram_service
from app.services.ai_service import ai_service
from app.websocket.manager import ws_manager
from app.core.config import settings

logger = logging.getLogger(__name__)

class MonitorWorker:
    def __init__(self):
        self.container_states: Dict[str, Dict] = {}
        self.is_running = False
        self.docker_available = True
    
    async def start(self):
        """Start the monitoring worker"""
        self.is_running = True
        logger.info("🔍 Monitor worker started")
        
        while self.is_running:
            try:
                await self.monitor_containers()
                await asyncio.sleep(settings.MONITOR_INTERVAL)
            except Exception as e:
                logger.error(f"Monitor worker error: {e}")
                await asyncio.sleep(10)  # Wait longer on error
    
    async def stop(self):
        """Stop the monitoring worker"""
        self.is_running = False
        logger.info("🛑 Monitor worker stopped")
    
    async def monitor_containers(self):
        """Monitor all containers for status changes"""
        try:
            containers = DockerService.get_containers(all=True)
            
            # If no containers, Docker might be unavailable
            if not containers:
                if self.docker_available:
                    logger.warning("No containers found, Docker may be unavailable")
                    self.docker_available = False
                return
            
            self.docker_available = True
            
            for container in containers:
                name = container['name']
                current_status = container['status']
                
                # Get previous state
                prev_state = self.container_states.get(name, {})
                prev_status = prev_state.get('status')
                
                # Check for status change
                if prev_status and prev_status == 'running' and current_status != 'running':
                    # Container went down
                    await self.handle_container_down(name, current_status)
                elif prev_status and prev_status != 'running' and current_status == 'running':
                    # Container recovered
                    await self.handle_container_recovery(name)
                
                # Update state
                self.container_states[name] = {
                    'status': current_status,
                    'updated_at': datetime.now(),
                    'down_since': prev_state.get('down_since') if current_status != 'running' else None,
                    'acknowledged': prev_state.get('acknowledged', False),
                    'reminder_count': prev_state.get('reminder_count', 0)
                }
                
                # Broadcast status update
                await ws_manager.broadcast('container:status', {
                    'name': name,
                    'status': current_status,
                    'timestamp': datetime.now().isoformat()
                })
            
            # Send host stats
            host_stats = DockerService.get_host_stats()
            if host_stats:
                await ws_manager.broadcast('metrics:update', host_stats)
            
        except Exception as e:
            logger.error(f"Monitor containers error: {e}")
    
    async def handle_container_down(self, container_name: str, status: str):
        """Handle container going down"""
        logger.warning(f"🚨 Container DOWN: {container_name} ({status})")
        
        # Get logs
        logs = DockerService.get_container_logs(container_name, 50)
        
        # Analyze with AI
        analysis = None
        if ai_service.is_available():
            try:
                analysis_result = ai_service.analyze_container(container_name, logs)
                analysis = analysis_result.get('root_cause', '')
            except Exception as e:
                logger.error(f"AI analysis failed: {e}")
        
        # Send Telegram alert
        alert_message = f"""🚨 CONTAINER DOWN!

📦 Container: {container_name}
⚠️ Status: {status}
🕐 Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}

📊 Analysis:
{analysis if analysis else 'Check manually: docker logs ' + container_name}

✅ ACK {container_name} to stop reminders

💡 Commands:
- logs {container_name}
- restart {container_name}
- inspect {container_name}"""
        
        try:
            telegram_service.send_message(alert_message)
        except Exception as e:
            logger.error(f"Failed to send Telegram alert: {e}")
        
        # Broadcast alert
        await ws_manager.broadcast('alert:new', {
            'container': container_name,
            'status': status,
            'severity': 'critical',
            'message': f'Container {container_name} is down',
            'timestamp': datetime.now().isoformat()
        })
    
    async def handle_container_recovery(self, container_name: str):
        """Handle container recovery"""
        logger.info(f"✅ Container RECOVERED: {container_name}")
        
        # Send Telegram recovery notification
        recovery_message = f"""✅ CONTAINER RECOVERY!

📦 {container_name}
✅ Status: RUNNING
🕐 Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"""
        
        try:
            telegram_service.send_message(recovery_message)
        except Exception as e:
            logger.error(f"Failed to send Telegram recovery: {e}")
        
        # Broadcast recovery
        await ws_manager.broadcast('container:recovery', {
            'container': container_name,
            'timestamp': datetime.now().isoformat()
        })
    
    async def check_reminders(self):
        """Check and send reminders for down containers"""
        now = datetime.now()
        
        for name, state in self.container_states.items():
            if state.get('status') == 'running':
                continue
            
            if state.get('acknowledged', False):
                continue
            
            reminder_count = state.get('reminder_count', 0)
            last_reminder = state.get('last_reminder')
            
            if reminder_count >= settings.MAX_REMINDER:
                continue
            
            if last_reminder:
                time_diff = (now - last_reminder).total_seconds()
                if time_diff < settings.REMINDER_INTERVAL:
                    continue
            
            # Send reminder
            state['reminder_count'] = reminder_count + 1
            state['last_reminder'] = now
            
            reminder_message = f"""⚠️ REMINDER {state['reminder_count']}/{settings.MAX_REMINDER}

📦 {name} masih DOWN
🕐 Down since: {state.get('down_since', 'Unknown')}

✅ ACK {name} to stop
💡 restart {name} to fix"""
            
            try:
                telegram_service.send_message(reminder_message)
            except Exception as e:
                logger.error(f"Failed to send reminder: {e}")
            
            # Broadcast reminder
            await ws_manager.broadcast('alert:reminder', {
                'container': name,
                'count': state['reminder_count'],
                'max': settings.MAX_REMINDER,
                'timestamp': now.isoformat()
            })

# Global instance
monitor_worker = MonitorWorker()
