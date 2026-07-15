from fastapi import APIRouter, HTTPException
from typing import Dict, Any
from app.services.docker_service import DockerService

router = APIRouter(prefix="/server", tags=["server"])

@router.get("/status")
async def get_server_status() -> Dict:
    """Get server status"""
    return DockerService.get_host_stats()

@router.get("/metrics")
async def get_server_metrics() -> Dict:
    """Get detailed server metrics"""
    stats = DockerService.get_host_stats()
    
    # Add container count
    containers = DockerService.get_containers(all=True)
    running = sum(1 for c in containers if c['status'] == 'running')
    
    stats['containers_total'] = len(containers)
    stats['containers_running'] = running
    
    return stats

@router.post("/metrics")
async def post_server_metrics(metrics: Dict[str, Any]) -> Dict:
    """Receive metrics from agent (POST)"""
    # Log received metrics
    from app.utils.logger import logger
    logger.info(f"📊 Received host metrics: CPU={metrics.get('cpu_percent')}%, RAM={metrics.get('mem_percent')}%, Disk={metrics.get('disk_percent')}%")
    
    # Broadcast to WebSocket clients
    from app.websocket.manager import ws_manager
    import asyncio
    asyncio.create_task(ws_manager.broadcast('metrics:update', metrics))
    
    return {"status": "ok", "message": "Metrics received"}
