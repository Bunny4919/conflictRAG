import os
import sys
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure backend folder and workspace root are in path
backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
workspace_root = os.path.dirname(backend_dir)
sys.path.append(backend_dir)
sys.path.append(workspace_root)

from backend.main import app
from backend.database.connection import Base, get_db
import backend.database.models
from backend.api.services.query_understanding import QueryUnderstandingService
from backend.api.services.conflict_detection import ConflictDetectionService
from backend.api.services.evaluator import RAGEvaluatorService

# Setup Test Database (SQLite in memory)
from sqlalchemy.pool import StaticPool
TEST_DATABASE_URL = "sqlite:///:memory:"
engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

# Override dependency in app
app.dependency_overrides[get_db] = override_get_db

@pytest.fixture(autouse=True)
def setup_database():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)

@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c

def test_query_understanding():
    service = QueryUnderstandingService()
    
    # Test TUM CS admission intent
    result = service.analyze("What are the requirements for Master CS at TUM in Munich?")
    assert result["intent"] == "admission"
    assert result["entities"]["primary_subject"] == "Technical University of Munich"
    
    # Test Math intent
    result = service.analyze("calculate 15 + 23")
    assert result["intent"] == "math"

def test_conflict_detection():
    service = ConflictDetectionService()
    
    # Check GRE contradictions
    sources = [
        {"name": "DAAD Portal Catalog", "text": "GRE scores are optional and generally not queried", "trust_weight": 0.9, "last_updated": "2023", "score": 0.95},
        {"name": "TUM CIT Department Guide", "text": "GRE General Test is strictly mandatory for non-EU applicants", "trust_weight": 0.97, "last_updated": "2024", "score": 0.93}
    ]
    result = service.analyze_conflicts("What are the GRE requirements at TUM?", sources)
    assert result["contradictionScore"] == 85
    assert len(result["conflictingStatements"]) == 1
    assert result["conflictingStatements"][0]["severity"] == "HIGH"
    
    # Check Blocked Account contradictions
    sources_blocked = [
        {"name": "German Embassy Bulletin", "text": "Minimum required deposit for German blocked account is 11,208 EUR per year", "trust_weight": 0.98, "last_updated": "2024", "score": 0.95},
        {"name": "Schengen Visa News Portal", "text": "Minimum required deposit has updated for German blocked account to 11,904 EUR per year", "trust_weight": 0.88, "last_updated": "2024", "score": 0.91}
    ]
    result_blocked = service.analyze_conflicts("How much blocked account is needed for student visa?", sources_blocked)
    assert result_blocked["contradictionScore"] == 90
    assert len(result_blocked["conflictingStatements"]) == 1

def test_ragevaluator_service():
    service = RAGEvaluatorService()
    query = "What is the requirement for German blocked account?"
    answer = "The blocked account requires 11,208 EUR per year according to the German Embassy bulletin."
    sources = [{"name": "German Embassy", "text": "The required amount for blocked account is 11,208 EUR per year.", "trust_weight": 0.98, "score": 0.9}]
    
    eval_result = service.evaluate(query, answer, sources, "visa")
    assert eval_result["faithfulness"] >= 90
    assert eval_result["answer_relevancy"] >= 70

def test_api_query_endpoint(client):
    # Make request to /api/query
    response = client.post("/api/query", json={"query": "TUM Master CS requirements"})
    assert response.status_code == 200
    data = response.json()
    assert "query_id" in data
    assert data["intent"] == "admission"
    assert len(data["sources"]) > 0
    assert data["confidence"] > 0
    assert "answer" in data

def test_api_feedback_endpoint(client):
    # Execute query first to log it
    q_response = client.post("/api/query", json={"query": "DAAD EPOS deadline"})
    query_id = q_response.json()["query_id"]
    
    # Submit feedback
    f_response = client.post("/api/feedback", json={
        "query_id": query_id,
        "is_helpful": True,
        "comment": "Accurate response with proper citations."
    })
    assert f_response.status_code == 200
    assert f_response.json()["status"] == "success"

def test_api_analytics_endpoint(client):
    # Execute some query
    client.post("/api/query", json={"query": "germany student visa requirements"})
    
    # Retrieve analytics
    response = client.get("/api/analytics")
    assert response.status_code == 200
    data = response.json()
    assert data["total_queries"] >= 1
    assert data["avg_confidence"] > 0.0
    assert len(data["confidence_history"]) >= 1
    assert len(data["evaluation_history"]) >= 1
