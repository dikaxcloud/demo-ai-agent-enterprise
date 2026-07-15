from fastapi import APIRouter, HTTPException
from app.services.ai_service import ai_service
from app.services.docker_service import DockerService
from app.schemas.ai import AIChatRequest, AIChatResponse, AIAnalysisRequest, AIAnalysisResponse

router = APIRouter(prefix="/ai", tags=["ai"])

@router.post("/chat")
async def chat(request: AIChatRequest) -> AIChatResponse:
    """Chat with AI"""
    if not ai_service.is_available():
        raise HTTPException(status_code=503, detail="AI service not available")
    
    response = ai_service.chat(request.message, request.context)
    return AIChatResponse(response=response)

@router.post("/analyze/{container_name}")
async def analyze_container(container_name: str, request: AIAnalysisRequest = None) -> AIAnalysisResponse:
    """Analyze container with AI"""
    if not ai_service.is_available():
        raise HTTPException(status_code=503, detail="AI service not available")
    
    # Get container logs
    lines = request.log_lines if request else 100
    logs = DockerService.get_container_logs(container_name, lines)
    
    if not logs or logs.startswith("Error"):
        raise HTTPException(status_code=404, detail=f"Container {container_name} not found")
    
    # Analyze with AI
    analysis = ai_service.analyze_container(container_name, logs)
    
    return AIAnalysisResponse(
        root_cause=analysis.get('root_cause', 'Unknown'),
        severity=analysis.get('severity', 'warning'),
        confidence_score=analysis.get('confidence', 50),
        recommendation=analysis.get('recommendation', 'Check logs'),
        recovery_plan=analysis.get('recovery_plan', 'Restart container'),
        auto_recovery="manual"
    )
