import time
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from backend.api.schemas import QueryRequest, QueryResponse
from backend.database.connection import get_db
from backend.database.models import QueryLog, SourceDoc, EvaluationMetric

router = APIRouter(prefix="/query", tags=["Query"])

@router.post("", response_model=QueryResponse)
def execute_query(payload: QueryRequest, request: Request, db: Session = Depends(get_db)):
    start_time = time.time()
    
    # 1. Retrieve services from application state
    engine = request.app.state.retrieval_engine
    qu_service = request.app.state.query_understanding
    conflict_service = request.app.state.conflict_detection
    generator_service = request.app.state.generator
    evaluator_service = request.app.state.evaluator

    # 2. Query Understanding
    qu_result = qu_service.analyze(payload.query)
    
    # 3. Vector DB Search
    retrieved_sources = engine.search(qu_result["rewrittenQuery"], limit=5)
    
    # 4. Conflict Detection
    conflict_result = conflict_service.analyze_conflicts(payload.query, retrieved_sources)
    
    # 5. Answer Generation
    generator_result = generator_service.generate_answer(
        payload.query,
        retrieved_sources,
        conflict_result["conflictingStatements"],
        qu_result["intent"]
    )
    
    # 6. Quality Evaluation
    eval_result = evaluator_service.evaluate(
        payload.query,
        generator_result["answer"],
        retrieved_sources,
        qu_result["intent"]
    )
    
    # 7. Compute final latency
    latency_ms = float((time.time() - start_time) * 1000)
    
    # 8. Store in Relational DB
    query_log = QueryLog(
        query=payload.query,
        rewritten_query=qu_result["rewrittenQuery"],
        intent=qu_result["intent"],
        confidence=generator_result["confidence"],
        answer=generator_result["answer"],
        latency_ms=latency_ms
    )
    db.add(query_log)
    db.commit()
    db.refresh(query_log)
    
    # Store source chunks metadata
    for src in retrieved_sources:
        src_doc = SourceDoc(
            query_id=query_log.id,
            name=src["name"],
            snippet=src["text"],
            trust_weight=src["trust_weight"],
            score=src["score"],
            found_relevant=True
        )
        db.add(src_doc)
        
    # Store evaluation metrics
    eval_metric = EvaluationMetric(
        query_id=query_log.id,
        faithfulness=eval_result["faithfulness"],
        answer_relevancy=eval_result["answer_relevancy"],
        context_precision=eval_result["context_precision"],
        context_recall=eval_result["context_recall"],
        reasoning=eval_result["reasoning"]
    )
    db.add(eval_metric)
    db.commit()
    
    # Format and return response
    return {
        "query_id": query_log.id,
        "intent": qu_result["intent"],
        "entities": qu_result["entities"],
        "confidence": generator_result["confidence"],
        "rewritten_query": qu_result["rewrittenQuery"],
        "answer": generator_result["answer"],
        "sources": [
            {
                "name": src["name"],
                "snippet": src["text"],
                "trust_weight": src["trust_weight"],
                "score": src["score"],
                "last_updated": src["last_updated"]
            } for src in retrieved_sources
        ],
        "conflicts": conflict_result["conflictingStatements"],
        "evaluations": eval_result,
        "limitations": generator_result["limitations"],
        "latency_ms": latency_ms,
        "timestamp": query_log.timestamp
    }
