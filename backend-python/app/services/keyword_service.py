"""
MVP Keyword Extraction Service using TF-IDF
Simple and lightweight approach for keyword extraction
"""

from sklearn.feature_extraction.text import TfidfVectorizer
from typing import List, Dict, Tuple
import logging
import re
from collections import Counter

logger = logging.getLogger(__name__)


class KeywordService:
    """Lightweight keyword extraction service for MVP using TF-IDF"""

    def __init__(self):
        """Initialize TF-IDF vectorizers for different languages"""
        # Stop words for different languages
        self.stop_words = {
            'en': 'english',
            'pt': 'portuguese', 
            'es': 'spanish'
        }
        logger.info("Initialized TF-IDF based keyword service for MVP")

    def extract_keywords(
        self,
        text: str,
        language: str = 'en',
        top_n: int = 50
    ) -> List[Dict]:
        """
        Extract keywords using TF-IDF (lightweight MVP approach)
        Returns list of keywords with scores and importance
        """
        try:
            # Use TF-IDF to extract important terms
            stop_words_lang = self.stop_words.get(language, 'english')
            
            vectorizer = TfidfVectorizer(
                max_features=top_n,
                ngram_range=(1, 3),  # unigrams, bigrams, trigrams
                stop_words=stop_words_lang,
                lowercase=True
            )
            
            # Fit and transform
            tfidf_matrix = vectorizer.fit_transform([text])
            feature_names = vectorizer.get_feature_names_out()
            scores = tfidf_matrix.toarray()[0]
            
            # Create keyword list
            keywords = []
            for term, score in zip(feature_names, scores):
                if score > 0:
                    # Determine importance based on TF-IDF score
                    if score >= 0.3:
                        importance = "high"
                    elif score >= 0.15:
                        importance = "medium"
                    else:
                        importance = "low"
                    
                    # Count occurrences
                    count = text.lower().count(term.lower())
                    
                    keywords.append({
                        "term": term,
                        "score": round(float(score), 3),
                        "importance": importance,
                        "count": count,
                        "category": self._categorize_keyword(term)
                    })
            
            # Sort by score (highest first)
            keywords.sort(key=lambda x: x["score"], reverse=True)
            
            # Also extract technical terms
            technical_terms = self._extract_technical_terms(text)
            for term, count in technical_terms:
                if not any(kw["term"].lower() == term.lower() for kw in keywords):
                    keywords.append({
                        "term": term,
                        "score": 0.5,  # High score for technical terms
                        "importance": "high",
                        "count": count,
                        "category": "technical"
                    })
            
            return keywords[:top_n]

        except Exception as e:
            logger.error(f"Keyword extraction failed: {e}")
            return []

    def _categorize_keyword(self, keyword: str) -> str:
        """
        Categorize keyword into: technical, soft, experience, education
        """
        keyword_lower = keyword.lower()

        # Technical indicators
        technical_indicators = [
            'programming', 'development', 'framework', 'database', 'cloud',
            'software', 'system', 'api', 'web', 'mobile', 'data', 'ml',
            'ai', 'tool', 'platform', 'language', 'desenvolvedor', 'sistema'
        ]

        if any(indicator in keyword_lower for indicator in technical_indicators):
            return "technical"

        # Soft skill indicators
        soft_indicators = [
            'communication', 'leadership', 'team', 'management', 'problem',
            'creative', 'analytical', 'organization', 'comunicação', 'liderança',
            'equipe', 'gestão'
        ]

        if any(indicator in keyword_lower for indicator in soft_indicators):
            return "soft"

        # Education indicators
        education_indicators = [
            'degree', 'university', 'bachelor', 'master', 'phd',
            'certification', 'course', 'graduated', 'graduação',
            'universidade', 'mestrado', 'certificação'
        ]

        if any(indicator in keyword_lower for indicator in education_indicators):
            return "education"

        # Experience indicators
        experience_indicators = [
            'years', 'experience', 'worked', 'position', 'role',
            'anos', 'experiência', 'trabalhou', 'cargo'
        ]

        if any(indicator in keyword_lower for indicator in experience_indicators):
            return "experience"

        # Default to technical
        return "technical"

    def _extract_technical_terms(self, text: str) -> List[Tuple[str, int]]:
        """
        Extract technical terms using pattern matching
        Returns list of (term, count) tuples
        """
        technical_patterns = [
            # Programming languages
            r'\b(javascript|typescript|python|java|c\+\+|c#|ruby|php|swift|kotlin|go|rust|scala)\b',
            # Frameworks
            r'\b(react|angular|vue|nextjs|django|flask|fastapi|spring|laravel|rails|express)\b',
            # Databases
            r'\b(sql|mysql|postgresql|mongodb|redis|cassandra|dynamodb|elasticsearch)\b',
            # Cloud platforms
            r'\b(aws|azure|gcp|google cloud|amazon web services)\b',
            # DevOps
            r'\b(docker|kubernetes|k8s|jenkins|gitlab ci|github actions|terraform|ansible)\b',
            # Tools
            r'\b(git|github|jira|figma|photoshop|illustrator)\b',
        ]

        terms = []
        text_lower = text.lower()

        for pattern in technical_patterns:
            matches = re.findall(pattern, text_lower, re.IGNORECASE)
            if matches:
                counter = Counter(matches)
                terms.extend([(term, count) for term, count in counter.items()])

        return terms

    def match_keywords(
        self,
        resume_keywords: List[Dict],
        job_keywords: List[Dict]
    ) -> Dict:
        """
        Match keywords between resume and job description
        Uses fuzzy matching to handle variations
        """
        matches = []
        missing = []

        # Create normalized lookup for resume keywords
        resume_terms = {
            self._normalize_term(kw["term"]): kw
            for kw in resume_keywords
        }

        # Match job keywords against resume
        for job_kw in job_keywords:
            normalized_job_term = self._normalize_term(job_kw["term"])

            # Exact match
            if normalized_job_term in resume_terms:
                resume_kw = resume_terms[normalized_job_term]
                matches.append({
                    "term": job_kw["term"],
                    "importance": job_kw["importance"],
                    "resume_count": resume_kw["count"],
                    "job_count": job_kw["count"]
                })
            else:
                # Check for partial matches (semantic similarity handled by similarity_service)
                found = False
                for resume_term, resume_kw in resume_terms.items():
                    if self._terms_similar(normalized_job_term, resume_term):
                        matches.append({
                            "term": job_kw["term"],
                            "importance": job_kw["importance"],
                            "resume_count": resume_kw["count"],
                            "job_count": job_kw["count"]
                        })
                        found = True
                        break

                if not found and job_kw["importance"] in ["high", "medium"]:
                    missing.append({
                        "term": job_kw["term"],
                        "importance": job_kw["importance"],
                        "context": None  # Will be filled by AI service
                    })

        # Sort by importance
        importance_order = {"high": 0, "medium": 1, "low": 2}
        matches.sort(key=lambda x: (importance_order[x["importance"]], -x["job_count"]))
        missing.sort(key=lambda x: importance_order[x["importance"]])

        return {
            "matched": matches[:30],  # Top 30 matches
            "missing": missing[:20]   # Top 20 missing
        }

    def _normalize_term(self, term: str) -> str:
        """
        Normalize term for matching
        """
        from unidecode import unidecode

        # Remove accents, lowercase, remove special chars
        term = unidecode(term.lower())
        term = re.sub(r'[^a-z0-9\s]', '', term)
        term = re.sub(r'\s+', ' ', term).strip()
        return term

    def _terms_similar(self, term1: str, term2: str) -> bool:
        """
        Check if two terms are similar
        Simple substring matching (semantic similarity handled elsewhere)
        """
        # Check if one is substring of other
        if term1 in term2 or term2 in term1:
            return True

        # Check word overlap
        words1 = set(term1.split())
        words2 = set(term2.split())

        if len(words1) == 0 or len(words2) == 0:
            return False

        overlap = len(words1 & words2)
        min_len = min(len(words1), len(words2))

        # If >50% word overlap, consider similar
        return overlap / min_len > 0.5


# Global instance
keyword_service = KeywordService()
