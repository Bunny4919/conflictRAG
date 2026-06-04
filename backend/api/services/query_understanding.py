import re
from typing import Dict, Any, List

class QueryUnderstandingService:
    def __init__(self):
        # Setup intent trigger keywords
        self.intent_keywords = {
            "math": [r"\b\d+\s*[\+\-\*\/]\s*\d+\b", r"\bcalculator\b", r"\bmath\b", r"\bproof\b", r"\bcalculate\b", r"\baddition\b", r"\bproof\b"],
            "admission": [r"\bmunich\b", r"\btum\b", r"\badmission\b", r"\brequirement\b", r"\bcredits\b", r"\bmaster\b", r"\bstudy\b", r"\bapply\b", r"\bapplication\b"],
            "scholarship": [r"\bdaad\b", r"\bscholarship\b", r"\berasmus\b", r"\bfunding\b", r"\bstipend\b", r"\bfinancial aid\b"],
            "visa": [r"\bvisa\b", r"\bpermit\b", r"\bblocked account\b", r"\bembassy\b", r"\bsperrkonto\b", r"\bconsulate\b", r"\bimmigration\b"],
            "comparison": [r"\bcompare\b", r"\bvs\b", r"\bdifference\b", r"\bcontradiction\b", r"\bconflict\b", r"\balternative\b"]
        }
        
    def analyze(self, query: str) -> Dict[str, Any]:
        q = query.lower().strip()
        
        # 1. Intent Detection
        detected_intent = "general_knowledge"
        max_score = 0
        
        for intent, patterns in self.intent_keywords.items():
            score = 0
            for pattern in patterns:
                if re.search(pattern, q):
                    score += 1
            if score > max_score:
                max_score = score
                detected_intent = intent
                
        # 2. Entity Extraction
        entities = {
            "primary_subject": None,
            "country": None,
            "category": None
        }
        
        # Subject detection
        if "tum" in q or "munich" in q:
            entities["primary_subject"] = "Technical University of Munich"
            entities["category"] = "Master in Informatics"
        elif "daad" in q:
            entities["primary_subject"] = "DAAD Scholarship"
            entities["category"] = "EPOS Program"
        elif "visa" in q or "blocked account" in q:
            entities["primary_subject"] = "German Student Visa"
            entities["category"] = "Immigration Requirements"
        elif "pm" in q or "modi" in q or "india" in q:
            entities["primary_subject"] = "Prime Minister of India"
            entities["category"] = "Political Leadership"
            entities["country"] = "India"
        elif detected_intent == "math":
            entities["primary_subject"] = "Mathematics"
            entities["category"] = "Arithmetic"
            
        # Country detection
        if "germany" in q or "munich" in q or "tum" in q or "daad" in q or "blocked account" in q:
            entities["country"] = "Germany"
        elif "india" in q or "modi" in q:
            entities["country"] = "India"

        # 3. Confidence Estimation
        # Higher confidence for matches with entities and clean queries
        confidence = 60
        if entities["primary_subject"]:
            confidence += 20
        if detected_intent != "general_knowledge":
            confidence += 10
        if len(q.split()) >= 3:
            confidence += 10
        confidence = min(100, confidence)

        # 4. Query Expansion & Rewriting
        rewritten_query = query
        if "tum cs" in q or "tum informatics" in q:
            rewritten_query = "Technical University of Munich M.Sc. Informatics Computer Science requirements GRE Uni-Assist VPD GPA"
        elif "daad requirements" in q or "daad scholarship" in q:
            rewritten_query = "DAAD EPOS scholarship requirements GPA professional work experience GRE stipend"
        elif "blocked account" in q or "student visa germany" in q:
            rewritten_query = "Germany student visa requirements blocked account amount Sperrkonto monthly withdrawal limit"
        elif "pm of india" in q or "prime minister of india" in q:
            rewritten_query = "current Prime Minister of India Narendra Modi election term oath June 9 2024 Lok Sabha"
        elif detected_intent == "math" and ("2+2" in q or "2 + 2" in q):
            rewritten_query = "arithmetic addition proof 2+2 equals 4 axioms"

        return {
            "intent": detected_intent,
            "entities": entities,
            "confidence": confidence,
            "rewrittenQuery": rewritten_query
        }
