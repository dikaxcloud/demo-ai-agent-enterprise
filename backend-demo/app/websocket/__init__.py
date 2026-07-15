from fastapi import WebSocket, WebSocketDisconnect
from app.websocket.manager import ws_manager
import json
import logging

logger = logging.getLogger(__name__)

async def websocket_endpoint(websocket: WebSocket):
    """Handle WebSocket connections"""
    try:
        # Accept connection
        await websocket.accept()
        logger.info("✅ WebSocket accepted")
        
        # Register connection
        await ws_manager.connect(websocket)
        
        # Kirim pesan selamat datang
        await websocket.send_text(json.dumps({
            "event": "connection",
            "data": {"status": "connected", "message": "Welcome to AI Agent WebSocket"}
        }))
        
        while True:
            try:
                # Receive message
                data = await websocket.receive_text()
                logger.info(f"📨 Received: {data[:100]}")
                
                # Parse JSON
                try:
                    message = json.loads(data)
                    
                    # Handle different message types
                    if message.get('type') == 'agent:status':
                        await ws_manager.broadcast('agent:status', message.get('data', {}))
                    elif message.get('type') == 'client:status':
                        await ws_manager.broadcast('client:status', message.get('data', {}))
                    else:
                        # Broadcast to all clients
                        await ws_manager.broadcast('message', message)
                        
                except json.JSONDecodeError:
                    # Plain text message
                    if data == 'ping':
                        await websocket.send_text('pong')
                    else:
                        await ws_manager.broadcast('message', {'data': data})
                    
            except WebSocketDisconnect:
                logger.info("WebSocket disconnected by client")
                break
            except Exception as e:
                logger.error(f"WebSocket receive error: {e}")
                break
                
    except Exception as e:
        logger.error(f"WebSocket endpoint error: {e}")
    finally:
        ws_manager.disconnect(websocket)
