from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.api.schemas import FeedbackRequest, FeedbackResponse
from backend.database.connection import get_db
from backend.database.models import Feedback, QueryLog

router = APIRouter(prefix="/feedback", tags=["Feedback"])

@router.post("", response_model=FeedbackResponse)
def submit_feedback(payload: FeedbackRequest, db: Session = Depends(get_db)):
    # 1. Verify query log exists
    query = db.query(QueryLog).filter(QueryLog.id == payload.query_id).first()
    if not query:
        raise HTTPException(status_code=404, detail="Query log not found")
        
    # 2. Add feedback
    feedback = Feedback(
        query_id=payload.query_id,
        is_helpful=payload.is_helpful,
        comment=payload.comment
    )
    db.add(feedback)
    db.commit()
    db.refresh(feedback)
    
    return {
        "status": "success",
        "message": f"Feedback registered for query ID {payload.query_id}",
        "query_id": payload.query_id
    }
