from sqlalchemy import Column, Integer, String, Float, Boolean, Text, DateTime
from sqlalchemy.sql import func
from pydantic import BaseModel
from typing import Optional, Dict, List, Any
from database import Base

class QueryLog(Base):
    __tablename__ = "query_logs"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    user_query = Column(Text, index=True)
    llm_response = Column(Text)
    
    # Signal scores
    consistency_score = Column(Float)
    confidence_score = Column(Float)
    grounding_score = Column(Float)
    
    # Final decision
    final_risk_score = Column(Float)
    is_flagged = Column(Boolean, default=False)
    
    # Context / Reason
    reasoning = Column(Text)
    knowledge_graph = Column(Text, default="[]")
    heatmap_data = Column(Text, default="[]")
    stakes_level = Column(String, default="STANDARD")

# Pydantic Models for API
class QueryRequest(BaseModel):
    question: str

class QueryResponse(BaseModel):
    question: str
    response_text: str
    is_flagged: bool
    final_risk_score: float
    signals: dict
    metadata: dict  # Added for detailed reporting
    reasoning: str
    knowledge_graph: Optional[Any] = None
    heatmap: Optional[List[Dict[str, Any]]] = None
