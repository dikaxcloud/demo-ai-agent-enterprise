from sqlalchemy import Column, String, Integer, Float, DateTime, Boolean, Text
from sqlalchemy.sql import func
from app.core.database import Base

class Container(Base):
    __tablename__ = "containers"
    
    id = Column(String(64), primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    image = Column(String(255), nullable=False)
    status = Column(String(50), nullable=False, default="unknown")
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
    
    # Stats
    cpu_usage = Column(Float, default=0.0)
    memory_usage = Column(Float, default=0.0)
    memory_limit = Column(Float, default=0.0)
    network_rx = Column(Float, default=0.0)
    network_tx = Column(Float, default=0.0)
    restart_count = Column(Integer, default=0)
    uptime = Column(String(100), default="N/A")
    
    # Metadata
    health_status = Column(String(50), default="N/A")
    is_monitored = Column(Boolean, default=True)

class ContainerStats(Base):
    __tablename__ = "container_stats"
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    container_id = Column(String(64), nullable=False, index=True)
    container_name = Column(String(255), nullable=False)
    timestamp = Column(DateTime, server_default=func.now(), index=True)
    cpu_percent = Column(Float, default=0.0)
    memory_used = Column(Float, default=0.0)
    memory_percent = Column(Float, default=0.0)
    network_rx = Column(Float, default=0.0)
    network_tx = Column(Float, default=0.0)
