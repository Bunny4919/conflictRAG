from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from datetime import datetime

class QueryRequest(BaseModel):
    query: str = Field(..., description="The user's natural language question", example="What GPA is needed for DAAD scholarship 2024?")

class SourceResponse(BaseModel):
    name: str
    snippet: str
    trust_weight: float
    score: float
    last_updated: str

class SourceAOrB(BaseModel):
    name: str
    says: str
    updated: str
    trust_weight: float

class ConflictResponse(BaseModel):
    topic: str
    source_a: SourceAOrB
    source_b: SourceAOrB
    recency_winner: str
    recommended_trust: str
    severity: str
    impact: str

class EvaluationResponse(BaseModel):
    faithfulness: float
    answer_relevancy: float
    context_precision: float
    context_recall: float
    reasoning: str

class QueryResponse(BaseModel):
    query_id: int
    intent: str
    entities: Dict[str, Any]
    confidence: int
    rewritten_query: str
    answer: str
    sources: List[SourceResponse]
    conflicts: List[ConflictResponse]
    evaluations: EvaluationResponse
    limitations: List[str]
    latency_ms: float
    timestamp: datetime

class FeedbackRequest(BaseModel):
    query_id: int
    is_helpful: bool
    comment: Optional[str] = None

class FeedbackResponse(BaseModel):
    status: str
    message: str
    query_id: int
