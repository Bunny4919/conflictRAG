from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from backend.database.connection import get_db
from backend.database.models import QueryLog, SourceDoc, EvaluationMetric, Feedback
from typing import Dict, Any, List

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("")
def get_analytics(db: Session = Depends(get_db)):
    # 1. Total counts
    total_queries = db.query(QueryLog).count()
    
    # 2. Avg metrics
    avg_confidence = db.query(func.avg(QueryLog.confidence)).scalar() or 0.0
    avg_latency = db.query(func.avg(QueryLog.latency_ms)).scalar() or 0.0
    
    # Round averages
    avg_confidence = round(float(avg_confidence), 2)
    avg_latency = round(float(avg_latency), 2)
    
    # 3. Feedback aggregates
    total_feedbacks = db.query(Feedback).count()
    helpful_count = db.query(Feedback).filter(Feedback.is_helpful == True).count()
    unhelpful_count = db.query(Feedback).filter(Feedback.is_helpful == False).count()
    
    # 4. Confidence & Evaluation histories
    logs = db.query(QueryLog).order_by(QueryLog.timestamp.asc()).all()
    
    confidence_history = []
    evaluation_history = []
    
    for i, log in enumerate(logs):
        confidence_history.append({
            "query": i + 1,
            "score": log.confidence or 0
        })
        
        # Check if log has evaluation metrics
        eval_m = db.query(EvaluationMetric).filter(EvaluationMetric.query_id == log.id).first()
        if eval_m:
            evaluation_history.append({
                "query": i + 1,
                "faithfulness": eval_m.faithfulness or 0.0,
                "relevancy": eval_m.answer_relevancy or 0.0,
                "precision": eval_m.context_precision or 0.0,
                "recall": eval_m.context_recall or 0.0
            })
            
    # 5. Conflict Severity Distribution (Simulated based on intent and query logs)
    # Count how many queries had high/med/low confidence scores
    # In a full-blown system, this is read from the conflict logs.
    high_conflict = 0
    med_conflict = 0
    low_conflict = 0
    
    for log in logs:
        if log.confidence:
            if log.confidence < 70:
                high_conflict += 1
            elif log.confidence < 85:
                med_conflict += 1
            else:
                low_conflict += 1
                
    conflict_severity = {
        "HIGH": high_conflict,
        "MEDIUM": med_conflict,
        "LOW": low_conflict
    }
    
    # 6. Source Stats
    source_stats = {}
    sources = db.query(SourceDoc).all()
    for src in sources:
        name = src.name
        if name not in source_stats:
            source_stats[name] = {"appearances": 0, "totalTrust": 0.0, "totalReward": 0.0}
        source_stats[name]["appearances"] += 1
        source_stats[name]["totalTrust"] += src.trust_weight or 0.8
        
        # Add a simulated RL reward for the source based on score
        source_stats[name]["totalReward"] += src.score or 0.5

    # Format source stats list
    source_stats_list = []
    for name, stats in source_stats.items():
        source_stats_list.append({
            "name": name,
            "appearances": stats["appearances"],
            "trust_weight": round(stats["totalTrust"] / stats["appearances"], 2),
            "reward": round(stats["totalReward"] / stats["appearances"], 2)
        })

    # Fallback to defaults if no logs exist
    if total_queries == 0:
        confidence_history = [{"query": 0, "score": 0}]
        evaluation_history = [{
            "query": 0,
            "faithfulness": 0.0,
            "relevancy": 0.0,
            "precision": 0.0,
            "recall": 0.0
        }]
        conflict_severity = {"HIGH": 0, "MEDIUM": 0, "LOW": 0}
        source_stats_list = []

    return {
        "total_queries": total_queries,
        "avg_confidence": avg_confidence,
        "avg_latency_ms": avg_latency,
        "total_feedbacks": total_feedbacks,
        "helpful_count": helpful_count,
        "unhelpful_count": unhelpful_count,
        "confidence_history": confidence_history,
        "evaluation_history": evaluation_history,
        "conflict_severity": conflict_severity,
        "source_stats": source_stats_list
    }
