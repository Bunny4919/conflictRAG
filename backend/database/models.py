import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from backend.database.connection import Base

class QueryLog(Base):
    __tablename__ = "query_logs"

    id = Column(Integer, primary_key=True, index=True)
    query = Column(Text, nullable=False)
    rewritten_query = Column(Text, nullable=True)
    intent = Column(String(50), nullable=True)
    confidence = Column(Integer, nullable=True)
    answer = Column(Text, nullable=True)
    latency_ms = Column(Float, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    sources = relationship("SourceDoc", back_populates="query_log", cascade="all, delete-orphan")
    evaluations = relationship("EvaluationMetric", back_populates="query_log", cascade="all, delete-orphan", uselist=False)
    feedbacks = relationship("Feedback", back_populates="query_log", cascade="all, delete-orphan")

class SourceDoc(Base):
    __tablename__ = "source_docs"

    id = Column(Integer, primary_key=True, index=True)
    query_id = Column(Integer, ForeignKey("query_logs.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    snippet = Column(Text, nullable=False)
    trust_weight = Column(Float, nullable=True)
    score = Column(Float, nullable=True)
    found_relevant = Column(Boolean, default=True)

    # Relationships
    query_log = relationship("QueryLog", back_populates="sources")

class EvaluationMetric(Base):
    __tablename__ = "evaluation_metrics"

    id = Column(Integer, primary_key=True, index=True)
    query_id = Column(Integer, ForeignKey("query_logs.id", ondelete="CASCADE"), nullable=False, unique=True)
    faithfulness = Column(Float, nullable=True)
    answer_relevancy = Column(Float, nullable=True)
    context_precision = Column(Float, nullable=True)
    context_recall = Column(Float, nullable=True)
    reasoning = Column(Text, nullable=True)

    # Relationships
    query_log = relationship("QueryLog", back_populates="evaluations")

class Feedback(Base):
    __tablename__ = "feedbacks"

    id = Column(Integer, primary_key=True, index=True)
    query_id = Column(Integer, ForeignKey("query_logs.id", ondelete="CASCADE"), nullable=False)
    is_helpful = Column(Boolean, nullable=False)
    comment = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    query_log = relationship("QueryLog", back_populates="feedbacks")
