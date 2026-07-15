from fastapi import APIRouter, HTTPException, Query
from typing import List, Dict, Any
from app.services.docker_service import DockerService

router = APIRouter(prefix="/docker", tags=["docker"])

@router.get("/containers")
async def get_containers(all: bool = True) -> List[Dict]:
    """Get all containers"""
    return DockerService.get_containers(all=all)

@router.get("/containers/{name}/stats")
async def get_container_stats(name: str) -> Dict:
    """Get container stats"""
    stats = DockerService.get_container_stats(name)
    if not stats:
        raise HTTPException(status_code=404, detail=f"Container {name} not found")
    return stats

@router.get("/containers/{name}/logs")
async def get_container_logs(name: str, lines: int = Query(100, ge=1, le=1000)) -> Dict:
    """Get container logs"""
    logs = DockerService.get_container_logs(name, lines)
    return {"container": name, "lines": lines, "logs": logs}

@router.get("/containers/{name}/detail")
async def get_container_detail(name: str) -> Dict:
    """Get container details"""
    detail = DockerService.get_container_detail(name)
    if not detail:
        raise HTTPException(status_code=404, detail=f"Container {name} not found")
    return detail

@router.post("/containers/{name}/start")
async def start_container(name: str) -> Dict:
    """Start a container"""
    result = DockerService.start_container(name)
    if not result['success']:
        raise HTTPException(status_code=400, detail=result['message'])
    return result

@router.post("/containers/{name}/stop")
async def stop_container(name: str) -> Dict:
    """Stop a container"""
    result = DockerService.stop_container(name)
    if not result['success']:
        raise HTTPException(status_code=400, detail=result['message'])
    return result

@router.post("/containers/{name}/restart")
async def restart_container(name: str) -> Dict:
    """Restart a container"""
    result = DockerService.restart_container(name)
    if not result['success']:
        raise HTTPException(status_code=400, detail=result['message'])
    return result

@router.get("/server/status")
async def get_server_status() -> Dict:
    """Get server status"""
    return DockerService.get_host_stats()
