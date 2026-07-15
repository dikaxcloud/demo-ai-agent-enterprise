import logging
import json
from typing import Dict, Set, Any
from fastapi import WebSocket
from datetime import datetime

logger = logging.getLogger(__name__)

class WebSocketManager:
    def __init__(self):
        self.active_connections: Set[WebSocket] = set()
        self.connection_data: Dict[int, Dict] = {}
    
    async def connect(self, websocket: WebSocket):
        """Add connection to manager"""
        try:
            self.active_connections.add(websocket)
            self.connection_data[id(websocket)] = {
                'connected_at': datetime.now().isoformat(),
                'last_activity': datetime.now().isoformat()
            }
            logger.info(f"✅ WebSocket connected: {len(self.active_connections)} active")
        except Exception as e:
            logger.error(f"Failed to register connection: {e}")
    
    def disconnect(self, websocket: WebSocket):
        """Remove connection from manager"""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        if id(websocket) in self.connection_data:
            del self.connection_data[id(websocket)]
        logger.info(f"❌ WebSocket disconnected: {len(self.active_connections)} active")
    
    async def broadcast(self, event: str, data: Any):
        """Broadcast to all connected clients"""
        if not self.active_connections:
            return
        
        message = json.dumps({
            'event': event,
            'data': data,
            'timestamp': datetime.now().isoformat()
        })
        
        disconnected = set()
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception as e:
                logger.error(f"Failed to send message: {e}")
                disconnected.add(connection)
        
        # Clean up disconnected
        for connection in disconnected:
            self.disconnect(connection)
    
    async def send_to(self, websocket: WebSocket, event: str, data: Any):
        """Send to specific client"""
        try:
            message = json.dumps({
                'event': event,
                'data': data,
                'timestamp': datetime.now().isoformat()
            })
            await websocket.send_text(message)
        except Exception as e:
            logger.error(f"Failed to send to specific client: {e}")
    
    def get_connection_count(self) -> int:
        return len(self.active_connections)

# Global instance
ws_manager = WebSocketManager()
