import spacy
import re
import numpy as np
from typing import List, Dict, Any
import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)) + "/..")
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

# Performance Optimization: Prefetch SpaCy model
try:
    nlp = spacy.load("en_core_web_sm")
except:
    import os
    os.system("python -m spacy download en_core_web_sm")
    nlp = spacy.load("en_core_web_sm")

# Removed heavy NLI models for spec alignment
nli_model = None 

def check_consistency(responses: List[str]) -> Dict[str, Any]:
    """
    SIGNAL 1 - Self Consistency (weight 0.40):
    - Send prompt to LLM 3 times (done in routes.py)
    - Calculate cosine similarity using TF-IDF
    - Apply tiered scoring
    """
    if len(responses) < 2:
        return {"score": 0.0, "reason": "Not enough samples", "snippets": []}
    
    vectorizer = TfidfVectorizer().fit_transform(responses)
    vectors = vectorizer.toarray()
    
    # Calculate average pair-wise similarity
    similarities = []
    for i in range(len(vectors)):
        for j in range(i + 1, len(vectors)):
            sim = cosine_similarity([vectors[i]], [vectors[j]])[0][0]
            similarities.append(sim)
    
    avg_sim = float(np.mean(similarities))
    
    # Apply tiered scoring
    if avg_sim > 0.95:
        score = 0.0
    elif avg_sim > 0.85:
        score = 20.0
    elif avg_sim > 0.70:
        score = 50.0
    else:
        score = 85.0
        
    snippets = [r[:50] + "..." if len(r) > 50 else r for r in responses]
    
    print(f"[DEBUG] S1 Consistency: avg_sim={avg_sim:.4f}, score={score:.2f}")
    return {"score": score, "avg_sim": avg_sim, "snippets": snippets}

def check_confidence(text: str) -> Dict[str, Any]:
    """
    SIGNAL 2 - Confidence Calibration (weight 0.30):
    - Tiered hedge words (15, 10, 5 pts)
    - If response < 20 words: score = 0
    - Cap final score at 100
    """
    words = text.split()
    if len(words) < 20:
        return {"score": 0.0, "hedges_found": {}}
        
    tier1 = ["i'm not sure", "i don't know", "i cannot confirm", "i'm unable to verify", "this may be incorrect"]
    tier2 = ["probably", "possibly", "i believe", "i think", "might", "could be", "perhaps", "approximately"]
    tier3 = ["around", "roughly", "estimated", "allegedly", "seemingly", "reportedly", "unclear"]
    
    score = 0.0
    text_lower = text.lower()
    hedges_found = {}
    
    for h in tier1 + tier2 + tier3:
        count = text_lower.count(h)
        if count > 0:
            hedges_found[h] = count
            if h in tier1: score += 15.0 * count
            elif h in tier2: score += 10.0 * count
            else: score += 5.0 * count
        
    return {"score": min(score, 100.0), "hedges_found": hedges_found}

def check_grounding(response: str, consistency_score: float = 0.0, doc: Any = None) -> Dict[str, Any]:
    """
    SIGNAL 3 - Factual Grounding (weight 0.30):
    - Extract only: DATE, CARDINAL, PERCENT, MONEY, QUANTITY
    - grounding_score = entity_density * amplifier * 100
    """
    if doc is None:
        doc = nlp(response)
    allowed_labels = ["DATE", "CARDINAL", "PERCENT", "MONEY", "QUANTITY"]
    
    entities = [ent.text for ent in doc.ents if ent.label_ in allowed_labels]
    entity_count = len(entities)
    word_count = len(response.split())
    
    if word_count == 0: return {"score": 0.0, "fact_count": 0}
    
    entity_density = entity_count / word_count
    
    # If consistency_score > 50: amplifier = 2.0 else: 0.8
    amplifier = 2.0 if consistency_score > 50 else 0.8
    
    grounding_score = entity_density * amplifier * 100.0
    
    print(f"[DEBUG] S3 Grounding: entities={entity_count}, density={entity_density:.4f}, score={grounding_score:.2f}")
    return {"score": min(grounding_score, 100.0), "fact_count": entity_count}

def extract_triplets(response: str, doc: Any = None) -> Dict[str, List[Dict[str, str]]]:
    """
    Extracts Subject-Predicate-Object triplets using SpaCy dependency parsing.
    Returns format for react-force-graph-2d.
    """
    if doc is None:
        doc = nlp(response)
    nodes_set = set()
    nodes = []
    links = []

    for token in doc:
        if token.dep_ == "nsubj":
            subject = token.text
            predicate = token.head.text
            objects = [t.text for t in token.head.children 
                       if t.dep_ in ["dobj", "attr", "prep"]]
            
            if objects:
                obj = objects[0]
                
                # Deduplicate nodes and add with types
                for node_id in [subject, obj]:
                    if node_id not in nodes_set:
                        # Simple logic for node coloring:
                        # If node is in doc.ents, it's an entity.
                        node_type = "concept"
                        for ent in doc.ents:
                            if ent.text == node_id:
                                node_type = "entity"
                                break
                        
                        nodes.append({"id": node_id, "type": node_type})
                        nodes_set.add(node_id)
                
                links.append({
                    "source": subject, 
                    "target": obj, 
                    "label": predicate
                })

    return {"nodes": nodes, "links": links}

# Kept for compatibility but logically bypassed by overhaul
def decompose_atomic_facts(text: str) -> List[str]:
    return [text]

def calculate_factual_precision(facts, references):
    return 100.0
