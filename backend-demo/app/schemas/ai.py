from pydantic import BaseModel
from typing import Optional

class AIChatRequest(BaseModel):
    message: str
    context: Optional[dict] = None

class AIChatResponse(BaseModel):
    response: str
    suggested_actions: Optional[list] = None
    confidence: Optional[float] = None

class AIAnalysisRequest(BaseModel):
    container_name: str
    log_lines: Optional[int] = 100

class AIAnalysisResponse(BaseModel):
    root_cause: str
    severity: str
    confidence_score: int
    recommendation: str
    recovery_plan: Optional[str] = None
    auto_recovery: Optional[str] = None
