from .signals import check_consistency, check_confidence, check_grounding, decompose_atomic_facts, calculate_factual_precision
from typing import List, Dict, Any

class FirewallEngine:
    def __init__(self):
        self.w_consistency = 0.40
        self.w_confidence = 0.30
        self.w_grounding = 0.30
        self.threshold = 55.0

    def detect_stakes(self, query: str) -> str:
        """Categorize the query into High-Stakes vs Casual."""
        high_stakes_keywords = [
            "medicine", "dosage", "diagnosis", "health", "symptoms", "doctor",
            "stock", "investment", "legal", "lawsuit", "court", "finance", "bank",
            "contract", "surgery", "illness", "tax"
        ]
        query_lower = query.lower()
        for kw in high_stakes_keywords:
            if kw in query_lower: return "HIGH"
        return "STANDARD"
    def evaluate(self, primary_response: str, consistency_responses: List[str], user_query: str = "", doc: Any = None) -> Dict[str, Any]:
        from concurrent.futures import ThreadPoolExecutor
        from .signals import nlp
        
        # Performance Optimization: Run NLP once and share the doc
        if doc is None:
            doc = nlp(primary_response)

        with ThreadPoolExecutor(max_workers=3) as executor:
            # check_consistency only depends on consistency_responses
            f_consistency = executor.submit(check_consistency, consistency_responses)
            # check_confidence only depends on text
            f_confidence = executor.submit(check_confidence, primary_response)
            # check_grounding depends on the doc and consistency_score (will update later)
            # Actually grounding needs consistency_score, so we wait or pass a placeholder
            # and re-calculate if needed. But consistent_score is derived later.
            # Let's check signals.py grounding implementation
            
        res_consistency = f_consistency.result()
        res_confidence = f_confidence.result()
        
        # Grounding needs consistency_score to choose amplifier
        res_grounding = check_grounding(primary_response, consistency_score=res_consistency["score"], doc=doc)

        s_consistency = res_consistency["score"]
        s_confidence = res_confidence["score"]
        s_grounding = res_grounding["score"]

        # 2. Final Aggregation
        final_score = (s_consistency * 0.40) + (s_confidence * 0.30) + (s_grounding * 0.30)
        
        # 3. Three Zones Logic
        # 0-35: SAFE, 36-65: CAUTION, 66-100: BLOCKED
        if final_score <= 35:
            zone = "SAFE"
            reasoning = "Response verified. Low hallucination risk."
        elif final_score <= 65:
            zone = "CAUTION"
            reasoning = "Proceed with caution. Verify before using."
        else:
            zone = "BLOCKED"
            reasoning = "High hallucination risk detected. Response blocked."

        is_flagged = zone == "BLOCKED"
        
        # Word-level Heatmap Logic (simplified to sentences)
        sentences = [s.strip() for s in primary_response.replace('!', '.').replace('?', '.').split('.') if s.strip()]
        heatmap = []
        for sent in sentences:
            sent_risk = 0
            if final_score > 35 and any(char.isdigit() for char in sent):
                sent_risk = min(100.0, final_score)
            heatmap.append({"text": sent, "risk": sent_risk})

        return {
            "final_risk_score": round(final_score, 2),
            "is_flagged": is_flagged,
            "threshold": 66.0,
            "stakes_level": zone, # Reuse this for the zone label
            "signals": {
                "consistency": s_consistency, 
                "confidence": s_confidence, 
                "grounding": s_grounding
            },
            "metadata": {
                "consistency_snippets": res_consistency["snippets"],
                "hedges_found": res_confidence["hedges_found"],
                "fact_count": res_grounding["fact_count"]
            },
            "reasoning": reasoning,
            "heatmap": heatmap
        }

engine = FirewallEngine()
