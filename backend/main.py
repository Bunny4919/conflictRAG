import os
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

# Ensure backend directory is in python path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.database.connection import engine, Base
from backend.database.models import Base as ModelsBase
from backend.retrieval.engine import QdrantRetrievalEngine
from backend.api.services.query_understanding import QueryUnderstandingService
from backend.api.services.conflict_detection import ConflictDetectionService
from backend.api.services.generator import AnswerGeneratorService
from backend.api.services.evaluator import RAGEvaluatorService

from backend.api.routes.query import router as query_router
from backend.api.routes.feedback import router as feedback_router
from backend.api.routes.analytics import router as analytics_router

# 1. Startup & Shutdown Lifespan
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Setup database tables
    Base.metadata.create_all(bind=engine)
    print("Database tables initialized.")

    # Initialize Services
    retrieval_engine = QdrantRetrievalEngine()
    
    # Ingest Seed Data into Qdrant in-memory collection
    seed_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "retrieval", "seed_data.md")
    print(f"Loading seed data from {seed_path}...")
    retrieval_engine.load_and_index_seed_data(seed_path)
    
    app.state.retrieval_engine = retrieval_engine
    app.state.query_understanding = QueryUnderstandingService()
    app.state.conflict_detection = ConflictDetectionService()
    app.state.generator = AnswerGeneratorService()
    app.state.evaluator = RAGEvaluatorService()
    
    print("ConflictRAG AI Services Loaded successfully.")
    yield
    print("ConflictRAG application shutting down.")

# 2. FastAPI Initialization
app = FastAPI(
    title="ConflictRAG API",
    description="Production-grade Multi-Source Retrieval-Augmented Generation (RAG) backend with Conflict Detection & Verification",
    version="1.0.0",
    lifespan=lifespan
)

# 3. CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all for local running, customize in prod
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 4. Include Route Modules
app.include_router(query_router, prefix="/api")
app.include_router(feedback_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")

# 5. Base Route
@app.get("/")
def get_root():
    return {
        "status": "online",
        "app": "ConflictRAG",
        "version": "1.0.0",
        "documentation": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
