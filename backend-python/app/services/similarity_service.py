"""
MVP Semantic Similarity Service using TF-IDF for lightweight analysis
For deep semantic analysis, delegates to AI Service (Claude/GPT)
"""

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np
from typing import List, Dict
import logging

logger = logging.getLogger(__name__)


class SimilarityService:
    """Lightweight similarity service using TF-IDF for MVP"""

    def __init__(self):
        """Initialize TF-IDF vectorizer"""
        self.vectorizer = TfidfVectorizer(
            max_features=1000,
            ngram_range=(1, 2),
            stop_words='english'
        )
        logger.info("Initialized TF-IDF based similarity service for MVP")

    def calculate_similarity(self, text1: str, text2: str) -> float:
        """
        Calculate TF-IDF cosine similarity between two texts
        Returns similarity score between 0 and 1
        """
        try:
            # Generate TF-IDF vectors
            tfidf_matrix = self.vectorizer.fit_transform([text1, text2])
            
            # Calculate cosine similarity
            similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
            
            return float(similarity)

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
        Find which job keywords appear in resume using TF-IDF
        Returns list of matches with similarity scores
        """
        try:
            if not job_keywords:
                return []

            matches = []
            resume_lower = resume_text.lower()

            for keyword in job_keywords:
                keyword_lower = keyword.lower()
                
                # Direct match check (fast)
                if keyword_lower in resume_lower:
                    matches.append({
                        "keyword": keyword,
                        "similarity": 1.0
                    })
                else:
                    # TF-IDF similarity for partial matches
                    try:
                        tfidf_matrix = self.vectorizer.fit_transform([resume_text, keyword])
                        similarity = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
                        
                        if similarity >= threshold:
                            matches.append({
                                "keyword": keyword,
                                "similarity": float(similarity)
                            })
                    except:
                        pass

            # Sort by similarity (highest first)
            matches.sort(key=lambda x: x["similarity"], reverse=True)

            return matches

        except Exception as e:
            logger.error(f"Semantic matching failed: {e}")
            return []

    def find_semantic_gaps(
        self,
        resume_text: str,
        job_text: str,
        resume_keywords: List[str],
        job_keywords: List[str]
    ) -> List[str]:
        """
        Find semantic gaps - keywords in job not in resume (simple check for MVP)
        """
        try:
            # Simple literal check for MVP
            resume_lower = resume_text.lower()
            gaps = [kw for kw in job_keywords if kw.lower() not in resume_lower]
            
            return gaps[:15]  # Top 15 gaps

        except Exception as e:
            logger.error(f"Gap analysis failed: {e}")
            return []

    def compare_sections(
        self,
        resume_text: str,
        job_text: str
    ) -> Dict[str, float]:
        """
        Compare texts using TF-IDF (lightweight for MVP)
        """
        try:
            similarity = self.calculate_similarity(resume_text, job_text)
            
            return {
                "overall_similarity": similarity,
                "top_matches": []  # Can be enhanced later
            }

        except Exception as e:
            logger.error(f"Section comparison failed: {e}")
            return {"overall_similarity": 0.0}


# Global instance
similarity_service = SimilarityService()
