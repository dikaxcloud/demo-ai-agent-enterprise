from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ContainerStats(BaseModel):
    name: str
    status: str
    cpu: float
    mem_usage: float
    mem_limit: float
    mem_percent: float
    rx: float
    tx: float
    uptime: str
    health: str

class ContainerDetail(BaseModel):
    id: str
    name: str
    image: str
    status: str
    created: str
    uptime: str
    cpu: float
    memory: dict
    network: dict
    restart_count: int
    ports: list
    env: list
    mounts: list
    health: str

class ContainerAction(BaseModel):
    container_name: str
    action: str  # start, stop, restart
