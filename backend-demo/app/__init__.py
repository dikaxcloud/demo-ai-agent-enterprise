from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
import logging
from contextlib import asynccontextmanager
import asyncio
import sys
from app.core.config import settings
from app.core.database import Base, engine
from app.api.v1 import docker, alerts, incidents, ai, auth, server
from app.websocket import websocket_endpoint
from app.workers.monitor_worker import monitor_worker
from app.utils.logger import logger

# Create tables with error handling
try:
    Base.metadata.create_all(bind=engine)
    logger.info("✅ Database tables created")
except Exception as e:
    logger.error(f"❌ Database error: {e}")
    # Continue anyway

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info(f"🚀 {settings.APP_NAME} v{settings.APP_VERSION} starting...")
    
    # Start monitor worker with error handling
    try:
        asyncio.create_task(monitor_worker.start())
        logger.info("🔍 Monitor worker started")
    except Exception as e:
        logger.error(f"❌ Failed to start monitor worker: {e}")
    
    yield
    
    # Shutdown
    logger.info("🛑 Shutting down...")
    try:
        await monitor_worker.stop()
    except Exception as e:
        logger.error(f"Error stopping monitor worker: {e}")
    logger.info("✅ Shutdown complete")

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    docs_url="/api/docs" if settings.DEBUG else None,
    redoc_url="/api/redoc" if settings.DEBUG else None,
    lifespan=lifespan
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["*"]
)

# Include routers
app.include_router(auth.router, prefix="/api/v1")
app.include_router(docker.router, prefix="/api/v1")
app.include_router(server.router, prefix="/api/v1")
app.include_router(alerts.router, prefix="/api/v1")
app.include_router(incidents.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")

# WebSocket
@app.websocket("/ws")
async def websocket_route(websocket: WebSocket):
    await websocket_endpoint(websocket)

@app.websocket("/ws/")
async def websocket_route_slash(websocket: WebSocket):
    await websocket_endpoint(websocket)

# Health check
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT
    }

@app.get("/")
async def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs": "/api/docs",
        "status": "running",
        "websocket": f"ws://localhost:{settings.WS_PORT}/ws"
    }

logger.info(f"📊 Environment: {settings.ENVIRONMENT}")
logger.info(f"🔌 WebSocket: ws://localhost:{settings.WS_PORT}/ws")
logger.info(f"📚 API Docs: http://localhost:{settings.WS_PORT}/api/docs")
logger.info("✅ CORS: All origins allowed")
