"""
MVP Semantic Similarity Service using Jaccard Similarity for lightweight analysis
Replaced TF-IDF/sklearn with pure Python implementation to avoid build issues on Python 3.14
"""

import logging
from typing import List, Dict

logger = logging.getLogger(__name__)


class SimilarityService:
    """Lightweight similarity service using Jaccard Similarity for MVP"""

    def __init__(self):
        """Initialize"""
        logger.info("Initialized Jaccard based similarity service for MVP (sklearn removed)")

    def calculate_similarity(self, text1: str, text2: str) -> float:
        """
        Calculate Jaccard similarity between two texts
        Returns similarity score between 0 and 1
        """
        try:
            # Simple tokenization
            words1 = set(text1.lower().split())
            words2 = set(text2.lower().split())
            
            if not words1 or not words2:
                return 0.0

            intersection = len(words1.intersection(words2))
            union = len(words1.union(words2))
            
            return float(intersection / union) if union > 0 else 0.0

        except Exception as e:
            logger.error(f"Similarity calculation failed: {e}")
            return 0.0

    def find_semantic_matches(
        self,
        resume_text: str,
        job_keywords: List[str],
        threshold: float = 0.3
    ) -> List[Dict]:
        """
        Find keywords in resume that semantically match job keywords
        """
        matches = []
        resume_words = set(resume_text.lower().split())
        
        for keyword in job_keywords:
            # Exact match check
            if keyword.lower() in resume_words:
                 matches.append({
                    "keyword": keyword,
                    "match": keyword,
                    "similarity": 1.0,
                    "type": "exact"
                })
        
        return matches
